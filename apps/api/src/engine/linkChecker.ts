import { getDomain, parse as parseTld } from "tldts";
import {
  INDICATIVE_CHECK_DISCLAIMER,
  type CheckResultDTO,
  type TriggeredRuleDTO,
  type UrlAnatomyDTO,
  type UrlAnatomySegmentKey,
} from "@cybershield/shared";
import { TOP_DOMAIN_BASES, TOP_DOMAINS_SET } from "./topDomains.js";
import { levenshtein, normalizeHomoglyphs, scoreToRiskLevel } from "./utils.js";

export interface BrandTarget {
  brandName: string;
  officialDomains: string[];
}

export interface PatternWeightMap {
  [ruleKey: string]: {
    weight: number;
    explanation?: string;
    recommendation?: string;
    isActive?: boolean;
  };
}

const SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "is.gd",
  "cutt.ly",
  "ow.ly",
  "shorturl.at",
]);

const SUSPICIOUS_TLDS = new Set([
  ".xyz",
  ".top",
  ".tk",
  ".ml",
  ".ga",
  ".cf",
  ".click",
  ".loan",
  ".zip",
  ".buzz",
  ".icu",
  ".work",
]);

const SCAM_KEYWORDS = [
  "kyc",
  "update",
  "verify",
  "secure",
  "login",
  "refund",
  "reward",
  "claim",
  "urgent",
  "suspend",
  "blocked",
  "expire",
];

const EXTRA_BRAND_KEYWORDS: Array<{ keyword: string; label: string; officialDomains: string[] }> = [
  { keyword: "sbi", label: "SBI", officialDomains: ["onlinesbi.sbi", "sbi.co.in"] },
  { keyword: "hdfc", label: "HDFC Bank", officialDomains: ["hdfcbank.com"] },
  { keyword: "icici", label: "ICICI Bank", officialDomains: ["icicibank.com"] },
  { keyword: "axis", label: "Axis Bank", officialDomains: ["axisbank.com"] },
  { keyword: "pnb", label: "Punjab National Bank", officialDomains: ["pnbindia.in"] },
  { keyword: "kotak", label: "Kotak Mahindra Bank", officialDomains: ["kotak.com"] },
  { keyword: "paytm", label: "Paytm", officialDomains: ["paytm.com"] },
  { keyword: "phonepe", label: "PhonePe", officialDomains: ["phonepe.com"] },
  { keyword: "gpay", label: "Google Pay", officialDomains: ["pay.google.com", "google.com"] },
  { keyword: "bhim", label: "BHIM / NPCI", officialDomains: ["bhimupi.org.in", "npci.org.in"] },
  { keyword: "npci", label: "NPCI", officialDomains: ["npci.org.in", "bhimupi.org.in"] },
  { keyword: "uidai", label: "UIDAI Aadhaar", officialDomains: ["uidai.gov.in"] },
  { keyword: "incometax", label: "Income Tax India", officialDomains: ["incometax.gov.in"] },
  { keyword: "income-tax", label: "Income Tax India", officialDomains: ["incometax.gov.in"] },
  { keyword: "epfo", label: "EPFO", officialDomains: ["epfindia.gov.in"] },
  { keyword: "cybercrime", label: "CyberCrime Portal (I4C)", officialDomains: ["cybercrime.gov.in"] },
  { keyword: "digilocker", label: "DigiLocker", officialDomains: ["digilocker.gov.in"] },
  { keyword: "irctc", label: "IRCTC", officialDomains: ["irctc.co.in"] },
  { keyword: "microsoft", label: "Microsoft", officialDomains: ["microsoft.com", "microsoftonline.com", "live.com", "office.com"] },
  { keyword: "google", label: "Google", officialDomains: ["google.com", "gmail.com"] },
  { keyword: "apple", label: "Apple", officialDomains: ["apple.com", "icloud.com"] },
  { keyword: "amazon", label: "Amazon", officialDomains: ["amazon.in", "amazon.com"] },
  { keyword: "flipkart", label: "Flipkart", officialDomains: ["flipkart.com"] },
  { keyword: "meesho", label: "Meesho", officialDomains: ["meesho.com"] },
  { keyword: "myntra", label: "Myntra", officialDomains: ["myntra.com"] },
  { keyword: "netflix", label: "Netflix", officialDomains: ["netflix.com"] },
  { keyword: "whatsapp", label: "WhatsApp", officialDomains: ["whatsapp.com", "wa.me"] },
  { keyword: "instagram", label: "Instagram", officialDomains: ["instagram.com"] },
  { keyword: "facebook", label: "Facebook", officialDomains: ["facebook.com"] },
  { keyword: "telegram", label: "Telegram", officialDomains: ["telegram.org", "t.me"] },
  { keyword: "airtel", label: "Airtel", officialDomains: ["airtel.in"] },
  { keyword: "bsnl", label: "BSNL", officialDomains: ["bsnl.co.in"] },
  { keyword: "indiapost", label: "India Post", officialDomains: ["indiapost.gov.in"] },
  { keyword: "delhivery", label: "Delhivery", officialDomains: ["delhivery.com"] },
  { keyword: "bluedart", label: "BlueDart", officialDomains: ["bluedart.com"] },
  { keyword: "dtdc", label: "DTDC", officialDomains: ["dtdc.in"] },
  { keyword: "zomato", label: "Zomato", officialDomains: ["zomato.com"] },
  { keyword: "swiggy", label: "Swiggy", officialDomains: ["swiggy.com"] },
  { keyword: "fedex", label: "FedEx", officialDomains: ["fedex.com"] },
];

const OFFICIAL_DOMAIN_ACTION =
  "Type the bank's official website address yourself or use its official app. Never trust a link received by SMS, WhatsApp or email.";

const HIGH_RISK_URGENT_ACTION =
  "Do not enter passwords, OTP, card or UPI PIN on this page. If you already did, call your bank immediately and dial 1930.";

function collapseDoubledChars(str: string): string {
  return str.replace(/(.)\1+/g, "$1");
}

function hasCommonTypoTrick(candidate: string, target: string): boolean {
  if (candidate === target) return false;
  if (normalizeHomoglyphs(candidate) === target) return true;
  if (candidate.replace(/1/g, "i").replace(/0/g, "o") === target) return true;
  if (collapseDoubledChars(candidate) === collapseDoubledChars(target)) return true;
  if (candidate.replace(/-/g, "") === target) return true;
  // Adjacent character swap check
  if (candidate.length === target.length) {
    let diffs = 0;
    for (let i = 0; i < candidate.length; i++) {
      if (candidate[i] !== target[i]) diffs++;
    }
    if (diffs === 2) return true;
  }
  return false;
}

export function evaluateLink(
  rawUrl: string,
  brands: BrandTarget[],
  overrides: PatternWeightMap = {},
  feedSets?: { hosts: Set<string>; urls: Set<string> }
): CheckResultDTO {
  const trimmed = rawUrl.trim();
  const hasExplicitHttp = /^http:\/\//i.test(trimmed);
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      checkerType: "LINK",
      riskLevel: "HIGH",
      score: 60,
      triggeredRules: [
        {
          ruleKey: "LINK_MALFORMED",
          title: "Malformed URL",
          weight: 60,
          explanation: "The submitted text could not be parsed as a valid web address.",
        },
      ],
      recommendedActions: [OFFICIAL_DOMAIN_ACTION, HIGH_RISK_URGENT_ACTION],
      disclaimer: INDICATIVE_CHECK_DISCLAIMER,
    };
  }

  const triggered: TriggeredRuleDTO[] = [];
  const actions = new Set<string>();

  const addRule = (
    ruleKey: string,
    title: string,
    defaultWeight: number,
    defaultExplanation: string,
    action: string
  ) => {
    const ov = overrides[ruleKey];
    if (ov && ov.isActive === false) return;
    triggered.push({
      ruleKey,
      title,
      weight: ov?.weight ?? defaultWeight,
      explanation: ov?.explanation || defaultExplanation,
    });
    actions.add(ov?.recommendation || action);
  };

  const host = parsed.hostname.toLowerCase();
  const registrableDomain = (getDomain(host) || host).toLowerCase();
  const regBase = registrableDomain.split(".")[0] ?? registrableDomain;

  if (feedSets && (feedSets.urls.has(normalized.toLowerCase()) || feedSets.hosts.has(host))) {
    addRule(
      "LINK_THREAT_FEED_MATCH",
      "Flagged in public phishing/malware feed (URLhaus / OpenPhish)",
      45,
      `The address '${host}' appears in a public cyber-threat intelligence feed of reported phishing or malware links.`,
      HIGH_RISK_URGENT_ACTION
    );
  }

  let structuralSignalCount = 0;
  let hasComboSignal = false;

  if (hasExplicitHttp) {
    structuralSignalCount += 1;
    hasComboSignal = true;
    addRule(
      "LINK_MISSING_HTTPS",
      "Missing HTTPS encryption",
      15,
      "This link uses unencrypted HTTP instead of HTTPS. Legitimate banks and government portals always use HTTPS.",
      "Never enter passwords, OTPs, or card details on an HTTP site."
    );
  }

  if (trimmed.includes("@") || parsed.username || parsed.password) {
    structuralSignalCount += 1;
    addRule(
      "LINK_AT_TRICK",
      "Deceptive '@' userinfo in URL",
      40,
      `Links containing '@' disguise the real destination domain ('${host}') after the '@' symbol.`,
      "Do not click links with '@' signs pretending to be a bank domain."
    );
  }

  const isIpLiteral = /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":");
  if (isIpLiteral) {
    structuralSignalCount += 1;
    hasComboSignal = true;
    addRule(
      "LINK_IP_LITERAL",
      "IP address instead of domain name",
      40,
      "The link points directly to a numeric IP address rather than a registered organisation domain.",
      "Avoid opening direct IP links from SMS or WhatsApp."
    );
  }

  if (SHORTENERS.has(host) || SHORTENERS.has(registrableDomain)) {
    structuralSignalCount += 1;
    hasComboSignal = true;
    addRule(
      "LINK_URL_SHORTENER",
      "URL shortener hides destination",
      25,
      `Shortened URL (${host}) conceals the final website address.`,
      "Do not open shortened links from unknown senders claiming to be banks or utilities."
    );
  }

  for (const tld of SUSPICIOUS_TLDS) {
    if (host.endsWith(tld)) {
      structuralSignalCount += 1;
      hasComboSignal = true;
      addRule(
        "LINK_SUSPICIOUS_TLD",
        `High-risk domain extension (${tld})`,
        25,
        `The domain ends with '${tld}', which is frequently abused in phishing campaigns.`,
        OFFICIAL_DOMAIN_ACTION
      );
      break;
    }
  }

  const labels = host.split(".").filter(Boolean);
  if (!isIpLiteral && labels.length >= 4) {
    structuralSignalCount += 1;
    addRule(
      "LINK_EXCESSIVE_SUBDOMAINS",
      "Excessive subdomains",
      20,
      `This address has ${labels.length} domain levels, often used to place a trusted brand name on the left of an unrelated domain.`,
      "Always check the rightmost two parts of the domain before the first '/'."
    );
  }

  if (host.includes("xn--") || /[^\x00-\x7F]/.test(rawUrl)) {
    structuralSignalCount += 1;
    addRule(
      "LINK_PUNYCODE_HOMOGLYPH",
      "Punycode / non-ASCII look-alike characters",
      40,
      "The domain uses internationalized Punycode (xn--) or look-alike characters to mimic a legitimate brand.",
      "Inspect the domain carefully; do not trust links with look-alike characters."
    );
  }

  const isOfficialExact =
    TOP_DOMAINS_SET.has(registrableDomain) ||
    brands.some((b) =>
      b.officialDomains.some(
        (d) => registrableDomain === d.toLowerCase() || host === d.toLowerCase()
      )
    );

  let brandImpersonationDetected = false;
  let typosquatTargetDomain: string | null = null;
  let trickDetected = false;

  if (!isOfficialExact) {
    // 1. Typosquatting against BrandEntry + bundled Top Domains (ignore short names < 5 chars)
    if (regBase.length >= 5) {
      const normBase = normalizeHomoglyphs(regBase);
      const normBaseI = regBase.replace(/1/g, "i").replace(/0/g, "o");
      const collapsedBase = collapseDoubledChars(regBase);
      const hostTokens = regBase.split("-").filter((t) => t.length >= 5);

      const candidateTargets: Array<{ domain: string; base: string }> = [
        ...TOP_DOMAIN_BASES,
        ...brands.flatMap((b) =>
          b.officialDomains.map((d) => ({
            domain: d.toLowerCase(),
            base: (d.split(".")[0] ?? d).toLowerCase(),
          }))
        ),
      ];

      for (const target of candidateTargets) {
        if (target.base.length < 5) continue;
        if (Math.abs(regBase.length - target.base.length) > 2 && hostTokens.length === 0) {
          if (collapsedBase !== collapseDoubledChars(target.base)) continue;
        }

        const maxDist = target.base.length >= 9 ? 2 : 1;
        const dist = levenshtein(regBase, target.base);
        const normDist = levenshtein(normBase, target.base);
        const normIDist = levenshtein(normBaseI, target.base);
        const collapsedMatch = collapsedBase === collapseDoubledChars(target.base);
        const tokenMatch = hostTokens.some(
          (tok) =>
            levenshtein(tok, target.base) <= 1 ||
            levenshtein(normalizeHomoglyphs(tok), target.base) <= 1
        );

        if (
          dist <= maxDist ||
          normDist <= maxDist ||
          normIDist <= maxDist ||
          collapsedMatch ||
          tokenMatch
        ) {
          typosquatTargetDomain = target.domain;
          trickDetected = hasCommonTypoTrick(regBase, target.base);
          break;
        }
      }

      if (typosquatTargetDomain) {
        brandImpersonationDetected = true;
        addRule(
          "LINK_BRAND_TYPOSQUAT",
          `Look-alike of ${typosquatTargetDomain}`,
          40,
          `This website name looks almost identical to ${typosquatTargetDomain} but is spelled differently. Scammers register look-alike names to trick you.`,
          OFFICIAL_DOMAIN_ACTION
        );

        if (trickDetected) {
          addRule(
            "LINK_HOMOGLYPH_OR_TRICK",
            "Spelling / homoglyph spoofing trick",
            15,
            `Uses a common spoofing trick (such as doubled letters, 'rn' for 'm', or '0' for 'o') to mimic ${typosquatTargetDomain}.`,
            HIGH_RISK_URGENT_ACTION
          );
        }
      }
    }

    // 2. Brand name in non-official domain (if not already caught as a direct typosquat)
    if (!typosquatTargetDomain) {
      const allBrandTargets = [
        ...EXTRA_BRAND_KEYWORDS,
        ...brands.map((b) => ({
          keyword: (b.officialDomains[0]?.split(".")[0] ?? b.brandName).toLowerCase(),
          label: b.brandName,
          officialDomains: b.officialDomains,
        })),
      ];

      for (const target of allBrandTargets) {
        if (target.keyword.length < 3) continue;
        const officialForTarget = target.officialDomains.some(
          (d) => registrableDomain === d.toLowerCase()
        );
        if (officialForTarget) continue;

        if (host.includes(target.keyword)) {
          brandImpersonationDetected = true;
          addRule(
            "LINK_BRAND_IN_DOMAIN",
            `Brand name '${target.label}' in non-official domain`,
            35,
            `The website name contains '${target.label}' but its registrable domain ('${registrableDomain}') is not an official ${target.label} website. Scammers copy brand names to trick you.`,
            OFFICIAL_DOMAIN_ACTION
          );
          break;
        }
      }
    }
  }

  // 3. Scam keywords in domain or path (capped at +15)
  const hostAndPath = `${host}${parsed.pathname}${parsed.search}`.toLowerCase();
  const matchedKeywords = SCAM_KEYWORDS.filter((kw) => hostAndPath.includes(kw));
  if (matchedKeywords.length > 0 && !isOfficialExact) {
    hasComboSignal = true;
    const kwWeight = Math.min(15, 10 + (matchedKeywords.length - 1) * 5);
    addRule(
      "LINK_SCAM_KEYWORDS",
      "Scam / urgency keywords in domain or path",
      kwWeight,
      `The link contains high-pressure or credential-lure keywords (${matchedKeywords
        .slice(0, 4)
        .join(", ")}) commonly used in phishing URLs.`,
      OFFICIAL_DOMAIN_ACTION
    );
  }

  // 4. Direct APK / executable download
  const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
  if (/\.(apk|exe|bat|scr)(\?|$)/i.test(pathAndQuery)) {
    structuralSignalCount += 1;
    hasComboSignal = true;
    addRule(
      "LINK_EXECUTABLE_OR_APK",
      "Direct APK/executable download link",
      35,
      "The link points directly to an installable APK or executable file.",
      "Never download APK files from links in messages; use only Google Play Store or Apple App Store."
    );
  }

  // 5. Combination bonus
  let rawScore = triggered.reduce((sum, r) => sum + r.weight, 0);
  if (brandImpersonationDetected) {
    if (structuralSignalCount >= 2 && rawScore < 75) {
      const bonus = 75 - rawScore;
      addRule(
        "LINK_COMBINATION_RISK",
        "Multiple fraud signals combined with brand impersonation",
        bonus,
        "This link combines a brand name with multiple suspicious technical signals.",
        HIGH_RISK_URGENT_ACTION
      );
      rawScore = 75;
    } else if (hasComboSignal && rawScore < 50) {
      const bonus = 50 - rawScore;
      addRule(
        "LINK_COMBINATION_RISK",
        "Brand impersonation combined with high-risk signal",
        bonus,
        "This link pairs a brand or look-alike name with an unencrypted, suspicious, or keyword-lure signal.",
        HIGH_RISK_URGENT_ACTION
      );
      rawScore = 50;
    }
  }

  const score = Math.min(100, rawScore);
  const riskLevel = scoreToRiskLevel(score);

  if (riskLevel === "HIGH" || riskLevel === "CRITICAL") {
    actions.add(OFFICIAL_DOMAIN_ACTION);
    actions.add(HIGH_RISK_URGENT_ACTION);
  }

  if (actions.size === 0) {
    actions.add(
      "Even when no automated red flags fire, verify the sender before entering sensitive details."
    );
  }

  const tldInfo = parseTld(host);
  const publicSuffix = tldInfo.publicSuffix || "";
  const domainWithoutSuffix = tldInfo.domainWithoutSuffix || regBase;
  const subdomain = tldInfo.subdomain || "";

  let suspiciousSegment: UrlAnatomySegmentKey | null = null;
  let pointerReason: string | null = null;

  if (triggered.some((r) => r.ruleKey === "LINK_AT_TRICK")) {
    suspiciousSegment = "domain";
    pointerReason = `Real domain is ${registrableDomain}, not what appears before '@'.`;
  } else if (typosquatTargetDomain) {
    suspiciousSegment = "domain";
    pointerReason = `Real domain is ${registrableDomain}, a look-alike of ${typosquatTargetDomain}.`;
  } else if (triggered.some((r) => r.ruleKey === "LINK_BRAND_IN_DOMAIN")) {
    suspiciousSegment = subdomain && !registrableDomain.includes(subdomain) ? "domain" : "domain";
    pointerReason = `Real domain is ${registrableDomain}, not an official bank or government site.`;
  } else if (triggered.some((r) => r.ruleKey === "LINK_SUSPICIOUS_TLD")) {
    suspiciousSegment = "tld";
    pointerReason = `High-risk extension .${publicSuffix} is frequently used in phishing.`;
  } else if (triggered.some((r) => r.ruleKey === "LINK_MISSING_HTTPS")) {
    suspiciousSegment = "protocol";
    pointerReason = "Unencrypted http:// connection—official banks always use https://.";
  } else if (triggered.some((r) => r.ruleKey === "LINK_EXECUTABLE_OR_APK" || r.ruleKey === "LINK_SCAM_KEYWORDS")) {
    suspiciousSegment = "path";
    pointerReason = "The URL path contains suspicious download or scam lure keywords.";
  }

  const anatomy: UrlAnatomyDTO = {
    protocol: parsed.protocol.replace(":", ""),
    subdomain,
    registrableDomain,
    domainName: domainWithoutSuffix,
    tld: publicSuffix ? `.${publicSuffix}` : "",
    path: parsed.pathname === "/" ? "" : parsed.pathname,
    query: parsed.search,
    suspiciousSegment,
    pointerReason,
  };

  return {
    checkerType: "LINK",
    riskLevel,
    score,
    triggeredRules: triggered,
    recommendedActions: Array.from(actions),
    disclaimer: INDICATIVE_CHECK_DISCLAIMER,
    anatomy,
    relatedThreatType: triggered.some((r) => r.ruleKey === "LINK_EXECUTABLE_OR_APK")
      ? "MALICIOUS_APP"
      : "PHISHING",
  };
}
