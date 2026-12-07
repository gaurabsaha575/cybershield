import { Router } from "express";
import { LOCALES } from "@cybershield/shared";
import { z } from "zod";
import { AI_LABEL } from "../ai/provider.js";
import {
  generateTrainerDebrief,
  isStopOrHangup,
  runTrainerTurn,
} from "../ai/trainerSafety.js";
import { prisma } from "../config/prisma.js";
import { optionalAuth } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { aiLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";

export const trainerRouter = Router();

const turnSchema = z.object({
  characterSlug: z.string().min(1),
  turnNumber: z.number().int().min(1).max(12),
  userMessage: z.string().trim().min(1).max(1000),
  locale: z.enum(LOCALES).optional().default("en"),
});

const debriefSchema = z.object({
  characterSlug: z.string().min(1),
  sharedSensitiveData: z.boolean().default(false),
  transcript: z
    .array(
      z.object({
        role: z.enum(["user", "scammer"]),
        text: z.string(),
        turn: z.number().int().min(1),
      })
    )
    .min(1)
    .max(30),
});

trainerRouter.get("/characters", async (_req, res, next) => {
  try {
    const characters = await prisma.trainerCharacter.findMany({
      where: { isActive: true },
      orderBy: { slug: "asc" },
    });
    res.json({ characters });
  } catch (err) {
    next(err);
  }
});

trainerRouter.post("/turn", aiLimiter, validateBody(turnSchema), async (req, res, next) => {
  try {
    const { characterSlug, turnNumber, userMessage, locale } = req.body as z.infer<
      typeof turnSchema
    >;
    const character = await prisma.trainerCharacter.findUnique({
      where: { slug: characterSlug },
    });
    if (!character) {
      throw new AppError(404, "Trainer character not found", "NOT_FOUND");
    }

    const title = (character.title as { en?: string })?.en || character.slug;
    const tactics = Array.isArray(character.tacticsJson)
      ? (character.tacticsJson as string[])
      : [];

    const result = await runTrainerTurn({
      characterTitle: title,
      tactics,
      turnNumber,
      userMessage,
      locale,
    });

    res.json({ ...result, label: AI_LABEL });
  } catch (err) {
    next(err);
  }
});

trainerRouter.post(
  "/debrief",
  aiLimiter,
  optionalAuth,
  validateBody(debriefSchema),
  async (req, res, next) => {
    try {
      const { characterSlug, sharedSensitiveData, transcript } = req.body as z.infer<
        typeof debriefSchema
      >;
      const character = await prisma.trainerCharacter.findUnique({
        where: { slug: characterSlug },
      });
      if (!character) {
        throw new AppError(404, "Trainer character not found", "NOT_FOUND");
      }

      const title = (character.title as { en?: string })?.en || character.slug;
      const tactics = Array.isArray(character.tacticsJson)
        ? (character.tacticsJson as string[])
        : [];
      const endedByUserResistance = transcript.some(
        (m) => m.role === "user" && isStopOrHangup(m.text)
      );

      const { debrief, fallbackUsed } = await generateTrainerDebrief({
        characterTitle: title,
        tactics,
        transcript,
        sharedSensitiveData,
        endedByUserResistance,
      });

      if (req.user) {
        await prisma.trainerAttempt.create({
          data: {
            userId: req.user.sub,
            characterId: character.id,
            score: debrief.score,
            outcome: debrief.outcome,
            debriefJson: debrief,
            sharedSensitiveData,
          },
        });
      }

      res.json({ debrief, fallbackUsed, label: AI_LABEL });
    } catch (err) {
      next(err);
    }
  }
);
