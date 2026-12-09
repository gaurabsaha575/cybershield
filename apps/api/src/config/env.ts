import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_NAME: z.string().default("CyberShield India"),
  API_PUBLIC_URL: z.string().optional().default(""),
  DATABASE_URL: z
    .string()
    .default("postgresql://cybershield:cybershield_dev_password@localhost:5432/cybershield?schema=public"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  ALLOW_VERCEL_PREVIEWS: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  DEV_AUTO_VERIFY: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  LOG_LEVEL: z.string().default("info"),
  JWT_ACCESS_SECRET: z.string().min(16).default("dev-access-secret-change-in-production-32"),
  JWT_REFRESH_SECRET: z.string().min(16).default("dev-refresh-secret-change-in-production-32"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),

  // AI Infrastructure (server-side only)
  AI_ENABLED: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  AI_PROVIDER: z.enum(["gemini", "openai", "mock"]).default("gemini"),
  AI_MODEL: z.string().default("gemini-2.0-flash"),
  AI_API_KEY: z.string().optional().default(""),
  AI_DAILY_BUDGET: z.coerce.number().int().nonnegative().default(50000),

  // Fraud Radar & Search Discovery
  SEARCH_PROVIDER: z.enum(["none", "serper", "brave"]).default("none"),
  SEARCH_API_KEY: z.string().optional().default(""),
  RADAR_CRON_SECRET: z.string().optional().default(""),
  RADAR_AUTO_PUBLISH: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  RADAR_LOCAL_CRON: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  RADAR_MIN_CONFIDENCE: z.coerce.number().int().min(0).max(100).default(70),
  RADAR_SHOW_SAMPLES: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  APK_HASH_LOOKUP: z
    .string()
    .optional()
    .transform((v) => v === "true"),

  RESEND_API_KEY: z.string().optional().default(""),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default("noreply@cybershield.example.in"),
});

export function validateProductionSecrets(parsed: z.infer<typeof envSchema>): void {
  if (parsed.NODE_ENV !== "production") return;

  const placeholderMarkers = ["replace-with", "dev-", "change-this"];
  const badAccess = placeholderMarkers.some((m) => parsed.JWT_ACCESS_SECRET.includes(m));
  const badRefresh = placeholderMarkers.some((m) => parsed.JWT_REFRESH_SECRET.includes(m));

  if (badAccess || badRefresh || parsed.JWT_ACCESS_SECRET.length < 32 || parsed.JWT_REFRESH_SECRET.length < 32) {
    throw new Error(
      "FATAL: Placeholder or weak JWT secrets are not allowed in production. Set strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET (min 32 chars)."
    );
  }

  if (parsed.AI_ENABLED && parsed.AI_PROVIDER !== "mock") {
    const badAiKey = !parsed.AI_API_KEY || placeholderMarkers.some((m) => parsed.AI_API_KEY.includes(m));
    if (badAiKey) {
      throw new Error("FATAL: AI_ENABLED=true in production requires a valid AI_API_KEY.");
    }
  }
}

export const env = envSchema.parse(process.env);
validateProductionSecrets(env);

export const allowedOrigins = env.CORS_ORIGIN.split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);
