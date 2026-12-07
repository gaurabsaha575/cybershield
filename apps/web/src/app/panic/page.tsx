"use client";

import { useEffect, useState } from "react";
import { APP_CONFIG, type IncidentType } from "@cybershield/shared";
import {
  AlertOctagon,
  Clock,
  Copy,
  Download,
  ExternalLink,
  PhoneCall,
  Printer,
  RotateCcw,
} from "lucide-react";
import {
  buildBankEmailDraft,
  buildComplaintSummaryDraft,
  formatCountdown,
  PANIC_INCIDENT_META,
  type PanicDraftInputs,
} from "@/lib/panicHelpers";
import { useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const STORAGE_KEY = "cybershield_panic_state_v1";
const GOLDEN_HOUR_SEC = 7200; // 2 hours

export default function PanicModePage() {
  const { toast } = useToast();
  const [incidentType, setIncidentType] = useState<IncidentType>("MONEY_LOST");
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(GOLDEN_HOUR_SEC);
  const [draftInputs, setDraftInputs] = useState<PanicDraftInputs>({
    incidentType: "MONEY_LOST",
    amount: "",
    utrOrRef: "",
    bankOrApp: "",
    dateTime: "",
    notes: "",
  });

  // Restore saved progress locally
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          incidentType?: IncidentType;
          checkedSteps?: Record<string, boolean>;
          draftInputs?: PanicDraftInputs;
          startedAt?: number;
        };
        if (parsed.incidentType && PANIC_INCIDENT_META[parsed.incidentType]) {
          setIncidentType(parsed.incidentType);
        }
        if (parsed.checkedSteps) setCheckedSteps(parsed.checkedSteps);
        if (parsed.draftInputs) setDraftInputs(parsed.draftInputs);
        if (parsed.startedAt) {
          const elapsed = Math.floor((Date.now() - parsed.startedAt) / 1000);
          setSecondsLeft(Math.max(0, GOLDEN_HOUR_SEC - elapsed));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      const existing = localStorage.getItem(STORAGE_KEY);
      const startedAt = existing ? JSON.parse(existing).startedAt || Date.now() : Date.now();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ incidentType, checkedSteps, draftInputs, startedAt })
      );
    } catch {
      // ignore
    }
  }, [incidentType, checkedSteps, draftInputs]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const currentMeta = PANIC_INCIDENT_META[incidentType];
  const bankDraft = buildBankEmailDraft({ ...draftInputs, incidentType });
  const complaintDraft = buildComplaintSummaryDraft({ ...draftInputs, incidentType });

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied to clipboard`, "success");
    } catch {
      toast("Copy failed—please select and copy manually.", "error");
    }
  }

  function resetProgress() {
    setCheckedSteps({});
    setSecondsLeft(GOLDEN_HOUR_SEC);
    localStorage.removeItem(STORAGE_KEY);
    toast("Panic checklist reset", "info");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      {/* Urgent Header */}
      <div className="rounded-2xl border-2 border-red-400 bg-red-50 dark:border-red-900 dark:bg-red-950/40 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-bold text-sm uppercase tracking-wider">
              <AlertOctagon className="h-5 w-5" /> Panic Mode — Immediate Action Guide
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-red-950 dark:text-red-50">
              Act Fast Within the Golden Hour
            </h1>
          </div>
          <Badge variant="critical" className="text-base px-4 py-1.5 gap-2">
            <Clock className="h-4 w-4" /> Golden Hour: {formatCountdown(secondsLeft)}
          </Badge>
        </div>

        <p className="text-xs sm:text-sm text-red-900 dark:text-red-200">
          <strong>Important:</strong> {APP_CONFIG.name} is an awareness tool only—it does{" "}
          <strong>not</strong> file complaints, access bank systems, or recover money. Use the
          official actions below immediately.
        </p>

        <div className="flex flex-wrap gap-3">
          <a href="tel:1930">
            <Button variant="destructive" size="lg">
              <PhoneCall className="h-4 w-4" /> Call 1930 Now
            </Button>
          </a>
          <a href={APP_CONFIG.cybercrimePortal} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="lg">
              Open cybercrime.gov.in <ExternalLink className="h-4 w-4" />
            </Button>
          </a>
          <Button variant="ghost" size="lg" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print Checklist
          </Button>
          <a
            href={`${API_BASE}/api/reports/guides/${incidentType}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="lg">
              <Download className="h-4 w-4" /> Download PDF
            </Button>
          </a>
          <a href="/report-assistant">
            <Button variant="accent" size="lg">
              Report with AI Help
            </Button>
          </a>
        </div>
      </div>

      {/* Incident Type Picker */}
      <div className="space-y-2">
        <p className="text-sm font-semibold">1. Select what happened:</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(PANIC_INCIDENT_META) as IncidentType[]).map((key) => (
            <Button
              key={key}
              variant={incidentType === key ? "accent" : "outline"}
              className="h-auto py-3 px-4 justify-start text-left whitespace-normal"
              onClick={() => {
                setIncidentType(key);
                setDraftInputs((prev) => ({ ...prev, incidentType: key }));
              }}
            >
              {PANIC_INCIDENT_META[key].label}
            </Button>
          ))}
        </div>
      </div>

      {/* Ordered Checklist */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>2. Ordered Action Checklist</CardTitle>
            <CardDescription>Progress is saved locally in your browser.</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={resetProgress}>
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentMeta.checklist.map((step, idx) => {
            const stepKey = `${incidentType}_${idx}`;
            const checked = Boolean(checkedSteps[stepKey]);
            return (
              <label
                key={stepKey}
                className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  checked ? "bg-green-50/60 border-green-300 dark:bg-green-950/20 dark:border-green-900" : "border-border"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setCheckedSteps((prev) => ({ ...prev, [stepKey]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-teal-600"
                />
                <span className={`text-sm leading-relaxed ${checked ? "line-through text-muted-foreground" : ""}`}>
                  <strong>Step {idx + 1}:</strong> {step}
                </span>
              </label>
            );
          })}
        </CardContent>
      </Card>

      {/* Copy-Ready Drafts */}
      <Card>
        <CardHeader>
          <CardTitle>3. Copy-Ready Bank &amp; Complaint Drafts</CardTitle>
          <CardDescription>
            Fill optional details below (kept in your browser only) to personalise your bank freeze email and complaint summary.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Bank / UPI App (e.g. SBI)"
              value={draftInputs.bankOrApp}
              onChange={(e) => setDraftInputs((p) => ({ ...p, bankOrApp: e.target.value }))}
            />
            <Input
              placeholder="Amount (e.g. ₹15,000)"
              value={draftInputs.amount}
              onChange={(e) => setDraftInputs((p) => ({ ...p, amount: e.target.value }))}
            />
            <Input
              placeholder="UTR / Transaction ID"
              value={draftInputs.utrOrRef}
              onChange={(e) => setDraftInputs((p) => ({ ...p, utrOrRef: e.target.value }))}
            />
            <Input
              placeholder="Date & Time"
              value={draftInputs.dateTime}
              onChange={(e) => setDraftInputs((p) => ({ ...p, dateTime: e.target.value }))}
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Bank Freeze Email / Call Script</h4>
                <Button size="sm" variant="outline" onClick={() => void copyText(bankDraft, "Bank script")}>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
              <pre className="rounded-lg border border-border bg-secondary/40 p-3 text-xs whitespace-pre-wrap font-sans leading-relaxed">
                {bankDraft}
              </pre>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Cybercrime Portal Summary</h4>
                <Button size="sm" variant="outline" onClick={() => void copyText(complaintDraft, "Complaint summary")}>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
              <pre className="rounded-lg border border-border bg-secondary/40 p-3 text-xs whitespace-pre-wrap font-sans leading-relaxed">
                {complaintDraft}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
