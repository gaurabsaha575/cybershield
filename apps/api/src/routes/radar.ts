import { Router } from "express";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import {
  getRadarShowSamples,
  isRadarScanRunning,
  runRadarPipeline,
  triggerStaleRadarScanIfNeeded,
  verifyRadarCronSecret,
} from "../radar/pipeline.js";

export const radarRouter = Router();
export const internalRadarRouter = Router();

internalRadarRouter.post("/run", async (req, res, next) => {
  try {
    if (!verifyRadarCronSecret(req.header("x-radar-cron-secret"), env.RADAR_CRON_SECRET)) {
      res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Invalid or missing cron secret" } });
      return;
    }
    if (isRadarScanRunning()) {
      res.status(409).json({ error: { code: "SCAN_IN_PROGRESS", message: "Scan already running" } });
      return;
    }
    const summary = await runRadarPipeline();
    res.json({ ok: true, summary });
  } catch (err) {
    next(err);
  }
});

radarRouter.get("/alerts", async (req, res, next) => {
  try {
    const limit = Math.min(30, Math.max(1, Number(req.query.limit || 20)));
    const category = typeof req.query.category === "string" && req.query.category !== "ALL" ? req.query.category : undefined;
    const severity = typeof req.query.severity === "string" && req.query.severity !== "ALL" ? req.query.severity : undefined;
    const excludeSamples = req.query.excludeSamples === "true" || !getRadarShowSamples();

    const [alerts, lastRun] = await Promise.all([
      prisma.radarAlert.findMany({
        where: {
          status: { in: ["PUBLISHED", "CORRECTED"] },
          deletedAt: null,
          ...(excludeSamples ? { isSample: false } : {}),
          ...(category ? { category: category as never } : {}),
          ...(severity ? { severity: severity as never } : {}),
        },
        include: {
          sources: {
            select: { sourceName: true, sourceDomain: true, sourceUrl: true, trustTier: true, publishedAt: true },
          },
        },
        orderBy: [{ isPinned: "desc" }, { isSample: "asc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
        take: limit,
      }),
      prisma.radarRunLog.findFirst({
        orderBy: { startedAt: "desc" },
        select: { finishedAt: true, startedAt: true, status: true },
      }),
    ]);

    const lastScanAt = lastRun?.finishedAt ?? lastRun?.startedAt ?? null;
    const triggeredBg = env.NODE_ENV !== "test" ? triggerStaleRadarScanIfNeeded(lastScanAt) : false;

    res.json({
      alerts,
      showSamples: getRadarShowSamples(),
      lastScanAt,
      isScanning: isRadarScanRunning() || triggeredBg,
    });
  } catch (err) {
    next(err);
  }
});

radarRouter.get("/alerts/:slug", async (req, res, next) => {
  try {
    const slug = String(req.params.slug);
    const alert = await prisma.radarAlert.findFirst({
      where: {
        slug,
        status: { in: ["PUBLISHED", "CORRECTED"] },
        deletedAt: null,
      },
      include: {
        sources: {
          select: { id: true, sourceName: true, sourceDomain: true, sourceUrl: true, trustTier: true, publishedAt: true },
        },
        versions: {
          orderBy: { version: "desc" },
          take: 5,
        },
      },
    });

    if (!alert || (alert.isSample && !getRadarShowSamples())) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Alert not found" } });
      return;
    }

    res.json({ alert });
  } catch (err) {
    next(err);
  }
});

// Public JSON feed — ALWAYS excludes isSample alerts
radarRouter.get("/feed.json", async (_req, res, next) => {
  try {
    const alerts = await prisma.radarAlert.findMany({
      where: {
        status: { in: ["PUBLISHED", "CORRECTED"] },
        isSample: false,
        deletedAt: null,
      },
      include: {
        sources: { select: { sourceName: true, sourceUrl: true, trustTier: true } },
      },
      orderBy: [{ publishedAt: "desc" }],
      take: 30,
    });

    res.json({
      version: "https://jsonfeed.org/version/1.1",
      title: `${env.APP_NAME} Fraud Radar`,
      home_page_url: `${env.NEXT_PUBLIC_APP_URL}/radar`,
      feed_url: `${env.NEXT_PUBLIC_APP_URL}/api/radar/feed.json`,
      description:
        "Verified Indian consumer cyber-fraud alerts compiled from cited official and reputable sources. Educational awareness only.",
      items: alerts.map((a) => ({
        id: a.id,
        url: `${env.NEXT_PUBLIC_APP_URL}/radar/${a.slug}`,
        title: a.title,
        content_text: a.summary,
        date_published: (a.publishedAt ?? a.createdAt).toISOString(),
        tags: [a.category, a.severity, a.verificationLevel],
        _sources: a.sources,
      })),
    });
  } catch (err) {
    next(err);
  }
});
