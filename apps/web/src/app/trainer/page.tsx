"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Flag,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface CharacterItem {
  id: string;
  slug: string;
  title: LocalizedJson;
  openingLine: LocalizedJson;
  tacticsJson: string[];
  fallbackScriptSlug: string;
}

interface ChatTurn {
  role: "user" | "scammer";
  text: string;
  turn: number;
}

interface DebriefData {
  score: number;
  category_scores: {
    verification: number;
    emotional_control: number;
    data_protection: number;
    reporting: number;
  };
  outcome: "resisted" | "partially_resisted" | "fell_for_it";
  failure_points: Array<{
    turn: number;
    what_user_did: string;
    why_risky: string;
    better_response: string;
  }>;
  red_flags_used_by_scammer: string[];
  strong_moments: string[];
  tips: string[];
  recommended_lessons: string[];
}

const SPEECH_LANG: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
};

export default function TrainerPage() {
  const { locale } = useA11y();
  const { toast } = useToast();

  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [selected, setSelected] = useState<CharacterItem | null>(null);
  const [transcript, setTranscript] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [turn, setTurn] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ended, setEnded] = useState(false);
  const [distress, setDistress] = useState(false);
  const [sharedSensitiveData, setSharedSensitiveData] = useState(false);
  const [debrief, setDebrief] = useState<DebriefData | null>(null);
  const [voiceOut, setVoiceOut] = useState(false);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    apiFetch<{ characters: CharacterItem[] }>("/api/trainer/characters")
      .then((res) => setCharacters(res.characters))
      .catch(() => setCharacters([]));
  }, []);

  function speakText(text: string) {
    if (!voiceOut || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/<END_SCENE>/g, ""));
    utter.lang = SPEECH_LANG[locale] || "en-IN";
    window.speechSynthesis.speak(utter);
  }

  function startSession(char: CharacterItem) {
    const opening = pickLocaleText(char.openingLine, locale);
    setSelected(char);
    setTranscript([{ role: "scammer", text: opening, turn: 1 }]);
    setTurn(1);
    setEnded(false);
    setDistress(false);
    setSharedSensitiveData(false);
    setDebrief(null);
    speakText(opening);
  }

  function startVoiceInput() {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      toast("Voice input not supported in this browser; please type below.", "info");
      return;
    }

    const rec = new SpeechRec() as {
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
      const spoken = e.results[0]?.[0]?.transcript || "";
      if (spoken) setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function sendTurn(textOverride?: string) {
    if (!selected || loading || ended) return;
    const msg = (textOverride ?? input).trim();
    if (!msg) return;

    const userTurn: ChatTurn = { role: "user", text: msg, turn };
    const nextTranscript = [...transcript, userTurn];
    setTranscript(nextTranscript);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<{
        reply: string;
        ended: boolean;
        distressTriggered: boolean;
        sharedSensitiveData: boolean;
      }>("/api/trainer/turn", {
        method: "POST",
        body: JSON.stringify({
          characterSlug: selected.slug,
          turnNumber: turn,
          userMessage: msg,
          locale,
        }),
      });

      const cleanReply = res.reply.replace(/<END_SCENE>/g, "").trim();
      const updatedTranscript: ChatTurn[] = [
        ...nextTranscript,
        { role: "scammer", text: cleanReply, turn: turn + 1 },
      ];
      setTranscript(updatedTranscript);
      if (res.sharedSensitiveData) setSharedSensitiveData(true);
      if (res.distressTriggered) setDistress(true);
      speakText(cleanReply);

      if (res.ended || turn >= 12) {
        setEnded(true);
        await requestDebrief(selected.slug, updatedTranscript, res.sharedSensitiveData || sharedSensitiveData);
      } else {
        setTurn((t) => t + 1);
      }
    } catch {
      toast("Trainer connection error. Try the scripted simulation fallback.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function requestDebrief(
    slug: string,
    finalTranscript: ChatTurn[],
    sensitiveFlag: boolean
  ) {
    setLoading(true);
    try {
      const res = await apiFetch<{ debrief: DebriefData }>("/api/trainer/debrief", {
        method: "POST",
        body: JSON.stringify({
          characterSlug: slug,
          sharedSensitiveData: sensitiveFlag,
          transcript: finalTranscript,
        }),
      });
      setDebrief(res.debrief);
      setEnded(true);
    } catch {
      toast("Could not load debrief", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">AI Roleplay Scam Trainer</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Practice responding to realistic fraud tactics in a safe simulator. Never type real OTPs, Aadhaar, or bank details.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="critical">SIMULATION</Badge>
          <Badge variant="outline">AI-generated, indicative only</Badge>
        </div>
      </div>

      {!selected ? (
        <div className="grid gap-5 md:grid-cols-2">
          {characters.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-lg">{pickLocaleText(c.title, locale)}</CardTitle>
                <CardDescription>
                  Tactics: {(c.tacticsJson || []).slice(0, 3).join(" • ")}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button variant="accent" onClick={() => startSession(c)}>
                  <Bot className="h-4 w-4" /> Start Roleplay
                </Button>
                <Link href={`/scenarios/${c.fallbackScriptSlug}`}>
                  <Button variant="outline">Scripted Mode (No AI)</Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {distress && (
            <div
              role="alert"
              className="rounded-xl border border-red-400 bg-red-50 dark:bg-red-950/50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-950 dark:text-red-100"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Simulation paused. If this is really happening, call 1930 and your bank immediately.
              </div>
              <div className="flex gap-2">
                <a href="tel:1930">
                  <Button variant="destructive" size="sm"><PhoneCall className="h-4 w-4" /> Call 1930</Button>
                </a>
                <Link href="/report-help">
                  <Button variant="outline" size="sm">Open Panic / Report Guide</Button>
                </Link>
              </div>
            </div>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
              <div>
                <CardTitle className="text-base">{pickLocaleText(selected.title, locale)}</CardTitle>
                <CardDescription>Turn {turn} / 12 • Never enter real personal details</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setVoiceOut((v) => !v)}
                  aria-label="Toggle voice output"
                  title="Toggle voice output"
                >
                  {voiceOut ? <Volume2 className="h-4 w-4 text-accent" /> : <VolumeX className="h-4 w-4" />}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void requestDebrief(selected.slug, transcript, sharedSensitiveData)}
                  disabled={ended || loading}
                >
                  End &amp; Debrief
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelected(null)}
                >
                  Switch Character
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-4">
              <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
                {transcript.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3 text-sm max-w-[85%] ${
                      m.role === "user"
                        ? "ml-auto bg-primary text-primary-foreground"
                        : "bg-secondary/60 border border-border"
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-wide opacity-70 mb-1">
                      {m.role === "user" ? "You" : "Simulated Scammer"}
                    </p>
                    <p className="leading-relaxed">{m.text}</p>
                  </div>
                ))}
              </div>

              {!ended && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendTurn();
                  }}
                  className="flex flex-wrap gap-2 pt-3 border-t border-border"
                >
                  <Button
                    type="button"
                    variant={listening ? "destructive" : "outline"}
                    size="icon"
                    onClick={startVoiceInput}
                    aria-label="Voice input"
                    title="Voice input (may be processed by browser)"
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </Button>
                  <Input
                    className="flex-1 min-w-[200px]"
                    placeholder="Type your response (or use mic)..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                  />
                  <Button type="submit" variant="accent" disabled={loading || !input.trim()}>
                    <Send className="h-4 w-4" /> Send
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => void sendTurn("STOP, I am hanging up and calling 1930.")}
                    disabled={loading}
                  >
                    Hang up &amp; Call 1930
                  </Button>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-1">
                <span>Voice may be processed by your browser provider.</span>
                <Link href="/contact" className="inline-flex items-center gap-1 hover:underline">
                  <Flag className="h-3.5 w-3.5" /> Report a problem with this simulation
                </Link>
              </div>
            </CardContent>
          </Card>

          {debrief && (
            <Card className="border-accent">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-2xl">Trainer Debrief — {debrief.score}/100</CardTitle>
                  <Badge variant={debrief.outcome === "resisted" ? "low" : debrief.outcome === "partially_resisted" ? "medium" : "critical"}>
                    {debrief.outcome.replace(/_/g, " ").toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 text-sm">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(debrief.category_scores).map(([k, v]) => (
                    <div key={k} className="rounded-lg border border-border p-3 text-center">
                      <p className="text-xs text-muted-foreground capitalize">{k.replace("_", " ")}</p>
                      <p className="text-xl font-bold mt-1">{v}/100</p>
                    </div>
                  ))}
                </div>

                {debrief.failure_points.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold flex items-center gap-1.5 text-red-600">
                      <ShieldAlert className="h-4 w-4" /> Key Risk Moments
                    </h4>
                    {debrief.failure_points.map((fp, i) => (
                      <div key={i} className="rounded-lg border border-red-300/70 bg-red-50/50 dark:border-red-900 dark:bg-red-950/30 p-3 text-xs space-y-1">
                        <p><strong>Turn {fp.turn}:</strong> {fp.what_user_did}</p>
                        <p className="text-muted-foreground">{fp.why_risky}</p>
                        <p className="text-green-700 dark:text-green-300"><strong>Better response:</strong> {fp.better_response}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <h4 className="font-semibold">Coaching Tips</h4>
                  <ul className="list-disc pl-5 text-xs sm:text-sm text-muted-foreground space-y-1">
                    {debrief.tips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="accent" onClick={() => startSession(selected)}>
                    Practice Again
                  </Button>
                  <Link href="/learn">
                    <Button variant="outline">Review Lessons</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
