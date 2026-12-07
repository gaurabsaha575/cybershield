import { Router } from "express";
import { scenarioSubmitSchema } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { evaluateScenarioPath, type ScenarioScript } from "../utils/scenarioEngine.js";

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

      const script = scenario.nodesJson as unknown as ScenarioScript;
      const evaluated = evaluateScenarioPath(script, req.body.path);

      const attempt = await prisma.scenarioAttempt.create({
        data: {
          userId: req.user!.sub,
          scenarioId: scenario.id,
          score: evaluated.score,
          maxScore: evaluated.maxScore,
          pathJson: evaluated.timeline,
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

      res.status(201).json({
        attempt,
        feedbackLog: evaluated.timeline,
        redFlagsCaught: evaluated.redFlagsCaught,
        redFlagsMissed: evaluated.redFlagsMissed,
      });
    } catch (err) {
      next(err);
    }
  }
);
