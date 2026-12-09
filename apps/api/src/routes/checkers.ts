import { Router } from "express";
import type { CheckerType } from "@prisma/client";
import {
  appSafetyCheckSchema,
  digitalArrestCheckSchema,
  linkCheckSchema,
  messageCheckSchema,
} from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { evaluateAppSafety } from "../engine/appSafetyChecker.js";
import { evaluateDigitalArrest } from "../engine/digitalArrestChecker.js";
import { evaluateLink, type PatternWeightMap } from "../engine/linkChecker.js";
import { evaluateMessage } from "../engine/messageChecker.js";
import { getThreatFeedSets } from "../engine/threatFeeds.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { checkerLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";
import { sha256 } from "../utils/crypto.js";

export const checkersRouter = Router();

checkersRouter.get("/apk-rules", async (_req, res, next) => {
  try {
    const patterns = await prisma.threatPattern.findMany({
      where: { checkerType: "APK_STATIC", isActive: true },
      orderBy: [{ ruleKey: "asc" }, { version: "desc" }],
    });
    res.json({
      rules: patterns,
      hashLookupEnabled: Boolean(process.env.APK_HASH_LOOKUP === "true"),
    });
  } catch (err) {
    next(err);
  }
});

const CACHE_TTL_MS = 60_000;
let brandsCache: { data: Array<{ brandName: string; officialDomains: string[] }>; expiresAt: number } | null = null;
const patternCache = new Map<CheckerType, { data: PatternWeightMap; expiresAt: number }>();

async function loadBrandsCached() {
  const now = Date.now();
  if (brandsCache && brandsCache.expiresAt > now) {
    return brandsCache.data;
  }
  const data = await prisma.brandEntry.findMany({
    where: { isActive: true },
    select: { brandName: true, officialDomains: true },
  });
  brandsCache = { data, expiresAt: now + CACHE_TTL_MS };
  return data;
}

async function loadPatternOverrides(checkerType: CheckerType): Promise<PatternWeightMap> {
  const now = Date.now();
  const cached = patternCache.get(checkerType);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const rows = await prisma.threatPattern.findMany({
    where: { checkerType },
    orderBy: { version: "desc" },
  });

  const map: PatternWeightMap = {};
  for (const row of rows) {
    if (map[row.ruleKey]) continue; // keep latest version
    const exp = row.explanation as { en?: string } | null;
    const rec = row.recommendation as { en?: string } | null;
    map[row.ruleKey] = {
      weight: row.severityWeight,
      explanation: exp?.en,
      recommendation: rec?.en,
      isActive: row.isActive,
    };
  }
  patternCache.set(checkerType, { data: map, expiresAt: now + CACHE_TTL_MS });
  return map;
}

checkersRouter.post(
  "/link",
  checkerLimiter,
  optionalAuth,
  validateBody(linkCheckSchema),
  async (req, res, next) => {
    try {
      const { url, savePreview } = req.body;
      const [brands, overrides, feedSets] = await Promise.all([
        loadBrandsCached(),
        loadPatternOverrides("LINK"),
        getThreatFeedSets(),
      ]);

      const result = evaluateLink(url, brands, overrides, feedSets);
      void prisma.checkLog
        .create({
          data: {
            userId: req.user?.sub ?? null,
            checkerType: "LINK",
            inputHash: sha256(url),
            redactedPreview: savePreview ? url.slice(0, 120) : null,
            riskLevel: result.riskLevel,
            score: result.score,
            triggeredRulesJson: result.triggeredRules,
          },
        })
        .catch(() => {});

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

checkersRouter.post(
  "/message",
  checkerLimiter,
  optionalAuth,
  validateBody(messageCheckSchema),
  async (req, res, next) => {
    try {
      const { text, savePreview } = req.body;
      const overrides = await loadPatternOverrides("MESSAGE");
      const result = evaluateMessage(text, overrides);

      void prisma.checkLog
        .create({
          data: {
            userId: req.user?.sub ?? null,
            checkerType: "MESSAGE",
            inputHash: sha256(text),
            redactedPreview: savePreview ? `${text.slice(0, 80)}...` : null,
            riskLevel: result.riskLevel,
            score: result.score,
            triggeredRulesJson: result.triggeredRules,
          },
        })
        .catch(() => {});

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

checkersRouter.post(
  "/digital-arrest",
  checkerLimiter,
  optionalAuth,
  validateBody(digitalArrestCheckSchema),
  async (req, res, next) => {
    try {
      const overrides = await loadPatternOverrides("DIGITAL_ARREST");
      const result = evaluateDigitalArrest(req.body, overrides);

      void prisma.checkLog
        .create({
          data: {
            userId: req.user?.sub ?? null,
            checkerType: "DIGITAL_ARREST",
            inputHash: sha256(JSON.stringify(req.body)),
            redactedPreview: null,
            riskLevel: result.riskLevel,
            score: result.score,
            triggeredRulesJson: result.triggeredRules,
          },
        })
        .catch(() => {});

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

checkersRouter.post(
  "/app",
  checkerLimiter,
  optionalAuth,
  validateBody(appSafetyCheckSchema),
  async (req, res, next) => {
    try {
      const overrides = await loadPatternOverrides("APP");
      const result = evaluateAppSafety(req.body, overrides);

      void prisma.checkLog
        .create({
          data: {
            userId: req.user?.sub ?? null,
            checkerType: "APP",
            inputHash: sha256(JSON.stringify(req.body)),
            redactedPreview: req.body.savePreview && req.body.appName ? req.body.appName.slice(0, 60) : null,
            riskLevel: result.riskLevel,
            score: result.score,
            triggeredRulesJson: result.triggeredRules,
          },
        })
        .catch(() => {});

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

checkersRouter.get("/history", authenticate, async (req, res, next) => {
  try {
    const logs = await prisma.checkLog.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json({ history: logs });
  } catch (err) {
    next(err);
  }
});

checkersRouter.delete("/history/:id", authenticate, async (req, res, next) => {
  try {
    await prisma.checkLog.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.sub },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

checkersRouter.delete("/history", authenticate, async (req, res, next) => {
  try {
    await prisma.checkLog.deleteMany({
      where: { userId: req.user!.sub },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
