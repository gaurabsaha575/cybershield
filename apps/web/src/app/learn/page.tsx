"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface LessonItem {
  id: string;
  slug: string;
  threatType: "PHISHING" | "DIGITAL_ARREST" | "MALICIOUS_APP";
  order: number;
  title: LocalizedJson;
  summary: LocalizedJson;
  userProgress: { progressPct: number; completedAt: string | null } | null;
}

const FILTERS = [
  { key: "ALL", label: "All Threats" },
  { key: "PHISHING", label: "Phishing" },
  { key: "DIGITAL_ARREST", label: "Digital Arrest" },
  { key: "MALICIOUS_APP", label: "Malicious Apps" },
] as const;

function LearnHubInner() {
  const params = useSearchParams();
  const initialThreat = params.get("threat") || "ALL";
  const { locale } = useA11y();
  const [filter, setFilter] = useState(initialThreat);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const qs = filter !== "ALL" ? `?threatType=${filter}` : "";
    apiFetch<{ lessons: LessonItem[] }>(`/api/lessons${qs}`)
      .then((res) => setLessons(res.lessons))
      .catch(() => setError("Unable to load lessons right now. Ensure the API server is running."))
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold">Awareness Learning Hub</h1>
          <p className="text-muted-foreground mt-2">
            Simple, real-world lessons sourced from I4C (cybercrime.gov.in) and CERT-In advisories.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Button
              key={f.key}
              size="sm"
              variant={filter === f.key ? "accent" : "outline"}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <p className="text-sm text-red-600">{error}</p>
            <Button variant="outline" onClick={() => setFilter((f) => f)}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : lessons.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No lessons published in this category yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {lessons.map((lesson) => {
            const done = Boolean(lesson.userProgress?.completedAt);
            return (
              <Card key={lesson.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="secondary">{lesson.threatType.replace("_", " ")}</Badge>
                    {done && (
                      <Badge variant="low" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="leading-snug">
                    {pickLocaleText(lesson.title, locale)}
                  </CardTitle>
                  <CardDescription className="pt-1 leading-relaxed">
                    {pickLocaleText(lesson.summary, locale)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={`/learn/${lesson.slug}`}>
                    <Button variant={done ? "outline" : "accent"} className="w-full" size="sm">
                      <BookOpen className="h-4 w-4" />
                      {done ? "Review Lesson" : "Start Lesson"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12"><Skeleton className="h-64 w-full" /></div>}>
      <LearnHubInner />
    </Suspense>
  );
}
