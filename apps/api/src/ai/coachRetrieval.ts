export interface KnowledgeDoc {
  id: string;
  kind: "LESSON" | "REPORT_GUIDE" | "THREAT_PATTERN";
  title: string;
  slug?: string;
  url: string;
  body: string;
}

const STOPWORDS = new Set([
  "the", "is", "at", "which", "on", "a", "an", "and", "or", "to", "in", "of",
  "for", "with", "what", "how", "can", "do", "i", "my", "me", "if", "it", "be",
]);

export function extractKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export function rankKnowledgeDocs(docs: KnowledgeDoc[], query: string, limit = 4): KnowledgeDoc[] {
  const keywords = extractKeywords(query);
  if (keywords.length === 0) return [];

  const scored = docs
    .map((doc) => {
      const hay = `${doc.title} ${doc.body}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (doc.title.toLowerCase().includes(kw)) score += 3;
        if (hay.includes(kw)) score += 1;
      }
      return { doc, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map((s) => s.doc);
}

export function detectVictimUrgency(query: string): boolean {
  return /\b(lost\s*money|money\s*lost|debited|deducted|transferred\s*money|shared\s*(?:my\s*)?otp|otp\s*shared|got\s*scammed|cheated|fraud\s*happened|installed\s*apk)\b/i.test(
    query
  ) || /(पैसे\s*कट|ओटीपी\s*दे\s*दिया|ठगी\s*हो\s*गई)/.test(query);
}

export function detectLegalOrRecoveryRequest(query: string): boolean {
  return /\b(legal\s*advice|sue|lawyer|court\s*case|guarantee\s*recovery|recover\s*my\s*money|get\s*my\s*money\s*back)\b/i.test(
    query
  );
}
