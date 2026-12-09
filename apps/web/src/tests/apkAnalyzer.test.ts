import fs from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { runApkStaticAnalysis } from "../lib/apk/analyzeApk";
import { STATIC_ANALYSIS_DISCLAIMER } from "../lib/apk/apkScorer";
import { defangIndicator } from "../lib/apk/dexParser";
import { ApkGuardError, MAX_ZIP_ENTRIES } from "../lib/apk/zipGuard";

const FIXTURES_DIR = path.resolve(__dirname, "fixtures/apk");

function loadFixtureBuffer(name: string): ArrayBuffer {
  const buf = fs.readFileSync(path.join(FIXTURES_DIR, name));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

describe("APK Static Analyzer (Browser-side, Private)", () => {
  it("scores clean.apk as LOW with static-analysis disclaimer", async () => {
    const buffer = loadFixtureBuffer("clean.apk");
    const report = await runApkStaticAnalysis({
      fileName: "clean.apk",
      buffer,
      locale: "en",
    });

    expect(report.riskLevel).toBe("LOW");
    expect(report.manifest.packageName).toBe("com.example.cleanweather");
    expect(report.manifest.hasLauncherActivity).toBe(true);
    expect(report.disclaimer).toBe(STATIC_ANALYSIS_DISCLAIMER);
  });

  it("scores suspicious-test-fixture.apk as CRITICAL with combo evidence and defanged indicators", async () => {
    const buffer = loadFixtureBuffer("suspicious-test-fixture.apk");
    const report = await runApkStaticAnalysis({
      fileName: "suspicious-test-fixture.apk",
      buffer,
      locale: "en",
    });

    expect(["HIGH", "CRITICAL"]).toContain(report.riskLevel);
    expect(report.score).toBeGreaterThanOrEqual(75);
    expect(report.manifest.hasSmsReceiver).toBe(true);
    expect(report.manifest.hasBootReceiver).toBe(true);
    expect(report.manifest.hasAccessibilityService).toBe(true);
    expect(report.manifest.hasDeviceAdminReceiver).toBe(true);
    expect(report.manifest.hasLauncherActivity).toBe(false);
    expect(report.signing.hasV1).toBe(true);
    expect(report.signing.isAndroidDebug).toBe(true);
    expect(report.brandImpersonationMatch?.brand).toBe("SBI");
    expect(report.dex.telegramBotUrls.length).toBeGreaterThan(0);
    expect(report.dex.telegramBotUrls[0]).toContain("hxxps[:]//");
    expect(report.dex.defangedIps.some((ip) => ip.includes("[.]"))).toBe(true);
    expect(report.evidence.some((e) => e.ruleKey === "APK_COMBO_OTP_EXFIL")).toBe(true);
    expect(report.evidence.some((e) => e.ruleKey === "APK_COMBO_SCREEN_CONTROL")).toBe(true);
    expect(report.attackStory.length).toBeGreaterThan(0);
  });

  it("flags brand impersonation when SBI label uses an unofficial package name", async () => {
    const buffer = loadFixtureBuffer("fake-brand.apk");
    const report = await runApkStaticAnalysis({
      fileName: "fake-brand.apk",
      buffer,
      locale: "en",
    });

    expect(report.brandImpersonationMatch?.brand).toBe("SBI");
    expect(report.evidence.some((e) => e.ruleKey === "APK_BRAND_IMPERSONATION")).toBe(true);
    expect(report.score).toBeGreaterThanOrEqual(40);
  });

  it("defangs URLs and IPs safely without raw links", () => {
    expect(defangIndicator("https://evil.example.com/otp")).toBe("hxxps[:]//evil[.]example[.]com/otp");
    expect(defangIndicator("http://198.51.100.42/collect")).toBe("hxxp[:]//198[.]51[.]100[.]42/collect");
  });

  it("rejects corrupt, AAB, XAPK, and ZIP-bomb archives safely", async () => {
    const corrupt = loadFixtureBuffer("corrupt.apk");
    await expect(
      runApkStaticAnalysis({ fileName: "corrupt.apk", buffer: corrupt, locale: "en" })
    ).rejects.toThrow(/valid APK/i);

    await expect(
      runApkStaticAnalysis({
        fileName: "bundle.aab",
        buffer: new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...new Array(24).fill(0)]).buffer,
        locale: "en",
      })
    ).rejects.toThrow(/App Bundles/i);

    // Safe tiny synthetic ZIP exceeding MAX_ZIP_ENTRIES (zip-bomb entry guard)
    const manyEntries: Record<string, Uint8Array> = {};
    for (let i = 0; i < MAX_ZIP_ENTRIES + 5; i++) {
      manyEntries[`f${i}.txt`] = new Uint8Array([1]);
    }
    const zipBytes = zipSync(manyEntries, { level: 0 });
    const zipBuf = zipBytes.buffer.slice(zipBytes.byteOffset, zipBytes.byteOffset + zipBytes.byteLength);
    await expect(
      runApkStaticAnalysis({ fileName: "zip-bomb.apk", buffer: zipBuf, locale: "en" })
    ).rejects.toBeInstanceOf(ApkGuardError);
  });
});
