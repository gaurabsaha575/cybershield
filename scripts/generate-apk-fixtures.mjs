/**
 * Generates harmless synthetic APK test fixtures for unit & E2E testing.
 * None of these fixtures contain real malware or executable payloads.
 * Run: node scripts/generate-apk-fixtures.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";

const OUT_DIR = path.resolve("apps/web/src/tests/fixtures/apk");
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeU16(buf, off, v) {
  buf.writeUInt16LE(v, off);
}
function writeU32(buf, off, v) {
  buf.writeUInt32LE(v >>> 0, off);
}

/**
 * Builds a valid minimal Android Binary XML (AXML) buffer for a manifest spec.
 */
export function buildBinaryAxml(spec) {
  const strings = [];
  const strIdx = new Map();
  const intern = (s) => {
    if (!strIdx.has(s)) {
      strIdx.set(s, strings.length);
      strings.push(s);
    }
    return strIdx.get(s);
  };

  // Pre-intern common tags & attrs
  ["manifest", "package", "uses-sdk", "minSdkVersion", "targetSdkVersion", "uses-permission", "name", "application", "label", "debuggable", "activity", "receiver", "service", "intent-filter", "action", "category", "permission", "exported"].forEach(intern);

  const elements = [];
  elements.push({ type: "start", tag: "manifest", attrs: [{ name: "package", type: "string", value: spec.packageName }] });
  elements.push({ type: "start", tag: "uses-sdk", attrs: [{ name: "minSdkVersion", type: "int", value: 23 }, { name: "targetSdkVersion", type: "int", value: 34 }] });
  elements.push({ type: "end", tag: "uses-sdk" });

  for (const p of spec.permissions || []) {
    elements.push({ type: "start", tag: "uses-permission", attrs: [{ name: "name", type: "string", value: p }] });
    elements.push({ type: "end", tag: "uses-permission" });
  }

  elements.push({
    type: "start",
    tag: "application",
    attrs: [
      { name: "label", type: "string", value: spec.appLabel },
      ...(spec.debuggable ? [{ name: "debuggable", type: "bool", value: true }] : []),
    ],
  });

  if (spec.hasLauncher) {
    elements.push({ type: "start", tag: "activity", attrs: [{ name: "name", type: "string", value: ".MainActivity" }, { name: "exported", type: "bool", value: true }] });
    elements.push({ type: "start", tag: "intent-filter", attrs: [] });
    elements.push({ type: "start", tag: "action", attrs: [{ name: "name", type: "string", value: "android.intent.action.MAIN" }] });
    elements.push({ type: "end", tag: "action" });
    elements.push({ type: "start", tag: "category", attrs: [{ name: "name", type: "string", value: "android.intent.category.LAUNCHER" }] });
    elements.push({ type: "end", tag: "category" });
    elements.push({ type: "end", tag: "intent-filter" });
    elements.push({ type: "end", tag: "activity" });
  }

  for (const r of spec.receivers || []) {
    elements.push({ type: "start", tag: "receiver", attrs: [{ name: "name", type: "string", value: r.name }, ...(r.permission ? [{ name: "permission", type: "string", value: r.permission }] : [])] });
    if (r.action) {
      elements.push({ type: "start", tag: "intent-filter", attrs: [] });
      elements.push({ type: "start", tag: "action", attrs: [{ name: "name", type: "string", value: r.action }] });
      elements.push({ type: "end", tag: "action" });
      elements.push({ type: "end", tag: "intent-filter" });
    }
    elements.push({ type: "end", tag: "receiver" });
  }

  for (const s of spec.services || []) {
    elements.push({ type: "start", tag: "service", attrs: [{ name: "name", type: "string", value: s.name }, ...(s.permission ? [{ name: "permission", type: "string", value: s.permission }] : [])] });
    elements.push({ type: "end", tag: "service" });
  }

  elements.push({ type: "end", tag: "application" });
  elements.push({ type: "end", tag: "manifest" });

  // Intern all string values
  for (const el of elements) {
    intern(el.tag);
    for (const a of el.attrs || []) {
      intern(a.name);
      if (a.type === "string") intern(a.value);
    }
  }

  // Encode StringPool (UTF-16LE)
  const stringBuffers = [];
  const offsets = [];
  let cursor = 0;
  for (const s of strings) {
    offsets.push(cursor);
    const u16 = Buffer.from(s, "utf16le");
    const entry = Buffer.alloc(2 + u16.length + 2);
    writeU16(entry, 0, s.length);
    u16.copy(entry, 2);
    stringBuffers.push(entry);
    cursor += entry.length;
  }
  const strData = Buffer.concat(stringBuffers);
  const pad = (4 - (strData.length % 4)) % 4;
  const spHeaderSize = 28;
  const offsetsSize = strings.length * 4;
  const stringsStart = spHeaderSize + offsetsSize;
  const spChunkSize = stringsStart + strData.length + pad;
  const spBuf = Buffer.alloc(spChunkSize);
  writeU16(spBuf, 0, 0x0001); // RES_STRING_POOL_TYPE
  writeU16(spBuf, 2, spHeaderSize);
  writeU32(spBuf, 4, spChunkSize);
  writeU32(spBuf, 8, strings.length);
  writeU32(spBuf, 12, 0);
  writeU32(spBuf, 16, 0); // UTF-16LE
  writeU32(spBuf, 20, stringsStart);
  writeU32(spBuf, 24, 0);
  offsets.forEach((off, i) => writeU32(spBuf, spHeaderSize + i * 4, off));
  strData.copy(spBuf, stringsStart);

  // Encode XML elements
  const xmlChunks = [];
  for (const el of elements) {
    if (el.type === "start") {
      const attrCount = el.attrs.length;
      const chunkSize = 36 + attrCount * 20;
      const b = Buffer.alloc(chunkSize);
      writeU16(b, 0, 0x0102); // RES_XML_START_ELEMENT_TYPE
      writeU16(b, 2, 16);
      writeU32(b, 4, chunkSize);
      writeU32(b, 8, 1);
      b.writeInt32LE(-1, 12);
      b.writeInt32LE(-1, 16);
      b.writeInt32LE(intern(el.tag), 20);
      writeU16(b, 24, 20); // attrStart
      writeU16(b, 26, 20); // attrSize
      writeU16(b, 28, attrCount);
      el.attrs.forEach((a, i) => {
        const off = 36 + i * 20;
        b.writeInt32LE(-1, off);
        b.writeInt32LE(intern(a.name), off + 4);
        if (a.type === "string") {
          const idx = intern(a.value);
          b.writeInt32LE(idx, off + 8);
          writeU16(b, off + 12, 8);
          b.writeUInt8(0x03, off + 15);
          b.writeInt32LE(idx, off + 16);
        } else if (a.type === "bool") {
          b.writeInt32LE(-1, off + 8);
          writeU16(b, off + 12, 8);
          b.writeUInt8(0x12, off + 15);
          b.writeInt32LE(a.value ? -1 : 0, off + 16);
        } else {
          b.writeInt32LE(-1, off + 8);
          writeU16(b, off + 12, 8);
          b.writeUInt8(0x10, off + 15);
          b.writeInt32LE(a.value, off + 16);
        }
      });
      xmlChunks.push(b);
    } else {
      const b = Buffer.alloc(24);
      writeU16(b, 0, 0x0103); // RES_XML_END_ELEMENT_TYPE
      writeU16(b, 2, 16);
      writeU32(b, 4, 24);
      writeU32(b, 8, 1);
      b.writeInt32LE(-1, 12);
      b.writeInt32LE(-1, 16);
      b.writeInt32LE(intern(el.tag), 20);
      xmlChunks.push(b);
    }
  }

  const body = Buffer.concat([spBuf, ...xmlChunks]);
  const header = Buffer.alloc(8);
  writeU16(header, 0, 0x0003); // RES_XML_TYPE
  writeU16(header, 2, 8);
  writeU32(header, 4, 8 + body.length);
  return Buffer.concat([header, body]);
}

/**
 * Builds a minimal valid DEX file with a string pool containing the given strings.
 */
export function buildSyntheticDex(strings) {
  const headerSize = 112;
  const stringIdsOff = headerSize;
  const stringIdsSize = strings.length;
  const dataStart = stringIdsOff + stringIdsSize * 4;

  const dataChunks = [];
  const offsets = [];
  let cursor = dataStart;

  for (const s of strings) {
    offsets.push(cursor);
    const utf8 = Buffer.from(s, "utf8");
    // simple 1-byte or 2-byte uleb128 length
    const lenBytes = utf8.length < 128 ? Buffer.from([utf8.length]) : Buffer.from([(utf8.length & 0x7f) | 0x80, utf8.length >> 7]);
    const entry = Buffer.concat([lenBytes, utf8, Buffer.from([0])]);
    dataChunks.push(entry);
    cursor += entry.length;
  }

  const dex = Buffer.alloc(cursor);
  Buffer.from("dex\n035\0", "ascii").copy(dex, 0);
  writeU32(dex, 32, cursor); // file_size
  writeU32(dex, 36, headerSize);
  writeU32(dex, 56, stringIdsSize);
  writeU32(dex, 60, stringIdsOff);

  offsets.forEach((off, i) => writeU32(dex, stringIdsOff + i * 4, off));
  Buffer.concat(dataChunks).copy(dex, dataStart);
  return dex;
}

// 1. clean.apk
const cleanApk = zipSync({
  "AndroidManifest.xml": buildBinaryAxml({
    packageName: "com.example.cleanweather",
    appLabel: "TEST FIXTURE - Clean Weather",
    permissions: ["android.permission.INTERNET"],
    hasLauncher: true,
  }),
  "classes.dex": buildSyntheticDex(["com/example/cleanweather/MainActivity", "https://example.in/weather"]),
});
fs.writeFileSync(path.join(OUT_DIR, "clean.apk"), cleanApk);

// 2. suspicious-test-fixture.apk (harmless test fixture declaring dangerous combos)
const highEntropyAsset = Buffer.alloc(8192);
for (let i = 0; i < highEntropyAsset.length; i++) {
  highEntropyAsset[i] = (i * 131 + 17) & 0xff;
}
const suspiciousApk = zipSync({
  "AndroidManifest.xml": buildBinaryAxml({
    packageName: "com.testfixture.kycalert",
    appLabel: "TEST FIXTURE - SBI KYC Update (does nothing)",
    debuggable: true,
    hasLauncher: false,
    permissions: [
      "android.permission.INTERNET",
      "android.permission.READ_SMS",
      "android.permission.RECEIVE_SMS",
      "android.permission.BIND_ACCESSIBILITY_SERVICE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.BIND_DEVICE_ADMIN",
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.READ_CONTACTS",
      "android.permission.FOREGROUND_SERVICE",
    ],
    receivers: [
      { name: ".a", action: "android.provider.Telephony.SMS_RECEIVED" },
      { name: ".BootRx", action: "android.intent.action.BOOT_COMPLETED" },
      { name: ".AdminRx", permission: "android.permission.BIND_DEVICE_ADMIN" },
    ],
    services: [
      { name: ".AccSvc", permission: "android.permission.BIND_ACCESSIBILITY_SERVICE" },
    ],
  }),
  "classes.dex": buildSyntheticDex([
    "SmsManager",
    "DexClassLoader",
    "AccessibilityService",
    "DevicePolicyManager",
    "https://api.telegram.org/bot000000:TEST_FIXTURE/sendMessage",
    "http://198.51.100.42/collect",
  ]),
  "assets/hidden_payload.bin": highEntropyAsset,
  "META-INF/CERT.RSA": Buffer.from("CN=Android Debug,O=Android,C=US"),
});
fs.writeFileSync(path.join(OUT_DIR, "suspicious-test-fixture.apk"), suspiciousApk);

// 3. fake-brand.apk
const fakeBrandApk = zipSync({
  "AndroidManifest.xml": buildBinaryAxml({
    packageName: "com.fake.yonohelper",
    appLabel: "SBI YONO Support",
    permissions: ["android.permission.INTERNET"],
    hasLauncher: true,
  }),
  "classes.dex": buildSyntheticDex(["com/fake/yonohelper/MainActivity"]),
});
fs.writeFileSync(path.join(OUT_DIR, "fake-brand.apk"), fakeBrandApk);

// 4. corrupt.apk
fs.writeFileSync(path.join(OUT_DIR, "corrupt.apk"), Buffer.from("NOT_A_VALID_APK_CORRUPT_HEADER"));

console.log("Generated harmless APK test fixtures in", OUT_DIR);
