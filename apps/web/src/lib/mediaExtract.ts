export function extractUrlsFromText(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s"'<>]+/gi) || [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,;!?)]+$/, ""))));
}

export function classifyQrPayload(payload: string): {
  kind: "URL" | "UPI" | "TEXT";
  url?: string;
} {
  const trimmed = payload.trim();
  if (/^upi:\/\/pay/i.test(trimmed)) {
    return { kind: "UPI" };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { kind: "URL", url: trimmed };
  }
  const embedded = extractUrlsFromText(trimmed)[0];
  if (embedded) {
    return { kind: "URL", url: embedded };
  }
  return { kind: "TEXT" };
}
