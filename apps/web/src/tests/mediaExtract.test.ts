import { describe, expect, it } from "vitest";
import { classifyQrPayload, extractUrlsFromText } from "../lib/mediaExtract";

describe("Stage 6: Screenshot & QR payload helpers", () => {
  it("extracts URLs cleanly from OCR text", () => {
    const urls = extractUrlsFromText(
      "URGENT: Update KYC at http://sbi-kyc-update.xyz/login. Call now."
    );
    expect(urls).toEqual(["http://sbi-kyc-update.xyz/login"]);
  });

  it("classifies QR payloads as URL, UPI, or TEXT", () => {
    expect(classifyQrPayload("https://evil-site.xyz/pay")).toEqual({
      kind: "URL",
      url: "https://evil-site.xyz/pay",
    });
    expect(classifyQrPayload("upi://pay?pa=scam@okaxis&am=5000")).toEqual({
      kind: "UPI",
    });
    expect(classifyQrPayload("Just some plain text")).toEqual({
      kind: "TEXT",
    });
  });
});
