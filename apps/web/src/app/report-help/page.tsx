"use client";

import { useEffect, useState } from "react";
import { APP_CONFIG, type IncidentType } from "@cybershield/shared";
import { CheckSquare, Download, ExternalLink, PhoneCall } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { pickLocaleText, type LocalizedJson } from "@/lib/i18n";
import { useMessages } from "@/lib/translations";
import { useA11y } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface ReportGuideItem {
  id: string;
  incidentType: IncidentType;
  title: LocalizedJson;
  stepsJson: string[];
  helplinesJson: Array<{ name: string; value: string }>;
}

export default function ReportHelpPage() {
  const { locale } = useA11y();
  const t = useMessages(locale);
  const [guides, setGuides] = useState<ReportGuideItem[]>([]);
  const [selected, setSelected] = useState<IncidentType>("MONEY_LOST");

  useEffect(() => {
    apiFetch<{ guides: ReportGuideItem[] }>("/api/reports/guides")
      .then((res) => setGuides(res.guides))
      .catch(() => setGuides([]));
  }, []);

  const current = guides.find((g) => g.incidentType === selected);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="rounded-2xl border border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-red-950 dark:text-red-100">
            {t.reportTitle}
          </h1>
          <p className="text-sm text-red-900 dark:text-red-200 mt-1">{t.reportSubtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <a href="tel:1930">
            <Button variant="destructive" size="lg">
              <PhoneCall className="h-4 w-4" /> Call 1930 Now
            </Button>
          </a>
          <a href={APP_CONFIG.cybercrimePortal} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="lg">
              cybercrime.gov.in <ExternalLink className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>

      {/* Incident Type Selector */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((g) => (
          <Button
            key={g.incidentType}
            variant={selected === g.incidentType ? "accent" : "outline"}
            className="h-auto py-3 px-4 text-left justify-start whitespace-normal"
            onClick={() => setSelected(g.incidentType)}
          >
            {pickLocaleText(g.title, locale)}
          </Button>
        ))}
      </div>

      {current ? (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>{pickLocaleText(current.title, locale)}</CardTitle>
              <CardDescription>Follow these steps in order. Preserve all screenshots &amp; UTR IDs.</CardDescription>
            </div>
            <a
              href={`${API_BASE}/api/reports/guides/${current.incidentType}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" /> Download Checklist PDF
              </Button>
            </a>
          </CardHeader>
          <CardContent className="space-y-3">
            {current.stepsJson.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3 rounded-lg border border-border p-3.5">
                <CheckSquare className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <p className="text-sm leading-relaxed">
                  <strong>Step {idx + 1}:</strong> {step}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Loading reporting steps... If the API is offline, call <strong>1930</strong> immediately or visit{" "}
            <a href={APP_CONFIG.cybercrimePortal} className="underline text-accent">cybercrime.gov.in</a>.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
