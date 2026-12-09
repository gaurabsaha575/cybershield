import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { fetchRadarSource } from "../radar/fetcher.js";
import { searchProvider } from "../radar/searchProvider.js";
import { assertSafePublicUrl } from "../radar/ssrfGuard.js";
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
    const [activeSourcesCount, totalItemsCount] = await Promise.all([
      prisma.radarSource.count({ where: { isActive: true, deletedAt: null } }),
      prisma.radarItem.count(),
    ]);
    res.json({
      searchConfigured: searchProvider.isConfigured(),
      searchProvider: env.SEARCH_PROVIDER,
      autoPublishEnabled: env.RADAR_AUTO_PUBLISH,
      activeSourcesCount,
      totalItemsCount,
    });
  } catch (err) {
    next(err);
  }
});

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
