import { describe, expect, it } from "vitest";
import { detokenizeText, tokenizeSensitiveData } from "../lib/tokenizer";

describe("Stage 5B: Client-side PII Tokenizer", () => {
  it("replaces phones, emails, UPI IDs, UTRs, Aadhaar, PAN, URLs, and amounts and round-trips cleanly", () => {
    const story =
      "I lost ₹25,000 via UPI to fraud@okaxis (UTR4299102288) after clicking http://evil-sbi.xyz. My phone is +91 9876543210, email aarav@gmail.com, PAN ABCDE1234F, Aadhaar 1234 5678 9012.";

    const { tokenizedText, tokenMap } = tokenizeSensitiveData(story);

    // Ensure NO raw identifier remains in payload sent to server
    expect(tokenizedText).not.toContain("25,000");
    expect(tokenizedText).not.toContain("fraud@okaxis");
    expect(tokenizedText).not.toContain("UTR4299102288");
    expect(tokenizedText).not.toContain("http://evil-sbi.xyz");
    expect(tokenizedText).not.toContain("9876543210");
    expect(tokenizedText).not.toContain("aarav@gmail.com");
    expect(tokenizedText).not.toContain("ABCDE1234F");
    expect(tokenizedText).not.toContain("1234 5678 9012");

    expect(tokenizedText).toContain("[AMOUNT_1]");
    expect(tokenizedText).toContain("[UPI_1]");
    expect(tokenizedText).toContain("[TXN_1]");
    expect(tokenizedText).toContain("[URL_1]");
    expect(tokenizedText).toContain("[PHONE_1]");
    expect(tokenizedText).toContain("[EMAIL_1]");
    expect(tokenizedText).toContain("[PAN_1]");
    expect(tokenizedText).toContain("[AADHAAR_1]");

    // Round-trip restores exact original values
    expect(detokenizeText(tokenizedText, tokenMap)).toBe(story);
  });

  it("preserves tokens through simulated translation", () => {
    const { tokenizedText, tokenMap } = tokenizeSensitiveData(
      "मैंने scammer@ybl को ₹10,000 भेजे, नंबर 9876543210।"
    );
    expect(tokenizedText).toContain("[UPI_1]");
    expect(tokenizedText).toContain("[AMOUNT_1]");
    expect(tokenizedText).toContain("[PHONE_1]");

    // Simulated English translation keeping tokens intact
    const translated = "I sent [AMOUNT_1] to [UPI_1], number [PHONE_1].";
    const restored = detokenizeText(translated, tokenMap);
    expect(restored).toBe("I sent ₹10,000 to scammer@ybl, number 9876543210.");
  });
});
