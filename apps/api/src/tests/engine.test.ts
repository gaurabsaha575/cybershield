import { describe, expect, it } from "vitest";
import { evaluateAppSafety } from "../engine/appSafetyChecker.js";
import { evaluateDigitalArrest } from "../engine/digitalArrestChecker.js";
import { evaluateLink, type BrandTarget } from "../engine/linkChecker.js";
import { evaluateMessage } from "../engine/messageChecker.js";

const BRANDS: BrandTarget[] = [
  { brandName: "State Bank of India (SBI)", officialDomains: ["onlinesbi.sbi", "sbi.co.in"] },
  { brandName: "HDFC Bank", officialDomains: ["hdfcbank.com"] },
  { brandName: "PhonePe", officialDomains: ["phonepe.com"] },
  { brandName: "Paytm", officialDomains: ["paytm.com"] },
  { brandName: "Income Tax India", officialDomains: ["incometax.gov.in"] },
  { brandName: "CyberCrime Portal", officialDomains: ["cybercrime.gov.in"] },
];

describe("Link Checker Engine", () => {
  it("marks official bank domain over HTTPS as LOW risk", () => {
    const res = evaluateLink("https://onlinesbi.sbi", BRANDS);
    expect(res.riskLevel).toBe("LOW");
    expect(res.score).toBe(0);
    expect(res.triggeredRules).toHaveLength(0);
  });

  it("detects look-alike typosquat + suspicious TLD + missing HTTPS + urgency path", () => {
    const res = evaluateLink("http://onlinesb1-kyc.xyz/verify-pan", BRANDS);
    const keys = res.triggeredRules.map((r) => r.ruleKey);
    expect(keys).toContain("LINK_MISSING_HTTPS");
    expect(keys).toContain("LINK_SUSPICIOUS_TLD");
    expect(keys).toContain("LINK_BRAND_TYPOSQUAT");
    expect(keys).toContain("LINK_SCAM_KEYWORDS");
    expect(res.riskLevel).toBe("CRITICAL");
  });

  it("detects IP literal, @ trick, shorteners, excessive subdomains, punycode, and APK download", () => {
    expect(evaluateLink("http://192.168.1.50/login", BRANDS).triggeredRules.map((r) => r.ruleKey)).toContain("LINK_IP_LITERAL");
    expect(evaluateLink("https://sbi.co.in@evil.com/login", BRANDS).triggeredRules.map((r) => r.ruleKey)).toContain("LINK_AT_TRICK");
    expect(evaluateLink("https://bit.ly/3abcxyz", BRANDS).triggeredRules.map((r) => r.ruleKey)).toContain("LINK_URL_SHORTENER");
    expect(evaluateLink("https://sbi.login.verify.evil.com", BRANDS).triggeredRules.map((r) => r.ruleKey)).toContain("LINK_EXCESSIVE_SUBDOMAINS");
    expect(evaluateLink("https://xn--sbi-9ta.com", BRANDS).triggeredRules.map((r) => r.ruleKey)).toContain("LINK_PUNYCODE_HOMOGLYPH");
    expect(evaluateLink("https://example.com/eChallan.apk", BRANDS).triggeredRules.map((r) => r.ruleKey)).toContain("LINK_EXECUTABLE_OR_APK");
  });

  it("scores brand-impersonation links accurately (High/Critical) without false positives on safe domains", () => {
    expect(["HIGH", "CRITICAL"]).toContain(evaluateLink("http://sbi-kyc-update.xyz/login", BRANDS).riskLevel);
    expect(["HIGH", "CRITICAL"]).toContain(evaluateLink("https://sbi.co.in.secure-verify.top/update", BRANDS).riskLevel);
    expect(evaluateLink("https://www.hdfcbannk.com/netbanking", BRANDS).riskLevel).toBe("HIGH");
    expect(["HIGH", "CRITICAL"]).toContain(evaluateLink("http://paytm-rewards-claim.click/offer", BRANDS).riskLevel);
    expect(["HIGH", "CRITICAL"]).toContain(evaluateLink("https://sbi.co.in@evil-site.xyz/login", BRANDS).riskLevel);
    expect(["HIGH", "CRITICAL"]).toContain(evaluateLink("http://income-tax-refund-urgent.tk/claim", BRANDS).riskLevel);
    expect(evaluateLink("http://mygov-update.com/files/kyc-update.apk", BRANDS).riskLevel).toBe("HIGH");
    expect(evaluateLink("https://login.secure.account.verify.sbi-help.com/", BRANDS).riskLevel).toBe("HIGH");
    expect(evaluateLink("http://192.168.45.10/bank/login", BRANDS).riskLevel).toBe("HIGH");

    // Safe links must stay LOW
    expect(evaluateLink("https://www.onlinesbi.sbi", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://www.hdfcbank.com", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://cybercrime.gov.in", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://www.google.com", BRANDS).riskLevel).toBe("LOW");
  });

  it("detects global tech, ecommerce, and top-domain typosquats without false positives", () => {
    expect(evaluateLink("https://microsofft.com", BRANDS).riskLevel).toBe("HIGH");
    expect(evaluateLink("https://www.arnazon.in", BRANDS).riskLevel).toBe("HIGH");
    expect(["HIGH", "CRITICAL"]).toContain(evaluateLink("https://flipkart-offers.top/win", BRANDS).riskLevel);
    expect(evaluateLink("https://g00gle.com", BRANDS).riskLevel).toBe("HIGH");

    // Official domains must stay LOW
    expect(evaluateLink("https://www.microsoft.com", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://login.microsoftonline.com", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://www.google.com", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://www.flipkart.com", BRANDS).riskLevel).toBe("LOW");
    expect(evaluateLink("https://github.com", BRANDS).riskLevel).toBe("LOW");
  });

  it("returns URL anatomy segments and suspicious pointer reason for explainability", () => {
    const res = evaluateLink("https://sbi.co.in.secure-verify.top/update", BRANDS);
    expect(res.anatomy?.registrableDomain).toBe("secure-verify.top");
    expect(res.anatomy?.subdomain).toBe("sbi.co.in");
    expect(res.anatomy?.tld).toBe(".top");
    expect(res.anatomy?.suspiciousSegment).toBe("domain");
    expect(res.anatomy?.pointerReason).toContain("secure-verify.top");
  });
});

describe("Message Checker Engine (EN + HI)", () => {
  it("marks a benign greeting as LOW risk", () => {
    const res = evaluateMessage("Hi, let us meet for lunch at 1 PM tomorrow.");
    expect(res.riskLevel).toBe("LOW");
    expect(res.score).toBe(0);
  });

  it("detects English KYC urgency + OTP + embedded link", () => {
    const res = evaluateMessage(
      "URGENT: Your KYC expired today! Account will be blocked within 2 hours. Share OTP at http://bit.ly/kyc"
    );
    const keys = res.triggeredRules.map((r) => r.ruleKey);
    expect(keys).toContain("MSG_URGENCY_EN");
    expect(keys).toContain("MSG_OTP_PIN_CVV");
    expect(keys).toContain("MSG_KYC_BILL_THREAT");
    expect(keys).toContain("MSG_EMBEDDED_LINK");
    expect(res.riskLevel).toBe("CRITICAL");
    expect(res.highlights?.some((h) => h.category === "urgency")).toBe(true);
    expect(res.highlights?.some((h) => h.category === "otp_request")).toBe(true);
    expect(res.highlights?.some((h) => h.category === "link")).toBe(true);
  });

  it("detects Hindi urgency + fake authority + secrecy + remote access + APK", () => {
    const res = evaluateMessage(
      "तुरंत सीबीआई से बात करें, किसी को मत बताना। AnyDesk या Challan.apk डाउनलोड करें।"
    );
    const keys = res.triggeredRules.map((r) => r.ruleKey);
    expect(keys).toContain("MSG_URGENCY_HI");
    expect(keys).toContain("MSG_FAKE_AUTHORITY");
    expect(keys).toContain("MSG_SECRECY_PRESSURE");
    expect(keys).toContain("MSG_REMOTE_ACCESS");
    expect(keys).toContain("MSG_APK_MENTION");
    expect(res.riskLevel).toBe("CRITICAL");
  });
});

describe("Digital Arrest Checker Engine", () => {
  it("always includes official agency warning banner", () => {
    const res = evaluateDigitalArrest({
      claimedAgency: false,
      videoCallUsed: false,
      demandedMoneyOrTransfer: false,
      toldToKeepSecret: false,
      threatenedImmediateArrest: false,
    });
    expect(res.bannerWarning).toContain("No genuine agency");
    expect(res.riskLevel).toBe("LOW");
  });

  it("scores CRITICAL when classic digital arrest indicators are present", () => {
    const res = evaluateDigitalArrest({
      claimedAgency: true,
      videoCallUsed: true,
      demandedMoneyOrTransfer: true,
      toldToKeepSecret: true,
      threatenedImmediateArrest: true,
      askedForPersonalDocsOrBank: true,
    });
    expect(res.riskLevel).toBe("CRITICAL");
    expect(res.score).toBe(100);
    expect(res.triggeredRules).toHaveLength(6);
  });
});

describe("App Safety Checker Engine", () => {
  it("marks Play Store app with minimal permissions as LOW risk", () => {
    const res = evaluateAppSafety({
      appName: "Calculator",
      installSource: "GOOGLE_PLAY_OR_APP_STORE",
      isUnknownApk: false,
      permissions: [],
    });
    expect(res.riskLevel).toBe("LOW");
    expect(res.score).toBe(0);
  });

  it("flags WhatsApp APK with READ_SMS + Accessibility + Device Admin as CRITICAL", () => {
    const res = evaluateAppSafety({
      appName: "Wedding_Card.apk",
      installSource: "WHATSAPP_OR_TELEGRAM_APK",
      isUnknownApk: true,
      permissions: ["READ_SMS", "BIND_ACCESSIBILITY_SERVICE", "BIND_DEVICE_ADMIN"],
    });
    expect(res.riskLevel).toBe("CRITICAL");
    expect(res.score).toBe(100);
    expect(res.triggeredRules.map((r) => r.ruleKey)).toEqual([
      "APP_UNTRUSTED_SOURCE",
      "APP_UNKNOWN_APK",
      "APP_PERM_READ_SMS",
      "APP_PERM_ACCESSIBILITY",
      "APP_PERM_DEVICE_ADMIN",
    ]);
  });
});
