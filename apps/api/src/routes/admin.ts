import { Router } from "express";
import PDFDocument from "pdfkit";
import {
  APP_CONFIG,
  adminLessonSchema,
  adminQuizQuestionSchema,
  adminThreatPatternSchema,
  adminUpdateUserRoleSchema,
} from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { recordAuditLog } from "../utils/audit.js";

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole("ADMIN", "SUPER_ADMIN"));

adminRouter.get("/lessons", async (_req, res, next) => {
  try {
    const lessons = await prisma.lesson.findMany({
      where: { deletedAt: null },
      orderBy: [{ threatType: "asc" }, { order: "asc" }],
    });
    res.json({ lessons });
  } catch (err) {
    next(err);
  }
});

adminRouter.post("/lessons", validateBody(adminLessonSchema), async (req, res, next) => {
  try {
    const created = await prisma.lesson.create({
      data: req.body,
    });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "LESSON_CREATE",
      entityType: "Lesson",
      entityId: created.id,
      afterJson: created,
      ipAddress: req.ip,
    });
    res.status(201).json({ lesson: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.put("/lessons/:id", validateBody(adminLessonSchema), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.lesson.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new AppError(404, "Lesson not found", "NOT_FOUND");
    }

    const updated = await prisma.lesson.update({
      where: { id },
      data: req.body,
    });

    await recordAuditLog({
      actorId: req.user!.sub,
      action: "LESSON_UPDATE",
      entityType: "Lesson",
      entityId: updated.id,
      beforeJson: existing,
      afterJson: updated,
      ipAddress: req.ip,
    });

    res.json({ lesson: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/lessons/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.lesson.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new AppError(404, "Lesson not found", "NOT_FOUND");
    }

    await prisma.lesson.update({
      where: { id },
      data: { deletedAt: new Date(), isPublished: false },
    });

    await recordAuditLog({
      actorId: req.user!.sub,
      action: "LESSON_DELETE",
      entityType: "Lesson",
      entityId: id,
      beforeJson: existing,
      ipAddress: req.ip,
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- ANALYTICS & EXPORTS ----------------
async function buildAnalyticsSummary() {
  const [totalUsers, totalLessonsCompleted, totalQuizAttempts, checkLogs, quizAttempts] =
    await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.lessonProgress.count({ where: { completedAt: { not: null } } }),
      prisma.quizAttempt.count(),
      prisma.checkLog.findMany({
        select: { checkerType: true, riskLevel: true, triggeredRulesJson: true },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
      prisma.quizAttempt.findMany({
        select: { threatType: true, score: true, totalQuestions: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
    ]);

  const checksByType: Record<string, number> = { LINK: 0, MESSAGE: 0, DIGITAL_ARREST: 0, APP: 0 };
  const ruleCounts: Record<string, number> = {};

  for (const log of checkLogs) {
    checksByType[log.checkerType] = (checksByType[log.checkerType] ?? 0) + 1;
    const rules = log.triggeredRulesJson as Array<{ ruleKey: string }> | null;
    if (Array.isArray(rules)) {
      for (const r of rules) {
        ruleCounts[r.ruleKey] = (ruleCounts[r.ruleKey] ?? 0) + 1;
      }
    }
  }

  const topTriggeredRules = Object.entries(ruleCounts)
    .map(([ruleKey, count]) => ({ ruleKey, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const quizByTopic: Record<string, { attempts: number; totalPct: number }> = {};
  for (const qa of quizAttempts) {
    const pct = qa.totalQuestions > 0 ? (qa.score / qa.totalQuestions) * 100 : 0;
    const cur = quizByTopic[qa.threatType] ?? { attempts: 0, totalPct: 0 };
    cur.attempts += 1;
    cur.totalPct += pct;
    quizByTopic[qa.threatType] = cur;
  }

  const quizTopicStats = Object.entries(quizByTopic).map(([threatType, v]) => ({
    threatType,
    attempts: v.attempts,
    avgScorePct: Math.round(v.totalPct / v.attempts),
  }));

  return {
    totalUsers,
    totalLessonsCompleted,
    totalQuizAttempts,
    totalChecks: checkLogs.length,
    checksByType: Object.entries(checksByType).map(([type, count]) => ({ type, count })),
    topTriggeredRules,
    quizTopicStats,
  };
}

adminRouter.get("/analytics", async (_req, res, next) => {
  try {
    const summary = await buildAnalyticsSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/analytics/export", async (req, res, next) => {
  try {
    const format = String(req.query.format || "csv").toLowerCase();
    const summary = await buildAnalyticsSummary();

    if (format === "pdf") {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="cybershield-analytics.pdf"');
      const doc = new PDFDocument({ size: "A4", margin: 50 });
      doc.pipe(res);
      doc.fontSize(18).text(`${APP_CONFIG.name} — Awareness Analytics Report`);
      doc.moveDown(0.5);
      doc.fontSize(11).text(`Generated: ${new Date().toISOString()}`);
      doc.moveDown(1);
      doc.text(`Total Registered Users: ${summary.totalUsers}`);
      doc.text(`Total Lessons Completed: ${summary.totalLessonsCompleted}`);
      doc.text(`Total Quiz Attempts: ${summary.totalQuizAttempts}`);
      doc.text(`Total Threat Checks: ${summary.totalChecks}`);
      doc.moveDown(1);
      doc.fontSize(13).text("Checks Per Threat Type:");
      summary.checksByType.forEach((c) => doc.fontSize(11).text(`- ${c.type}: ${c.count}`));
      doc.moveDown(1);
      doc.fontSize(13).text("Top Triggered Rules:");
      summary.topTriggeredRules.forEach((r) => doc.fontSize(11).text(`- ${r.ruleKey}: ${r.count}`));
      doc.end();
      return;
    }

    const lines = [
      "metric,key,value",
      `summary,totalUsers,${summary.totalUsers}`,
      `summary,totalLessonsCompleted,${summary.totalLessonsCompleted}`,
      `summary,totalQuizAttempts,${summary.totalQuizAttempts}`,
      `summary,totalChecks,${summary.totalChecks}`,
      ...summary.checksByType.map((c) => `checksByType,${c.type},${c.count}`),
      ...summary.topTriggeredRules.map((r) => `topRule,${r.ruleKey},${r.count}`),
      ...summary.quizTopicStats.map((q) => `quizAvgPct,${q.threatType},${q.avgScorePct}`),
    ];

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="cybershield-analytics.csv"');
    res.send(lines.join("\n"));
  } catch (err) {
    next(err);
  }
});

// ---------------- USERS & ROLES ----------------
adminRouter.get("/users", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        language: true,
        emailVerifiedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  "/users/:id/role",
  requireRole("SUPER_ADMIN"),
  validateBody(adminUpdateUserRoleSchema),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.user.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "User not found", "NOT_FOUND");
      }

      const updated = await prisma.user.update({
        where: { id },
        data: { role: req.body.role },
        select: { id: true, name: true, email: true, role: true },
      });

      await recordAuditLog({
        actorId: req.user!.sub,
        action: "USER_ROLE_CHANGE",
        entityType: "User",
        entityId: id,
        beforeJson: { role: existing.role },
        afterJson: { role: updated.role },
        ipAddress: req.ip,
      });

      res.json({ user: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------- AUDIT HISTORY ----------------
adminRouter.get("/audit-logs", async (req, res, next) => {
  try {
    const entityType = req.query.entityType ? String(req.query.entityType) : undefined;
    const action = req.query.action ? String(req.query.action) : undefined;

    const logs = await prisma.auditLog.findMany({
      where: {
        ...(entityType ? { entityType } : {}),
        ...(action ? { action: { contains: action, mode: "insensitive" } } : {}),
      },
      include: {
        actor: { select: { name: true, email: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// ---------------- THREAT PATTERNS (VERSIONED) ----------------
adminRouter.get("/patterns", async (_req, res, next) => {
  try {
    const patterns = await prisma.threatPattern.findMany({
      orderBy: [{ checkerType: "asc" }, { ruleKey: "asc" }, { version: "desc" }],
    });
    res.json({ patterns });
  } catch (err) {
    next(err);
  }
});

adminRouter.post("/patterns", validateBody(adminThreatPatternSchema), async (req, res, next) => {
  try {
    const latest = await prisma.threatPattern.findFirst({
      where: {
        checkerType: req.body.checkerType,
        ruleKey: req.body.ruleKey,
      },
      orderBy: { version: "desc" },
    });

    const nextVersion = (latest?.version ?? 0) + 1;
    const created = await prisma.threatPattern.create({
      data: {
        ...req.body,
        version: nextVersion,
      },
    });

    await recordAuditLog({
      actorId: req.user!.sub,
      action: "PATTERN_VERSION_CREATE",
      entityType: "ThreatPattern",
      entityId: created.id,
      beforeJson: latest ?? undefined,
      afterJson: created,
      ipAddress: req.ip,
    });

    res.status(201).json({ pattern: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch("/patterns/:id/toggle", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.threatPattern.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "Threat pattern not found", "NOT_FOUND");
    }

    const updated = await prisma.threatPattern.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    await recordAuditLog({
      actorId: req.user!.sub,
      action: "PATTERN_TOGGLE",
      entityType: "ThreatPattern",
      entityId: id,
      beforeJson: { isActive: existing.isActive },
      afterJson: { isActive: updated.isActive },
      ipAddress: req.ip,
    });

    res.json({ pattern: updated });
  } catch (err) {
    next(err);
  }
});

// ---------------- QUIZ QUESTIONS ----------------
adminRouter.get("/quizzes", async (_req, res, next) => {
  try {
    const questions = await prisma.quizQuestion.findMany({
      where: { deletedAt: null },
      orderBy: [{ threatType: "asc" }, { createdAt: "desc" }],
    });
    res.json({ questions });
  } catch (err) {
    next(err);
  }
});

adminRouter.post("/quizzes", validateBody(adminQuizQuestionSchema), async (req, res, next) => {
  try {
    const created = await prisma.quizQuestion.create({ data: req.body });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "QUIZ_QUESTION_CREATE",
      entityType: "QuizQuestion",
      entityId: created.id,
      afterJson: created,
      ipAddress: req.ip,
    });
    res.status(201).json({ question: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/quizzes/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await prisma.quizQuestion.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "QUIZ_QUESTION_DELETE",
      entityType: "QuizQuestion",
      entityId: id,
      ipAddress: req.ip,
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
