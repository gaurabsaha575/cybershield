import type { DexAnalysis } from "./types";

const MAX_STRINGS_PER_DEX = 40_000;
const MAX_TOTAL_INDICATORS = 30;

const SENSITIVE_API_SIGNATURES = [
  "SmsManager",
  "sendTextMessage",
  "content://sms",
  "content://contacts",
  "call_log",
  "ContentResolver",
  "DexClassLoader",
  "PathClassLoader",
  "Runtime.exec",
  "java/lang/Runtime",
  "java/lang/reflect",
  "AccessibilityService",
  "DevicePolicyManager",
  "TYPE_APPLICATION_OVERLAY",
  "MediaRecorder",
  "PackageInstaller",
  "getInstalledPackages",
  "AlarmManager",
  "JobScheduler",
  "ClipboardManager",
  "MediaProjection",
  "addJavascriptInterface",
];

const SUSPICIOUS_KEYWORD_PATTERNS = [
  /\bkyc\b/i,
  /\botp\b/i,
  /\bpan\s*card\b/i,
  /\baadhaar\b/i,
  /\bupi\s*pin\b/i,
  /\btelegram\b/i,
  /\be-?challan\b/i,
];

export function defangIndicator(raw: string): string {
  return raw
    .replace(/^https:\/\//i, "hxxps[:]//")
    .replace(/^http:\/\//i, "hxxp[:]//")
    .replace(/\./g, "[.]");
}

function readUleb128(bytes: Uint8Array, offset: number): { value: number; next: number } {
  let result = 0;
  let shift = 0;
  let pos = offset;
  for (let i = 0; i < 5 && pos < bytes.length; i++) {
    const b = bytes[pos++]!;
    result |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7;
  }
  return { value: result, next: pos };
}

export function extractDexStrings(dexBytes: Uint8Array): string[] {
  if (dexBytes.byteLength < 112) return [];
  // Check magic: 'dex\n'
  if (
    dexBytes[0] !== 0x64 ||
    dexBytes[1] !== 0x65 ||
    dexBytes[2] !== 0x78 ||
    dexBytes[3] !== 0x0a
  ) {
    return [];
  }

  const view = new DataView(dexBytes.buffer, dexBytes.byteOffset, dexBytes.byteLength);
  const stringIdsSize = Math.min(view.getUint32(56, true), MAX_STRINGS_PER_DEX);
  const stringIdsOff = view.getUint32(60, true);
  if (stringIdsOff + stringIdsSize * 4 > dexBytes.byteLength) return [];

  const decoder = new TextDecoder("utf-8", { fatal: false });
  const strings: string[] = [];

  for (let i = 0; i < stringIdsSize; i++) {
    const dataOff = view.getUint32(stringIdsOff + i * 4, true);
    if (dataOff >= dexBytes.byteLength) continue;
    const uleb = readUleb128(dexBytes, dataOff);
    let end = uleb.next;
    while (end < dexBytes.byteLength && dexBytes[end] !== 0 && end - uleb.next < 2048) {
      end += 1;
    }
    const str = decoder.decode(dexBytes.subarray(uleb.next, end));
    if (str) strings.push(str);
  }

  return strings;
}

export function analyzeDexBuffers(dexBuffers: Uint8Array[]): DexAnalysis {
  const urlSet = new Set<string>();
  const ipSet = new Set<string>();
  const telegramSet = new Set<string>();
  const webhookSet = new Set<string>();
  const keywordSet = new Set<string>();
  const apiSet = new Set<string>();
  let totalStringsScanned = 0;
  let base64BlobCount = 0;

  const urlRegex = /https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s"'<>]*)?/g;
  const ipRegex = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;

  for (const buf of dexBuffers) {
    const strings = extractDexStrings(buf);
    totalStringsScanned += strings.length;

    for (const s of strings) {
      for (const sig of SENSITIVE_API_SIGNATURES) {
        if (s.includes(sig)) apiSet.add(sig);
      }

      if (s.includes("api.telegram.org/bot") && telegramSet.size < MAX_TOTAL_INDICATORS) {
        telegramSet.add(defangIndicator(s.slice(0, 120)));
      }
      if ((s.includes("firebaseio.com") || s.includes("/webhook")) && webhookSet.size < MAX_TOTAL_INDICATORS) {
        webhookSet.add(defangIndicator(s.slice(0, 120)));
      }

      const urls = s.match(urlRegex);
      if (urls) {
        for (const u of urls) {
          if (urlSet.size < MAX_TOTAL_INDICATORS) {
            urlSet.add(defangIndicator(u.slice(0, 140)));
          }
        }
      }

      const ips = s.match(ipRegex);
      if (ips) {
        for (const ip of ips) {
          if (!ip.startsWith("127.") && !ip.startsWith("0.") && ipSet.size < MAX_TOTAL_INDICATORS) {
            ipSet.add(defangIndicator(ip));
          }
        }
      }

      for (const pat of SUSPICIOUS_KEYWORD_PATTERNS) {
        if (pat.test(s)) keywordSet.add(pat.source.replace(/\\b|\\s\*/g, ""));
      }

      if (s.length >= 64 && /^[A-Za-z0-9+/]+={0,2}$/.test(s)) {
        base64BlobCount += 1;
      }
    }
  }

  return {
    dexFilesParsed: dexBuffers.length,
    totalStringsScanned,
    defangedUrls: Array.from(urlSet),
    defangedIps: Array.from(ipSet),
    telegramBotUrls: Array.from(telegramSet),
    webhookEndpoints: Array.from(webhookSet),
    suspiciousKeywords: Array.from(keywordSet),
    sensitiveApis: Array.from(apiSet),
    base64BlobCount,
  };
}
