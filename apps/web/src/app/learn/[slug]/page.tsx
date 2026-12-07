"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink, ShieldAlert, Volume2, VolumeX, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface LessonDetail {
  id: string;
  slug: string;
  threatType: string;
  title: LocalizedJson;
  summary: LocalizedJson;
  content: {
    overview: LocalizedJson;
    examples: LocalizedJson[];
    redFlags: LocalizedJson[];
    whatToDo: LocalizedJson[];
    whatNeverToDo: LocalizedJson[];
  };
  sources: Array<{ name: string; url: string }>;
  userProgress: { progressPct: number; completedAt: string | null } | null;
}

export default function LessonDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale } = useA11y();
  const { user } = useAuth();
  const { toast } = useToast();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  function toggleReadAloud() {
    if (!lesson || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = `${pickLocaleText(lesson.title, locale)}. ${pickLocaleText(lesson.summary, locale)}. ${pickLocaleText(lesson.content.overview, locale)}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale === "hi" ? "hi-IN" : locale === "kn" ? "kn-IN" : "en-IN";
    utter.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  }

  useEffect(() => {
    setLoading(true);
    apiFetch<{ lesson: LessonDetail }>(`/api/lessons/${slug}`)
      .then((res) => setLesson(res.lesson))
      .catch(() => setLesson(null))
      .finally(() => setLoading(false));
  }, [slug]);

  async function markComplete() {
    if (!lesson) return;
    setMarking(true);
    try {
      const res = await apiFetch<{ progress: { progressPct: number; completedAt: string | null } }>(
        `/api/lessons/${lesson.id}/progress`,
        {
          method: "POST",
          body: JSON.stringify({ progressPct: 100, completed: true }),
        }
      );
      setLesson({ ...lesson, userProgress: res.progress });
      toast("Lesson marked as completed!", "success");
    } catch {
      toast("Sign in to save your learning progress", "info");
    } finally {
      setMarking(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Lesson not found</h1>
        <Link href="/learn">
          <Button variant="outline">Back to Learning Hub</Button>
        </Link>
      </div>
    );
  }

  const completed = Boolean(lesson.userProgress?.completedAt);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <Link href="/learn" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Learning Hub
      </Link>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="secondary">{lesson.threatType.replace("_", " ")}</Badge>
          <Button variant="outline" size="sm" onClick={toggleReadAloud}>
            {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-accent" />}
            {speaking ? "Stop Reading" : "Listen (Read Aloud)"}
          </Button>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold">{pickLocaleText(lesson.title, locale)}</h1>
        <p className="text-lg text-muted-foreground">{pickLocaleText(lesson.summary, locale)}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Plain-Language Overview</CardTitle>
        </CardHeader>
        <CardContent className="text-sm sm:text-base leading-relaxed">
          {pickLocaleText(lesson.content.overview, locale)}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Real-World Examples</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {lesson.content.examples.map((ex, i) => (
            <div key={i} className="rounded-lg border border-border bg-secondary/40 p-3 text-sm">
              {pickLocaleText(ex, locale)}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-600" /> Red-Flag Checklist
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-2 text-sm">
            {lesson.content.redFlags.map((rf, i) => (
              <li key={i}>{pickLocaleText(rf, locale)}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-green-300/70 dark:border-green-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
              <CheckCircle2 className="h-5 w-5" /> What To Do
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-2 text-sm">
              {lesson.content.whatToDo.map((w, i) => (
                <li key={i}>{pickLocaleText(w, locale)}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-red-300/70 dark:border-red-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
              <XCircle className="h-5 w-5" /> What Never To Do
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-2 text-sm">
              {lesson.content.whatNeverToDo.map((w, i) => (
                <li key={i}>{pickLocaleText(w, locale)}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cited Official Sources</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {lesson.sources.map((src) => (
            <a
              key={src.url}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary"
            >
              {src.name} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-5">
        <div>
          <p className="font-semibold">Track your progress</p>
          <p className="text-xs text-muted-foreground">
            {user ? "Mark this lesson complete toward your awareness certificate." : "Sign in to save completion."}
          </p>
        </div>
        <Button
          variant={completed ? "outline" : "accent"}
          disabled={marking || completed}
          onClick={markComplete}
        >
          <CheckCircle2 className="h-4 w-4" />
          {completed ? "Completed" : marking ? "Saving..." : "Mark as Completed"}
        </Button>
      </div>
    </div>
  );
}
