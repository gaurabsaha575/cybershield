"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface PatternRow {
  id: string;
  checkerType: "LINK" | "MESSAGE" | "DIGITAL_ARREST" | "APP";
  ruleKey: string;
  version: number;
  isActive: boolean;
  severityWeight: number;
  explanation: { en?: string };
}

export default function AdminPatternsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [patterns, setPatterns] = useState<PatternRow[]>([]);
  const [checkerType, setCheckerType] = useState<"LINK" | "MESSAGE" | "DIGITAL_ARREST" | "APP">("LINK");
  const [ruleKey, setRuleKey] = useState("LINK_SUSPICIOUS_TLD");
  const [weight, setWeight] = useState(25);
  const [explanation, setExplanation] = useState("");
  const [recommendation, setRecommendation] = useState("");

  async function load() {
    try {
      const res = await apiFetch<{ patterns: PatternRow[] }>("/api/admin/patterns");
      setPatterns(res.patterns);
    } catch {
      setPatterns([]);
    }
  }

  useEffect(() => {
    if (user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN")) {
      void load();
    }
  }, [user]);

  async function createVersion(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/patterns", {
        method: "POST",
        body: JSON.stringify({
          checkerType,
          ruleKey,
          isActive: true,
          severityWeight: Number(weight),
          patternConfig: {},
          explanation: { en: explanation },
          recommendation: { en: recommendation },
        }),
      });
      toast("New pattern version published", "success");
      setExplanation("");
      setRecommendation("");
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to save pattern", "error");
    }
  }

  async function togglePattern(id: string) {
    try {
      await apiFetch(`/api/admin/patterns/${id}/toggle`, { method: "PATCH" });
      toast("Pattern status updated", "info");
      await load();
    } catch {
      toast("Failed to toggle pattern", "error");
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Admin access required.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <h1 className="text-3xl font-bold">Versioned Threat Patterns</h1>

      <Card>
        <CardHeader>
          <CardTitle>Create / Bump Rule Version</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createVersion} className="grid gap-4 sm:grid-cols-3">
            <select
              value={checkerType}
              onChange={(e) => setCheckerType(e.target.value as typeof checkerType)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="LINK">LINK</option>
              <option value="MESSAGE">MESSAGE</option>
              <option value="DIGITAL_ARREST">DIGITAL_ARREST</option>
              <option value="APP">APP</option>
            </select>
            <Input
              placeholder="RULE_KEY"
              value={ruleKey}
              onChange={(e) => setRuleKey(e.target.value.toUpperCase())}
              required
            />
            <Input
              type="number"
              min={1}
              max={100}
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              required
            />
            <Input
              className="sm:col-span-3"
              placeholder="Plain-language explanation (EN)"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              required
            />
            <Input
              className="sm:col-span-3"
              placeholder="Recommended action (EN)"
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
              required
            />
            <Button type="submit" variant="accent" className="sm:col-span-3">
              Save New Rule Version
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {patterns.map((p) => (
          <Card key={p.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{p.checkerType}</Badge>
                  <span className="font-mono text-xs font-semibold">{p.ruleKey}</span>
                  <Badge variant="outline">v{p.version}</Badge>
                  <Badge variant={p.isActive ? "low" : "critical"}>
                    {p.isActive ? "Active" : "Disabled"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">Weight: {p.severityWeight}</span>
                </div>
                <p className="text-xs text-muted-foreground">{p.explanation?.en}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => togglePattern(p.id)}>
                {p.isActive ? "Disable" : "Enable"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
