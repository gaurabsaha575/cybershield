"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useA11y } from "@/components/providers";
import { useMessages } from "@/lib/translations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AlertDetail {
  id: string;
  slug: string;
  title: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  verificationLevel: string;
  confidence: number;
  summary: string;
  isSample: boolean;
  publishedAt?: string | null;
  howItWorksJson: string[];
  redFlagsJson: string[];
  whoIsTargetedJson: string[];
  whatToDoJson: string[];
  sources: Array<{
    id: string;
    sourceName: string;
    sourceDomain: string;
    sourceUrl: string;
    trustTier: string;
  }>;
}

export default function RadarAlertDetailPage() {
  const { locale } = useA11y();
  const t = useMessages(locale);
  const params = useParams<{ slug: string }>();
  const [alert, setAlert] = useState<AlertDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch<{ alert: AlertDetail }>(`/api/radar/alerts/${params.slug}`)
      .then((res) => setAlert(res.alert))
      .catch(() => setAlert(null))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-muted-foreground">Loading alert details...</p>
      </div>
    );
  }

  if (!alert) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-4">
        <h1 className="text-2xl font-bold">Alert Not Found</h1>
        <Link href="/radar">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Fraud Radar
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <Link href="/radar" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {t.radar.backToRadar}
      </Link>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{alert.category.replace(/_/g, " ")}</Badge>
          <Badge variant={alert.severity === "CRITICAL" ? "critical" : alert.severity === "HIGH" ? "high" : "medium"}>
            {alert.severity}
          </Badge>
          {alert.isSample ? (
            <Badge variant="outline" className="border-amber-500/60 text-amber-600 dark:text-amber-400">
              Sample alert (illustrative)
            </Badge>
          ) : (
            <Badge variant="outline">
              AI-assisted summary • {alert.verificationLevel.replace(/_/g, " ")}
            </Badge>
          )}
        </div>
        <h1 className="text-3xl font-bold">{alert.title}</h1>
        <p className="text-base text-muted-foreground">{alert.summary}</p>
      </div>

      {alert.isSample && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <strong>Sample alert (illustrative):</strong> This card demonstrates a known general scam pattern for awareness training. It is not a live incident report.
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t.radar.howWorks}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              {(alert.howItWorksJson || []).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t.radar.redFlags}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              {(alert.redFlagsJson || []).map((flag, i) => (
                <li key={i}>{flag}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="border-accent/40">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-accent" /> {t.radar.whatToDo}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="list-disc list-inside space-y-1.5 text-sm">
            {(alert.whatToDoJson || []).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <a href="tel:1930">
              <Button variant="destructive" size="sm">
                <PhoneCall className="mr-1.5 h-4 w-4" /> Call 1930 (Cyber Helpline)
              </Button>
            </a>
            <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                Open cybercrime.gov.in <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </a>
            <Link href="/report-assistant">
              <Button variant="accent" size="sm">Prepare Complaint Pack</Button>
            </Link>
            <Link href="/checkers">
              <Button variant="outline" size="sm">Check a Similar Message</Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {!alert.isSample && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cited Sources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {alert.sources.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 last:border-0">
                <div>
                  <span className="font-medium">{s.sourceName}</span>{" "}
                  <span className="text-xs text-muted-foreground">({s.sourceDomain})</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{s.trustTier}</Badge>
                  <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline inline-flex items-center gap-1 text-xs">
                    Open source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Awareness notice: Alerts are compiled from the cited sources and may be incomplete. Always verify with official channels.
      </p>
    </div>
  );
}
