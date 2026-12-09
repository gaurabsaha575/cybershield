"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Radio, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface RadarAlertItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  verificationLevel: string;
  summary: string;
  sources: Array<{ sourceName: string }>;
}

export default function RadarFeedPage() {
  const [alerts, setAlerts] = useState<RadarAlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ alerts: RadarAlertItem[] }>("/api/radar/alerts?limit=20")
      .then((res) => setAlerts(res.alerts))
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Radio className="h-7 w-7 text-accent" /> Fraud Radar
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitors selected official and reputable Indian sources. Alerts are compiled from the cited sources and may be incomplete. Always verify with official channels.
          </p>
        </div>
        <Link href="/checkers">
          <Button variant="accent" size="sm">Check a Suspicious Link / SMS</Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading Fraud Radar alerts...</p>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <ShieldAlert className="h-8 w-8 text-accent mx-auto" />
            <p className="font-semibold">No published alerts yet</p>
            <p className="text-sm text-muted-foreground">
              Sources are configured and ready. Once alerts are extracted and verified, they will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {alerts.map((a) => (
            <Card key={a.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{a.category.replace(/_/g, " ")}</Badge>
                  <Badge variant={a.severity === "CRITICAL" ? "critical" : a.severity === "HIGH" ? "high" : "medium"}>
                    {a.severity}
                  </Badge>
                </div>
                <CardTitle className="pt-2">{a.title}</CardTitle>
                <CardDescription>{a.summary}</CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {a.sources.length} cited source(s)
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
