import { describe, expect, it } from "vitest";
import {
  detectLegalOrRecoveryRequest,
  detectVictimUrgency,
  rankKnowledgeDocs,
  type KnowledgeDoc,
} from "../ai/coachRetrieval.js";
import { buildGroundedFallbackReply } from "../routes/coach.js";

const DOCS: KnowledgeDoc[] = [
  {
    id: "1",
    kind: "LESSON",
    title: "What Is a 'Digital Arrest' Scam?",
    slug: "what-is-digital-arrest-scam",
    url: "/learn/what-is-digital-arrest-scam",
    body: "No Indian police, CBI, or ED agency arrests anyone over WhatsApp video calls.",
  },
  {
    id: "2",
    kind: "LESSON",
    title: "Why APK Files Shared on WhatsApp Are Dangerous",
    slug: "apk-files-on-whatsapp-and-sms",
    url: "/learn/apk-files-on-whatsapp-and-sms",
    body: "Malicious APK files steal bank OTPs via READ_SMS and Accessibility Service.",
  },
];

describe("Stage 3: Grounded Scam Coach", () => {
  it("retrieves relevant lessons and cites them", () => {
    const hits = rankKnowledgeDocs(DOCS, "Can police arrest me on a video call?");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.slug).toBe("what-is-digital-arrest-scam");
  });

  it("detects victim urgency and puts 1930 reporting steps first", () => {
    const urgent = detectVictimUrgency("I lost money and shared my OTP!");
    expect(urgent).toBe(true);
    const reply = buildGroundedFallbackReply({
      retrieved: [],
      victimUrgent: urgent,
      legalOrRecovery: false,
    });
    expect(reply.indexOf("1930")).toBeLessThan(35);
  });

  it("refuses legal advice and recovery guarantees", () => {
    const refuse = detectLegalOrRecoveryRequest("Can you guarantee recovery of my money or give legal advice?");
    expect(refuse).toBe(true);
    const reply = buildGroundedFallbackReply({
      retrieved: DOCS,
      victimUrgent: false,
      legalOrRecovery: refuse,
    });
    expect(reply).toContain("cannot provide legal advice or guarantee money recovery");
  });

  it("points to 1930 and cybercrime.gov.in when nothing relevant is found", () => {
    const hits = rankKnowledgeDocs(DOCS, "weather on mars tomorrow");
    expect(hits).toHaveLength(0);
    const reply = buildGroundedFallbackReply({
      retrieved: hits,
      victimUrgent: false,
      legalOrRecovery: false,
    });
    expect(reply).toContain("1930");
    expect(reply).toContain("cybercrime.gov.in");
  });
});
