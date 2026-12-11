import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { RADAR_STALE_INTERVAL_MS, triggerStaleRadarScanIfNeeded } from "./radar/pipeline.js";

const app = createApp();
const server = app.listen(env.PORT, () => {
  logger.info(`CyberShield API listening on http://localhost:${env.PORT}`);
});

let radarTimer: NodeJS.Timeout | null = null;
if (env.NODE_ENV === "production" || env.RADAR_LOCAL_CRON) {
  const checkAndScan = async () => {
    try {
      const last = await prisma.radarRunLog.findFirst({
        orderBy: { startedAt: "desc" },
        select: { finishedAt: true, startedAt: true },
      });
      triggerStaleRadarScanIfNeeded(last?.finishedAt ?? last?.startedAt ?? null);
    } catch (err) {
      logger.warn({ err }, "Periodic radar staleness check failed");
    }
  };
  radarTimer = setInterval(() => void checkAndScan(), RADAR_STALE_INTERVAL_MS);
}

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down API server gracefully");
  if (radarTimer) clearInterval(radarTimer);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
