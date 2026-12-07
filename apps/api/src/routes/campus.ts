import { Router } from "express";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { APP_CONFIG } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { refreshThreatFeeds } from "../engine/threatFeeds.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { recordAuditLog } from "../utils/audit.js";

export const campusRouter = Router();

const createCampaignSchema = z.object({
  title: z.string().trim().min(3).max(120),
  institution: z.string().trim().min(2).max(120),
  inviteCode: z
    .string()
    .trim()
    .min(4)
    .max(24)
    .regex(/^[A-Z0-9-]+$/, "Invite code must be uppercase alphanumeric or hyphens"),
});

const joinCampaignSchema = z.object({
  inviteCode: z.string().trim().min(4).max(24).toUpperCase(),
});

const scamAlertSchema = z.object({
  title: z.string().trim().min(5).max(150),
  summary: z.string().trim().min(10).max(500),
  sourceName: z.string().trim().min(2).max(80),
  sourceUrl: z.string().url(),
  threatType: z.enum(["PHISHING", "DIGITAL_ARREST", "MALICIOUS_APP"]),
});

export function buildCampaignAggregate(
  members: Array<{
    user: {
      name: string;
      leaderboardOptIn: boolean;
      quizAttempts: Array<{ threatType: string; score: number; totalQuestions: number }>;
      lessonProgress: Array<{ completedAt: Date | null }>;
    };
  }>
) {
  const memberCount = members.length;
  let totalQuizPct = 0;
  let quizCount = 0;
  let membersWithCompletedLesson = 0;
  const topicBuckets: Record<string, { sum: number; count: number }> = {};
  const optedInParticipants: Array<{ name: string; avgScorePct: number }> = [];

  for (const m of members) {
    if (m.user.lessonProgress.some((lp) => lp.completedAt !== null)) {
      membersWithCompletedLesson += 1;
    }

    let userSum = 0;
    let userCount = 0;
    for (const qa of m.user.quizAttempts) {
      const pct = qa.totalQuestions > 0 ? Math.round((qa.score / qa.totalQuestions) * 100) : 0;
      totalQuizPct += pct;
      quizCount += 1;
      userSum += pct;
      userCount += 1;
      const b = topicBuckets[qa.threatType] ?? { sum: 0, count: 0 };
      b.sum += pct;
      b.count += 1;
      topicBuckets[qa.threatType] = b;
    }

    if (m.user.leaderboardOptIn && userCount > 0) {
      optedInParticipants.push({
        name: m.user.name,
        avgScorePct: Math.round(userSum / userCount),
      });
    }
  }

  const weakestTopics = Object.entries(topicBuckets)
    .map(([threatType, v]) => ({
      threatType,
      avgScorePct: Math.round(v.sum / v.count),
    }))
    .sort((a, b) => a.avgScorePct - b.avgScorePct);

  return {
    memberCount,
    completionRatePct: memberCount > 0 ? Math.round((membersWithCompletedLesson / memberCount) * 100) : 0,
    avgScorePct: quizCount > 0 ? Math.round(totalQuizPct / quizCount) : 0,
    weakestTopics,
    optedInParticipants,
  };
}

// Public Scam of the Week
campusRouter.get("/scam-of-the-week", async (_req, res, next) => {
  try {
    const alert = await prisma.scamAlert.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });
    res.json({ alert });
  } catch (err) {
    next(err);
  }
});

// Admin Scam of the Week
campusRouter.post(
  "/scam-of-the-week",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  validateBody(scamAlertSchema),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof scamAlertSchema>;
      await prisma.scamAlert.updateMany({ where: { isActive: true }, data: { isActive: false } });
      const created = await prisma.scamAlert.create({
        data: {
          title: { en: body.title },
          summary: { en: body.summary },
          sourceName: body.sourceName,
          sourceUrl: body.sourceUrl,
          threatType: body.threatType,
          isActive: true,
        },
      });
      await recordAuditLog({
        actorId: req.user!.sub,
        action: "SCAM_ALERT_UPDATE",
        entityType: "ScamAlert",
        entityId: created.id,
        afterJson: created,
        ipAddress: req.ip,
      });
      res.status(201).json({ alert: created });
    } catch (err) {
      next(err);
    }
  }
);

// Admin Refresh Threat Feeds
campusRouter.post(
  "/feeds/refresh",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const result = await refreshThreatFeeds();
      await recordAuditLog({
        actorId: req.user!.sub,
        action: "THREAT_FEEDS_REFRESH",
        entityType: "ThreatFeedUrl",
        entityId: "batch",
        afterJson: result,
        ipAddress: req.ip,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

// User: Join Campaign & My Campaigns
campusRouter.post(
  "/join",
  authenticate,
  validateBody(joinCampaignSchema),
  async (req, res, next) => {
    try {
      const { inviteCode } = req.body as z.infer<typeof joinCampaignSchema>;
      const campaign = await prisma.campaign.findFirst({
        where: { inviteCode, isActive: true },
      });
      if (!campaign) {
        throw new AppError(404, "Invalid or inactive invite code", "NOT_FOUND");
      }

      await prisma.campaignMember.upsert({
        where: { campaignId_userId: { campaignId: campaign.id, userId: req.user!.sub } },
        update: {},
        create: { campaignId: campaign.id, userId: req.user!.sub },
      });

      res.json({ campaign });
    } catch (err) {
      next(err);
    }
  }
);

campusRouter.get("/my", authenticate, async (req, res, next) => {
  try {
    const memberships = await prisma.campaignMember.findMany({
      where: { userId: req.user!.sub },
      include: { campaign: true },
      orderBy: { joinedAt: "desc" },
    });
    res.json({ campaigns: memberships.map((m) => m.campaign) });
  } catch (err) {
    next(err);
  }
});

// Admin: Create & List Campaigns
campusRouter.get(
  "/",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  async (_req, res, next) => {
    try {
      const campaigns = await prisma.campaign.findMany({
        include: { _count: { select: { members: true } } },
        orderBy: { createdAt: "desc" },
      });
      res.json({ campaigns });
    } catch (err) {
      next(err);
    }
  }
);

campusRouter.post(
  "/",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  validateBody(createCampaignSchema),
  async (req, res, next) => {
    try {
      const created = await prisma.campaign.create({ data: req.body });
      await recordAuditLog({
        actorId: req.user!.sub,
        action: "CAMPAIGN_CREATE",
        entityType: "Campaign",
        entityId: created.id,
        afterJson: created,
        ipAddress: req.ip,
      });
      res.status(201).json({ campaign: created });
    } catch (err) {
      next(err);
    }
  }
);

campusRouter.get(
  "/:id/report",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const campaign = await prisma.campaign.findUnique({
        where: { id: String(req.params.id) },
        include: {
          members: {
            include: {
              user: {
                select: {
                  name: true,
                  leaderboardOptIn: true,
                  quizAttempts: { select: { threatType: true, score: true, totalQuestions: true } },
                  lessonProgress: { select: { completedAt: true } },
                },
              },
            },
          },
        },
      });
      if (!campaign) throw new AppError(404, "Campaign not found", "NOT_FOUND");

      const report = buildCampaignAggregate(campaign.members);
      res.json({
        campaign: { id: campaign.id, title: campaign.title, institution: campaign.institution, inviteCode: campaign.inviteCode },
        report,
      });
    } catch (err) {
      next(err);
    }
  }
);

campusRouter.get(
  "/:id/export",
  authenticate,
  requireRole("ADMIN", "SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const format = String(req.query.format || "csv").toLowerCase();
      const campaign = await prisma.campaign.findUnique({
        where: { id: String(req.params.id) },
        include: {
          members: {
            include: {
              user: {
                select: {
                  name: true,
                  leaderboardOptIn: true,
                  quizAttempts: { select: { threatType: true, score: true, totalQuestions: true } },
                  lessonProgress: { select: { completedAt: true } },
                },
              },
            },
          },
        },
      });
      if (!campaign) throw new AppError(404, "Campaign not found", "NOT_FOUND");
      const report = buildCampaignAggregate(campaign.members);

      if (format === "pdf") {
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="campaign-${campaign.inviteCode}.pdf"`);
        const doc = new PDFDocument({ size: "A4", margin: 50 });
        doc.pipe(res);
        doc.fontSize(18).text(`${APP_CONFIG.name} — Campus Campaign Report`);
        doc.moveDown(0.5);
        doc.fontSize(12).text(`${campaign.title} (${campaign.institution})`);
        doc.fontSize(10).text(`Invite Code: ${campaign.inviteCode} | Participants: ${report.memberCount}`);
        doc.moveDown(1);
        doc.text(`Completion Rate: ${report.completionRatePct}%`);
        doc.text(`Average Quiz Score: ${report.avgScorePct}%`);
        doc.moveDown(0.8);
        doc.text("Weakest Threat Topics (Aggregate):");
        report.weakestTopics.forEach((t) => doc.text(`- ${t.threatType}: ${t.avgScorePct}%`));
        doc.end();
        return;
      }

      const lines = [
        "metric,key,value",
        `campaign,title,${campaign.title}`,
        `campaign,members,${report.memberCount}`,
        `campaign,completionRatePct,${report.completionRatePct}`,
        `campaign,avgScorePct,${report.avgScorePct}`,
        ...report.weakestTopics.map((t) => `weakTopic,${t.threatType},${t.avgScorePct}`),
      ];
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="campaign-${campaign.inviteCode}.csv"`);
      res.send(lines.join("\n"));
    } catch (err) {
      next(err);
    }
  }
);
