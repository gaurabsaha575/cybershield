import {
  INDICATIVE_CHECK_DISCLAIMER,
  type CheckResultDTO,
  type TriggeredRuleDTO,
} from "@cybershield/shared";
import type { PatternWeightMap } from "./linkChecker.js";
import { scoreToRiskLevel } from "./utils.js";

export interface AppSafetyInput {
  appName?: string;
  installSource:
    | "GOOGLE_PLAY_OR_APP_STORE"
    | "WHATSAPP_OR_TELEGRAM_APK"
    | "SMS_LINK_APK"
    | "BROWSER_DIRECT_APK"
    | "UNKNOWN";
  isUnknownApk: boolean;
  permissions: string[];
}

const PERMISSION_META: Record<
  string,
  { ruleKey: string; title: string; weight: number; explanation: string }
> = {
  BIND_ACCESSIBILITY_SERVICE: {
    ruleKey: "APP_PERM_ACCESSIBILITY",
    title: "Accessibility Service (Full screen & auto-click)",
    weight: 35,
    explanation: "Allows the app to read everything on your screen and tap buttons without your consent.",
  },
  BIND_DEVICE_ADMIN: {
    ruleKey: "APP_PERM_DEVICE_ADMIN",
    title: "Device Administrator",
    weight: 30,
    explanation: "Makes the app very hard to uninstall and can lock or wipe your device.",
  },
  READ_SMS: {
    ruleKey: "APP_PERM_READ_SMS",
    title: "Read SMS",
    weight: 25,
    explanation: "Allows reading bank OTPs and transaction alerts silently.",
  },
  RECEIVE_SMS: {
    ruleKey: "APP_PERM_RECEIVE_SMS",
    title: "Intercept Incoming SMS",
    weight: 20,
    explanation: "Allows intercepting incoming OTPs in real time.",
  },
  SYSTEM_ALERT_WINDOW: {
    ruleKey: "APP_PERM_OVERLAY",
    title: "Display Over Other Apps (Screen Overlay)",
    weight: 20,
    explanation: "Can draw fake login screens over your real banking or UPI apps.",
  },
  REQUEST_INSTALL_PACKAGES: {
    ruleKey: "APP_PERM_INSTALL_PKGS",
    title: "Install Other Apps",
    weight: 20,
    explanation: "Allows silently downloading additional malicious APKs.",
  },
  READ_CONTACTS: {
    ruleKey: "APP_PERM_CONTACTS",
    title: "Read Contacts",
    weight: 10,
    explanation: "Used by predatory loan apps to harass your contacts.",
  },
  READ_CALL_LOG: {
    ruleKey: "APP_PERM_CALL_LOG",
    title: "Read Call Logs",
    weight: 10,
    explanation: "Exposes your call history to external servers.",
  },
  ACCESS_FINE_LOCATION: {
    ruleKey: "APP_PERM_LOCATION",
    title: "Precise Location",
    weight: 5,
    explanation: "Tracks your exact GPS location; unnecessary for simple utilities.",
  },
  CAMERA: {
    ruleKey: "APP_PERM_CAMERA",
    title: "Camera Access",
    weight: 5,
    explanation: "Can capture photos or video if abused in the background.",
  },
};

export function evaluateAppSafety(
  input: AppSafetyInput,
  overrides: PatternWeightMap = {}
): CheckResultDTO {
  const triggered: TriggeredRuleDTO[] = [];
  const actions = new Set<string>();

  if (input.installSource !== "GOOGLE_PLAY_OR_APP_STORE") {
    const ov = overrides["APP_UNTRUSTED_SOURCE"];
    if (!ov || ov.isActive !== false) {
      triggered.push({
        ruleKey: "APP_UNTRUSTED_SOURCE",
        title: `Untrusted install source (${input.installSource.replace(/_/g, " ")})`,
        weight: ov?.weight ?? 35,
        explanation:
          ov?.explanation ||
          "Apps installed outside Google Play Store or Apple App Store bypass automated malware screening.",
      });
      actions.add("Uninstall apps received via WhatsApp, Telegram, SMS, or direct browser APK downloads.");
    }
  }

  if (input.isUnknownApk) {
    const ov = overrides["APP_UNKNOWN_APK"];
    if (!ov || ov.isActive !== false) {
      triggered.push({
        ruleKey: "APP_UNKNOWN_APK",
        title: "Unknown / unverified APK file",
        weight: ov?.weight ?? 25,
        explanation:
          ov?.explanation ||
          "Unverified APKs (such as fake e-Challan, wedding invite, or KYC APKs) are a primary vector for banking trojans.",
      });
      actions.add("Enable Airplane Mode if you already installed an unknown APK, then uninstall it.");
    }
  }

  for (const perm of input.permissions) {
    const meta = PERMISSION_META[perm];
    if (!meta) continue;
    const ov = overrides[meta.ruleKey];
    if (ov && ov.isActive === false) continue;

    triggered.push({
      ruleKey: meta.ruleKey,
      title: meta.title,
      weight: ov?.weight ?? meta.weight,
      explanation: ov?.explanation || meta.explanation,
    });
  }

  if (triggered.some((t) => t.ruleKey.startsWith("APP_PERM_"))) {
    actions.add("Revoke unnecessary SMS, Accessibility, and Device Admin permissions in Android Settings.");
  }

  const score = Math.min(
    100,
    triggered.reduce((sum, r) => sum + r.weight, 0)
  );

  if (actions.size === 0) {
    actions.add("Keep Google Play Protect enabled and review app permissions periodically.");
  }

  return {
    checkerType: "APP",
    riskLevel: scoreToRiskLevel(score),
    score,
    triggeredRules: triggered,
    recommendedActions: Array.from(actions),
    disclaimer: INDICATIVE_CHECK_DISCLAIMER,
    relatedThreatType: "MALICIOUS_APP",
  };
}
