export interface RedactionResult {
  redactedText: string;
  redactedCount: number;
  categories: string[];
}

/**
 * Redacts PII (Indian phone numbers, emails, Aadhaar, PAN, card/bank account numbers,
 * UPI IDs, and OTP-like digit strings) before any text is sent to an external AI provider.
 */
export function redactPII(input: string): RedactionResult {
  let text = input;
  let redactedCount = 0;
  const categories = new Set<string>();

  const replaceWithTag = (regex: RegExp, tag: string, category: string) => {
    text = text.replace(regex, () => {
      redactedCount += 1;
      categories.add(category);
      return tag;
    });
  };

  // 1. Emails (before UPI IDs so user@gmail.com is tagged as EMAIL)
  replaceWithTag(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    "[REDACTED_EMAIL]",
    "EMAIL"
  );

  // 2. UPI IDs (e.g. name@okaxis, 9876543210@ybl)
  replaceWithTag(/\b[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}\b/g, "[REDACTED_UPI]", "UPI");

  // 3. PAN Card (e.g. ABCDE1234F)
  replaceWithTag(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, "[REDACTED_PAN]", "PAN");

  // 4. Card / Bank Account numbers (13–19 digits with optional spaces or dashes)
  replaceWithTag(
    /\b(?:\d[ -]?){13,19}\b/g,
    "[REDACTED_CARD_OR_ACCOUNT]",
    "CARD_OR_ACCOUNT"
  );

  // 5. Aadhaar numbers (12 digits: 4-4-4 or 12 continuous)
  replaceWithTag(
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    "[REDACTED_AADHAAR]",
    "AADHAAR"
  );

  // 6. Indian Phone numbers (+91 / 0 prefix or 10-digit starting 6-9)
  replaceWithTag(
    /(?:\+91[\s-]?|0)?\b[6-9]\d{9}\b/g,
    "[REDACTED_PHONE]",
    "PHONE"
  );

  // 7. Bank account numbers (9–12 digits not already matched)
  replaceWithTag(/\b\d{9,12}\b/g, "[REDACTED_ACCOUNT]", "ACCOUNT");

  // 8. OTP / PIN / CVV digit strings (4–8 digits near keywords, or standalone 6-digit OTPs)
  replaceWithTag(
    /\b(?:otp|pin|cvv|code|passcode)\s*(?:is|:|=)?\s*\d{3,8}\b/gi,
    "[REDACTED_OTP_OR_PIN]",
    "OTP_OR_PIN"
  );
  replaceWithTag(/\b\d{4,8}\b/g, "[REDACTED_CODE]", "OTP_OR_CODE");

  return {
    redactedText: text,
    redactedCount,
    categories: Array.from(categories),
  };
}
