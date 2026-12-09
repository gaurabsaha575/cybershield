"use client";

import { useState } from "react";
import {
  DIGITAL_ARREST_WARNING,
  type CheckResultDTO,
} from "@cybershield/shared";
import { ImageUp, Link2, MessageSquareWarning, PhoneOff, QrCode, Smartphone } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { ApkStaticAnalyzer } from "@/components/apk-static-analyzer";
import { QrChecker } from "@/components/qr-checker";
import { RiskResultPanel } from "@/components/risk-result-panel";
import { ScreenshotChecker } from "@/components/screenshot-checker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type CheckerTab = "LINK" | "MESSAGE" | "DIGITAL_ARREST" | "APP" | "SCREENSHOT" | "QR";

const PERMISSION_OPTIONS = [
  { key: "READ_SMS", label: "Read SMS (OTPs & bank alerts)" },
  { key: "RECEIVE_SMS", label: "Receive / Intercept SMS" },
  { key: "BIND_ACCESSIBILITY_SERVICE", label: "Accessibility Service (Full screen & auto-click)" },
  { key: "SYSTEM_ALERT_WINDOW", label: "Display Over Other Apps (Screen Overlay)" },
  { key: "BIND_DEVICE_ADMIN", label: "Device Administrator" },
  { key: "READ_CONTACTS", label: "Read Contacts" },
  { key: "READ_CALL_LOG", label: "Read Call Logs" },
  { key: "REQUEST_INSTALL_PACKAGES", label: "Install Other Apps (Unknown APKs)" },
] as const;

export default function CheckersPage() {
  const [tab, setTab] = useState<CheckerTab>("LINK");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResultDTO | null>(null);

  // Link state
  const [url, setUrl] = useState("");
  // Message state
  const [msgText, setMsgText] = useState("");
  // Digital Arrest state
  const [daFlags, setDaFlags] = useState({
    claimedAgency: false,
    videoCallUsed: false,
    demandedMoneyOrTransfer: false,
    toldToKeepSecret: false,
    threatenedImmediateArrest: false,
    askedForPersonalDocsOrBank: false,
  });
  // App state
  const [appMode, setAppMode] = useState<"CHECKLIST" | "APK_UPLOAD">("CHECKLIST");
  const [appName, setAppName] = useState("");
  const [installSource, setInstallSource] = useState("WHATSAPP_OR_TELEGRAM_APK");
  const [isUnknownApk, setIsUnknownApk] = useState(true);
  const [permissions, setPermissions] = useState<string[]>(["READ_SMS"]);

  function switchTab(next: CheckerTab) {
    setTab(next);
    setResult(null);
    setError(null);
  }

  async function runCheck(endpoint: string, payload: unknown) {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CheckResultDTO>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to run check. Ensure API is running.");
    } finally {
      setLoading(false);
    }
  }

  function togglePerm(p: string) {
    setPermissions((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold">Threat Checkers</h1>
        <p className="text-muted-foreground">
          Rule-based, explainable awareness checks. Indicative results only — never a guarantee.
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2" role="tablist">
        {[
          { id: "LINK" as const, label: "Link Checker", icon: Link2 },
          { id: "MESSAGE" as const, label: "Message / SMS", icon: MessageSquareWarning },
          { id: "DIGITAL_ARREST" as const, label: "Digital Arrest", icon: PhoneOff },
          { id: "APP" as const, label: "App Safety", icon: Smartphone },
          { id: "SCREENSHOT" as const, label: "Screenshot OCR", icon: ImageUp },
          { id: "QR" as const, label: "QR Code", icon: QrCode },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <Button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              variant={tab === t.id ? "accent" : "outline"}
              onClick={() => switchTab(t.id)}
              className="justify-start sm:justify-center"
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </Button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
          {error}
        </div>
      )}

      {/* 1. LINK CHECKER */}
      {tab === "LINK" && (
        <Card>
          <CardHeader>
            <CardTitle>Link / URL Checker</CardTitle>
            <CardDescription>
              Detects typosquatting against Indian banks/UPI/govt sites, suspicious TLDs, shorteners,
              missing HTTPS, IP addresses, and `@` tricks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCheck("/api/check/link", { url });
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <Input
                placeholder="Paste suspicious link (e.g. http://onlinesb1-kyc.xyz/verify)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
              <Button type="submit" variant="accent" disabled={loading}>
                {loading ? "Checking..." : "Check Link"}
              </Button>
            </form>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-muted-foreground self-center">Try sample:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setUrl("http://onlinesb1-kyc.xyz/verify-pan")}
              >
                Fake SBI KYC Link
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setUrl("https://onlinesbi.sbi")}
              >
                Official SBI
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2. MESSAGE CHECKER */}
      {tab === "MESSAGE" && (
        <Card>
          <CardHeader>
            <CardTitle>Message Checker (SMS / WhatsApp / Email)</CardTitle>
            <CardDescription>
              Detects urgency, OTP/PIN requests, fake KYC/bill threats, authority claims, and Hindi/English scam patterns. Raw text is not saved by default.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCheck("/api/check/message", { text: msgText });
              }}
              className="space-y-3"
            >
              <textarea
                rows={4}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Paste the SMS, WhatsApp, or email text here..."
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                required
              />
              <Button type="submit" variant="accent" disabled={loading}>
                {loading ? "Analyzing..." : "Check Message"}
              </Button>
            </form>
            <div className="flex flex-wrap gap-2 text-xs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setMsgText(
                    "URGENT: Your bank KYC expired today. Account will be blocked within 2 hours. Share OTP at http://bit.ly/kyc"
                  )
                }
              >
                Sample Scam SMS (EN)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setMsgText("तुरंत सीबीआई से बात करें, किसी को मत बताना।")
                }
              >
                Sample Threat (HI)
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. DIGITAL ARREST CHECKER */}
      {tab === "DIGITAL_ARREST" && (
        <Card>
          <CardHeader>
            <CardTitle>Digital Arrest Call Checker</CardTitle>
            <CardDescription>{DIGITAL_ARREST_WARNING}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: "claimedAgency", label: "Did they claim to be Police, CBI, ED, TRAI, or Customs?" },
              { key: "videoCallUsed", label: "Did they keep you on a WhatsApp / Skype / Zoom video call?" },
              { key: "demandedMoneyOrTransfer", label: "Did they demand money for 'verification', 'bail', or a 'safe account'?" },
              { key: "toldToKeepSecret", label: "Did they tell you to keep the call secret from family?" },
              { key: "threatenedImmediateArrest", label: "Did they threaten immediate arrest or show a warrant?" },
              { key: "askedForPersonalDocsOrBank", label: "Did they ask for Aadhaar, PAN, or bank balance details?" },
            ].map((q) => (
              <label
                key={q.key}
                className="flex items-center gap-3 rounded-lg border border-border p-3 cursor-pointer hover:bg-secondary/40"
              >
                <input
                  type="checkbox"
                  checked={daFlags[q.key as keyof typeof daFlags]}
                  onChange={(e) =>
                    setDaFlags((prev) => ({ ...prev, [q.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-teal-600"
                />
                <span className="text-sm">{q.label}</span>
              </label>
            ))}
            <Button
              variant="accent"
              disabled={loading}
              onClick={() => void runCheck("/api/check/digital-arrest", daFlags)}
            >
              {loading ? "Evaluating..." : "Assess Call Risk"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* 4. APP SAFETY CHECKER */}
      {tab === "APP" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={appMode === "CHECKLIST" ? "accent" : "outline"}
              size="sm"
              onClick={() => setAppMode("CHECKLIST")}
            >
              Permission Checklist
            </Button>
            <Button
              type="button"
              variant={appMode === "APK_UPLOAD" ? "accent" : "outline"}
              size="sm"
              onClick={() => {
                setAppMode("APK_UPLOAD");
                setResult(null);
              }}
            >
              Upload APK for Static Analysis (Private)
            </Button>
          </div>

          {appMode === "APK_UPLOAD" ? (
            <ApkStaticAnalyzer />
          ) : (
        <Card>
          <CardHeader>
            <CardTitle>App Safety Checker (Checklist Only)</CardTitle>
            <CardDescription>
              Select where the app came from and which permissions it asks for.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">App Name (optional)</label>
                <Input
                  placeholder="e.g. e-Challan.apk"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Install Source</label>
                <select
                  value={installSource}
                  onChange={(e) => setInstallSource(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="GOOGLE_PLAY_OR_APP_STORE">Google Play / Apple App Store</option>
                  <option value="WHATSAPP_OR_TELEGRAM_APK">WhatsApp or Telegram APK</option>
                  <option value="SMS_LINK_APK">SMS Link APK</option>
                  <option value="BROWSER_DIRECT_APK">Direct Browser Download</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-lg border border-border p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isUnknownApk}
                onChange={(e) => setIsUnknownApk(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              <span className="text-sm">It is an `.apk` file or asked to &ldquo;Install unknown apps&rdquo;</span>
            </label>

            <div className="space-y-2">
              <p className="text-sm font-medium">Permissions requested by the app:</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMISSION_OPTIONS.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-center gap-2.5 rounded-lg border border-border p-2.5 text-xs sm:text-sm cursor-pointer hover:bg-secondary/40"
                  >
                    <input
                      type="checkbox"
                      checked={permissions.includes(p.key)}
                      onChange={() => togglePerm(p.key)}
                      className="h-4 w-4 accent-teal-600"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <Button
              variant="accent"
              disabled={loading}
              onClick={() =>
                void runCheck("/api/check/app", {
                  appName: appName || undefined,
                  installSource,
                  isUnknownApk,
                  permissions,
                })
              }
            >
              {loading ? "Checking..." : "Evaluate App Safety"}
            </Button>
          </CardContent>
        </Card>
          )}
        </div>
      )}

      {/* 5. SCREENSHOT OCR */}
      {tab === "SCREENSHOT" && <ScreenshotChecker />}

      {/* 6. QR CODE CHECKER */}
      {tab === "QR" && <QrChecker />}

      {result && (
        <RiskResultPanel
          result={result}
          inputPreview={tab === "LINK" ? url : tab === "MESSAGE" ? msgText : undefined}
        />
      )}
    </div>
  );
}
