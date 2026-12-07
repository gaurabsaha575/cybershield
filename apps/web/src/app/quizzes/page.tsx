"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ThreatType } from "@cybershield/shared";
import { Award, Clock, Download, Play, Trophy } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface QuestionItem {
  id: string;
  threatType: ThreatType;
  question: LocalizedJson;
  options: LocalizedJson[];
  difficulty: string;
}

interface ScenarioItem {
  id: string;
  slug: string;
  threatType: ThreatType;
  title: LocalizedJson;
  description: LocalizedJson;
}

interface QuizResult {
  score: number;
  totalQuestions: number;
  percentage: number;
  breakdown: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: LocalizedJson;
  }>;
  certificate: { certificateCode: string; title: string } | null;
}

interface HistoryData {
  attempts: Array<{ id: string; threatType: string; score: number; totalQuestions: number; createdAt: string }>;
  badges: Array<{ badge: { code: string; name: LocalizedJson } }>;
  certificates: Array<{ id: string; certificateCode: string; title: string; issuedAt: string }>;
}

interface LeaderboardRow {
  userId: string;
  name: string;
  attempts: number;
  totalScore: number;
  accuracyPct: number;
}

export default function QuizzesAndScenariosPage() {
  const { locale } = useA11y();
  const { user } = useAuth();
  const { toast } = useToast();

  const [selectedThreat, setSelectedThreat] = useState<ThreatType>("PHISHING");
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizActive, setQuizActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [history, setHistory] = useState<HistoryData | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);

  useEffect(() => {
    apiFetch<{ scenarios: ScenarioItem[] }>("/api/scenarios")
      .then((res) => setScenarios(res.scenarios))
      .catch(() => setScenarios([]));

    apiFetch<{ leaderboard: LeaderboardRow[] }>("/api/quizzes/leaderboard")
      .then((res) => setLeaderboard(res.leaderboard))
      .catch(() => setLeaderboard([]));
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<HistoryData>("/api/quizzes/history")
      .then((res) => setHistory(res))
      .catch(() => setHistory(null));
  }, [user, result]);

  useEffect(() => {
    if (!quizActive) return;
    if (secondsLeft <= 0) {
      void submitQuiz();
      return;
    }
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizActive, secondsLeft]);

  async function startQuiz() {
    setResult(null);
    setAnswers({});
    try {
      const res = await apiFetch<{ questions: QuestionItem[] }>(
        `/api/quizzes/questions?threatType=${selectedThreat}`
      );
      if (res.questions.length === 0) {
        toast("No questions available for this topic yet.", "info");
        return;
      }
      setQuestions(res.questions);
      setSecondsLeft(300);
      setQuizActive(true);
    } catch {
      toast("Unable to load quiz questions. Ensure API is running.", "error");
    }
  }

  async function submitQuiz() {
    setQuizActive(false);
    const payload = {
      threatType: selectedThreat,
      timeTakenSec: Math.max(0, 300 - secondsLeft),
      answers: questions.map((q) => ({
        questionId: q.id,
        selectedIndex: answers[q.id] ?? -1,
      })),
    };

    try {
      const res = await apiFetch<QuizResult>("/api/quizzes/submit", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setResult(res);
      toast(`Quiz scored: ${res.score}/${res.totalQuestions}`, "success");
    } catch (err) {
      toast(
        err instanceof ApiError && err.status === 401
          ? "Please sign in to submit and earn certificates."
          : "Failed to submit quiz",
        "error"
      );
    }
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-12">
      {/* Timed Quiz Section */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold">Quizzes &amp; Interactive Scenarios</h1>
            <p className="text-muted-foreground mt-1">
              Score 70%+ on a timed quiz to unlock a downloadable PDF Awareness Certificate.
            </p>
          </div>
          {!quizActive && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedThreat}
                onChange={(e) => setSelectedThreat(e.target.value as ThreatType)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                aria-label="Select quiz topic"
              >
                <option value="PHISHING">Phishing</option>
                <option value="DIGITAL_ARREST">Digital Arrest</option>
                <option value="MALICIOUS_APP">Malicious Apps</option>
              </select>
              <Button variant="accent" onClick={startQuiz}>
                <Play className="h-4 w-4" /> Start Timed Quiz
              </Button>
            </div>
          )}
        </div>

        {quizActive && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>{selectedThreat.replace("_", " ")} Quiz</CardTitle>
                <CardDescription>Answer all {questions.length} questions before time runs out.</CardDescription>
              </div>
              <Badge variant="medium" className="gap-1 text-sm">
                <Clock className="h-4 w-4" /> {mins}:{secs}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-6">
              {questions.map((q, idx) => (
                <div key={q.id} className="space-y-2 border-b border-border pb-4 last:border-none">
                  <p className="font-medium text-sm sm:text-base">
                    {idx + 1}. {pickLocaleText(q.question, locale)}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className={`flex items-center gap-2 rounded-lg border p-3 text-sm cursor-pointer transition-colors ${
                          answers[q.id] === optIdx
                            ? "border-accent bg-accent/10"
                            : "border-border hover:bg-secondary/40"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id] === optIdx}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className="accent-teal-600"
                        />
                        <span>{pickLocaleText(opt, locale)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <Button variant="accent" onClick={() => void submitQuiz()}>
                Submit Quiz
              </Button>
            </CardContent>
          </Card>
        )}

        {result && (
          <Card className="border-accent">
            <CardHeader>
              <CardTitle>
                Your Score: {result.score}/{result.totalQuestions} ({result.percentage}%)
              </CardTitle>
              <CardDescription>
                {result.certificate
                  ? "Congratulations! You earned an Awareness Certificate."
                  : "Score 70% or higher to unlock your PDF certificate."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.certificate && (
                <a
                  href={`${API_BASE}/api/quizzes/certificates/${result.certificate.certificateCode}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="accent">
                    <Download className="h-4 w-4" /> Download Certificate PDF
                  </Button>
                </a>
              )}
              <div className="space-y-2 pt-2">
                {result.breakdown.map((b, i) => (
                  <div key={b.questionId} className="rounded-lg border border-border p-3 text-xs sm:text-sm">
                    <span className={b.isCorrect ? "text-green-600 font-semibold" : "text-red-600 font-semibold"}>
                      Q{i + 1}: {b.isCorrect ? "Correct" : "Incorrect"}
                    </span>
                    <p className="text-muted-foreground mt-1">
                      {pickLocaleText(b.explanation, locale)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Branching Scenarios */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Interactive Branching Simulations</h2>
        <p className="text-sm text-muted-foreground">
          Practice responding to realistic fake CBI video calls, bank SMS traps, and APK lures.
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          {scenarios.map((s) => (
            <Card key={s.id} className="flex flex-col justify-between">
              <CardHeader>
                <Badge variant="secondary" className="w-fit mb-2">
                  {s.threatType.replace("_", " ")}
                </Badge>
                <CardTitle>{pickLocaleText(s.title, locale)}</CardTitle>
                <CardDescription>{pickLocaleText(s.description, locale)}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={`/scenarios/${s.slug}`}>
                  <Button variant="outline" className="w-full" size="sm">
                    Launch Simulation
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Badges, Certificates & Opt-In Leaderboard */}
      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-accent" /> Your Badges &amp; Certificates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {!user ? (
              <p className="text-muted-foreground">Sign in to view your earned badges and certificates.</p>
            ) : !history ? (
              <p className="text-muted-foreground">Loading history...</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {history.badges.length === 0 ? (
                    <span className="text-muted-foreground">No badges earned yet.</span>
                  ) : (
                    history.badges.map((ub) => (
                      <Badge key={ub.badge.code} variant="low">
                        {pickLocaleText(ub.badge.name, locale)}
                      </Badge>
                    ))
                  )}
                </div>
                <div className="space-y-2">
                  {history.certificates.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-2.5">
                      <div>
                        <p className="font-medium text-xs">{c.title}</p>
                        <p className="text-xs text-muted-foreground">{c.certificateCode}</p>
                      </div>
                      <a
                        href={`${API_BASE}/api/quizzes/certificates/${c.certificateCode}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button size="sm" variant="outline">PDF</Button>
                      </a>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" /> Awareness Leaderboard (Opt-In)
            </CardTitle>
            <CardDescription>Only users who opt in via Profile appear here.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {leaderboard.length === 0 ? (
              <p className="text-muted-foreground">No opted-in participants yet.</p>
            ) : (
              leaderboard.map((row, idx) => (
                <div key={row.userId} className="flex items-center justify-between border-b border-border pb-2 last:border-none">
                  <span>
                    <strong>#{idx + 1}</strong> {row.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {row.totalScore} pts ({row.accuracyPct}% acc)
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
