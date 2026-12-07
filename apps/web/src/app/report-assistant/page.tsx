"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { APP_CONFIG } from "@cybershield/shared";
import {
  AlertTriangle,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Lock,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { detokenizeText, tokenizeSensitiveData, type TokenMap } from "@/lib/tokenizer";
import { useA11y, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const DRAFT_KEY = "cybershield_complaint_pack_v1";

interface ComplaintPack {
  incidentCategory: string;
  scamType: string;
  incidentDateTime: string;
  discoveryDateTime: string;
  contactChannel: string;
  scammerIdentifiers: {
    phones: string;
    upiIds: string;
    bankAccounts: string;
    links: string;
    socialHandles: string;
    appName: string;
  };
  moneyLost: {
    lostMoney: boolean;
    amount: string;
    paymentMethod: string;
    transactionIds: string;
    bankOrWallet: string;
    dateTime: string;
  };
  bankActionTaken: string;
  englishNarrative: string;
  evidenceChecklist: string[];
  victimDetails: {
    fullName: string;
    contactNumber: string;
    address: string;
  };
}

interface AssistantAnalysis {
  triageUrgent1930: boolean;
  distressDetected: boolean;
  assistantReply: string;
  nextQuestion: string | null;
  quickReplies: string[];
  pack: ComplaintPack;
}

const SPEECH_LANG: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
};

function detokenizePack(pack: ComplaintPack, map: TokenMap): ComplaintPack {
  return {
    ...pack,
    incidentCategory: detokenizeText(pack.incidentCategory, map),
    contactChannel: detokenizeText(pack.contactChannel, map),
    scammerIdentifiers: {
      phones: detokenizeText(pack.scammerIdentifiers.phones, map),
      upiIds: detokenizeText(pack.scammerIdentifiers.upiIds, map),
      bankAccounts: detokenizeText(pack.scammerIdentifiers.bankAccounts, map),
      links: detokenizeText(pack.scammerIdentifiers.links, map),
      socialHandles: detokenizeText(pack.scammerIdentifiers.socialHandles, map),
      appName: detokenizeText(pack.scammerIdentifiers.appName, map),
    },
    moneyLost: {
      ...pack.moneyLost,
      amount: detokenizeText(pack.moneyLost.amount, map),
      transactionIds: detokenizeText(pack.moneyLost.transactionIds, map),
      bankOrWallet: detokenizeText(pack.moneyLost.bankOrWallet, map),
    },
    englishNarrative: detokenizeText(pack.englishNarrative, map),
  };
}

function ReportAssistantInner() {
  const params = useSearchParams();
  const prefill = params.get("prefill") || "";
  const { locale } = useA11y();
  const { toast } = useToast();

  const [story, setStory] = useState(prefill);
  const [tokenMap, setTokenMap] = useState<TokenMap>({});
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AssistantAnalysis | null>(null);
  const [pack, setPack] = useState<ComplaintPack | null>(null);
  const [checkedEvidence, setCheckedEvidence] = useState<Record<number, boolean>>({});
  const [voiceOut, setVoiceOut] = useState(false);
  const [listening, setListening] = useState(false);
  const [disclaimer, setDisclaimer] = useState(
    "AI-assisted draft, please review before using. Field names on cybercrime.gov.in may change; always follow the portal's current form."
  );

  useEffect(() => {
    if (prefill) setStory(prefill);
  }, [prefill]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved && !prefill) {
        const parsed = JSON.parse(saved) as { pack?: ComplaintPack; checkedEvidence?: Record<number, boolean> };
        if (parsed.pack) setPack(parsed.pack);
        if (parsed.checkedEvidence) setCheckedEvidence(parsed.checkedEvidence);
      }
    } catch {
      // ignore
    }
  }, [prefill]);

  useEffect(() => {
    if (!pack) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ pack, checkedEvidence }));
    } catch {
      // ignore
    }
  }, [pack, checkedEvidence]);

  function speakText(text: string) {
    if (!voiceOut || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[locale] || "en-IN";
    window.speechSynthesis.speak(u);
  }

  function startMic() {
    if (typeof window === "undefined") return;
    const SR =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SR) {
      toast("Speech recognition is not supported in this browser; please type your story.", "info");
      return;
    }
    const rec = new SR() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = SPEECH_LANG[locale] || "en-IN";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const txt = e.results[0]?.[0]?.transcript || "";
      if (txt) setStory((prev) => (prev ? `${prev} ${txt}` : txt));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function analyzeStory(storyText: string) {
    const trimmed = storyText.trim();
    if (trimmed.length < 3) return;
    setLoading(true);
    try {
      // Tokenize client-side before leaving the browser
      const { tokenizedText, tokenMap: nextMap } = tokenizeSensitiveData(trimmed, tokenMap);
      setTokenMap(nextMap);

      const res = await apiFetch<{
        analysis: AssistantAnalysis;
        disclaimer: string;
      }>("/api/complaint-assistant/analyze", {
        method: "POST",
        body: JSON.stringify({ tokenizedStory: tokenizedText, locale }),
      });

      const restoredPack = detokenizePack(res.analysis.pack, nextMap);
      setAnalysis(res.analysis);
      setPack(restoredPack);
      setDisclaimer(res.disclaimer);
      speakText(res.analysis.assistantReply);
    } catch {
      toast("Could not reach the assistant. Call 1930 immediately if money was lost.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied`, "success");
    } catch {
      toast("Copy failed", "error");
    }
  }

  async function downloadPdf() {
    if (!pack) return;
    try {
      const res = await fetch(`${API_BASE}/api/complaint-assistant/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pack),
      });
      if (!res.ok) throw new Error("PDF error");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "CyberShield-Complaint-Pack.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast("PDF download failed—use Print or Copy All instead.", "error");
    }
  }

  const copyAllText = pack
    ? [
        `Incident Category (Suggestion): ${pack.incidentCategory}`,
        `Incident Date/Time: ${pack.incidentDateTime || "[Please confirm]"}`,
        `Contact Channel: ${pack.contactChannel || "[Please confirm]"}`,
        `Scammer Phone(s): ${pack.scammerIdentifiers.phones || "N/A"}`,
        `Scammer UPI ID(s): ${pack.scammerIdentifiers.upiIds || "N/A"}`,
        `Suspicious Link(s): ${pack.scammerIdentifiers.links || "N/A"}`,
        `Amount Lost: ${pack.moneyLost.amount || "N/A"}`,
        `Transaction / UTR ID(s): ${pack.moneyLost.transactionIds || "N/A"}`,
        `Narrative:\n${pack.englishNarrative}`,
      ].join("\n")
    : "";

  const bankScript = pack
    ? `Urgent Fraud Report: Unauthorised ${pack.moneyLost.paymentMethod || "UPI/Card"} transaction of ${pack.moneyLost.amount || "[Amount]"} (Ref: ${pack.moneyLost.transactionIds || "[UTR]"}). Please block my card/UPI immediately and log dispute for my 1930 / cybercrime.gov.in complaint.`
    : "";

  const familyNote = pack
    ? `Important family alert: I was targeted by a ${pack.scamType.replace(/_/g, " ")} scam. Please do not answer calls/links from ${pack.scammerIdentifiers.phones || pack.scammerIdentifiers.links || "unknown senders"} and never share OTPs or transfer money on video calls.`
    : "";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      {/* Header & Boundaries */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-3xl font-bold">Report with AI Help (Complaint Pack Builder)</h1>
          <Badge variant="outline" className="gap-1">
            <Lock className="h-3.5 w-3.5 text-accent" /> Client-Side PII Tokenization
          </Badge>
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-100 space-y-1">
          <p>
            <strong>Prepares a complaint pack only:</strong> {APP_CONFIG.name} never submits
            complaints, never tracks cases, never promises money recovery, and never gives legal
            advice.
          </p>
          <p>Never type OTPs, ATM/UPI PINs, CVVs, or banking passwords anywhere here.</p>
        </div>
      </div>

      {/* Story Input + Voice */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>1. Describe What Happened (Text or Voice)</CardTitle>
            <CardDescription>
              Speak or type in English, Hindi, or Kannada. Sensitive numbers are tokenized in your browser before analysis.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setVoiceOut((v) => !v)}
            aria-label="Toggle voice readback"
          >
            {voiceOut ? <Volume2 className="h-4 w-4 text-accent" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              size="lg"
              variant={listening ? "destructive" : "outline"}
              onClick={startMic}
              className="gap-2"
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5 text-accent" />}
              {listening ? "Listening..." : "Speak Your Story"}
            </Button>
            <span className="text-xs text-muted-foreground">
              Voice may be processed by your browser provider.
            </span>
          </div>

          <textarea
            rows={4}
            className="w-full rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Example: Yesterday I got a WhatsApp call claiming to be CBI and paid ₹15,000 to scam@okaxis (UTR42991022)..."
            value={story}
            onChange={(e) => setStory(e.target.value)}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              variant="accent"
              disabled={loading || story.trim().length < 3}
              onClick={() => void analyzeStory(story)}
            >
              <Send className="h-4 w-4" />
              {loading ? "Preparing Pack..." : "Analyse & Prepare Complaint Pack"}
            </Button>
            <a href="tel:1930">
              <Button variant="destructive">
                <PhoneCall className="h-4 w-4" /> Call 1930 Now
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Triage & Follow-up */}
      {analysis && (
        <Card className={analysis.triageUrgent1930 ? "border-red-400" : "border-accent"}>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              {analysis.triageUrgent1930 && <AlertTriangle className="h-5 w-5 text-red-600" />}
              Assistant Guidance
            </CardTitle>
            <CardDescription>{disclaimer}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed">{analysis.assistantReply}</p>
            {analysis.quickReplies.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {analysis.quickReplies.map((qr) => (
                  <Button
                    key={qr}
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const updated = `${story}\n${qr}`;
                      setStory(updated);
                      void analyzeStory(updated);
                    }}
                  >
                    {qr}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Structured Editable Complaint Pack */}
      {pack && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>2. Prepared Complaint Pack (Editable)</CardTitle>
              <CardDescription>
                AI-assisted draft, please review before using. Field names on cybercrime.gov.in may change.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void copyText(copyAllText, "Full pack")}>
                <Copy className="h-4 w-4" /> Copy All
              </Button>
              <Button size="sm" variant="accent" onClick={() => void downloadPdf()}>
                <Download className="h-4 w-4" /> Download PDF
              </Button>
              <a href={APP_CONFIG.cybercrimePortal} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline">
                  Open cybercrime.gov.in <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {[
              { label: "Incident Category (Suggestion — verify on portal)", value: pack.incidentCategory, onChange: (v: string) => setPack({ ...pack, incidentCategory: v }) },
              { label: "Incident Date & Time", value: pack.incidentDateTime, onChange: (v: string) => setPack({ ...pack, incidentDateTime: v }) },
              { label: "Contact Channel", value: pack.contactChannel, onChange: (v: string) => setPack({ ...pack, contactChannel: v }) },
              { label: "Scammer Phone(s)", value: pack.scammerIdentifiers.phones, onChange: (v: string) => setPack({ ...pack, scammerIdentifiers: { ...pack.scammerIdentifiers, phones: v } }) },
              { label: "Scammer UPI ID(s)", value: pack.scammerIdentifiers.upiIds, onChange: (v: string) => setPack({ ...pack, scammerIdentifiers: { ...pack.scammerIdentifiers, upiIds: v } }) },
              { label: "Suspicious Link(s)", value: pack.scammerIdentifiers.links, onChange: (v: string) => setPack({ ...pack, scammerIdentifiers: { ...pack.scammerIdentifiers, links: v } }) },
              { label: "Amount Lost", value: pack.moneyLost.amount, onChange: (v: string) => setPack({ ...pack, moneyLost: { ...pack.moneyLost, amount: v } }) },
              { label: "Transaction / UTR ID(s)", value: pack.moneyLost.transactionIds, onChange: (v: string) => setPack({ ...pack, moneyLost: { ...pack.moneyLost, transactionIds: v } }) },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-muted-foreground">{field.label}</label>
                  <button
                    type="button"
                    className="text-xs text-accent hover:underline"
                    onClick={() => void copyText(field.value, field.label)}
                  >
                    Copy
                  </button>
                </div>
                <Input
                  value={field.value}
                  placeholder="Please confirm"
                  onChange={(e) => field.onChange(e.target.value)}
                />
              </div>
            ))}

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground">
                  Chronological Narrative (English — Editable)
                </label>
                <button
                  type="button"
                  className="text-xs text-accent hover:underline"
                  onClick={() => void copyText(pack.englishNarrative, "Narrative")}
                >
                  Copy
                </button>
              </div>
              <textarea
                rows={4}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm"
                value={pack.englishNarrative}
                onChange={(e) => setPack({ ...pack, englishNarrative: e.target.value })}
              />
            </div>

            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-muted-foreground">Evidence Checklist</p>
              {pack.evidenceChecklist.map((item, idx) => (
                <label key={idx} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(checkedEvidence[idx])}
                    onChange={(e) =>
                      setCheckedEvidence((prev) => ({ ...prev, [idx]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-teal-600"
                  />
                  <CheckSquare className="h-4 w-4 text-accent shrink-0" />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2 pt-4 border-t border-border">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Short Bank Call / Email Script</span>
                  <Button size="sm" variant="ghost" onClick={() => void copyText(bankScript, "Bank script")}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="rounded-lg bg-secondary/40 p-3 text-xs leading-relaxed">{bankScript}</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Alert Message for Family</span>
                  <Button size="sm" variant="ghost" onClick={() => void copyText(familyNote, "Family alert")}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="rounded-lg bg-secondary/40 p-3 text-xs leading-relaxed">{familyNote}</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Link href="/contact" className="text-xs text-muted-foreground hover:underline inline-flex items-center gap-1">
                <Flag className="h-3.5 w-3.5" /> Report a problem with this assistant
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function ReportAssistantPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-12 text-sm">Loading assistant...</div>}>
      <ReportAssistantInner />
    </Suspense>
  );
}
