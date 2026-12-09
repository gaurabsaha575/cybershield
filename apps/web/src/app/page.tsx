"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { APP_CONFIG, AWARENESS_DISCLAIMER } from "@cybershield/shared";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  PhoneCall,
  SearchCheck,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useA11y, useToast } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ScamAlertData {
  title: LocalizedJson;
  summary: LocalizedJson;
  sourceName: string;
  sourceUrl: string;
}

interface RadarAlertPreview {
  id: string;
  slug: string;
  title: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  verificationLevel: string;
  summary: string;
  isSample?: boolean;
  sources: Array<{ sourceName: string }>;
}

export default function HomePage() {
  const { locale } = useA11y();
  const { toast } = useToast();
  const [scamAlert, setScamAlert] = useState<ScamAlertData | null>(null);
  const [radarAlerts, setRadarAlerts] = useState<RadarAlertPreview[]>([]);

  useEffect(() => {
    apiFetch<{ alert: ScamAlertData | null }>("/api/campaigns/scam-of-the-week")
      .then((res) => setScamAlert(res.alert))
      .catch(() => setScamAlert(null));

    apiFetch<{ alerts: RadarAlertPreview[] }>("/api/radar/alerts?limit=3")
      .then((res) => setRadarAlerts(res.alerts))
      .catch(() => setRadarAlerts([]));
  }, []);

  const familyShareText = `Family Cyber Safety Rule (${APP_CONFIG.name}): 1) Police/CBI NEVER arrest on video calls. 2) Never share OTP/PIN to receive money. 3) Never install .apk files from WhatsApp. If scammed, call 1930 immediately!`;
  const threats = [
    {
      title: "Phishing Links & Fake Messages",
      desc: "Look-alike bank URLs, fake KYC expiry SMS, and deceptive UPI payment requests.",
      icon: ShieldAlert,
      href: "/learn?threat=PHISHING",
    },
    {
      title: "Digital Arrest Scams",
      desc: "Fake Police/CBI/ED/Customs video calls threatening arrest and demanding verification money.",
      icon: AlertTriangle,
      href: "/learn?threat=DIGITAL_ARREST",
    },
    {
      title: "Malicious APK Apps",
      desc: "Unknown APK files shared on WhatsApp/SMS that read OTPs and abuse Accessibility permissions.",
      icon: Smartphone,
      href: "/learn?threat=MALICIOUS_APP",
    },
  ];

  return (
    <div className="space-y-20 pb-12">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-secondary/50 to-background py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{APP_CONFIG.sdgGoal}</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Recognise Online Fraud <span className="text-accent">Before It Strikes.</span>
            </h1>

            <p className="text-lg text-muted-foreground sm:text-xl leading-relaxed">
              {APP_CONFIG.name} helps students, senior citizens, and first-time digital users across
              India spot Phishing, Digital Arrest scams, and Malicious APK apps with plain-language
              lessons and explainable risk checks.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/checkers">
                <Button size="lg" variant="accent">
                  <SearchCheck className="h-5 w-5" />
                  Run a Threat Check
                </Button>
              </Link>
              <Link href="/learn">
                <Button size="lg" variant="outline">
                  <BookOpen className="h-5 w-5" />
                  Start Learning
                </Button>
              </Link>
              <Link href="/report-assistant">
                <Button size="lg" variant="secondary">
                  Report with AI help
                </Button>
              </Link>
              <Link href="/report-help">
                <Button size="lg" variant="destructive">
                  <PhoneCall className="h-5 w-5" />
                  Victim? Call 1930 / Guide
                </Button>
              </Link>
            </div>

            <p className="text-xs text-muted-foreground pt-2 max-w-2xl">
              {AWARENESS_DISCLAIMER}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Scam of the Week Banner */}
      {scamAlert && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-10">
          <div className="rounded-xl border border-amber-300 bg-amber-50/80 dark:border-amber-900 dark:bg-amber-950/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Scam of the Week • {scamAlert.sourceName}
              </p>
              <p className="font-semibold text-sm sm:text-base">{pickLocaleText(scamAlert.title, locale)}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">{pickLocaleText(scamAlert.summary, locale)}</p>
            </div>
            <Link href="/checkers" className="shrink-0">
              <Button variant="outline" size="sm">Check a Link / Message</Button>
            </Link>
          </div>
        </section>
      )}

      {/* Latest Fraud Alerts (Fraud Radar) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">Latest Fraud Alerts</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Sourced from selected official Indian advisories and reputable media.
            </p>
          </div>
          <Link href="/radar" className="text-sm font-semibold text-accent inline-flex items-center gap-1 hover:underline">
            View Fraud Radar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {radarAlerts.length === 0 ? (
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                No published radar alerts yet. Our Fraud Radar monitors selected official and reputable Indian sources.
              </p>
              <Link href="/radar" className="shrink-0">
                <Button variant="outline" size="sm">Open Fraud Radar</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {radarAlerts.map((alert) => (
              <Card key={alert.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                      {alert.category.replace(/_/g, " ")}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-secondary">
                      {alert.severity}
                    </span>
                  </div>
                  <CardTitle className="text-base leading-snug">{alert.title}</CardTitle>
                  <CardDescription className="pt-1 line-clamp-3">{alert.summary}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {alert.isSample ? "Sample alert (illustrative)" : `${alert.sources.length} source(s)`}
                  </span>
                  <Link href={`/radar/${alert.slug}`} className="font-semibold text-accent hover:underline">
                    Read alert &rarr;
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 3 Core Threats */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Three Threats Every Indian User Must Know</h2>
            <p className="text-muted-foreground mt-2">
              Online fraud in India relies on social engineering and urgency more than technical hacking.
            </p>
          </div>
          <Link href="/threats" className="text-sm font-semibold text-accent inline-flex items-center gap-1 hover:underline">
            Explore Threat Library <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {threats.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="flex flex-col justify-between transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription className="pt-2 leading-relaxed">{item.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={item.href} className="text-sm font-semibold text-accent inline-flex items-center gap-1 hover:underline">
                    Read lesson <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-card p-8 sm:p-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-8">How {APP_CONFIG.name} Protects You</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                step: "1. Learn",
                text: "Short, jargon-free lessons with real Indian examples and red-flag checklists.",
              },
              {
                step: "2. Check",
                text: "Paste a suspicious link, SMS, call behaviour, or app permission list for an indicative explanation.",
              },
              {
                step: "3. Practice & Act",
                text: "Test yourself in realistic scenarios, earn a certificate, or follow the 1930 Golden Hour reporting guide.",
              },
            ].map((s) => (
              <div key={s.step} className="space-y-2">
                <div className="flex items-center gap-2 font-semibold text-accent">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <span>{s.step}</span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Family Protect Shareable Card + Campus Mode */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-accent/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-accent" /> Family Protect Card
              </CardTitle>
              <CardDescription>
                Share these 3 golden rules with parents, grandparents, and family WhatsApp groups.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="rounded-lg bg-secondary/50 p-3 text-xs sm:text-sm leading-relaxed">
                {familyShareText}
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(familyShareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="accent" size="sm">Share on WhatsApp</Button>
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void navigator.clipboard.writeText(familyShareText);
                    toast("Family Protect card copied!", "success");
                  }}
                >
                  Copy Message
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-accent" /> Campus &amp; Institution Mode
              </CardTitle>
              <CardDescription>
                Run cyber-awareness drives for colleges, schools, and community centres with invite codes and privacy-safe aggregate reports.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/campus">
                <Button variant="outline" size="sm">
                  Join with Invite Code <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
