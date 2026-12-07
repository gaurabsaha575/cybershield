"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { ArrowRight, Award, Flame, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardData {
  overallScore: number;
  radarScores: Array<{ threatType: string; label: string; score: number }>;
  streakDays: number;
  recommendedNext: { title: string; reason: string; href: string };
  lessonsCompletedCount: number;
  totalLessonsCount: number;
  weakQuestionsCount: number;
  badges: Array<{ code: string; name: LocalizedJson }>;
}

interface DailyQuestion {
  id: string;
  threatType: string;
  question: LocalizedJson;
  options: LocalizedJson[];
}

export default function HygieneDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { locale } = useA11y();
  const { toast } = useToast();

  const [data, setData] = useState<DashboardData | null>(null);
  const [dailyQuestions, setDailyQuestions] = useState<DailyQuestion[]>([]);
  const [spacedCount, setSpacedCount] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [dailyResult, setDailyResult] = useState<{ score: number; total: number } | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [dash, daily] = await Promise.all([
        apiFetch<DashboardData>("/api/hygiene/dashboard"),
        apiFetch<{ questions: DailyQuestion[]; spacedRepetitionCount: number }>(
          "/api/hygiene/daily-challenge"
        ),
      ]);
      setData(dash);
      setDailyQuestions(daily.questions);
      setSpacedCount(daily.spacedRepetitionCount);
    } catch {
      setData(null);
    }
  }, []);

  useEffect(() => {
    if (user) void loadDashboard();
  }, [user, loadDashboard]);

  async function submitDaily() {
    try {
      const res = await apiFetch<{ score: number; total: number }>(
        "/api/hygiene/daily-challenge/submit",
        {
          method: "POST",
          body: JSON.stringify({
            answers: dailyQuestions.map((q) => ({
              questionId: q.id,
              selectedIndex: answers[q.id] ?? -1,
            })),
          }),
        }
      );
      setDailyResult(res);
      toast(`Daily Challenge complete: ${res.score}/${res.total}`, "success");
      await loadDashboard();
    } catch {
      toast("Could not submit daily challenge", "error");
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Cyber Hygiene Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to track your Cyber Hygiene Score, streak, radar breakdown, and Daily 3-Question Challenge.
        </p>
        <Link href="/auth/login">
          <Button variant="accent">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Cyber Hygiene Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome back, {user.name}. Your readiness across Phishing, Digital Arrest, and Malicious Apps.
          </p>
        </div>
        {data && (
          <Badge variant="outline" className="text-sm px-3 py-1 gap-1.5">
            <Flame className="h-4 w-4 text-orange-500" /> {data.streakDays}-Day Streak
          </Badge>
        )}
      </div>

      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {/* Top KPI Row */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Overall Hygiene Score
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold text-accent">
                {data.overallScore}/100
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Lessons Completed
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">
                {data.lessonsCompletedCount}/{data.totalLessonsCount}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Weak Questions Due
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{data.weakQuestionsCount}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Badges Earned
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{data.badges.length}</CardContent>
            </Card>
          </div>

          {/* Radar Chart + Recommended Next */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-5 w-5 text-accent" /> Threat Readiness Radar
                </CardTitle>
                <CardDescription>Combined from quizzes, simulations, and AI trainer.</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={data.radarScores}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="label" fontSize={12} />
                    <PolarRadiusAxis domain={[0, 100]} fontSize={10} />
                    <Radar
                      name="Readiness"
                      dataKey="score"
                      stroke="#0d9488"
                      fill="#0d9488"
                      fillOpacity={0.35}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="border-accent">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-5 w-5 text-accent" /> Recommended Next
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="font-semibold">{data.recommendedNext.title}</p>
                  <p className="text-sm text-muted-foreground">{data.recommendedNext.reason}</p>
                  <Link href={data.recommendedNext.href}>
                    <Button variant="accent" size="sm">
                      Go Now <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Award className="h-5 w-5 text-amber-500" /> Earned Badges
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {data.badges.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Complete a quiz or simulation to earn your first badge.
                    </p>
                  ) : (
                    data.badges.map((b) => (
                      <Badge key={b.code} variant="low">
                        {pickLocaleText(b.name, locale)}
                      </Badge>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Daily 3-Question Challenge */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Daily 3-Question Challenge</CardTitle>
                <CardDescription>
                  Adaptive review—prioritises questions you previously missed.
                </CardDescription>
              </div>
              {spacedCount > 0 && (
                <Badge variant="medium">{spacedCount} Weak Question(s) Resurfaced</Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              {dailyResult ? (
                <div className="rounded-xl border border-accent bg-accent/10 p-4 text-sm space-y-2">
                  <p className="font-semibold">
                    Today&apos;s Challenge Complete: {dailyResult.score}/{dailyResult.total}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Your Hygiene Score and spaced-repetition schedule have been updated.
                  </p>
                </div>
              ) : dailyQuestions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No questions available right now.</p>
              ) : (
                <>
                  {dailyQuestions.map((q, idx) => (
                    <div key={q.id} className="space-y-2 border-b border-border pb-4 last:border-none">
                      <p className="font-medium text-sm">
                        {idx + 1}. {pickLocaleText(q.question, locale)}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs sm:text-sm cursor-pointer ${
                              answers[q.id] === optIdx
                                ? "border-accent bg-accent/10"
                                : "border-border hover:bg-secondary/40"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`daily_${q.id}`}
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
                  <Button variant="accent" onClick={() => void submitDaily()}>
                    Submit Daily Challenge
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
