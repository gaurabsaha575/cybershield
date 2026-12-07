import { z } from "zod";
import {
  CHECKER_TYPES,
  INCIDENT_TYPES,
  LOCALES,
  RISK_LEVELS,
  ROLES,
  THREAT_TYPES,
} from "./constants.js";

export const localizedTextSchema = z.object({
  en: z.string().min(1),
  hi: z.string().optional(),
  kn: z.string().optional(),
});

// ---------------- AUTH ----------------
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Must include an uppercase letter")
    .regex(/[a-z]/, "Must include a lowercase letter")
    .regex(/[0-9]/, "Must include a number"),
  language: z.enum(LOCALES).default("en"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: registerSchema.shape.password,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10, "Invalid verification token"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  language: z.enum(LOCALES).optional(),
  leaderboardOptIn: z.boolean().optional(),
});

// ---------------- CHECKERS ----------------
export const linkCheckSchema = z.object({
  url: z
    .string()
    .trim()
    .min(3, "Enter a URL to check")
    .max(2048, "URL is too long"),
  savePreview: z.boolean().optional().default(false),
});

export const messageCheckSchema = z.object({
  text: z
    .string()
    .trim()
    .min(5, "Enter at least 5 characters of the message")
    .max(5000, "Message is too long (max 5000 chars)"),
  channel: z.enum(["SMS", "WHATSAPP", "EMAIL", "OTHER"]).optional().default("SMS"),
  savePreview: z.boolean().optional().default(false),
});

export const digitalArrestCheckSchema = z.object({
  claimedAgency: z.boolean(),
  videoCallUsed: z.boolean(),
  demandedMoneyOrTransfer: z.boolean(),
  toldToKeepSecret: z.boolean(),
  threatenedImmediateArrest: z.boolean(),
  askedForPersonalDocsOrBank: z.boolean().optional().default(false),
  savePreview: z.boolean().optional().default(false),
});

export const appPermissionEnum = z.enum([
  "READ_SMS",
  "RECEIVE_SMS",
  "BIND_ACCESSIBILITY_SERVICE",
  "SYSTEM_ALERT_WINDOW",
  "BIND_DEVICE_ADMIN",
  "READ_CONTACTS",
  "READ_CALL_LOG",
  "REQUEST_INSTALL_PACKAGES",
  "ACCESS_FINE_LOCATION",
  "CAMERA",
]);

export const appSafetyCheckSchema = z.object({
  appName: z.string().trim().max(100).optional(),
  installSource: z.enum([
    "GOOGLE_PLAY_OR_APP_STORE",
    "WHATSAPP_OR_TELEGRAM_APK",
    "SMS_LINK_APK",
    "BROWSER_DIRECT_APK",
    "UNKNOWN",
  ]),
  isUnknownApk: z.boolean(),
  permissions: z.array(appPermissionEnum).max(15),
  savePreview: z.boolean().optional().default(false),
});

// ---------------- LEARNING & QUIZZES ----------------
export const lessonProgressSchema = z.object({
  progressPct: z.number().int().min(0).max(100),
  completed: z.boolean().optional(),
});

export const quizSubmitSchema = z.object({
  threatType: z.enum(THREAT_TYPES),
  timeTakenSec: z.number().int().min(0).max(3600),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(-1).max(10),
      })
    )
    .min(1),
});

export const scenarioSubmitSchema = z.object({
  path: z
    .array(
      z.object({
        nodeId: z.string().min(1),
        choiceId: z.string().min(1),
      })
    )
    .min(1),
});

// ---------------- CONTACT ----------------
export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(2000),
});

// ---------------- ADMIN ----------------
export const adminLessonSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  threatType: z.enum(THREAT_TYPES),
  order: z.number().int().min(1).max(100).default(1),
  isPublished: z.boolean().default(true),
  title: localizedTextSchema,
  summary: localizedTextSchema,
  content: z.object({
    overview: localizedTextSchema,
    examples: z.array(localizedTextSchema).min(1),
    redFlags: z.array(localizedTextSchema).min(1),
    whatToDo: z.array(localizedTextSchema).min(1),
    whatNeverToDo: z.array(localizedTextSchema).min(1),
  }),
  sources: z
    .array(
      z.object({
        name: z.string().min(1),
        url: z.string().url(),
      })
    )
    .min(1),
});

export const adminThreatPatternSchema = z.object({
  checkerType: z.enum(CHECKER_TYPES),
  ruleKey: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[A-Z0-9_]+$/),
  isActive: z.boolean().default(true),
  severityWeight: z.number().int().min(1).max(100),
  patternConfig: z.record(z.unknown()),
  explanation: localizedTextSchema,
  recommendation: localizedTextSchema,
});

export const adminQuizQuestionSchema = z.object({
  threatType: z.enum(THREAT_TYPES),
  question: localizedTextSchema,
  options: z.array(localizedTextSchema).min(2).max(6),
  correctIndex: z.number().int().min(0).max(5),
  explanation: localizedTextSchema,
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
});

export const adminUpdateUserRoleSchema = z.object({
  role: z.enum(ROLES),
});

export const reportWizardQuerySchema = z.object({
  incidentType: z.enum(INCIDENT_TYPES),
});

export const riskLevelEnum = z.enum(RISK_LEVELS);
export type TriggeredRuleDTO = {
  ruleKey: string;
  title: string;
  weight: number;
  explanation: string;
};

export type UrlAnatomySegmentKey =
  | "protocol"
  | "subdomain"
  | "domain"
  | "tld"
  | "path"
  | "query";

export type UrlAnatomyDTO = {
  protocol: string;
  subdomain: string;
  registrableDomain: string;
  domainName: string;
  tld: string;
  path: string;
  query: string;
  suspiciousSegment: UrlAnatomySegmentKey | null;
  pointerReason: string | null;
};

export type MessageHighlightCategory =
  | "urgency"
  | "otp_request"
  | "fake_authority"
  | "threat"
  | "link";

export type MessageHighlightDTO = {
  start: number;
  end: number;
  text: string;
  category: MessageHighlightCategory;
  explanation: string;
};

export type CheckResultDTO = {
  checkId?: string;
  checkerType: (typeof CHECKER_TYPES)[number];
  riskLevel: (typeof RISK_LEVELS)[number];
  score: number;
  triggeredRules: TriggeredRuleDTO[];
  recommendedActions: string[];
  disclaimer: string;
  bannerWarning?: string;
  anatomy?: UrlAnatomyDTO;
  highlights?: MessageHighlightDTO[];
  relatedThreatType?: (typeof THREAT_TYPES)[number];
};
