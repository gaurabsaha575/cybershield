import { computeSha256Hex } from "./zipGuard";
import type { SigningInfo } from "./types";

const APK_SIG_BLOCK_MAGIC = new TextEncoder().encode("APK Sig Block 42");

function hasApkSigBlockV2(rawBytes: Uint8Array): boolean {
  // Search last 64KB of the APK before EOCD for "APK Sig Block 42"
  const tailStart = Math.max(0, rawBytes.length - 65536);
  for (let i = rawBytes.length - APK_SIG_BLOCK_MAGIC.length; i >= tailStart; i--) {
    let match = true;
    for (let j = 0; j < APK_SIG_BLOCK_MAGIC.length; j++) {
      if (rawBytes[i + j] !== APK_SIG_BLOCK_MAGIC[j]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

function extractReadableCertRdns(certBytes: Uint8Array): string[] {
  const text = new TextDecoder("latin1").decode(certBytes);
  const matches = text.match(/[A-Za-z0-9][A-Za-z0-9 .,@_-]{3,60}/g) || [];
  return Array.from(new Set(matches.filter((m) => /[A-Za-z]{3,}/.test(m)))).slice(0, 12);
}

export async function parseApkSigning(
  rawBuffer: ArrayBuffer,
  entries: Record<string, Uint8Array>
): Promise<SigningInfo> {
  const rawBytes = new Uint8Array(rawBuffer);
  const hasV2OrV3 = hasApkSigBlockV2(rawBytes);

  const metaInfCertKey = Object.keys(entries).find((k) =>
    /^META-INF\/[^/]+\.(RSA|DSA|EC)$/i.test(k)
  );
  const hasV1 = Boolean(
    metaInfCertKey || Object.keys(entries).some((k) => /^META-INF\/[^/]+\.SF$/i.test(k))
  );

  let certSha256: string | null = null;
  let subjectSummary: string | null = null;
  let issuerSummary: string | null = null;
  let isAndroidDebug = false;
  let isSelfSigned = false;

  if (metaInfCertKey && entries[metaInfCertKey]) {
    const certData = entries[metaInfCertKey]!;
    const copy = new Uint8Array(certData.byteLength);
    copy.set(certData);
    certSha256 = await computeSha256Hex(copy.buffer);

    const rdns = extractReadableCertRdns(certData);
    if (rdns.length > 0) {
      issuerSummary = rdns[0] || null;
      subjectSummary = rdns[rdns.length - 1] || issuerSummary;
      isSelfSigned = rdns.length <= 2 || issuerSummary === subjectSummary;
      isAndroidDebug = rdns.some((s) => /android\s*debug/i.test(s));
    }
  }

  return {
    hasV1,
    hasV2OrV3,
    certSha256,
    subjectSummary,
    issuerSummary,
    isSelfSigned,
    isAndroidDebug,
  };
}
