"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface AdminLesson {
  id: string;
  slug: string;
  threatType: "PHISHING" | "DIGITAL_ARREST" | "MALICIOUS_APP";
  order: number;
  isPublished: boolean;
  title: LocalizedJson;
  summary: LocalizedJson;
}

export default function AdminLessonsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [slug, setSlug] = useState("");
  const [threatType, setThreatType] = useState<"PHISHING" | "DIGITAL_ARREST" | "MALICIOUS_APP">("PHISHING");
  const [titleEn, setTitleEn] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [overviewEn, setOverviewEn] = useState("");

  async function loadLessons() {
    setLoading(true);
    try {
      const res = await apiFetch<{ lessons: AdminLesson[] }>("/api/admin/lessons");
      setLessons(res.lessons);
    } catch {
      setLessons([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      void loadLessons();
    } else {
      setLoading(false);
    }
  }, [user]);

  async function createLesson(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/lessons", {
        method: "POST",
        body: JSON.stringify({
          slug,
          threatType,
          order: lessons.length + 1,
          isPublished: true,
          title: { en: titleEn },
          summary: { en: summaryEn },
          content: {
            overview: { en: overviewEn },
            examples: [{ en: "Example fraud scenario" }],
            redFlags: [{ en: "Urgency or impersonation" }],
            whatToDo: [{ en: "Verify independently or call 1930" }],
            whatNeverToDo: [{ en: "Never share OTP or transfer money" }],
          },
          sources: [{ name: "I4C", url: "https://cybercrime.gov.in" }],
        }),
      });
      toast("Lesson created", "success");
      setSlug("");
      setTitleEn("");
      setSummaryEn("");
      setOverviewEn("");
      await loadLessons();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create lesson", "error");
    }
  }

  async function deleteLesson(id: string) {
    try {
      await apiFetch(`/api/admin/lessons/${id}`, { method: "DELETE" });
      toast("Lesson archived", "info");
      await loadLessons();
    } catch {
      toast("Failed to delete lesson", "error");
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <h1 className="text-3xl font-bold">Manage Awareness Lessons</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-accent" /> Add New Lesson
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createLesson} className="grid gap-4 sm:grid-cols-2">
            <Input placeholder="slug-e-g-fake-loan-apps" value={slug} onChange={(e) => setSlug(e.target.value)} required />
            <select
              value={threatType}
              onChange={(e) => setThreatType(e.target.value as typeof threatType)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="PHISHING">PHISHING</option>
              <option value="DIGITAL_ARREST">DIGITAL_ARREST</option>
              <option value="MALICIOUS_APP">MALICIOUS_APP</option>
            </select>
            <Input placeholder="Lesson Title (English)" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} required />
            <Input placeholder="Short Summary (English)" value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} required />
            <textarea
              className="sm:col-span-2 rounded-lg border border-input bg-background p-3 text-sm"
              rows={3}
              placeholder="Plain-language overview..."
              value={overviewEn}
              onChange={(e) => setOverviewEn(e.target.value)}
              required
            />
            <Button type="submit" variant="accent" className="sm:col-span-2">
              Publish Lesson
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading lessons...</p>
        ) : (
          lessons.map((l) => (
            <Card key={l.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{l.threatType}</Badge>
                    <span className="font-semibold">{pickLocaleText(l.title, "en")}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">/{l.slug}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteLesson(l.id)} aria-label="Delete lesson">
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
