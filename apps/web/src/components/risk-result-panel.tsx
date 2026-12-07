"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { CheckResultDTO } from "@cybershield/shared";
import { AlertTriangle, CheckCircle2, Flag, Info, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const RISK_STYLES = {
  LOW: { bar: "bg-green-600", badge: "low" as const, label: "Low Risk" },
  MEDIUM: { bar: "bg-amber-500", badge: "medium" as const, label: "Medium Risk" },
  HIGH: { bar: "bg-orange-600", badge: "high" as const, label: "High Risk" },
  CRITICAL: { bar: "bg-red-600", badge: "critical" as const, label: "Critical Risk" },
};

export function RiskResultPanel({ result }: { result: CheckResultDTO }) {
  const style = RISK_STYLES[result.riskLevel];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {result.bannerWarning && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <span>{result.bannerWarning}</span>
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-xl">Assessment Result</CardTitle>
            <Badge variant={style.badge} className="text-sm px-3 py-1">
              {style.label} ({result.score}/100)
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Animated Risk Meter */}
          <div className="space-y-1.5">
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-secondary">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(4, result.score)}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className={`h-full rounded-full ${style.bar}`}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>0 (Low)</span>
              <span>25 (Medium)</span>
              <span>50 (High)</span>
              <span>75+ (Critical)</span>
            </div>
          </div>

          {/* Triggered Rules */}
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-accent" />
              Triggered Signals ({result.triggeredRules.length})
            </h4>
            {result.triggeredRules.length === 0 ? (
              <p className="text-sm text-muted-foreground rounded-lg border border-border p-3">
                No automated fraud rules were triggered. Still verify the source independently.
              </p>
            ) : (
              <div className="space-y-2">
                {result.triggeredRules.map((rule) => (
                  <div key={rule.ruleKey} className="rounded-lg border border-border p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm">{rule.title}</span>
                      <span className="text-xs font-semibold text-muted-foreground">
                        +{rule.weight} pts
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {rule.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Actions */}
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              Recommended Actions
            </h4>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
              {result.recommendedActions.map((act, i) => (
                <li key={i}>{act}</li>
              ))}
            </ul>
          </div>

          {/* Indicative Disclaimer + Report CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-amber-300/70 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-3 text-xs text-amber-950 dark:text-amber-100">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{result.disclaimer}</span>
            </div>
            <Link href="/report-help" className="shrink-0">
              <Button variant="destructive" size="sm">
                <Flag className="h-3.5 w-3.5" />
                Report this
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
