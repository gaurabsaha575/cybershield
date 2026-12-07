"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ScenarioNode {
  prompt: string;
  choices: Array<{
    id: string;
    label: string;
    nextNodeId: string;
    points: number;
    feedback: string;
  }>;
}

interface ScenarioDetail {
  id: string;
  slug: string;
  threatType: string;
  title: LocalizedJson;
  description: LocalizedJson;
  nodesJson: {
    channelType: string;
    startNodeId: string;
    nodes: Record<string, ScenarioNode>;
  };
}

export default function ScenarioRunnerPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale } = useA11y();
  const { toast } = useToast();

  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string>("");
  const [path, setPath] = useState<Array<{ nodeId: string; choiceId: string; feedback: string; points: number }>>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    apiFetch<{ scenario: ScenarioDetail }>(`/api/scenarios/${slug}`)
      .then((res) => {
        setScenario(res.scenario);
        setCurrentNodeId(res.scenario.nodesJson.startNodeId);
      })
      .catch(() => setScenario(null));
  }, [slug]);

  async function choose(choice: ScenarioNode["choices"][number]) {
    if (!scenario) return;
    const nextPath = [
      ...path,
      { nodeId: currentNodeId, choiceId: choice.id, feedback: choice.feedback, points: choice.points },
    ];
    setPath(nextPath);

    if (choice.nextNodeId === "END" || !scenario.nodesJson.nodes[choice.nextNodeId]) {
      setFinished(true);
      try {
        await apiFetch(`/api/scenarios/${scenario.id}/submit`, {
          method: "POST",
          body: JSON.stringify({
            path: nextPath.map((p) => ({ nodeId: p.nodeId, choiceId: p.choiceId })),
          }),
        });
        toast("Simulation saved!", "success");
      } catch {
        // user may not be signed in; still show local feedback
      }
    } else {
      setCurrentNodeId(choice.nextNodeId);
    }
  }

  if (!scenario) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <p className="text-muted-foreground">Loading simulation or scenario not found...</p>
        <Link href="/quizzes"><Button variant="outline">Back to Quizzes</Button></Link>
      </div>
    );
  }

  const node = scenario.nodesJson.nodes[currentNodeId];
  const totalScore = Math.min(100, path.reduce((s, p) => s + p.points, 0));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <Link href="/quizzes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Quizzes &amp; Scenarios
      </Link>

      <div>
        <Badge variant="secondary" className="mb-2">{scenario.nodesJson.channelType}</Badge>
        <h1 className="text-3xl font-bold">{pickLocaleText(scenario.title, locale)}</h1>
        <p className="text-muted-foreground mt-1">{pickLocaleText(scenario.description, locale)}</p>
      </div>

      {!finished && node ? (
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <CardTitle className="text-base">Incoming Situation</CardTitle>
            <CardDescription className="text-foreground text-base pt-2 leading-relaxed">
              {node.prompt}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {node.choices.map((c) => (
              <Button
                key={c.id}
                variant="outline"
                className="w-full justify-start text-left h-auto py-3 px-4"
                onClick={() => void choose(c)}
              >
                {c.label}
              </Button>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-accent" />
              Simulation Complete — Score: {totalScore}/100
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {path.map((step, i) => (
              <div key={i} className="rounded-lg border border-border p-3 text-sm">
                <p className="font-semibold">Step {i + 1} (+{step.points} pts)</p>
                <p className="text-muted-foreground mt-1">{step.feedback}</p>
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <Button
                variant="accent"
                onClick={() => {
                  setPath([]);
                  setFinished(false);
                  setCurrentNodeId(scenario.nodesJson.startNodeId);
                }}
              >
                Replay Simulation
              </Button>
              <Link href="/quizzes">
                <Button variant="outline">All Scenarios</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
