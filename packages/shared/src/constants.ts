export const DEFAULT_APP_NAME = "CyberShield India";

export function getAppName(): string {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  if (proc?.env) {
    return (
      proc.env.NEXT_PUBLIC_APP_NAME ||
      proc.env.APP_NAME ||
      DEFAULT_APP_NAME
    );
  }
  return DEFAULT_APP_NAME;
}

export const APP_CONFIG = {
  get name() {
    return getAppName();
  },
  tagline: "Recognise Online Fraud Before It Strikes",
  sdgGoal: "SDG 16: Peace, Justice and Strong Institutions",
  helplineNumber: "1930",
  cybercrimePortal: "https://cybercrime.gov.in",
  certInPortal: "https://www.cert-in.org.in",
  i4cName: "Indian Cyber Crime Coordination Centre (I4C)",
} as const;

export const AWARENESS_DISCLAIMER =
  "Awareness & Education Tool Only: This platform does not investigate cybercrimes, access law-enforcement systems, or recover lost money. For active incidents or financial fraud in India, call 1930 immediately or report at cybercrime.gov.in.";

export const INDICATIVE_CHECK_DISCLAIMER =
  "Indicative result only. Rule-based checks highlight common fraud signals and cannot guarantee that any link, message, call, or app is 100% safe.";

export const DIGITAL_ARREST_WARNING =
  "No genuine agency (Police, CBI, ED, RBI, TRAI, or Customs) arrests anyone over a video call or demands money for verification.";

export const ROLES = ["USER", "ADMIN", "SUPER_ADMIN"] as const;
export type UserRole = (typeof ROLES)[number];

export const LOCALES = ["en", "hi", "kn"] as const;
export type SupportedLocale = (typeof LOCALES)[number];

export const THREAT_TYPES = [
  "PHISHING",
  "DIGITAL_ARREST",
  "MALICIOUS_APP",
] as const;
export type ThreatType = (typeof THREAT_TYPES)[number];

export const CHECKER_TYPES = [
  "LINK",
  "MESSAGE",
  "DIGITAL_ARREST",
  "APP",
  "APK_STATIC",
] as const;
export type CheckerType = (typeof CHECKER_TYPES)[number];

export const RISK_LEVELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const INCIDENT_TYPES = [
  "MONEY_LOST",
  "OTP_SHARED",
  "MALICIOUS_APP_INSTALLED",
  "PHISHING_LINK_CLICKED",
  "DIGITAL_ARREST_CALL",
] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];
