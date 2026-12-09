import type { ManifestComponent, ParsedManifest } from "./types";

const RES_STRING_POOL_TYPE = 0x0001;
const RES_XML_TYPE = 0x0003;
const RES_XML_START_ELEMENT_TYPE = 0x0102;
const RES_XML_END_ELEMENT_TYPE = 0x0103;
const UTF8_FLAG = 1 << 8;

const TYPE_INT_DEC = 0x10;
const TYPE_INT_HEX = 0x11;
const TYPE_INT_BOOLEAN = 0x12;
const TYPE_STRING = 0x03;

function readUtf8Length(view: DataView, offset: number): { len: number; next: number } {
  const b1 = view.getUint8(offset);
  if (b1 & 0x80) {
    const b2 = view.getUint8(offset + 1);
    return { len: ((b1 & 0x7f) << 8) | b2, next: offset + 2 };
  }
  return { len: b1, next: offset + 1 };
}

function readUtf16Length(view: DataView, offset: number): { len: number; next: number } {
  const u1 = view.getUint16(offset, true);
  if (u1 & 0x8000) {
    const u2 = view.getUint16(offset + 2, true);
    return { len: ((u1 & 0x7fff) << 16) | u2, next: offset + 4 };
  }
  return { len: u1, next: offset + 2 };
}

function parseStringPool(bytes: Uint8Array, view: DataView, offset: number, chunkSize: number): string[] {
  const stringCount = view.getUint32(offset + 8, true);
  const flags = view.getUint32(offset + 16, true);
  const stringsStart = offset + view.getUint32(offset + 20, true);
  const isUtf8 = (flags & UTF8_FLAG) !== 0;

  const offsetsBase = offset + 28;
  const maxOffset = Math.min(bytes.length, offset + chunkSize);
  const strings: string[] = [];

  for (let i = 0; i < stringCount; i++) {
    const relOff = view.getUint32(offsetsBase + i * 4, true);
    const pos = stringsStart + relOff;
    if (pos >= maxOffset) {
      strings.push("");
      continue;
    }

    if (isUtf8) {
      const c1 = readUtf8Length(view, pos);
      const bLen = readUtf8Length(view, c1.next);
      const slice = bytes.subarray(bLen.next, Math.min(maxOffset, bLen.next + bLen.len));
      strings.push(new TextDecoder("utf-8").decode(slice));
    } else {
      const u1 = readUtf16Length(view, pos);
      const byteLen = u1.len * 2;
      const slice = bytes.subarray(u1.next, Math.min(maxOffset, u1.next + byteLen));
      strings.push(new TextDecoder("utf-16le").decode(slice));
    }
  }

  return strings;
}

export function parseBinaryAxml(bytes: Uint8Array): ParsedManifest {
  const result: ParsedManifest = {
    packageName: "unknown",
    appLabel: "",
    versionName: "",
    versionCode: null,
    minSdkVersion: null,
    targetSdkVersion: null,
    debuggable: false,
    allowBackup: true,
    usesCleartextTraffic: false,
    permissions: [],
    components: [],
    hasLauncherActivity: false,
    hasBootReceiver: false,
    hasSmsReceiver: false,
    hasAccessibilityService: false,
    hasDeviceAdminReceiver: false,
    hasNotificationListener: false,
    hasTinyObfuscatedComponents: false,
  };

  if (bytes.byteLength < 8) return result;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const fileType = view.getUint16(0, true);
  if (fileType !== RES_XML_TYPE) {
    return result;
  }

  const headerSize = view.getUint16(2, true);
  let pos = headerSize;
  let strings: string[] = [];
  let currentComponent: ManifestComponent | null = null;
  let inIntentFilter = false;

  while (pos + 8 <= bytes.byteLength) {
    const chunkType = view.getUint16(pos, true);
    const chunkHeaderSize = view.getUint16(pos + 2, true);
    const chunkSize = view.getUint32(pos + 4, true);
    if (chunkSize < 8 || pos + chunkSize > bytes.byteLength) break;

    if (chunkType === RES_STRING_POOL_TYPE) {
      strings = parseStringPool(bytes, view, pos, chunkSize);
    } else if (chunkType === RES_XML_START_ELEMENT_TYPE && pos + 36 <= bytes.byteLength) {
      const nameIdx = view.getInt32(pos + 20, true);
      const tagName = strings[nameIdx] || "";
      const attrStart = view.getUint16(pos + 24, true);
      const attrSize = view.getUint16(pos + 26, true);
      const attrCount = view.getUint16(pos + 28, true);

      const attrs: Record<string, string | number | boolean> = {};
      const attrsBase = pos + chunkHeaderSize + attrStart;

      for (let i = 0; i < attrCount; i++) {
        const aOff = attrsBase + i * attrSize;
        if (aOff + 20 > pos + chunkSize) break;
        const attrNameIdx = view.getInt32(aOff + 4, true);
        const rawValIdx = view.getInt32(aOff + 8, true);
        const dataType = view.getUint8(aOff + 15);
        const dataVal = view.getInt32(aOff + 16, true);
        const attrName = strings[attrNameIdx] || "";
        if (!attrName) continue;

        if (rawValIdx >= 0 && rawValIdx < strings.length) {
          attrs[attrName] = strings[rawValIdx]!;
        } else if (dataType === TYPE_STRING && dataVal >= 0 && dataVal < strings.length) {
          attrs[attrName] = strings[dataVal]!;
        } else if (dataType === TYPE_INT_BOOLEAN) {
          attrs[attrName] = dataVal !== 0;
        } else if (dataType === TYPE_INT_DEC || dataType === TYPE_INT_HEX) {
          attrs[attrName] = dataVal;
        }
      }

      if (tagName === "manifest") {
        if (typeof attrs.package === "string") result.packageName = attrs.package;
        if (typeof attrs.versionName === "string") result.versionName = attrs.versionName;
        if (typeof attrs.versionCode === "number") result.versionCode = attrs.versionCode;
      } else if (tagName === "uses-sdk") {
        if (typeof attrs.minSdkVersion === "number") result.minSdkVersion = attrs.minSdkVersion;
        if (typeof attrs.targetSdkVersion === "number") result.targetSdkVersion = attrs.targetSdkVersion;
      } else if (tagName === "uses-permission" || tagName === "uses-permission-sdk-23") {
        if (typeof attrs.name === "string" && !result.permissions.includes(attrs.name)) {
          result.permissions.push(attrs.name);
        }
      } else if (tagName === "application") {
        if (typeof attrs.label === "string") result.appLabel = attrs.label;
        if (typeof attrs.debuggable === "boolean") result.debuggable = attrs.debuggable;
        if (typeof attrs.allowBackup === "boolean") result.allowBackup = attrs.allowBackup;
        if (typeof attrs.usesCleartextTraffic === "boolean") {
          result.usesCleartextTraffic = attrs.usesCleartextTraffic;
        }
      } else if (
        tagName === "activity" ||
        tagName === "activity-alias" ||
        tagName === "service" ||
        tagName === "receiver" ||
        tagName === "provider"
      ) {
        const kind = tagName === "activity-alias" ? "activity" : tagName;
        const name = typeof attrs.name === "string" ? attrs.name : "";
        currentComponent = {
          kind,
          name,
          exported: typeof attrs.exported === "boolean" ? attrs.exported : null,
          permission: typeof attrs.permission === "string" ? attrs.permission : null,
          intentActions: [],
          intentCategories: [],
        };
        if (name && name.split(".").pop()!.length <= 2) {
          result.hasTinyObfuscatedComponents = true;
        }
        if (currentComponent.permission === "android.permission.BIND_ACCESSIBILITY_SERVICE") {
          result.hasAccessibilityService = true;
        }
        if (currentComponent.permission === "android.permission.BIND_DEVICE_ADMIN") {
          result.hasDeviceAdminReceiver = true;
        }
        if (currentComponent.permission === "android.permission.BIND_NOTIFICATION_LISTENER_SERVICE") {
          result.hasNotificationListener = true;
        }
      } else if (tagName === "intent-filter") {
        inIntentFilter = true;
      } else if (inIntentFilter && currentComponent && tagName === "action") {
        if (typeof attrs.name === "string") {
          currentComponent.intentActions.push(attrs.name);
          if (attrs.name.includes("BOOT_COMPLETED")) result.hasBootReceiver = true;
          if (attrs.name.includes("SMS_RECEIVED")) result.hasSmsReceiver = true;
          if (attrs.name === "android.accessibilityservice.AccessibilityService") {
            result.hasAccessibilityService = true;
          }
          if (attrs.name === "android.app.action.DEVICE_ADMIN_ENABLED") {
            result.hasDeviceAdminReceiver = true;
          }
        }
      } else if (inIntentFilter && currentComponent && tagName === "category") {
        if (typeof attrs.name === "string") {
          currentComponent.intentCategories.push(attrs.name);
          if (attrs.name === "android.intent.category.LAUNCHER") {
            result.hasLauncherActivity = true;
          }
        }
      }
    } else if (chunkType === RES_XML_END_ELEMENT_TYPE && pos + 24 <= bytes.byteLength) {
      const nameIdx = view.getInt32(pos + 20, true);
      const tagName = strings[nameIdx] || "";
      if (tagName === "intent-filter") {
        inIntentFilter = false;
      } else if (
        currentComponent &&
        (tagName === "activity" ||
          tagName === "activity-alias" ||
          tagName === "service" ||
          tagName === "receiver" ||
          tagName === "provider")
      ) {
        result.components.push(currentComponent);
        currentComponent = null;
      }
    }

    pos += chunkSize;
  }

  return result;
}
