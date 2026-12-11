"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, ExternalLink, Radio, Rss, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useA11y } from "@/components/providers";
import { useMessages } from "@/lib/translations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface RadarAlertItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  verificationLevel: "OFFICIAL_ADVISORY" | "MULTI_SOURCE_CONFIRMED" | "SINGLE_SOURCE_REVIEW";
  summary: string;
  isSample?: boolean;
  publishedAt?: string | null;
  sources: Array<{ sourceName: string; sourceDomain: string; trustTier: string }>;
}

const VERIFICATION_LABEL: Record<string, string> = {
  OFFICIAL_ADVISORY: "Official Advisory",
  MULTI_SOURCE_CONFIRMED: "Multi-source Confirmed",
  SINGLE_SOURCE_REVIEW: "Single-source",
};

export default function RadarFeedPage() {
  const { locale } = useA11y();
  const t = useMessages(locale);
  const [alerts, setAlerts] = useState<RadarAlertItem[]>([]);
  const [lastScanAt, setLastScanAt] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [category, setCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let refreshTimer: number | null = null;
    setLoading(true);
    const qs = new URLSearchParams({ limit: "20" });
    if (category !== "ALL") qs.set("category", category);
    apiFetch<{ alerts: RadarAlertItem[]; lastScanAt?: string | null; isScanning?: boolean }>(
      `/api/radar/alerts?${qs.toString()}`
    )
      .then((res) => {
        if (!active) return;
        setAlerts(res.alerts || []);
        setLastScanAt(res.lastScanAt ?? null);
        setIsScanning(Boolean(res.isScanning));
        if (res.isScanning) {
          refreshTimer = window.setTimeout(() => {
            apiFetch<{ alerts: RadarAlertItem[]; lastScanAt?: string | null; isScanning?: boolean }>(
              `/api/radar/alerts?${qs.toString()}`
            )
              .then((r2) => {
                if (!active) return;
                setAlerts(r2.alerts || []);
                setLastScanAt(r2.lastScanAt ?? null);
                setIsScanning(Boolean(r2.isScanning));
              })
              .catch(() => {});
          }, 6000);
        }
      })
      .catch(() => setAlerts([]))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (refreshTimer) window.clearTimeout(refreshTimer);
    };
  }, [category]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Radio className="h-7 w-7 text-accent" /> {t.radar.title}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            {t.radar.subtitle}
          </p>
          <p className="text-xs text-muted-foreground mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {lastScanAt
                ? `${t.radar.lastScanned} ${new Date(lastScanAt).toLocaleString()}`
                : t.radar.periodically}
            </span>
            {isScanning && (
              <Badge variant="low" className="text-[10px] animate-pulse">
                Scanning monitored sources live...
              </Badge>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/radar/feed.xml" target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm">
              <Rss className="mr-1.5 h-3.5 w-3.5" /> {t.radar.rssFeed}
            </Button>
          </a>
          <Link href="/checkers">
            <Button variant="accent" size="sm">{t.radar.checkLinkBtn}</Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {["ALL", "DIGITAL_ARREST", "PHISHING", "MALICIOUS_APP", "UPI_PAYMENT_FRAUD", "COURIER_CUSTOMS", "OTHER"].map(
          (cat) => (
            <Button
              key={cat}
              variant={category === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setCategory(cat)}
            >
              {cat === "ALL" ? "All Threats" : cat.replace(/_/g, " ")}
            </Button>
          )
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-3">
                <div className="h-4 w-28 bg-muted rounded" />
                <div className="h-6 w-3/4 bg-muted rounded" />
                <div className="h-12 w-full bg-muted rounded" />
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <ShieldAlert className="h-9 w-9 text-accent mx-auto" />
            <div className="space-y-1">
              <p className="font-semibold text-base">
                {t.radar.emptyTitle}
              </p>
              <p className="text-xs text-muted-foreground">
                {lastScanAt
                  ? `${t.radar.lastScanned} ${new Date(lastScanAt).toLocaleString()}`
                  : t.radar.emptySub}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link href="/learn">
                <Button variant="accent" size="sm">
                  <BookOpen className="mr-1.5 h-4 w-4" /> {t.radar.exploreLearn}
                </Button>
              </Link>
              <Link href="/checkers">
                <Button variant="outline" size="sm">{t.radar.checkLinkBtn}</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {alerts.map((a) => (
            <Link key={a.id} href={`/radar/${a.slug}`} className="block group">
              <Card className="h-full transition-colors group-hover:border-accent/60">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">{a.category.replace(/_/g, " ")}</Badge>
                      {a.isSample ? (
                        <Badge variant="outline" className="border-amber-500/60 text-amber-600 dark:text-amber-400">
                          {t.radar.sampleBadge}
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          {VERIFICATION_LABEL[a.verificationLevel] ?? a.verificationLevel}
                        </Badge>
                      )}
                    </div>
                    <Badge
                      variant={
                        a.severity === "CRITICAL"
                          ? "critical"
                          : a.severity === "HIGH"
                            ? "high"
                            : "medium"
                      }
                    >
                      {a.severity}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2 group-hover:text-accent transition-colors">
                    {a.title}
                  </CardTitle>
                  <CardDescription className="line-clamp-3">{a.summary}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground flex items-center justify-between">
                  <span>
                    {a.isSample
                      ? t.radar.samplePatternNote
                      : `${a.sources.length} ${t.radar.citedSources}`}
                  </span>
                  <span className="inline-flex items-center gap-1 text-accent font-medium">
                    {t.radar.readDetails} <ExternalLink className="h-3 w-3" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
