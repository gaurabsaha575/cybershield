import type { RiskLevel, SupportedLocale } from "@cybershield/shared";
import type {
  ApkEvidenceItem,
  ApkRuleOverride,
  ApkStaticReport,
  ArchiveSummary,
  AttackStoryStep,
  DexAnalysis,
  ParsedManifest,
  PermissionRiskRow,
  SigningInfo,
} from "./types";

export const STATIC_ANALYSIS_DISCLAIMER =
  "Static analysis only. It cannot observe runtime behaviour, and packed or encrypted code can hide behaviour. No findings does not mean safe.";

// Official Indian bank / UPI / Govt Android package allowlist — VERIFY BEFORE LAUNCH
const OFFICIAL_BRAND_PACKAGES: Array<{
  brand: string;
  keywords: string[];
  officialPackages: string[];
}> = [
  { brand: "SBI", keywords: ["sbi", "yono"], officialPackages: ["com.sbi.lotusintouch", "com.sbi.SBIFreedomPlus"] },
  { brand: "HDFC Bank", keywords: ["hdfc"], officialPackages: ["com.snapwork.hdfc"] },
  { brand: "ICICI Bank", keywords: ["icici", "imobile"], officialPackages: ["com.csam.icici.bank.imobile"] },
  { brand: "Axis Bank", keywords: ["axis"], officialPackages: ["com.axis.mobile"] },
  { brand: "Paytm", keywords: ["paytm"], officialPackages: ["net.one97.paytm"] },
  { brand: "PhonePe", keywords: ["phonepe"], officialPackages: ["com.phonepe.app"] },
  { brand: "Google Pay", keywords: ["gpay", "google pay"], officialPackages: ["com.google.android.apps.nbu.paisa.user"] },
  { brand: "BHIM", keywords: ["bhim"], officialPackages: ["in.org.npci.upiapp"] },
  { brand: "DigiLocker", keywords: ["digilocker"], officialPackages: ["com.digilocker.android"] },
  { brand: "Aadhaar / mAadhaar", keywords: ["aadhaar", "uidai"], officialPackages: ["in.gov.uidai.mAadhaarPlus"] },
  { brand: "Income Tax India", keywords: ["income tax", "incometax"], officialPackages: ["in.gov.incometax.efiling"] },
  { brand: "e-Challan / Parivahan", keywords: ["echallan", "e-challan", "parivahan"], officialPackages: ["com.nic.mparivahan"] },
];

const PERMISSION_CATALOG: Record<string, { risk: "HIGH" | "MEDIUM" | "LOW"; note: string }> = {
  "android.permission.BIND_ACCESSIBILITY_SERVICE": {
    risk: "HIGH",
    note: "Can read screen contents and perform automated taps across other apps.",
  },
  "android.permission.SYSTEM_ALERT_WINDOW": {
    risk: "HIGH",
    note: "Can draw overlays on top of banking/UPI apps to capture PINs.",
  },
  "android.permission.READ_SMS": {
    risk: "HIGH",
    note: "Can read incoming SMS messages including bank OTPs.",
  },
  "android.permission.RECEIVE_SMS": {
    risk: "HIGH",
    note: "Can intercept incoming SMS alerts immediately upon arrival.",
  },
  "android.permission.SEND_SMS": {
    risk: "HIGH",
    note: "Can send SMS messages silently without user interaction.",
  },
  "android.permission.BIND_DEVICE_ADMIN": {
    risk: "HIGH",
    note: "Device Administrator capability makes uninstallation difficult.",
  },
  "android.permission.REQUEST_INSTALL_PACKAGES": {
    risk: "HIGH",
    note: "Can prompt installation of additional unverified APK packages.",
  },
  "android.permission.READ_CONTACTS": {
    risk: "MEDIUM",
    note: "Can read saved phone numbers and contact names.",
  },
  "android.permission.READ_CALL_LOG": {
    risk: "MEDIUM",
    note: "Can inspect incoming/outgoing call history.",
  },
  "android.permission.RECEIVE_BOOT_COMPLETED": {
    risk: "MEDIUM",
    note: "Allows background startup automatically after phone reboot.",
  },
  "android.permission.FOREGROUND_SERVICE": {
    risk: "MEDIUM",
    note: "Allows continuous background execution.",
  },
  "android.permission.INTERNET": {
    risk: "LOW",
    note: "Standard network access; risky when combined with SMS/Contacts/Accessibility.",
  },
};

function getOverride(
  overrides: ApkRuleOverride[] | undefined,
  ruleKey: string,
  defaultWeight: number,
  defaultExp: string,
  locale: SupportedLocale
): { weight: number; explanation: string } {
  const found = overrides?.find((r) => r.ruleKey === ruleKey);
  if (!found) return { weight: defaultWeight, explanation: defaultExp };
  return {
    weight: found.severityWeight,
    explanation: found.explanation[locale] || found.explanation.en || defaultExp,
  };
}

export function scoreApkStatic(params: {
  archive: ArchiveSummary;
  manifest: ParsedManifest;
  signing: SigningInfo;
  dex: DexAnalysis;
  locale: SupportedLocale;
  ruleOverrides?: ApkRuleOverride[];
}): ApkStaticReport {
  const { archive, manifest, signing, dex, locale, ruleOverrides } = params;
  const perms = new Set(manifest.permissions);
  const evidence: ApkEvidenceItem[] = [];
  const capabilitiesPlain: string[] = [];
  const attackStory: AttackStoryStep[] = [];
  let score = 0;

  const hasSms =
    perms.has("android.permission.READ_SMS") ||
    perms.has("android.permission.RECEIVE_SMS") ||
    manifest.hasSmsReceiver ||
    dex.sensitiveApis.some((a) => a === "SmsManager" || a === "content://sms");
  const hasNetwork =
    perms.has("android.permission.INTERNET") ||
    dex.defangedUrls.length > 0 ||
    dex.telegramBotUrls.length > 0 ||
    dex.webhookEndpoints.length > 0;
  const hasBoot =
    perms.has("android.permission.RECEIVE_BOOT_COMPLETED") || manifest.hasBootReceiver;
  const hasAccessibility =
    manifest.hasAccessibilityService ||
    perms.has("android.permission.BIND_ACCESSIBILITY_SERVICE") ||
    dex.sensitiveApis.includes("AccessibilityService");
  const hasOverlay =
    perms.has("android.permission.SYSTEM_ALERT_WINDOW") ||
    dex.sensitiveApis.includes("TYPE_APPLICATION_OVERLAY");
  const hasDeviceAdmin =
    manifest.hasDeviceAdminReceiver ||
    perms.has("android.permission.BIND_DEVICE_ADMIN") ||
    dex.sensitiveApis.includes("DevicePolicyManager");

  // Combo 1: SMS + Network (+ Boot)
  if (hasSms && (hasNetwork || hasBoot)) {
    const r = getOverride(
      ruleOverrides,
      "APK_COMBO_OTP_EXFIL",
      45,
      "Combines SMS read/receive permissions with network or boot capabilities — could intercept and forward OTP messages.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Could intercept incoming SMS/OTP messages and forward them over the internet.");
    evidence.push({
      ruleKey: "APK_COMBO_OTP_EXFIL",
      title: "SMS Interception + Exfiltration Capability",
      severityWeight: r.weight,
      sourceLocation: manifest.hasSmsReceiver ? "AndroidManifest.xml (SMS_RECEIVED receiver)" : "AndroidManifest.xml + DEX",
      explanation: r.explanation,
    });
  }

  // Combo 2: Accessibility + Overlay
  if (hasAccessibility && hasOverlay) {
    const r = getOverride(
      ruleOverrides,
      "APK_COMBO_SCREEN_CONTROL",
      45,
      "Combines Accessibility Service with screen overlay capability — could read the screen or show fake login screens.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Could read text on your screen or display fake overlays above banking/UPI apps.");
    evidence.push({
      ruleKey: "APK_COMBO_SCREEN_CONTROL",
      title: "Accessibility Service + Screen Overlay",
      severityWeight: r.weight,
      sourceLocation: "AndroidManifest.xml (service / SYSTEM_ALERT_WINDOW)",
      explanation: r.explanation,
    });
  } else if (hasAccessibility) {
    score += 25;
    capabilitiesPlain.push("Requests Accessibility Service access, which can observe on-screen activity.");
    evidence.push({
      ruleKey: "APK_ACCESSIBILITY",
      title: "Accessibility Service Declared",
      severityWeight: 25,
      sourceLocation: "AndroidManifest.xml",
      explanation: "Declares Accessibility Service capability.",
    });
  }

  // Combo 3: Hidden Launcher + Boot + Foreground Service
  if (!manifest.hasLauncherActivity && (hasBoot || perms.has("android.permission.FOREGROUND_SERVICE"))) {
    const r = getOverride(
      ruleOverrides,
      "APK_COMBO_HIDDEN_PERSISTENCE",
      35,
      "Combines missing launcher activity with boot/background persistence — could run persistently without the user noticing.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Could hide from your app launcher and restart automatically after reboot.");
    evidence.push({
      ruleKey: "APK_COMBO_HIDDEN_PERSISTENCE",
      title: "Hidden Icon + Background Persistence",
      severityWeight: r.weight,
      sourceLocation: "AndroidManifest.xml (no MAIN/LAUNCHER activity)",
      explanation: r.explanation,
    });
  }

  // Combo 4: Contacts / Call Log + Network
  const hasPii =
    perms.has("android.permission.READ_CONTACTS") ||
    perms.has("android.permission.READ_CALL_LOG") ||
    dex.sensitiveApis.some((a) => a === "content://contacts" || a === "call_log");
  if (hasPii && hasNetwork) {
    const r = getOverride(
      ruleOverrides,
      "APK_COMBO_PII_HARVEST",
      30,
      "Combines Contacts or Call Log access with network capability — could collect personal data and send it out.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Could read your contacts or call history and transmit them externally.");
    evidence.push({
      ruleKey: "APK_COMBO_PII_HARVEST",
      title: "Contacts / Call Log + Network",
      severityWeight: r.weight,
      sourceLocation: "AndroidManifest.xml / DEX",
      explanation: r.explanation,
    });
  }

  // Combo 5: DexClassLoader + nested/high-entropy asset
  const hasDynamicLoad = dex.sensitiveApis.some((a) => a === "DexClassLoader" || a === "PathClassLoader");
  if (hasDynamicLoad && (archive.nestedPayloads.length > 0 || archive.highEntropyFiles.length > 0)) {
    const r = getOverride(
      ruleOverrides,
      "APK_COMBO_DYNAMIC_PAYLOAD",
      35,
      "References dynamic code loading (DexClassLoader) alongside high-entropy or nested payload assets — could load hidden code at runtime.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Could unpack and execute hidden code stored inside encrypted/nested assets at runtime.");
    evidence.push({
      ruleKey: "APK_COMBO_DYNAMIC_PAYLOAD",
      title: "Dynamic Code Loading + Hidden/High-Entropy Payload",
      severityWeight: r.weight,
      sourceLocation: archive.nestedPayloads[0]?.path || archive.highEntropyFiles[0]?.path || "classes.dex",
      explanation: r.explanation,
    });
  }

  // Device Admin
  if (hasDeviceAdmin) {
    const r = getOverride(
      ruleOverrides,
      "APK_DEVICE_ADMIN",
      30,
      "Declares a Device Administrator receiver — could resist uninstall.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Could lock device-admin privileges to make uninstallation harder.");
    evidence.push({
      ruleKey: "APK_DEVICE_ADMIN",
      title: "Device Administrator Receiver",
      severityWeight: r.weight,
      sourceLocation: "AndroidManifest.xml (BIND_DEVICE_ADMIN)",
      explanation: r.explanation,
    });
  }

  // Telegram Bot / Webhook C2
  if (dex.telegramBotUrls.length > 0 || dex.webhookEndpoints.length > 0) {
    const r = getOverride(
      ruleOverrides,
      "APK_TELEGRAM_WEBHOOK_C2",
      30,
      "DEX strings reference Telegram Bot API or webhook endpoints — commonly used to exfiltrate OTPs.",
      locale
    );
    score += r.weight;
    capabilitiesPlain.push("Contains hardcoded Telegram Bot or webhook URLs that can receive exfiltrated data.");
    evidence.push({
      ruleKey: "APK_TELEGRAM_WEBHOOK_C2",
      title: "Telegram Bot / Webhook Endpoint in DEX",
      severityWeight: r.weight,
      sourceLocation: "classes.dex string pool",
      explanation: r.explanation,
    });
  }

  // Brand Impersonation
  let brandImpersonationMatch: ApkStaticReport["brandImpersonationMatch"] = null;
  const labelLower = `${manifest.appLabel} ${manifest.packageName}`.toLowerCase();
  for (const b of OFFICIAL_BRAND_PACKAGES) {
    if (b.keywords.some((kw) => labelLower.includes(kw)) && !b.officialPackages.includes(manifest.packageName)) {
      brandImpersonationMatch = { brand: b.brand, officialPackages: b.officialPackages };
      const r = getOverride(
        ruleOverrides,
        "APK_BRAND_IMPERSONATION",
        40,
        `App label or package mimics ${b.brand} under an unofficial package ID (${manifest.packageName}).`,
        locale
      );
      score += r.weight;
      capabilitiesPlain.push(`Uses '${b.brand}' branding under an unofficial package name (${manifest.packageName}).`);
      evidence.push({
        ruleKey: "APK_BRAND_IMPERSONATION",
        title: `Possible Brand Impersonation (${b.brand})`,
        severityWeight: r.weight,
        sourceLocation: `AndroidManifest.xml (package="${manifest.packageName}", label="${manifest.appLabel}")`,
        explanation: r.explanation,
      });
      break;
    }
  }

  // Debuggable / Android Debug cert / unsigned
  if (manifest.debuggable || signing.isAndroidDebug) {
    score += 15;
    evidence.push({
      ruleKey: "APK_DEBUG_BUILD",
      title: signing.isAndroidDebug ? "Signed with Android Debug Certificate" : "Debuggable Flag Enabled",
      severityWeight: 15,
      sourceLocation: signing.isAndroidDebug ? "META-INF/CERT.RSA" : "AndroidManifest.xml (debuggable=true)",
      explanation: "Production apps on Google Play are never signed with debug keys or marked debuggable.",
    });
  }

  if (manifest.hasTinyObfuscatedComponents) {
    score += 10;
    evidence.push({
      ruleKey: "APK_TINY_COMPONENTS",
      title: "Tiny/Obfuscated Component Names",
      severityWeight: 10,
      sourceLocation: "AndroidManifest.xml",
      explanation: "Short 1–2 character component names are often used to obscure malicious services/receivers.",
    });
  }

  const finalScore = Math.min(100, score);
  const riskLevel: RiskLevel =
    finalScore >= 75 ? "CRITICAL" : finalScore >= 50 ? "HIGH" : finalScore >= 25 ? "MEDIUM" : "LOW";

  // Build illustrative attack story steps if score >= 25
  if (finalScore >= 25) {
    let stepNum = 1;
    if (brandImpersonationMatch) {
      attackStory.push({
        stepNumber: stepNum++,
        title: `Impersonation (${brandImpersonationMatch.brand})`,
        detail: `App poses as "${manifest.appLabel || brandImpersonationMatch.brand}" outside official Play Store.`,
      });
    }
    if (hasSms) {
      attackStory.push({
        stepNumber: stepNum++,
        title: "OTP / SMS Capture",
        detail: "App could listen for incoming bank OTP SMS messages via READ_SMS / RECEIVE_SMS.",
      });
    }
    if (hasAccessibility || hasOverlay) {
      attackStory.push({
        stepNumber: stepNum++,
        title: "Screen Control / Overlay",
        detail: "Accessibility or overlay permissions could read PINs or show fake screens.",
      });
    }
    if (hasNetwork && (dex.telegramBotUrls.length > 0 || dex.defangedUrls.length > 0 || hasSms)) {
      attackStory.push({
        stepNumber: stepNum++,
        title: "Silent Exfiltration",
        detail: "Captured data could be forwarded to remote endpoints or bots in the background.",
      });
    }
    if (hasDeviceAdmin || !manifest.hasLauncherActivity) {
      attackStory.push({
        stepNumber: stepNum++,
        title: "Persistence / Resist Removal",
        detail: "Hidden launcher icon or Device Admin makes the app harder to spot and uninstall.",
      });
    }
  }

  const permissionTable: PermissionRiskRow[] = manifest.permissions.map((perm) => {
    const info = PERMISSION_CATALOG[perm];
    if (info) return { permission: perm, risk: info.risk, note: info.note };
    return {
      permission: perm,
      risk: perm.includes("WRITE_") || perm.includes("RECORD_") ? "MEDIUM" : "LOW",
      note: "Declared in AndroidManifest.xml.",
    };
  });

  const recommendedActions =
    riskLevel === "LOW"
      ? [
          "Even with low static indicators, prefer installing apps exclusively from Google Play Store.",
          "Remember: static analysis cannot observe runtime behaviour or encrypted payloads.",
        ]
      : [
          "Do NOT install this APK file. Delete it from your downloads and chat history.",
          "If already installed: turn off mobile data & Wi-Fi immediately.",
          "Revoke Accessibility Service and Device Administrator permissions in Android Settings, then uninstall the app.",
          "Change banking/UPI passwords from a separate clean device.",
          "If money was debited or OTPs were exposed, call your bank and dial 1930 immediately, and report at cybercrime.gov.in.",
        ];

  return {
    riskLevel,
    score: finalScore,
    disclaimer: STATIC_ANALYSIS_DISCLAIMER,
    archive,
    manifest,
    signing,
    dex,
    capabilitiesPlain,
    evidence,
    permissionTable,
    attackStory,
    recommendedActions,
    brandImpersonationMatch,
  };
}
