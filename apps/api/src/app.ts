import cookieParser from "cookie-parser";
import express from "express";
import { pinoHttp } from "pino-http";
import type { IncomingMessage } from "node:http";
import swaggerUi from "swagger-ui-express";
import { logger } from "./config/logger.js";
import { swaggerSpec } from "./config/swagger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import {
  corsMiddleware,
  csrfProtection,
  generalLimiter,
  helmetMiddleware,
} from "./middleware/security.js";
import { adminRouter } from "./routes/admin.js";
import { adminRadarRouter } from "./routes/adminRadar.js";
import { aiRouter } from "./routes/ai.js";
import { authRouter } from "./routes/auth.js";
import { campusRouter } from "./routes/campus.js";
import { checkersRouter } from "./routes/checkers.js";
import { coachRouter } from "./routes/coach.js";
import { complaintAssistantRouter } from "./routes/complaintAssistant.js";
import { contactRouter } from "./routes/contact.js";
import { healthRouter } from "./routes/health.js";
import { hygieneRouter } from "./routes/hygiene.js";
import { lessonsRouter } from "./routes/lessons.js";
import { quizzesRouter } from "./routes/quizzes.js";
import { internalRadarRouter, radarRouter } from "./routes/radar.js";
import { reportsRouter } from "./routes/reports.js";
import { scenariosRouter } from "./routes/scenarios.js";
import { trainerRouter } from "./routes/trainer.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(generalLimiter);
  app.use(cookieParser());
  app.use(express.json({ limit: "256kb" }));
  app.use(
    pinoHttp({
      logger,
      autoLogging: {
        ignore: (req: IncomingMessage) => req.url === "/api/health",
      },
    })
  );
  app.use("/api/internal/radar", internalRadarRouter);
  app.use(csrfProtection);

  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use("/api/health", healthRouter);
  app.use("/api/ai", aiRouter);
  app.use("/api/coach", coachRouter);
  app.use("/api/complaint-assistant", complaintAssistantRouter);
  app.use("/api/trainer", trainerRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/lessons", lessonsRouter);
  app.use("/api/hygiene", hygieneRouter);
  app.use("/api/campaigns", campusRouter);
  app.use("/api/quizzes", quizzesRouter);
  app.use("/api/radar", radarRouter);
  app.use("/api/scenarios", scenariosRouter);
  app.use("/api/reports", reportsRouter);
  app.use("/api/check", checkersRouter);
  app.use("/api/contact", contactRouter);
  app.use("/api/admin/radar", adminRadarRouter);
  app.use("/api/admin", adminRouter);

  app.use((_req, res) => {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Endpoint not found" },
    });
  });

  app.use(errorHandler);
  return app;
}
