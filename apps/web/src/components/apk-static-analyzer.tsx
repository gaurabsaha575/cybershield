"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  FileArchive,
  FileWarning,
  Lock,
  PhoneCall,
  Printer,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { STATIC_ANALYSIS_DISCLAIMER } from "@/lib/apk/apkScorer";
import type { ApkRuleOverride, ApkStaticReport, WorkerMessage } from "@/lib/apk/types";
import { useA11y } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const WORKER_TIMEOUT_MS = 25_000;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ApkStaticAnalyzer() {
  const { locale } = useA11y();
  const workerRef = useRef<Worker | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState({ pct: 0, message: "" });
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ApkStaticReport | null>(null);
  const [ruleOverrides, setRuleOverrides] = useState<ApkRuleOverride[]>([]);

  useEffect(() => {
    apiFetch<{ rules: ApkRuleOverride[] }>("/api/check/apk-rules", {}, true)
      .then((res) => setRuleOverrides(res.rules || []))
      .catch(() => setRuleOverrides([]));

    return () => {
      workerRef.current?.terminate();
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  function cancelAnalysis() {
    workerRef.current?.terminate();
    workerRef.current = null;
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    setAnalyzing(false);
    setProgress({ pct: 0, message: "Analysis cancelled." });
  }

  async function handleFile(file: File) {
    setError(null);
    setReport(null);
    setAnalyzing(true);
    setProgress({ pct: 5, message: `Reading ${file.name} into browser memory...` });

    try {
      const buffer = await file.arrayBuffer();
      workerRef.current?.terminate();
      const worker = new Worker(new URL("../workers/apkAnalyzer.worker.ts", import.meta.url));
      workerRef.current = worker;

      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        worker.terminate();
        setAnalyzing(false);
        setError("Analysis timed out after 25 seconds. The file may be too complex or malformed.");
      }, WORKER_TIMEOUT_MS);

      worker.onmessage = (ev: MessageEvent<WorkerMessage>) => {
        const msg = ev.data;
        if (msg.type === "progress") {
          setProgress({ pct: msg.pct, message: msg.message });
        } else if (msg.type === "result") {
          if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
          worker.terminate();
          setAnalyzing(false);
          setReport(msg.report);
        } else if (msg.type === "error") {
          if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
          worker.terminate();
          setAnalyzing(false);
          setError(msg.message);
        }
      };

      worker.onerror = () => {
        if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
        worker.terminate();
        setAnalyzing(false);
        setError("Browser worker failed while inspecting this APK.");
      };

      worker.postMessage(
        { fileName: file.name, buffer, locale, ruleOverrides },
        [buffer]
      );
    } catch {
      setAnalyzing(false);
      setError("Could not read the selected file.");
    }
  }

  const reportPrefill = report
    ? encodeURIComponent(
        `Suspicious APK file analyzed: ${report.archive.fileName} (Package: ${report.manifest.packageName}, SHA-256: ${report.archive.sha256}, Risk: ${report.riskLevel} ${report.score}/100).`
      )
    : "";

  return (
    <div className="space-y-6">
      {/* Privacy & Static Disclaimer Banner */}
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex items-start gap-3 text-xs sm:text-sm">
        <Lock className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-foreground">
            Your file stays on your device (100% browser-side Web Worker)
          </p>
          <p className="text-muted-foreground">
            The APK is never uploaded, installed, or executed. {STATIC_ANALYSIS_DISCLAIMER}
          </p>
        </div>
      </div>

      {/* Drag and Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragging ? "border-accent bg-accent/10" : "border-border bg-card/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".apk,.aab,.xapk,.apks,.zip"
          className="hidden"
          aria-label="Upload APK file for static analysis"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <UploadCloud className="h-10 w-10 text-accent mx-auto mb-3" />
        <p className="font-semibold text-base">Drop an Android .apk file here or choose from device</p>
        <p className="text-xs text-muted-foreground mt-1 mb-4">
          Max 150 MB • ZIP-bomb protected • Supports standard Android .apk files
        </p>
        <Button
          type="button"
          variant="accent"
          disabled={analyzing}
          onClick={() => fileInputRef.current?.click()}
        >
          <FileArchive className="mr-2 h-4 w-4" /> Select APK File
        </Button>
      </div>

      {/* Progress Bar */}
      {analyzing && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">{progress.message}</span>
              <div className="flex items-center gap-2">
                <span>{progress.pct}%</span>
                <Button type="button" size="sm" variant="ghost" onClick={cancelAnalysis}>
                  <X className="h-4 w-4 mr-1" /> Cancel
                </Button>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Friendly Error */}
      {error && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex items-start gap-3 text-sm text-red-700 dark:text-red-300">
          <FileWarning className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Could not inspect file</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Report */}
      {report && (
        <div className="space-y-6 print:space-y-4">
          <Card className="border-2 border-accent/40">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        report.riskLevel === "CRITICAL"
                          ? "critical"
                          : report.riskLevel === "HIGH"
                            ? "high"
                            : report.riskLevel === "MEDIUM"
                              ? "medium"
                              : "low"
                      }
                    >
                      {report.riskLevel} ({report.score}/100)
                    </Badge>
                    <Badge variant="outline">Indicative Static Analysis</Badge>
                  </div>
                  <CardTitle className="pt-1">
                    {report.manifest.appLabel || report.archive.fileName}
                  </CardTitle>
                  <CardDescription>
                    Package: <code className="font-mono text-xs">{report.manifest.packageName}</code> •{" "}
                    {formatBytes(report.archive.fileSizeBytes)} • {report.archive.dexFiles.length} DEX file(s)
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                  <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="mr-1.5 h-4 w-4" /> Export PDF
                  </Button>
                  <Link href={`/report-assistant?prefill=${reportPrefill}`}>
                    <Button type="button" variant="destructive" size="sm">
                      Report this
                    </Button>
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-amber-900 dark:text-amber-200">
                {report.disclaimer}
              </p>

              {/* What this app could do */}
              <div>
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-1.5">
                  {report.riskLevel === "LOW" ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-red-500" />
                  )}
                  What this app could do (Capabilities)
                </h3>
                {report.capabilitiesPlain.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No high-risk capability combinations were flagged in the static manifest or DEX strings.
                  </p>
                ) : (
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    {report.capabilitiesPlain.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Illustrative Attack Story */}
          {report.attackStory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Illustrative Attack Story (How these capabilities could chain together)
                </CardTitle>
                <CardDescription>
                  Educational illustration based on static declarations — not observed runtime behaviour.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {report.attackStory.map((st) => (
                  <div key={st.stepNumber} className="rounded-lg border border-border p-3 space-y-1">
                    <Badge variant="secondary">Step {st.stepNumber}</Badge>
                    <p className="font-semibold text-sm">{st.title}</p>
                    <p className="text-xs text-muted-foreground">{st.detail}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Evidence List */}
          {report.evidence.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Triggered Indicators &amp; Evidence ({report.evidence.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {report.evidence.map((ev, i) => (
                  <div key={i} className="rounded-lg border border-border p-3 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        {ev.title}
                      </span>
                      <Badge variant="outline">+{ev.severityWeight}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{ev.explanation}</p>
                    <p className="text-[11px] font-mono text-muted-foreground">
                      Evidence: {ev.sourceLocation}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Permission Table + Manifest / Signing Metadata */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Requested Permissions ({report.permissionTable.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="max-h-72 overflow-y-auto space-y-2 text-xs">
                {report.permissionTable.length === 0 ? (
                  <p className="text-muted-foreground">No permissions declared in AndroidManifest.xml.</p>
                ) : (
                  report.permissionTable.map((row) => (
                    <div key={row.permission} className="border-b border-border pb-2 last:border-0">
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-mono break-all">{row.permission.replace("android.permission.", "")}</code>
                        <Badge variant={row.risk === "HIGH" ? "critical" : row.risk === "MEDIUM" ? "medium" : "low"}>
                          {row.risk}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground mt-0.5">{row.note}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Signing, Hashes &amp; Defanged Indicators</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div>
                  <span className="font-semibold">APK SHA-256:</span>{" "}
                  <code className="font-mono break-all text-muted-foreground">{report.archive.sha256}</code>
                </div>
                <div>
                  <span className="font-semibold">Signing:</span>{" "}
                  <span className="text-muted-foreground">
                    v1: {report.signing.hasV1 ? "Yes" : "No"} • v2/v3: {report.signing.hasV2OrV3 ? "Yes" : "No"}
                    {report.signing.isAndroidDebug ? " • ANDROID DEBUG CERT" : ""}
                    {report.signing.isSelfSigned ? " • Self-signed" : ""}
                  </span>
                </div>
                {report.dex.telegramBotUrls.length > 0 && (
                  <div>
                    <span className="font-semibold text-red-500">Telegram Endpoints (defanged):</span>
                    <ul className="font-mono text-muted-foreground list-disc list-inside">
                      {report.dex.telegramBotUrls.map((u, i) => (
                        <li key={i} className="break-all">{u}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {report.dex.defangedUrls.length > 0 && (
                  <div>
                    <span className="font-semibold">Extracted URLs (defanged):</span>
                    <ul className="font-mono text-muted-foreground list-disc list-inside">
                      {report.dex.defangedUrls.slice(0, 8).map((u, i) => (
                        <li key={i} className="break-all">{u}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {report.dex.sensitiveApis.length > 0 && (
                  <div>
                    <span className="font-semibold">Sensitive API References:</span>{" "}
                    <span className="font-mono text-muted-foreground">{report.dex.sensitiveApis.join(", ")}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recommended Actions */}
          <Card className="border-accent/40">
            <CardHeader>
              <CardTitle className="text-base">Recommended Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                {report.recommendedActions.map((act, i) => (
                  <li key={i}>{act}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 print:hidden">
                <a href="tel:1930">
                  <Button variant="destructive" size="sm">
                    <PhoneCall className="mr-1.5 h-4 w-4" /> Call 1930
                  </Button>
                </a>
                <Link href="/panic">
                  <Button variant="outline" size="sm">Open Panic Mode</Button>
                </Link>
                <Link href="/learn/apk-files-on-whatsapp-and-sms">
                  <Button variant="outline" size="sm">
                    <BookOpen className="mr-1.5 h-4 w-4" /> Learn About Fake APK Scams
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
