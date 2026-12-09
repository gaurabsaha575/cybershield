# Browser-Side APK Static Analyzer (Private)

## Privacy & Principles
- **Zero Server Upload**: Every APK selected in the **App Safety → Upload APK for Static Analysis** tab stays strictly on the user's device. Parsing runs inside an isolated browser **Web Worker** (`apps/web/src/workers/apkAnalyzer.worker.ts`).
- **Never Installed or Executed**: CyberShield India performs static inspection only (ZIP archive, binary `AndroidManifest.xml`, signing blocks/certs, and DEX string pool).
- **Indicative Only**: Static analysis **cannot** observe runtime behaviour, and packed/obfuscated/encrypted payloads can hide behaviour. **No findings does not mean safe.**
- **Optional Hash Lookup (`APK_HASH_LOOKUP`)**: Disabled by default (`APK_HASH_LOOKUP="false"`). When enabled, only the SHA-256 hex digest is ever queried—never the APK binary itself.

## What Static Analysis Detects
1. **Archive Structure & Hostile Input Protection** (`zipGuard.ts`): Enforces a 150 MB file cap, 4,000 ZIP entries max, 400 MB uncompressed limit, 100:1 compression ratio limit (ZIP-bomb protection), detects `.aab`/`.xapk`/split APKs, nested DEX/ELF/APK payloads in `assets/` or `res/raw/`, and high-entropy encrypted assets.
2. **Binary `AndroidManifest.xml`** (`axmlParser.ts`): Extracts package name, app label, SDK versions, `debuggable` / `usesCleartextTraffic`, permissions, components, `BOOT_COMPLETED` / `SMS_RECEIVED` receivers, Accessibility Services, Device Admin receivers, and hidden launcher icons.
3. **Signing Info** (`signingParser.ts`): Detects v1 and v2/v3 signatures, computes certificate SHA-256, and flags `Android Debug` or self-signed certificates.
4. **DEX String Pool** (`dexParser.ts`): Scans class/method/string references (`SmsManager`, `DexClassLoader`, `AccessibilityService`, `DevicePolicyManager`, `content://sms`, etc.), Telegram Bot / webhook URLs, and defangs all extracted URLs/IPs (`hxxp[:]//`, `[.]`).
5. **Capability Combinations & Brand Impersonation** (`apkScorer.ts` + DB `ThreatPattern` with `checkerType: APK_STATIC`).

## Limitations (What Static Analysis Cannot Detect)
- Runtime behaviour loaded dynamically from remote servers after installation.
- Heavily packed/native-obfuscated logic inside `.so` libraries or encrypted DEX files.
- Social-engineering context outside the APK itself.

## Regenerating Harmless Synthetic Test Fixtures
All test fixtures in `apps/web/src/tests/fixtures/apk/` are harmless synthetic files containing **no executable malware**:
```bash
node scripts/generate-apk-fixtures.mjs
```
