import type { SupportedLocale } from "@cybershield/shared";
import { parseBinaryAxml } from "./axmlParser";
import { analyzeDexBuffers } from "./dexParser";
import { scoreApkStatic } from "./apkScorer";
import { parseApkSigning } from "./signingParser";
import type { AnalysisStage, ApkRuleOverride, ApkStaticReport } from "./types";
import { computeSha256Hex, extractApkArchive } from "./zipGuard";

export async function runApkStaticAnalysis(params: {
  fileName: string;
  buffer: ArrayBuffer;
  locale: SupportedLocale;
  ruleOverrides?: ApkRuleOverride[];
  onProgress?: (stage: AnalysisStage, pct: number, message: string) => void;
}): Promise<ApkStaticReport> {
  const { fileName, buffer, locale, ruleOverrides, onProgress } = params;

  onProgress?.("hashing", 10, "Computing SHA-256 hash locally on your device...");
  const sha256 = await computeSha256Hex(buffer);

  onProgress?.("archive", 28, "Inspecting APK archive & ZIP-bomb safety limits...");
  const { entries, summary } = extractApkArchive(fileName, buffer, sha256);

  onProgress?.("manifest", 48, "Decoding binary AndroidManifest.xml...");
  const manifestBytes = entries["AndroidManifest.xml"]!;
  const manifest = parseBinaryAxml(manifestBytes);

  onProgress?.("signing", 64, "Checking APK signing schemes & certificate...");
  const signing = await parseApkSigning(buffer, entries);

  onProgress?.("dex", 82, `Scanning ${summary.dexFiles.length} DEX file(s) for sensitive APIs & URLs...`);
  const dexBuffers = summary.dexFiles.map((f) => entries[f]!).filter(Boolean);
  const dex = analyzeDexBuffers(dexBuffers);

  onProgress?.("scoring", 95, "Evaluating capability combinations...");
  const report = scoreApkStatic({
    archive: summary,
    manifest,
    signing,
    dex,
    locale,
    ruleOverrides,
  });

  onProgress?.("done", 100, "Static analysis complete.");
  return report;
}
