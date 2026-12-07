"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { APP_CONFIG, AWARENESS_DISCLAIMER } from "@cybershield/shared";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  PhoneCall,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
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
    </div>
  );
}
