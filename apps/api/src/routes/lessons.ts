import { Router } from "express";
import { lessonProgressSchema } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";

export const lessonsRouter = Router();

/**
 * @openapi
 * /api/lessons:
 *   get:
 *     summary: List published awareness lessons
 *     tags: [Lessons]
 */
lessonsRouter.get("/", optionalAuth, async (req, res, next) => {
  try {
    const threatType = req.query.threatType as string | undefined;
    const lessons = await prisma.lesson.findMany({
      where: {
        isPublished: true,
        deletedAt: null,
        ...(threatType ? { threatType: threatType as "PHISHING" | "DIGITAL_ARREST" | "MALICIOUS_APP" } : {}),
      },
      orderBy: [{ threatType: "asc" }, { order: "asc" }],
    });

    let progressMap: Record<string, { progressPct: number; completedAt: Date | null }> = {};
    if (req.user) {
      const progress = await prisma.lessonProgress.findMany({
        where: { userId: req.user.sub },
      });
      progressMap = Object.fromEntries(
        progress.map((p) => [p.lessonId, { progressPct: p.progressPct, completedAt: p.completedAt }])
      );
    }

    res.json({
      lessons: lessons.map((l) => ({
        ...l,
        userProgress: progressMap[l.id] ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

lessonsRouter.get("/:slug", optionalAuth, async (req, res, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { slug: String(req.params.slug), isPublished: true, deletedAt: null },
    });
    if (!lesson) {
      throw new AppError(404, "Lesson not found", "NOT_FOUND");
    }

    let userProgress = null;
    if (req.user) {
      userProgress = await prisma.lessonProgress.findUnique({
        where: {
          userId_lessonId: { userId: req.user.sub, lessonId: lesson.id },
        },
      });
    }

    res.json({ lesson: { ...lesson, userProgress } });
  } catch (err) {
    next(err);
  }
});

lessonsRouter.post(
  "/:id/progress",
  authenticate,
  validateBody(lessonProgressSchema),
  async (req, res, next) => {
    try {
      const lesson = await prisma.lesson.findFirst({
        where: { id: String(req.params.id), deletedAt: null },
      });
      if (!lesson) {
        throw new AppError(404, "Lesson not found", "NOT_FOUND");
      }

      const completed = req.body.completed || req.body.progressPct === 100;
      const progress = await prisma.lessonProgress.upsert({
        where: {
          userId_lessonId: { userId: req.user!.sub, lessonId: lesson.id },
        },
        update: {
          progressPct: completed ? 100 : req.body.progressPct,
          completedAt: completed ? new Date() : undefined,
        },
        create: {
          userId: req.user!.sub,
          lessonId: lesson.id,
          progressPct: completed ? 100 : req.body.progressPct,
          completedAt: completed ? new Date() : null,
        },
      });

      res.json({ progress });
    } catch (err) {
      next(err);
    }
  }
);
