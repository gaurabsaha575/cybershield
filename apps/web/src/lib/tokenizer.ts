export type TokenMap = Record<string, string>;

export interface TokenizeResult {
  tokenizedText: string;
  tokenMap: TokenMap;
}

/**
 * Client-side tokenizer: replaces sensitive identifiers with reversible placeholders
 * ([PHONE_1], [UPI_1], [TXN_1], [AMOUNT_1], etc.) before any text leaves the browser.
 */
export function tokenizeSensitiveData(
  input: string,
  existingMap: TokenMap = {}
): TokenizeResult {
  const tokenMap: TokenMap = { ...existingMap };
  const counters: Record<string, number> = {};

  for (const key of Object.keys(tokenMap)) {
    const m = key.match(/^\[([A-Z]+)_(\d+)\]$/);
    if (m && m[1] && m[2]) {
      counters[m[1]] = Math.max(counters[m[1]] ?? 0, Number(m[2]));
    }
  }

  const nextToken = (prefix: string, value: string): string => {
    for (const [k, v] of Object.entries(tokenMap)) {
      if (k.startsWith(`[${prefix}_`) && v === value) return k;
    }
    const idx = (counters[prefix] ?? 0) + 1;
    counters[prefix] = idx;
    const token = `[${prefix}_${idx}]`;
    tokenMap[token] = value;
    return token;
  };

  let text = input;

  // 1. URLs
  text = text.replace(/https?:\/\/[^\s]+/gi, (m) => nextToken("URL", m));

  // 2. Emails
  text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, (m) =>
    nextToken("EMAIL", m)
  );

  // 3. UPI IDs
  text = text.replace(/\b[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}\b/g, (m) =>
    nextToken("UPI", m)
  );

  // 4. Amounts (₹50,000 / Rs. 15000 / INR 5000)
  text = text.replace(/(?:₹|Rs\.?|INR)\s*[\d,]+(?:\.\d{1,2})?/gi, (m) =>
    nextToken("AMOUNT", m.trim())
  );

  // 5. Transaction / UTR IDs (e.g. UTR1234567890 or TXN9988776655)
  text = text.replace(/\b(?:UTR|TXN|REF)[A-Z0-9]{6,22}\b/gi, (m) =>
    nextToken("TXN", m)
  );

  // 6. PAN
  text = text.replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, (m) => nextToken("PAN", m));

  // 7. Card / Bank account (13–19 digits with optional spaces/dashes)
  text = text.replace(/\b(?:\d[ -]?){13,19}\b/g, (m) =>
    nextToken("ACCOUNT", m.trim())
  );

  // 8. Aadhaar (12 digits)
  text = text.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, (m) =>
    nextToken("AADHAAR", m.trim())
  );

  // 9. Indian Phone numbers
  text = text.replace(/(?:\+91[\s-]?|0)?\b[6-9]\d{9}\b/g, (m) =>
    nextToken("PHONE", m.trim())
  );

  return { tokenizedText: text, tokenMap };
}

export function detokenizeText(text: string, tokenMap: TokenMap): string {
  let out = text;
  for (const [token, realValue] of Object.entries(tokenMap)) {
    out = out.split(token).join(realValue);
  }
  return out;
}
