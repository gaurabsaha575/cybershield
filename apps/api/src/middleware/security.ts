import cors from "cors";
import type { NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { allowedOrigins, env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "./errorHandler.js";

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // needed for Swagger UI
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
});

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/+$/, "");
  if (allowedOrigins.includes(normalized)) return true;

  const appOrigin = env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  const apiOrigin = env.API_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if ((appOrigin && normalized === appOrigin) || (apiOrigin && normalized === apiOrigin)) {
    return true;
  }

  if (env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalized)) {
    return true;
  }

  if (env.ALLOW_VERCEL_PREVIEWS && /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(normalized)) {
    return true;
  }
  return false;
}

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }
    logger.warn({ rejectedOrigin: origin }, "CORS rejected origin");
    callback(new AppError(403, "Origin not allowed by CORS", "CORS_FORBIDDEN"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
});

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 1000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 500 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "AUTH_RATE_LIMITED",
      message: "Too many authentication attempts. Please wait 15 minutes.",
    },
  },
});

export const checkerLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 500 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "CHECKER_RATE_LIMITED",
      message: "Too many check requests. Please slow down.",
    },
  },
});

export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "AI_RATE_LIMITED",
      message: "AI request limit reached. Showing standard rule-based guidance instead.",
    },
  },
});

const CSRF_SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (CSRF_SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  // Only enforce double-submit CSRF when auth cookies are present on the request
  const hasSessionCookie = Boolean(req.cookies?.cs_access || req.cookies?.cs_refresh);
  if (!hasSessionCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.cs_csrf;
  const csrfHeader = req.get("x-csrf-token");

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    next(new AppError(403, "Invalid or missing CSRF token", "CSRF_INVALID"));
    return;
  }

  next();
}
