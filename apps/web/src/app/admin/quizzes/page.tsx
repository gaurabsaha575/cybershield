"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface QuizRow {
  id: string;
  threatType: "PHISHING" | "DIGITAL_ARREST" | "MALICIOUS_APP";
  question: { en?: string };
  difficulty: string;
}

export default function AdminQuizzesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<QuizRow[]>([]);
  const [threatType, setThreatType] = useState<"PHISHING" | "DIGITAL_ARREST" | "MALICIOUS_APP">("PHISHING");
  const [questionText, setQuestionText] = useState("");
  const [opt0, setOpt0] = useState("");
  const [opt1, setOpt1] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");

  async function load() {
    try {
      const res = await apiFetch<{ questions: QuizRow[] }>("/api/admin/quizzes");
      setQuestions(res.questions);
    } catch {
      setQuestions([]);
    }
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      void load();
    }
  }, [user]);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/quizzes", {
        method: "POST",
        body: JSON.stringify({
          threatType,
          question: { en: questionText },
          options: [{ en: opt0 }, { en: opt1 }],
          correctIndex,
          explanation: { en: explanation },
          difficulty: "MEDIUM",
        }),
      });
      toast("Question added", "success");
      setQuestionText("");
      setOpt0("");
      setOpt1("");
      setExplanation("");
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to add question", "error");
    }
  }

  async function remove(id: string) {
    await apiFetch(`/api/admin/quizzes/${id}`, { method: "DELETE" });
    toast("Question removed", "info");
    await load();
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <h1 className="text-3xl font-bold">Quiz Question Bank</h1>
      <Card>
        <CardHeader>
          <CardTitle>Add Quiz Question</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addQuestion} className="grid gap-3 sm:grid-cols-2">
            <select
              value={threatType}
              onChange={(e) => setThreatType(e.target.value as typeof threatType)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="PHISHING">PHISHING</option>
              <option value="DIGITAL_ARREST">DIGITAL_ARREST</option>
              <option value="MALICIOUS_APP">MALICIOUS_APP</option>
            </select>
            <select
              value={correctIndex}
              onChange={(e) => setCorrectIndex(Number(e.target.value))}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value={0}>Option 1 is correct</option>
              <option value={1}>Option 2 is correct</option>
            </select>
            <Input className="sm:col-span-2" placeholder="Question text" value={questionText} onChange={(e) => setQuestionText(e.target.value)} required />
            <Input placeholder="Option 1" value={opt0} onChange={(e) => setOpt0(e.target.value)} required />
            <Input placeholder="Option 2" value={opt1} onChange={(e) => setOpt1(e.target.value)} required />
            <Input className="sm:col-span-2" placeholder="Plain-language explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} required />
            <Button type="submit" variant="accent" className="sm:col-span-2">Add Question</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {questions.map((q) => (
          <Card key={q.id}>
            <CardContent className="flex items-center justify-between p-4 gap-3">
              <div>
                <Badge variant="secondary" className="mr-2">{q.threatType}</Badge>
                <span className="text-sm font-medium">{q.question?.en}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => void remove(q.id)} aria-label="Delete question">
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
