import { describe, expect, it } from "vitest";
import {
  buildBankEmailDraft,
  buildComplaintSummaryDraft,
  formatCountdown,
  PANIC_INCIDENT_META,
} from "../lib/panicHelpers";

describe("Stage 5: Panic Mode helpers", () => {
  it("formats Golden Hour countdown cleanly", () => {
    expect(formatCountdown(7200)).toBe("02:00:00");
    expect(formatCountdown(65)).toBe("00:01:05");
    expect(formatCountdown(-10)).toBe("00:00:00");
  });

  it("includes 1930 and cybercrime.gov.in in every incident checklist", () => {
    for (const meta of Object.values(PANIC_INCIDENT_META)) {
      const joined = meta.checklist.join(" ");
      expect(joined).toContain("1930");
      expect(joined).toContain("cybercrime.gov.in");
    }
  });

  it("generates copy-ready bank email and complaint summary drafts", () => {
    const draft = buildBankEmailDraft({
      incidentType: "MONEY_LOST",
      amount: "₹15,000",
      utrOrRef: "UTR42991022",
      bankOrApp: "SBI",
      dateTime: "2026-12-07 17:30",
      notes: "Fake KYC link",
    });
    expect(draft).toContain("SBI");
    expect(draft).toContain("₹15,000");
    expect(draft).toContain("UTR42991022");

    const summary = buildComplaintSummaryDraft({
      incidentType: "OTP_SHARED",
      amount: "₹5,000",
      utrOrRef: "TXN991",
      bankOrApp: "HDFC",
      dateTime: "2026-12-07 17:30",
      notes: "",
    });
    expect(summary).toContain("1930");
    expect(summary).toContain("HDFC");
  });
});
