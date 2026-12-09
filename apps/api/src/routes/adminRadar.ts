import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { fetchRadarSource } from "../radar/fetcher.js";
import {
  getRadarShowSamples,
  isRadarScanRunning,
  runRadarPipeline,
  setRadarShowSamples,
} from "../radar/pipeline.js";
import { searchProvider } from "../radar/searchProvider.js";
import { assertSafePublicUrl } from "../radar/ssrfGuard.js";
import { aiLimiter } from "../middleware/security.js";
import { recordAuditLog } from "../utils/audit.js";

export const adminRadarRouter = Router();

adminRadarRouter.use(authenticate, requireRole("ADMIN", "SUPER_ADMIN"));

const sourceCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.enum(["RSS", "ATOM", "SEARCH_QUERY", "WEBPAGE_WATCH"]),
  url: z.string().trim().url(),
  trustTier: z.enum(["OFFICIAL", "REPUTABLE_MEDIA", "COMMUNITY"]),
  language: z.string().trim().min(2).max(10).default("en"),
  isActive: z.boolean().default(true),
});

const sourceUpdateSchema = sourceCreateSchema.partial();

const queryCreateSchema = z.object({
  query: z.string().trim().min(3).max(200),
  language: z.string().trim().min(2).max(10).default("en"),
  isActive: z.boolean().default(true),
});

adminRadarRouter.get("/status", async (_req, res, next) => {
  try {
    const [activeSourcesCount, totalItemsCount, pendingReviewCount, publishedAlertsCount, lastRun] =
      await Promise.all([
        prisma.radarSource.count({ where: { isActive: true, deletedAt: null } }),
        prisma.radarItem.count(),
        prisma.radarAlert.count({ where: { status: "PENDING_REVIEW", deletedAt: null } }),
        prisma.radarAlert.count({ where: { status: { in: ["PUBLISHED", "CORRECTED"] }, deletedAt: null } }),
        prisma.radarRunLog.findFirst({ orderBy: { startedAt: "desc" } }),
      ]);
    res.json({
      searchConfigured: searchProvider.isConfigured(),
      searchProvider: env.SEARCH_PROVIDER,
      autoPublishEnabled: env.RADAR_AUTO_PUBLISH,
      showSamples: getRadarShowSamples(),
      isScanRunning: isRadarScanRunning(),
      activeSourcesCount,
      totalItemsCount,
      pendingReviewCount,
      publishedAlertsCount,
      lastRun,
    });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.patch("/settings", validateBody(z.object({ showSamples: z.boolean() })), async (req, res, next) => {
  try {
    const { showSamples } = req.body as { showSamples: boolean };
    const previous = getRadarShowSamples();
    setRadarShowSamples(showSamples);
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "RADAR_SETTINGS_UPDATE",
      entityType: "RadarSettings",
      entityId: "RADAR_SHOW_SAMPLES",
      beforeJson: { showSamples: previous },
      afterJson: { showSamples },
      ipAddress: req.ip,
    });
    res.json({ showSamples });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.post("/scan", aiLimiter, async (req, res, next) => {
  if (isRadarScanRunning()) {
    next(new AppError(409, "A Fraud Radar scan is already running. Please wait for it to finish.", "SCAN_IN_PROGRESS"));
    return;
  }

  await recordAuditLog({
    actorId: req.user!.sub,
    action: "RADAR_MANUAL_SCAN",
    entityType: "RadarRunLog",
    entityId: "manual",
    ipAddress: req.ip,
  });

  if (req.query.stream === "0") {
    try {
      const steps: unknown[] = [];
      const summary = await runRadarPipeline({
        onStep: (ev) => steps.push(ev),
      });
      res.json({ ok: true, summary, steps });
    } catch (err) {
      if (err instanceof Error && err.message === "RADAR_SCAN_IN_PROGRESS") {
        next(new AppError(409, "A Fraud Radar scan is already running.", "SCAN_IN_PROGRESS"));
        return;
      }
      next(err);
    }
    return;
  }

  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no");

  try {
    await runRadarPipeline({
      onStep: (ev) => {
        if (!res.writableEnded) {
          res.write(`${JSON.stringify(ev)}\n`);
        }
      },
    });
  } catch (err) {
    if (!res.writableEnded) {
      res.write(
        `${JSON.stringify({
          step: "error",
          message: err instanceof Error ? err.message : "Scan failed",
          timestamp: new Date().toISOString(),
        })}\n`
      );
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

adminRadarRouter.get("/runs", async (_req, res, next) => {
  try {
    const runs = await prisma.radarRunLog.findMany({
      orderBy: { startedAt: "desc" },
      take: 20,
    });
    res.json({ runs });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.get("/alerts", async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const alerts = await prisma.radarAlert.findMany({
      where: {
        deletedAt: null,
        ...(status ? { status: status as never } : {}),
      },
      include: {
        sources: true,
      },
      orderBy: [{ createdAt: "desc" }],
      take: 50,
    });
    res.json({ alerts });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.post(
  "/alerts/:id/action",
  validateBody(z.object({ action: z.enum(["approve", "reject", "unpublish", "withdraw"]), note: z.string().max(300).optional() })),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const { action, note } = req.body as { action: "approve" | "reject" | "unpublish" | "withdraw"; note?: string };
      const alert = await prisma.radarAlert.findFirst({
        where: { id, deletedAt: null },
        include: { sources: true },
      });
      if (!alert) throw new AppError(404, "Alert not found", "NOT_FOUND");

      if (action === "approve" && !alert.isSample && alert.sources.length === 0) {
        throw new AppError(400, "Real alerts cannot be published without at least one cited source.", "SOURCES_REQUIRED");
      }

      const nextStatus =
        action === "approve"
          ? "PUBLISHED"
          : action === "reject"
            ? "REJECTED"
            : action === "withdraw"
              ? "WITHDRAWN"
              : "PENDING_REVIEW";

      const updated = await prisma.radarAlert.update({
        where: { id },
        data: {
          status: nextStatus,
          ...(action === "approve" && !alert.publishedAt ? { publishedAt: new Date() } : {}),
          ...(note ? { correctionNote: note } : {}),
        },
      });

      await recordAuditLog({
        actorId: req.user!.sub,
        action: `RADAR_ALERT_${action.toUpperCase()}`,
        entityType: "RadarAlert",
        entityId: id,
        beforeJson: { status: alert.status },
        afterJson: { status: nextStatus, note },
        ipAddress: req.ip,
      });

      res.json({ alert: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------- SOURCES CRUD ----------------
adminRadarRouter.get("/sources", async (_req, res, next) => {
  try {
    const sources = await prisma.radarSource.findMany({
      where: { deletedAt: null },
      orderBy: [{ trustTier: "asc" }, { name: "asc" }],
    });
    res.json({ sources });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.post("/sources", validateBody(sourceCreateSchema), async (req, res, next) => {
  try {
    await assertSafePublicUrl(req.body.url);
    const created = await prisma.radarSource.create({ data: req.body });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "RADAR_SOURCE_CREATE",
      entityType: "RadarSource",
      entityId: created.id,
      afterJson: created,
      ipAddress: req.ip,
    });
    res.status(201).json({ source: created });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("SSRF_")) {
      next(new AppError(400, `Blocked unsafe URL (${err.message})`, "SSRF_BLOCKED"));
      return;
    }
    next(err);
  }
});

adminRadarRouter.patch("/sources/:id", validateBody(sourceUpdateSchema), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (req.body.url) {
      await assertSafePublicUrl(req.body.url);
    }
    const existing = await prisma.radarSource.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError(404, "Source not found", "NOT_FOUND");

    const updated = await prisma.radarSource.update({
      where: { id },
      data: req.body,
    });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "RADAR_SOURCE_UPDATE",
      entityType: "RadarSource",
      entityId: id,
      beforeJson: existing,
      afterJson: updated,
      ipAddress: req.ip,
    });
    res.json({ source: updated });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.delete("/sources/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await prisma.radarSource.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "RADAR_SOURCE_DELETE",
      entityType: "RadarSource",
      entityId: id,
      ipAddress: req.ip,
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.post("/sources/:id/test", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const source = await prisma.radarSource.findFirst({ where: { id, deletedAt: null } });
    if (!source) throw new AppError(404, "Source not found", "NOT_FOUND");

    try {
      const fetched = await fetchRadarSource({
        url: source.url,
        type: source.type,
        etag: source.etag,
        lastModified: source.lastModified,
      });

      let newCount = 0;
      for (const item of fetched.items) {
        const exists = await prisma.radarItem.findFirst({
          where: {
            OR: [{ canonicalUrl: item.canonicalUrl }, { contentHash: item.contentHash }],
          },
        });
        if (!exists) {
          await prisma.radarItem.create({
            data: {
              sourceId: source.id,
              canonicalUrl: item.canonicalUrl,
              originalUrl: item.originalUrl,
              title: item.title,
              snippet: item.snippet,
              publishedAt: item.publishedAt,
              contentHash: item.contentHash,
            },
          });
          newCount += 1;
        }
      }

      await prisma.radarSource.update({
        where: { id: source.id },
        data: {
          lastFetchedAt: new Date(),
          failureCount: 0,
          ...(fetched.etag ? { etag: fetched.etag } : {}),
          ...(fetched.lastModified ? { lastModified: fetched.lastModified } : {}),
        },
      });

      res.json({
        ok: true,
        notModified: fetched.notModified,
        fetchedCount: fetched.items.length,
        newSavedCount: newCount,
        sampleTitles: fetched.items.slice(0, 3).map((i) => i.title),
      });
    } catch (fetchErr) {
      await prisma.radarSource.update({
        where: { id: source.id },
        data: { failureCount: { increment: 1 } },
      });
      throw new AppError(
        502,
        fetchErr instanceof Error ? fetchErr.message : "Failed to fetch source",
        "SOURCE_FETCH_FAILED"
      );
    }
  } catch (err) {
    next(err);
  }
});

// ---------------- QUERIES CRUD ----------------
adminRadarRouter.get("/queries", async (_req, res, next) => {
  try {
    const queries = await prisma.radarQuery.findMany({ orderBy: { createdAt: "desc" } });
    res.json({ queries });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.post("/queries", validateBody(queryCreateSchema), async (req, res, next) => {
  try {
    const created = await prisma.radarQuery.create({ data: req.body });
    await recordAuditLog({
      actorId: req.user!.sub,
      action: "RADAR_QUERY_CREATE",
      entityType: "RadarQuery",
      entityId: created.id,
      afterJson: created,
      ipAddress: req.ip,
    });
    res.status(201).json({ query: created });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.patch("/queries/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.radarQuery.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, "Query not found", "NOT_FOUND");
    const updated = await prisma.radarQuery.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });
    res.json({ query: updated });
  } catch (err) {
    next(err);
  }
});

adminRadarRouter.delete("/queries/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await prisma.radarQuery.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
