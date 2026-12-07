"use client";

import { motion } from "framer-motion";
import type { UrlAnatomyDTO, UrlAnatomySegmentKey } from "@cybershield/shared";
import { AlertCircle } from "lucide-react";

interface SegmentItem {
  key: UrlAnatomySegmentKey;
  label: string;
  value: string;
  colorClass: string;
}

export function UrlAnatomyVisualizer({ anatomy }: { anatomy: UrlAnatomyDTO }) {
  const segments: SegmentItem[] = [
    {
      key: "protocol",
      label: "Protocol",
      value: `${anatomy.protocol}://`,
      colorClass: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    },
    ...(anatomy.subdomain
      ? [
          {
            key: "subdomain" as const,
            label: "Subdomain",
            value: `${anatomy.subdomain}.`,
            colorClass: "bg-blue-50 text-blue-900 border-blue-300 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800",
          },
        ]
      : []),
    {
      key: "domain",
      label: "Real Domain",
      value: anatomy.domainName,
      colorClass: "bg-teal-50 text-teal-900 border-teal-300 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800",
    },
    ...(anatomy.tld
      ? [
          {
            key: "tld" as const,
            label: "TLD",
            value: anatomy.tld,
            colorClass: "bg-purple-50 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800",
          },
        ]
      : []),
    ...(anatomy.path
      ? [
          {
            key: "path" as const,
            label: "Path",
            value: anatomy.path,
            colorClass: "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
          },
        ]
      : []),
    ...(anatomy.query
      ? [
          {
            key: "query" as const,
            label: "Query",
            value: anatomy.query,
            colorClass: "bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
          },
        ]
      : []),
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">URL Anatomy Breakdown</h4>
        <span className="text-xs text-muted-foreground">
          Registrable domain: <strong className="text-foreground">{anatomy.registrableDomain}</strong>
        </span>
      </div>

      <div className="flex flex-wrap items-start gap-1.5 font-mono text-xs sm:text-sm overflow-x-auto pb-1">
        {segments.map((seg) => {
          const isSuspicious = anatomy.suspiciousSegment === seg.key;
          return (
            <div key={`${seg.key}-${seg.value}`} className="flex flex-col items-center">
              <span
                className={`rounded-md border px-2 py-1 break-all ${seg.colorClass} ${
                  isSuspicious ? "ring-2 ring-red-500 font-bold" : ""
                }`}
              >
                {seg.value}
              </span>
              <span className="mt-1 text-[10px] font-sans uppercase tracking-wide text-muted-foreground">
                {seg.label}
              </span>
              {isSuspicious && (
                <motion.span
                  initial={{ y: -4, opacity: 0 }}
                  animate={{ y: [0, -3, 0], opacity: 1 }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-red-600 text-xs font-bold leading-none mt-0.5"
                  aria-hidden="true"
                >
                  ▲
                </motion.span>
              )}
            </div>
          );
        })}
      </div>

      {anatomy.pointerReason && (
        <div className="flex items-start gap-2 rounded-lg border border-red-300/80 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 px-3 py-2 text-xs text-red-950 dark:text-red-100">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{anatomy.pointerReason}</span>
        </div>
      )}
    </div>
  );
}
