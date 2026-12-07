"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  FileWarning,
  IndianRupee,
  PhoneCall,
  ShieldAlert,
  Smartphone,
  Video,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ScenarioChoice {
  id: string;
  label: string;
  nextNodeId: string;
  points: number;
  feedback: string;
  caughtRedFlag?: string;
  missedRedFlag?: string;
}

interface ScenarioNode {
  prompt: string;
  senderName?: string;
  senderRole?: string;
  badgeId?: string;
  timerSec?: number;
  warrantTitle?: string;
  warrantBody?: string;
  upiAmount?: string;
  upiMerchant?: string;
  apkName?: string;
  permissions?: string[];
  redFlagsInStep?: string[];
  choices: ScenarioChoice[];
}

interface ScenarioDetail {
  id: string;
  slug: string;
  threatType: string;
  title: LocalizedJson;
  description: LocalizedJson;
  nodesJson: {
    channelType: "VIDEO_CALL" | "UPI_COLLECT" | "APP_INSTALL" | "COURIER_CHAT" | "JOB_CHAT" | "SMS_INBOX";
    startNodeId: string;
    nodes: Record<string, ScenarioNode>;
  };
}

interface TimelineItem {
  nodeId: string;
  prompt: string;
  choiceId: string;
  choiceLabel: string;
  points: number;
  feedback: string;
}

export default function ScenarioRunnerPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale } = useA11y();
  const { toast } = useToast();

  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string>("");
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [caughtFlags, setCaughtFlags] = useState<string[]>([]);
  const [missedFlags, setMissedFlags] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [typing, setTyping] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [showWarrant, setShowWarrant] = useState(false);

  useEffect(() => {
    apiFetch<{ scenario: ScenarioDetail }>(`/api/scenarios/${slug}`)
      .then((res) => {
        setScenario(res.scenario);
        const startId = res.scenario.nodesJson.startNodeId;
        setCurrentNodeId(startId);
        const startNode = res.scenario.nodesJson.nodes[startId];
        setSecondsLeft(startNode?.timerSec ?? null);
        setShowWarrant(Boolean(startNode?.warrantTitle));
      })
      .catch(() => setScenario(null));
  }, [slug]);

  useEffect(() => {
    if (finished || secondsLeft === null || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => (s !== null && s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [finished, secondsLeft]);

  async function choose(choice: ScenarioChoice) {
    if (!scenario) return;
    const node = scenario.nodesJson.nodes[currentNodeId];
    if (!node) return;

    const nextTimeline: TimelineItem[] = [
      ...timeline,
      {
        nodeId: currentNodeId,
        prompt: node.prompt,
        choiceId: choice.id,
        choiceLabel: choice.label,
        points: choice.points,
        feedback: choice.feedback,
      },
    ];
    setTimeline(nextTimeline);

    const nextCaught = new Set(caughtFlags);
    const nextMissed = new Set(missedFlags);
    if (choice.caughtRedFlag) nextCaught.add(choice.caughtRedFlag);
    if (choice.missedRedFlag) nextMissed.add(choice.missedRedFlag);
    if (choice.points >= 70 && node.redFlagsInStep) {
      node.redFlagsInStep.forEach((f) => nextCaught.add(f));
    } else if (choice.points === 0 && node.redFlagsInStep) {
      node.redFlagsInStep.forEach((f) => nextMissed.add(f));
    }
    setCaughtFlags(Array.from(nextCaught));
    setMissedFlags(Array.from(nextMissed));

    if (choice.nextNodeId === "END" || !scenario.nodesJson.nodes[choice.nextNodeId]) {
      setFinished(true);
      setShowWarrant(false);
      try {
        const res = await apiFetch<{
          redFlagsCaught?: string[];
          redFlagsMissed?: string[];
        }>(`/api/scenarios/${scenario.id}/submit`, {
          method: "POST",
          body: JSON.stringify({
            path: nextTimeline.map((p) => ({ nodeId: p.nodeId, choiceId: p.choiceId })),
          }),
        });
        if (res.redFlagsCaught) setCaughtFlags(res.redFlagsCaught);
        if (res.redFlagsMissed) setMissedFlags(res.redFlagsMissed);
        toast("Simulation debrief saved!", "success");
      } catch {
        // Offline / unauthenticated still gets full local debrief
      }
    } else {
      setTyping(true);
      setShowWarrant(false);
      setTimeout(() => {
        const nextNode = scenario.nodesJson.nodes[choice.nextNodeId];
        setCurrentNodeId(choice.nextNodeId);
        setSecondsLeft(nextNode?.timerSec ?? null);
        setShowWarrant(Boolean(nextNode?.warrantTitle));
        setTyping(false);
      }, 450);
    }
  }

  function resetSimulation() {
    if (!scenario) return;
    const startId = scenario.nodesJson.startNodeId;
    const startNode = scenario.nodesJson.nodes[startId];
    setTimeline([]);
    setCaughtFlags([]);
    setMissedFlags([]);
    setFinished(false);
    setCurrentNodeId(startId);
    setSecondsLeft(startNode?.timerSec ?? null);
    setShowWarrant(Boolean(startNode?.warrantTitle));
  }

  if (!scenario) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <p className="text-muted-foreground">Loading simulation or scenario not found...</p>
        <Link href="/quizzes">
          <Button variant="outline">Back to Quizzes &amp; Simulations</Button>
        </Link>
      </div>
    );
  }

  const channel = scenario.nodesJson.channelType;
  const node = scenario.nodesJson.nodes[currentNodeId];
  const totalScore = Math.min(100, timeline.reduce((s, p) => s + p.points, 0));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Quizzes &amp; Simulations
        </Link>
        <Badge variant="critical" className="tracking-widest uppercase">
          SIMULATION — SAFE TRAINING MODE
        </Badge>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">{pickLocaleText(scenario.title, locale)}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {pickLocaleText(scenario.description, locale)}
        </p>
      </div>

      {!finished && node ? (
        <div className="space-y-4">
          {/* VIDEO CALL STAGE */}
          {channel === "VIDEO_CALL" && (
            <div className="rounded-2xl border-2 border-slate-700 bg-slate-950 text-slate-100 p-5 sm:p-6 space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600/20 text-red-400">
                    <Video className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-sm">{node.senderName || "Caller (SIM)"}</p>
                    <p className="text-xs text-slate-400">
                      {node.senderRole || "Simulated Authority"} {node.badgeId ? `• ${node.badgeId}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="critical">SIMULATION</Badge>
                  {secondsLeft !== null && (
                    <Badge variant="medium" className="gap-1">
                      <Clock className="h-3.5 w-3.5" /> {secondsLeft}s
                    </Badge>
                  )}
                </div>
              </div>

              {showWarrant && node.warrantTitle && (
                <motion.div
                  initial={{ scale: 0.96, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="rounded-xl border border-amber-500/60 bg-amber-950/50 p-4 text-xs sm:text-sm space-y-1"
                >
                  <p className="font-bold text-amber-300 flex items-center gap-1.5">
                    <FileWarning className="h-4 w-4" /> {node.warrantTitle}
                  </p>
                  <p className="text-amber-100/90">{node.warrantBody}</p>
                </motion.div>
              )}

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 text-sm sm:text-base leading-relaxed">
                {typing ? (
                  <span className="text-slate-400 italic">Caller is speaking...</span>
                ) : (
                  node.prompt
                )}
              </div>
            </div>
          )}

          {/* UPI COLLECT STAGE */}
          {channel === "UPI_COLLECT" && (
            <Card className="border-2 border-indigo-400/50">
              <CardHeader className="bg-indigo-950 text-white rounded-t-xl">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <IndianRupee className="h-5 w-5 text-teal-400" />
                    Simulated UPI Collect Request
                  </CardTitle>
                  <Badge variant="critical">SIMULATION</Badge>
                </div>
                <CardDescription className="text-indigo-200">
                  From: {node.upiMerchant || node.senderName || "unknown@simupi"}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                {node.upiAmount && (
                  <div className="text-3xl font-bold text-center py-2">{node.upiAmount}</div>
                )}
                <p className="text-sm sm:text-base leading-relaxed rounded-lg bg-secondary/40 p-3">
                  {node.prompt}
                </p>
              </CardContent>
            </Card>
          )}

          {/* APP INSTALL STAGE */}
          {channel === "APP_INSTALL" && (
            <Card className="border-2 border-orange-400/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Smartphone className="h-5 w-5 text-orange-600" />
                    {node.apkName || "Unknown APK Installer (SIMULATION)"}
                  </CardTitle>
                  <Badge variant="critical">SIMULATION</Badge>
                </div>
                <CardDescription>{node.senderName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm sm:text-base leading-relaxed">{node.prompt}</p>
                {node.permissions && node.permissions.length > 0 && (
                  <div className="rounded-lg border border-red-300 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                      Permissions Requested:
                    </p>
                    <ul className="list-disc pl-5 text-xs text-red-900 dark:text-red-100">
                      {node.permissions.map((perm) => (
                        <li key={perm}>{perm}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* COURIER / JOB / SMS CHAT STAGE */}
          {(channel === "COURIER_CHAT" || channel === "JOB_CHAT" || channel === "SMS_INBOX") && (
            <Card className="border-2 border-primary/20">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
                <div>
                  <CardTitle className="text-base">{node.senderName || "Incoming Message"}</CardTitle>
                  <CardDescription>{node.senderRole || channel.replace("_", " ")}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="critical">SIMULATION</Badge>
                  {secondsLeft !== null && (
                    <Badge variant="medium" className="gap-1">
                      <Clock className="h-3.5 w-3.5" /> {secondsLeft}s
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="rounded-xl bg-secondary/50 border border-border p-4 text-sm sm:text-base leading-relaxed">
                  {typing ? <span className="italic text-muted-foreground">Typing...</span> : node.prompt}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Choices */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Choose your response:
            </p>
            {node.choices.map((c) => (
              <Button
                key={c.id}
                variant="outline"
                disabled={typing}
                className="w-full justify-start text-left h-auto py-3.5 px-4 hover:border-accent"
                onClick={() => void choose(c)}
              >
                {c.label}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        /* DEBRIEF SCREEN */
        <Card className="border-accent">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <CheckCircle2 className="h-6 w-6 text-accent" />
                Simulation Debrief — Score: {totalScore}/100
              </CardTitle>
              <Badge variant={totalScore >= 70 ? "low" : totalScore >= 40 ? "medium" : "critical"}>
                {totalScore >= 70 ? "Well Handled" : "Needs Practice"}
              </Badge>
            </div>
            <CardDescription>
              Review the red flags you caught, what you missed, and your decision timeline.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-green-300/70 bg-green-50/60 dark:border-green-900 dark:bg-green-950/30 p-4 space-y-2">
                <p className="text-sm font-semibold text-green-800 dark:text-green-300 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" /> Red Flags Caught ({caughtFlags.length})
                </p>
                {caughtFlags.length === 0 ? (
                  <p className="text-xs text-muted-foreground">None caught in this run.</p>
                ) : (
                  <ul className="list-disc pl-5 text-xs space-y-1">
                    {caughtFlags.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-red-300/70 bg-red-50/60 dark:border-red-900 dark:bg-red-950/30 p-4 space-y-2">
                <p className="text-sm font-semibold text-red-800 dark:text-red-300 flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" /> Red Flags Missed ({missedFlags.length})
                </p>
                {missedFlags.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Zero missed—great vigilance!</p>
                ) : (
                  <ul className="list-disc pl-5 text-xs space-y-1">
                    {missedFlags.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Decision Timeline Replay</h3>
              {timeline.map((step, i) => (
                <div key={i} className="rounded-lg border border-border p-3 text-xs sm:text-sm space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Step {i + 1}: {step.choiceLabel}</span>
                    <Badge variant={step.points >= 70 ? "low" : step.points > 0 ? "medium" : "critical"}>
                      +{step.points} pts
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{step.feedback}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="accent" onClick={resetSimulation}>
                Try Again
              </Button>
              <Link href={`/learn?threat=${scenario.threatType}`}>
                <Button variant="outline">
                  <BookOpen className="h-4 w-4" /> Related Lessons
                </Button>
              </Link>
              <Link href="/report-help">
                <Button variant="destructive">
                  <PhoneCall className="h-4 w-4" /> 1930 Reporting Guide
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
