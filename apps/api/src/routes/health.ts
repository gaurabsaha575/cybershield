import { Router } from "express";
import { APP_CONFIG } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";

export const healthRouter = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service and database are healthy
 */
healthRouter.get("/", async (_req, res) => {
  let dbHealthy = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch {
    dbHealthy = false;
  }

  res.status(dbHealthy ? 200 : 503).json({
    status: dbHealthy ? "ok" : "degraded",
    appName: APP_CONFIG.name,
    database: dbHealthy ? "connected" : "disconnected",
    uptimeSec: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
