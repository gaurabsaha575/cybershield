import type { RiskLevel, SupportedLocale } from "@cybershield/shared";

export type AnalysisStage =
  | "hashing"
  | "archive"
  | "manifest"
  | "signing"
  | "dex"
  | "scoring"
  | "done";

export interface ArchiveSummary {
  fileName: string;
  fileSizeBytes: number;
  sha256: string;
  entryCount: number;
  totalUncompressedBytes: number;
  dexFiles: string[];
  nativeLibs: string[];
  assetFiles: string[];
  nestedPayloads: Array<{ path: string; type: string; size: number }>;
  highEntropyFiles: Array<{ path: string; entropy: number; size: number }>;
}

export interface ManifestComponent {
  kind: "activity" | "service" | "receiver" | "provider";
  name: string;
  exported: boolean | null;
  permission: string | null;
  intentActions: string[];
  intentCategories: string[];
}

export interface ParsedManifest {
  packageName: string;
  appLabel: string;
  versionName: string;
  versionCode: number | null;
  minSdkVersion: number | null;
  targetSdkVersion: number | null;
  debuggable: boolean;
  allowBackup: boolean;
  usesCleartextTraffic: boolean;
  permissions: string[];
  components: ManifestComponent[];
  hasLauncherActivity: boolean;
  hasBootReceiver: boolean;
  hasSmsReceiver: boolean;
  hasAccessibilityService: boolean;
  hasDeviceAdminReceiver: boolean;
  hasNotificationListener: boolean;
  hasTinyObfuscatedComponents: boolean;
}

export interface SigningInfo {
  hasV1: boolean;
  hasV2OrV3: boolean;
  certSha256: string | null;
  subjectSummary: string | null;
  issuerSummary: string | null;
  isSelfSigned: boolean;
  isAndroidDebug: boolean;
}

export interface DexAnalysis {
  dexFilesParsed: number;
  totalStringsScanned: number;
  defangedUrls: string[];
  defangedIps: string[];
  telegramBotUrls: string[];
  webhookEndpoints: string[];
  suspiciousKeywords: string[];
  sensitiveApis: string[];
  base64BlobCount: number;
}

export interface ApkEvidenceItem {
  ruleKey: string;
  title: string;
  severityWeight: number;
  sourceLocation: string;
  explanation: string;
}

export interface PermissionRiskRow {
  permission: string;
  risk: "HIGH" | "MEDIUM" | "LOW";
  note: string;
}

export interface AttackStoryStep {
  stepNumber: number;
  title: string;
  detail: string;
}

export interface ApkStaticReport {
  riskLevel: RiskLevel;
  score: number;
  disclaimer: string;
  archive: ArchiveSummary;
  manifest: ParsedManifest;
  signing: SigningInfo;
  dex: DexAnalysis;
  capabilitiesPlain: string[];
  evidence: ApkEvidenceItem[];
  permissionTable: PermissionRiskRow[];
  attackStory: AttackStoryStep[];
  recommendedActions: string[];
  brandImpersonationMatch: { brand: string; officialPackages: string[] } | null;
}

export interface ApkRuleOverride {
  ruleKey: string;
  severityWeight: number;
  explanation: Record<string, string>;
  recommendation?: Record<string, string>;
}

export interface WorkerRequest {
  fileName: string;
  buffer: ArrayBuffer;
  locale: SupportedLocale;
  ruleOverrides?: ApkRuleOverride[];
}

export type WorkerMessage =
  | { type: "progress"; stage: AnalysisStage; pct: number; message: string }
  | { type: "result"; report: ApkStaticReport }
  | { type: "error"; code: string; message: string };
