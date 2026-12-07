import {
  INDICATIVE_CHECK_DISCLAIMER,
  type CheckResultDTO,
  type TriggeredRuleDTO,
} from "@cybershield/shared";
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

const URGENCY_PATH_TERMS = [
  "kyc",
  "verify",
  "update",
  "block",
  "suspend",
  "urgent",
  "refund",
  "reward",
  "otp",
  "challan",
  "aadhaar",
  "pan-card",
];

export function evaluateLink(
  rawUrl: string,
  brands: BrandTarget[],
  overrides: PatternWeightMap = {}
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
      recommendedActions: [
        "Do not open malformed or obfuscated links.",
        "Type the official bank or government website manually in your browser.",
      ],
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

  if (hasExplicitHttp) {
    addRule(
      "LINK_MISSING_HTTPS",
      "Missing HTTPS encryption",
      20,
      "This link uses unencrypted HTTP instead of HTTPS. Legitimate banks and government portals always use HTTPS.",
      "Never enter passwords, OTPs, or card details on an HTTP site."
    );
  }

  if (trimmed.includes("@") || parsed.username || parsed.password) {
    addRule(
      "LINK_AT_TRICK",
      "Deceptive '@' userinfo in URL",
      40,
      "Links containing '@' can disguise the real destination domain after the '@' symbol.",
      "Do not click links with '@' signs pretending to be a bank domain."
    );
  }

  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":")) {
    addRule(
      "LINK_IP_LITERAL",
      "IP address instead of domain name",
      45,
      "The link points directly to a numeric IP address rather than a registered organisation domain.",
      "Avoid opening direct IP links from SMS or WhatsApp."
    );
  }

  if (SHORTENERS.has(host)) {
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
      addRule(
        "LINK_SUSPICIOUS_TLD",
        `High-risk domain extension (${tld})`,
        25,
        `The domain ends with '${tld}', which is frequently abused in phishing campaigns.`,
        "Official Indian banks and government sites use .in, .gov.in, .sbi, or .com—not cheap throwaway TLDs."
      );
      break;
    }
  }

  const labels = host.split(".").filter(Boolean);
  if (labels.length >= 4) {
    addRule(
      "LINK_EXCESSIVE_SUBDOMAINS",
      "Excessive subdomains",
      20,
      `This address has ${labels.length} domain levels, often used to place a trusted brand name on the left of an unrelated domain.`,
      "Always check the rightmost two parts of the domain before the first '/'."
    );
  }

  if (host.includes("xn--") || /[^\x00-\x7F]/.test(rawUrl)) {
    addRule(
      "LINK_PUNYCODE_HOMOGLYPH",
      "Punycode / non-ASCII look-alike characters",
      40,
      "The domain uses internationalized Punycode (xn--) or look-alike characters to mimic a legitimate brand.",
      "Inspect the domain carefully; do not trust links with look-alike characters."
    );
  }

  const isOfficialExact = brands.some((b) =>
    b.officialDomains.some((d) => host === d || host.endsWith(`.${d}`))
  );

  if (!isOfficialExact) {
    const normHost = normalizeHomoglyphs(host);
    const normHostI = host.toLowerCase().replace(/1/g, "i").replace(/0/g, "o");
    const hostBase = labels.slice(-2, -1)[0] ?? host;
    const hostTokens = hostBase.split("-").filter((t) => t.length >= 3);

    for (const brand of brands) {
      let matchedBrand = false;
      for (const official of brand.officialDomains) {
        const officialBase = official.split(".")[0] ?? official;
        const dist = levenshtein(host, official);
        const normDist = levenshtein(normHost, official);
        const tokenMatch =
          officialBase.length >= 4 &&
          hostTokens.some(
            (tok) =>
              levenshtein(tok, officialBase) <= 1 ||
              levenshtein(normalizeHomoglyphs(tok), officialBase) <= 1 ||
              levenshtein(tok.replace(/1/g, "i").replace(/0/g, "o"), officialBase) <= 1
          );

        if (
          dist <= 2 ||
          normDist <= 2 ||
          tokenMatch ||
          (officialBase.length >= 4 && (normHost.includes(officialBase) || normHostI.includes(officialBase)))
        ) {
          addRule(
            "LINK_BRAND_TYPOSQUAT",
            `Possible look-alike of ${brand.brandName}`,
            45,
            `The domain '${host}' resembles '${official}' (${brand.brandName}) but is not an official domain.`,
            `Visit ${brand.brandName} only via its official app or by typing '${official}' directly.`
          );
          matchedBrand = true;
          break;
        }
        if (hostBase.length >= 4 && levenshtein(hostBase, officialBase) === 1) {
          addRule(
            "LINK_BRAND_TYPOSQUAT",
            `Possible typosquat of ${brand.brandName}`,
            45,
            `The domain '${host}' is one character away from '${official}'.`,
            `Verify the exact spelling of '${official}' before proceeding.`
          );
          matchedBrand = true;
          break;
        }
      }
      if (matchedBrand) break;
    }
  }

  const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
  if (URGENCY_PATH_TERMS.some((term) => pathAndQuery.includes(term))) {
    addRule(
      "LINK_URGENCY_IN_PATH",
      "Urgency or KYC keywords in URL path",
      20,
      "The URL path contains high-pressure terms (such as kyc, verify, refund, or block) common in phishing links.",
      "Do not complete KYC or refund forms from links sent over SMS or WhatsApp."
    );
  }

  if (/\.(apk|exe|bat|scr)(\?|$)/i.test(pathAndQuery)) {
    addRule(
      "LINK_EXECUTABLE_OR_APK",
      "Direct APK/executable download link",
      45,
      "The link points directly to an installable APK or executable file.",
      "Never download APK files from links in messages; use only Google Play Store or Apple App Store."
    );
  }

  const score = Math.min(
    100,
    triggered.reduce((sum, r) => sum + r.weight, 0)
  );

  if (actions.size === 0) {
    actions.add("Even when no automated red flags fire, verify the sender before entering sensitive details.");
  }

  return {
    checkerType: "LINK",
    riskLevel: scoreToRiskLevel(score),
    score,
    triggeredRules: triggered,
    recommendedActions: Array.from(actions),
    disclaimer: INDICATIVE_CHECK_DISCLAIMER,
  };
}
