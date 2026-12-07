import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { computeHygieneSummary, computeNextReviewDate } from "../utils/hygieneEngine.js";
import { scoreQuizAttempt } from "../utils/quizScoring.js";

export const hygieneRouter = Router();

hygieneRouter.use(authenticate);

hygieneRouter.get("/dashboard", async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const [
      quizAttempts,
      scenarioAttempts,
      trainerAttempts,
      lessonsCompletedCount,
      totalLessonsCount,
      badges,
      weakQuestionsCount,
    ] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { userId },
        select: { threatType: true, score: true, totalQuestions: true, createdAt: true },
      }),
      prisma.scenarioAttempt.findMany({
        where: { userId },
        include: { scenario: { select: { threatType: true } } },
      }),
      prisma.trainerAttempt.findMany({
        where: { userId },
        include: { character: { select: { slug: true } } },
      }),
      prisma.lessonProgress.count({
        where: { userId, completedAt: { not: null } },
      }),
      prisma.lesson.count({ where: { isPublished: true, deletedAt: null } }),
      prisma.userBadge.findMany({
        where: { userId },
        include: { badge: true },
      }),
      prisma.userQuestionStat.count({
        where: { userId, wrongCount: { gt: 0 }, nextReviewAt: { lte: new Date() } },
      }),
    ]);

    const summary = computeHygieneSummary({
      quizAttempts,
      scenarioAttempts: scenarioAttempts.map((s) => ({
        threatType: s.scenario.threatType,
        score: s.score,
        completedAt: s.completedAt,
      })),
      trainerAttempts: trainerAttempts.map((t) => ({
        slug: t.character.slug,
        score: t.score,
        createdAt: t.createdAt,
      })),
      lessonsCompletedCount,
      totalLessonsCount,
    });

    res.json({
      ...summary,
      lessonsCompletedCount,
      totalLessonsCount,
      weakQuestionsCount,
      badges: badges.map((b) => b.badge),
    });
  } catch (err) {
    next(err);
  }
});

hygieneRouter.get("/daily-challenge", async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const now = new Date();

    const dueStats = await prisma.userQuestionStat.findMany({
      where: { userId, nextReviewAt: { lte: now } },
      orderBy: [{ wrongCount: "desc" }, { nextReviewAt: "asc" }],
      take: 3,
    });

    const dueIds = dueStats.map((s) => s.questionId);
    const dueQuestions =
      dueIds.length > 0
        ? await prisma.quizQuestion.findMany({
            where: { id: { in: dueIds }, deletedAt: null },
            select: { id: true, threatType: true, question: true, options: true, difficulty: true },
          })
        : [];

    const needed = 3 - dueQuestions.length;
    const extraQuestions =
      needed > 0
        ? await prisma.quizQuestion.findMany({
            where: { id: { notIn: dueIds }, deletedAt: null },
            select: { id: true, threatType: true, question: true, options: true, difficulty: true },
            take: needed,
          })
        : [];

    res.json({
      questions: [...dueQuestions, ...extraQuestions],
      spacedRepetitionCount: dueQuestions.length,
    });
  } catch (err) {
    next(err);
  }
});

const dailySubmitSchema = z.object({
  answers: z
    .array(z.object({ questionId: z.string().min(1), selectedIndex: z.number().int().min(-1).max(10) }))
    .min(1)
    .max(3),
});

hygieneRouter.post(
  "/daily-challenge/submit",
  validateBody(dailySubmitSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.sub;
      const { answers } = req.body as z.infer<typeof dailySubmitSchema>;
      const ids = answers.map((a) => a.questionId);

      const questions = await prisma.quizQuestion.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true, threatType: true, correctIndex: true, explanation: true },
      });

      const graded = scoreQuizAttempt(questions, answers);
      const now = new Date();

      for (const item of graded.breakdown) {
        const existingStat = await prisma.userQuestionStat.findUnique({
          where: { userId_questionId: { userId, questionId: item.questionId } },
        });
        const newStreak = item.isCorrect ? (existingStat?.correctStreak ?? 0) + 1 : 0;
        await prisma.userQuestionStat.upsert({
          where: { userId_questionId: { userId, questionId: item.questionId } },
          update: {
            wrongCount: item.isCorrect ? existingStat?.wrongCount ?? 0 : (existingStat?.wrongCount ?? 0) + 1,
            correctStreak: newStreak,
            nextReviewAt: computeNextReviewDate(item.isCorrect, newStreak, now),
            lastAnsweredAt: now,
          },
          create: {
            userId,
            questionId: item.questionId,
            wrongCount: item.isCorrect ? 0 : 1,
            correctStreak: newStreak,
            nextReviewAt: computeNextReviewDate(item.isCorrect, newStreak, now),
            lastAnsweredAt: now,
          },
        });
      }

      const primaryThreat = questions[0]?.threatType ?? "PHISHING";
      await prisma.quizAttempt.create({
        data: {
          userId,
          threatType: primaryThreat,
          score: graded.score,
          totalQuestions: graded.total,
          timeTakenSec: 60,
          answersJson: graded.breakdown,
        },
      });

      res.json(graded);
    } catch (err) {
      next(err);
    }
  }
);
