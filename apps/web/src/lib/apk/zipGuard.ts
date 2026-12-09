import { unzipSync } from "fflate";
import type { ArchiveSummary } from "./types";

export const MAX_APK_BYTES = 150 * 1024 * 1024; // 150 MB
export const MAX_ZIP_ENTRIES = 4000;
export const MAX_UNCOMPRESSED_BYTES = 400 * 1024 * 1024; // 400 MB
export const MAX_COMPRESSION_RATIO = 100;

export class ApkGuardError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function computeShannonEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const freq = new Uint32Array(256);
  const sampleLen = Math.min(bytes.length, 65536);
  for (let i = 0; i < sampleLen; i++) {
    freq[bytes[i]!]! += 1;
  }
  let entropy = 0;
  for (let i = 0; i < 256; i++) {
    const c = freq[i]!;
    if (c === 0) continue;
    const p = c / sampleLen;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const hash = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "sha256-unavailable";
}

function detectNestedMagic(path: string, bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  const lower = path.toLowerCase();
  const isInterestingDir = lower.startsWith("assets/") || lower.startsWith("res/raw/");
  if (!isInterestingDir) return null;

  // ELF: 0x7F 'E' 'L' 'F'
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
    return "ELF binary hidden in assets/raw";
  }
  // DEX: 'd' 'e' 'x' '\n'
  if (bytes[0] === 0x64 && bytes[1] === 0x65 && bytes[2] === 0x78 && bytes[3] === 0x0a) {
    return "Hidden DEX payload in assets/raw";
  }
  // ZIP / APK / JAR: 'P' 'K' 0x03 0x04
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return "Nested APK/JAR/ZIP archive in assets/raw";
  }
  if (lower.endsWith(".apk") || lower.endsWith(".dex") || lower.endsWith(".jar")) {
    return `Payload filename (${path})`;
  }
  return null;
}

export function extractApkArchive(
  fileName: string,
  buffer: ArrayBuffer,
  sha256: string
): { entries: Record<string, Uint8Array>; summary: ArchiveSummary } {
  const bytes = new Uint8Array(buffer);
  const lowerName = fileName.toLowerCase();

  if (bytes.byteLength === 0) {
    throw new ApkGuardError("EMPTY_FILE", "The selected file is empty.");
  }
  if (bytes.byteLength > MAX_APK_BYTES) {
    throw new ApkGuardError("FILE_TOO_LARGE", "File exceeds the 150 MB static analysis limit.");
  }
  if (lowerName.endsWith(".aab")) {
    throw new ApkGuardError(
      "UNSUPPORTED_AAB",
      "Android App Bundles (.aab) are developer build archives, not installable APKs. Upload a universal .apk file instead."
    );
  }
  if (lowerName.endsWith(".xapk") || lowerName.endsWith(".apks") || lowerName.endsWith(".apkm")) {
    throw new ApkGuardError(
      "UNSUPPORTED_SPLIT_APK",
      "Split APK / XAPK bundles are not directly supported yet. Extract and upload base.apk to analyze the main manifest and DEX."
    );
  }
  // ZIP local file header check ('PK\x03\x04')
  if (bytes.length < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new ApkGuardError(
      "CORRUPT_ARCHIVE",
      "This file does not appear to be a valid APK/ZIP archive (corrupt or unsupported format)."
    );
  }

  let entryCount = 0;
  let totalUncompressed = 0;

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter: (file) => {
        entryCount += 1;
        if (entryCount > MAX_ZIP_ENTRIES) {
          throw new ApkGuardError(
            "ZIP_BOMB_ENTRIES",
            `Archive exceeds safety limit of ${MAX_ZIP_ENTRIES} entries (possible ZIP bomb).`
          );
        }
        totalUncompressed += file.originalSize || 0;
        if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
          throw new ApkGuardError(
            "ZIP_BOMB_SIZE",
            "Archive uncompressed size exceeds 400 MB safety limit (possible ZIP bomb)."
          );
        }
        if (file.size > 0 && file.originalSize / file.size > MAX_COMPRESSION_RATIO && file.originalSize > 1024 * 1024) {
          throw new ApkGuardError(
            "ZIP_BOMB_RATIO",
            "Archive has an extreme compression ratio (>100:1), blocked by ZIP-bomb protection."
          );
        }
        return true;
      },
    });
  } catch (err) {
    if (err instanceof ApkGuardError) throw err;
    throw new ApkGuardError(
      "CORRUPT_ARCHIVE",
      "Could not unpack APK archive. It may be corrupted or encrypted."
    );
  }

  const allPaths = Object.keys(entries);
  if (allPaths.includes("BundleConfig.pb")) {
    throw new ApkGuardError(
      "UNSUPPORTED_AAB",
      "Detected an Android App Bundle (.aab). Please upload a compiled .apk instead."
    );
  }
  if (!entries["AndroidManifest.xml"]) {
    throw new ApkGuardError(
      "MISSING_MANIFEST",
      "No AndroidManifest.xml found inside the archive. Make sure this is a valid APK file."
    );
  }

  const dexFiles: string[] = [];
  const nativeLibs: string[] = [];
  const assetFiles: string[] = [];
  const nestedPayloads: ArchiveSummary["nestedPayloads"] = [];
  const highEntropyFiles: ArchiveSummary["highEntropyFiles"] = [];
  let actualUncompressed = 0;

  for (const p of allPaths) {
    const data = entries[p]!;
    actualUncompressed += data.byteLength;

    if (actualUncompressed > MAX_UNCOMPRESSED_BYTES) {
      throw new ApkGuardError(
        "ZIP_BOMB_SIZE",
        "Extracted content exceeds 400 MB safety limit (possible ZIP bomb)."
      );
    }

    if (/^classes\d*\.dex$/i.test(p)) dexFiles.push(p);
    else if (p.startsWith("lib/") && p.endsWith(".so")) nativeLibs.push(p);
    else if (p.startsWith("assets/")) assetFiles.push(p);

    const nestedType = detectNestedMagic(p, data);
    if (nestedType) {
      nestedPayloads.push({ path: p, type: nestedType, size: data.byteLength });
    }

    if ((p.startsWith("assets/") || p.startsWith("res/raw/")) && data.byteLength >= 4096) {
      const ent = computeShannonEntropy(data);
      if (ent >= 7.2) {
        highEntropyFiles.push({ path: p, entropy: ent, size: data.byteLength });
      }
    }
  }

  return {
    entries,
    summary: {
      fileName,
      fileSizeBytes: bytes.byteLength,
      sha256,
      entryCount: allPaths.length,
      totalUncompressedBytes: actualUncompressed,
      dexFiles: dexFiles.sort(),
      nativeLibs: nativeLibs.slice(0, 50),
      assetFiles: assetFiles.slice(0, 50),
      nestedPayloads,
      highEntropyFiles,
    },
  };
}
