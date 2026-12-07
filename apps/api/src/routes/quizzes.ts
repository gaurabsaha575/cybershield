import { Router } from "express";
import PDFDocument from "pdfkit";
import { APP_CONFIG, AWARENESS_DISCLAIMER, quizSubmitSchema } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { generateOpaqueToken } from "../utils/crypto.js";
import { computeNextReviewDate } from "../utils/hygieneEngine.js";
import { scoreQuizAttempt } from "../utils/quizScoring.js";

export const quizzesRouter = Router();

quizzesRouter.get("/questions", async (req, res, next) => {
  try {
    const threatType = req.query.threatType as
      | "PHISHING"
      | "DIGITAL_ARREST"
      | "MALICIOUS_APP"
      | undefined;

    const questions = await prisma.quizQuestion.findMany({
      where: {
        deletedAt: null,
        ...(threatType ? { threatType } : {}),
      },
      select: {
        id: true,
        threatType: true,
        question: true,
        options: true,
        difficulty: true,
      },
      take: 10,
    });

    res.json({ questions });
  } catch (err) {
    next(err);
  }
});

quizzesRouter.post(
  "/submit",
  authenticate,
  validateBody(quizSubmitSchema),
  async (req, res, next) => {
    try {
      const { threatType, timeTakenSec, answers } = req.body;
      const ids = answers.map((a: { questionId: string }) => a.questionId);
      const questions = await prisma.quizQuestion.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true, correctIndex: true, explanation: true },
      });

      const graded = scoreQuizAttempt(questions, answers);

      const attempt = await prisma.quizAttempt.create({
        data: {
          userId: req.user!.sub,
          threatType,
          score: graded.score,
          totalQuestions: graded.total,
          timeTakenSec,
          answersJson: graded.breakdown,
        },
      });

      // Update spaced-repetition stats per question
      const now = new Date();
      for (const item of graded.breakdown) {
        const existingStat = await prisma.userQuestionStat.findUnique({
          where: { userId_questionId: { userId: req.user!.sub, questionId: item.questionId } },
        });
        const newStreak = item.isCorrect ? (existingStat?.correctStreak ?? 0) + 1 : 0;
        const nextReviewAt = computeNextReviewDate(item.isCorrect, newStreak, now);
        await prisma.userQuestionStat.upsert({
          where: { userId_questionId: { userId: req.user!.sub, questionId: item.questionId } },
          update: {
            wrongCount: item.isCorrect ? existingStat?.wrongCount ?? 0 : (existingStat?.wrongCount ?? 0) + 1,
            correctStreak: newStreak,
            nextReviewAt,
            lastAnsweredAt: now,
          },
          create: {
            userId: req.user!.sub,
            questionId: item.questionId,
            wrongCount: item.isCorrect ? 0 : 1,
            correctStreak: newStreak,
            nextReviewAt,
            lastAnsweredAt: now,
          },
        });
      }

      // Award badges
      const badgeCodesToAward: string[] = ["FIRST_QUIZ"];
      if (graded.percentage >= 80) {
        badgeCodesToAward.push("QUIZ_MASTER");
      }

      const badges = await prisma.badge.findMany({
        where: { code: { in: badgeCodesToAward } },
      });

      for (const b of badges) {
        await prisma.userBadge.upsert({
          where: { userId_badgeId: { userId: req.user!.sub, badgeId: b.id } },
          update: {},
          create: { userId: req.user!.sub, badgeId: b.id },
        });
      }

      let certificate = null;
      if (graded.percentage >= 70) {
        const code = `CS-${threatType.slice(0, 3)}-${generateOpaqueToken(4).toUpperCase()}`;
        certificate = await prisma.certificate.create({
          data: {
            userId: req.user!.sub,
            certificateCode: code,
            title: `${APP_CONFIG.name} — ${threatType.replace("_", " ")} Awareness Certificate`,
          },
        });
      }

      res.status(201).json({
        attemptId: attempt.id,
        score: graded.score,
        totalQuestions: graded.total,
        percentage: graded.percentage,
        breakdown: graded.breakdown,
        certificate,
      });
    } catch (err) {
      next(err);
    }
  }
);

quizzesRouter.get("/history", authenticate, async (req, res, next) => {
  try {
    const [attempts, badges, certificates] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { userId: req.user!.sub },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.userBadge.findMany({
        where: { userId: req.user!.sub },
        include: { badge: true },
      }),
      prisma.certificate.findMany({
        where: { userId: req.user!.sub },
        orderBy: { issuedAt: "desc" },
      }),
    ]);

    res.json({ attempts, badges, certificates });
  } catch (err) {
    next(err);
  }
});

quizzesRouter.get("/leaderboard", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { leaderboardOptIn: true, deletedAt: null },
      select: {
        id: true,
        name: true,
        quizAttempts: {
          select: { score: true, totalQuestions: true },
        },
      },
    });

    const board = users
      .map((u) => {
        const totalScore = u.quizAttempts.reduce((s, a) => s + a.score, 0);
        const totalQ = u.quizAttempts.reduce((s, a) => s + a.totalQuestions, 0);
        return {
          userId: u.id,
          name: u.name,
          attempts: u.quizAttempts.length,
          totalScore,
          accuracyPct: totalQ > 0 ? Math.round((totalScore / totalQ) * 100) : 0,
        };
      })
      .filter((x) => x.attempts > 0)
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 20);

    res.json({ leaderboard: board });
  } catch (err) {
    next(err);
  }
});

quizzesRouter.get("/certificates/verify/:code", async (req, res, next) => {
  try {
    const code = String(req.params.code).trim().toUpperCase();
    const cert = await prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: { user: { select: { name: true } } },
    });

    if (!cert) {
      res.status(404).json({ valid: false, certificateCode: code });
      return;
    }

    res.json({
      valid: true,
      certificateCode: cert.certificateCode,
      title: cert.title,
      holderName: cert.user.name,
      issuedAt: cert.issuedAt,
    });
  } catch (err) {
    next(err);
  }
});

quizzesRouter.get("/certificates/:code/pdf", authenticate, async (req, res, next) => {
  try {
    const cert = await prisma.certificate.findFirst({
      where: { certificateCode: String(req.params.code), userId: req.user!.sub },
      include: { user: { select: { name: true } } },
    });
    if (!cert) {
      throw new AppError(404, "Certificate not found", "NOT_FOUND");
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${cert.certificateCode}.pdf"`
    );

    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 50 });
    doc.pipe(res);

    doc.rect(24, 24, doc.page.width - 48, doc.page.height - 48).lineWidth(3).stroke("#16325b");
    doc.fontSize(26).fillColor("#16325b").text(APP_CONFIG.name, { align: "center" });
    doc.moveDown(0.5);
    doc.fontSize(16).fillColor("#0d9488").text("CERTIFICATE OF CYBER FRAUD AWARENESS", { align: "center" });
    doc.moveDown(1.5);
    doc.fontSize(13).fillColor("#334155").text("This certifies that", { align: "center" });
    doc.moveDown(0.4);
    doc.fontSize(28).fillColor("#0f172a").text(cert.user.name, { align: "center" });
    doc.moveDown(0.6);
    doc.fontSize(14).fillColor("#334155").text(`has successfully completed ${cert.title}`, { align: "center" });
    doc.moveDown(1.5);
    doc.fontSize(11).fillColor("#64748b").text(`Certificate ID: ${cert.certificateCode}   |   Issued: ${cert.issuedAt.toISOString().slice(0, 10)}`, { align: "center" });
    doc.moveDown(2);
    doc.fontSize(9).fillColor("#64748b").text(AWARENESS_DISCLAIMER, { align: "center" });

    doc.end();
  } catch (err) {
    next(err);
  }
});
