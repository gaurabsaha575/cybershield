"use client";

import { useState } from "react";
import type { MessageHighlightCategory, MessageHighlightDTO } from "@cybershield/shared";

const CATEGORY_META: Record<
  MessageHighlightCategory,
  { label: string; badgeClass: string; markClass: string }
> = {
  urgency: {
    label: "Urgency",
    badgeClass: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    markClass: "bg-amber-200/80 text-amber-950 dark:bg-amber-900/70 dark:text-amber-100 border-b-2 border-amber-500",
  },
  otp_request: {
    label: "OTP / PIN Request",
    badgeClass: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
    markClass: "bg-red-200/80 text-red-950 dark:bg-red-900/70 dark:text-red-100 border-b-2 border-red-600",
  },
  fake_authority: {
    label: "Fake Authority",
    badgeClass: "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200",
    markClass: "bg-purple-200/80 text-purple-950 dark:bg-purple-900/70 dark:text-purple-100 border-b-2 border-purple-500",
  },
  threat: {
    label: "Threat / Secrecy",
    badgeClass: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
    markClass: "bg-orange-200/80 text-orange-950 dark:bg-orange-900/70 dark:text-orange-100 border-b-2 border-orange-500",
  },
  link: {
    label: "Suspicious Link / APK",
    badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
    markClass: "bg-sky-200/80 text-sky-950 dark:bg-sky-900/70 dark:text-sky-100 border-b-2 border-sky-500",
  },
};

export function MessageHighlighter({
  text,
  highlights,
}: {
  text: string;
  highlights: MessageHighlightDTO[];
}) {
  const [active, setActive] = useState<MessageHighlightDTO | null>(highlights[0] ?? null);

  if (highlights.length === 0) return null;

  const chunks: Array<{ text: string; highlight?: MessageHighlightDTO }> = [];
  let cursor = 0;
  for (const h of highlights) {
    if (h.start > cursor) {
      chunks.push({ text: text.slice(cursor, h.start) });
    }
    chunks.push({ text: text.slice(h.start, h.end), highlight: h });
    cursor = h.end;
  }
  if (cursor < text.length) {
    chunks.push({ text: text.slice(cursor) });
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">Highlighted Risky Phrases</h4>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CATEGORY_META) as MessageHighlightCategory[]).map((cat) => (
            <span
              key={cat}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CATEGORY_META[cat].badgeClass}`}
            >
              {CATEGORY_META[cat].label}
            </span>
          ))}
        </div>
      </div>

      <p className="rounded-lg border border-border bg-secondary/30 p-3 text-sm leading-relaxed whitespace-pre-wrap">
        {chunks.map((chunk, idx) =>
          chunk.highlight ? (
            <button
              key={idx}
              type="button"
              onClick={() => setActive(chunk.highlight!)}
              onMouseEnter={() => setActive(chunk.highlight!)}
              onFocus={() => setActive(chunk.highlight!)}
              className={`rounded px-1 py-0.5 font-medium text-left focus:outline-none focus:ring-2 focus:ring-ring ${
                CATEGORY_META[chunk.highlight.category].markClass
              }`}
              title={chunk.highlight.explanation}
            >
              {chunk.text}
            </button>
          ) : (
            <span key={idx}>{chunk.text}</span>
          )
        )}
      </p>

      {active && (
        <div className="rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs">
          <span className="font-semibold">
            {CATEGORY_META[active.category].label} (&ldquo;{active.text}&rdquo;):{" "}
          </span>
          <span className="text-muted-foreground">{active.explanation}</span>
        </div>
      )}
    </div>
  );
}
