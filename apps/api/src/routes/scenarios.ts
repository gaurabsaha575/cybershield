import { Router } from "express";
import { scenarioSubmitSchema } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";

export const scenariosRouter = Router();

scenariosRouter.get("/", async (_req, res, next) => {
  try {
    const scenarios = await prisma.scenario.findMany({
      where: { deletedAt: null },
      orderBy: { threatType: "asc" },
    });
    res.json({ scenarios });
  } catch (err) {
    next(err);
  }
});

scenariosRouter.get("/:slug", async (req, res, next) => {
  try {
    const scenario = await prisma.scenario.findFirst({
      where: { slug: String(req.params.slug), deletedAt: null },
    });
    if (!scenario) {
      throw new AppError(404, "Scenario not found", "NOT_FOUND");
    }
    res.json({ scenario });
  } catch (err) {
    next(err);
  }
});

scenariosRouter.post(
  "/:id/submit",
  authenticate,
  validateBody(scenarioSubmitSchema),
  async (req, res, next) => {
    try {
      const scenario = await prisma.scenario.findFirst({
        where: { id: String(req.params.id), deletedAt: null },
      });
      if (!scenario) {
        throw new AppError(404, "Scenario not found", "NOT_FOUND");
      }

      const nodesData = scenario.nodesJson as {
        nodes: Record<
          string,
          { choices: Array<{ id: string; points: number; feedback: string }> }
        >;
      };

      let totalScore = 0;
      const feedbackLog: Array<{ nodeId: string; choiceId: string; points: number; feedback: string }> = [];

      for (const step of req.body.path as Array<{ nodeId: string; choiceId: string }>) {
        const node = nodesData.nodes[step.nodeId];
        const choice = node?.choices.find((c) => c.id === step.choiceId);
        if (choice) {
          totalScore += choice.points;
          feedbackLog.push({
            nodeId: step.nodeId,
            choiceId: step.choiceId,
            points: choice.points,
            feedback: choice.feedback,
          });
        }
      }

      const cappedScore = Math.min(100, totalScore);
      const attempt = await prisma.scenarioAttempt.create({
        data: {
          userId: req.user!.sub,
          scenarioId: scenario.id,
          score: cappedScore,
          maxScore: 100,
          pathJson: feedbackLog,
        },
      });

      const badge = await prisma.badge.findUnique({ where: { code: "SCENARIO_SURVIVOR" } });
      if (badge) {
        await prisma.userBadge.upsert({
          where: { userId_badgeId: { userId: req.user!.sub, badgeId: badge.id } },
          update: {},
          create: { userId: req.user!.sub, badgeId: badge.id },
        });
      }

      res.status(201).json({ attempt, feedbackLog });
    } catch (err) {
      next(err);
    }
  }
);
