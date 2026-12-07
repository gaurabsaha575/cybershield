import {
  INDICATIVE_CHECK_DISCLAIMER,
  type CheckResultDTO,
  type MessageHighlightCategory,
  type MessageHighlightDTO,
  type TriggeredRuleDTO,
} from "@cybershield/shared";
import type { PatternWeightMap } from "./linkChecker.js";
import { sanitizeText, scoreToRiskLevel } from "./utils.js";

interface MessageRuleDef {
  ruleKey: string;
  title: string;
  weight: number;
  category: MessageHighlightCategory;
  patterns: RegExp[];
  explanation: string;
  recommendation: string;
}

const MESSAGE_RULES: MessageRuleDef[] = [
  {
    ruleKey: "MSG_URGENCY_EN",
    title: "High-urgency / panic wording (English)",
    weight: 20,
    category: "urgency",
    patterns: [
      /\b(immediately|urgent|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|tonight|last\s+warning|account\s+(?:will\s+be\s+)?(?:blocked|suspended|frozen)|disconnected)\b/gi,
    ],
    explanation: "Fraudsters create artificial deadlines so you act before verifying.",
    recommendation: "Pause and verify directly with your bank or utility provider's official app.",
  },
  {
    ruleKey: "MSG_URGENCY_HI",
    title: "High-urgency wording (Hindi)",
    weight: 20,
    category: "urgency",
    patterns: [/(तुरंत|आज\s*ही|बंद\s*हो\s*जाएगा|अंतिम\s*चेतावनी|अभी\s*अपडेट)/gi],
    explanation: "Hindi urgency phrases are used to rush victims into clicking links or calling fake helplines.",
    recommendation: "Do not panic; check your official bank app or call the number on your bank card.",
  },
  {
    ruleKey: "MSG_OTP_PIN_CVV",
    title: "Requests OTP, PIN, CVV, or password",
    weight: 35,
    category: "otp_request",
    patterns: [/\b(otp|atm\s*pin|upi\s*pin|mpin|cvv|netbanking\s*password)\b/gi, /(ओटीपी|पिन)/gi],
    explanation: "No genuine bank, RBI, or government officer ever asks for your OTP, PIN, or CVV.",
    recommendation: "Never share OTP, PIN, or CVV with anyone on call, SMS, or web forms.",
  },
  {
    ruleKey: "MSG_KYC_BILL_THREAT",
    title: "Fake KYC, PAN, or utility disconnection threat",
    weight: 25,
    category: "threat",
    patterns: [
      /\b(kyc\s*(?:expired|pending|update)|pan\s*(?:update|link)|electricity\s*(?:bill|disconnect)|power\s*cut|sim\s*(?:block|kyc))\b/gi,
      /(केवाईसी|बिजली\s*बिल)/gi,
    ],
    explanation: "Fake KYC and electricity disconnection threats are among India's top phishing lures.",
    recommendation: "Update KYC only inside your official bank branch or verified app.",
  },
  {
    ruleKey: "MSG_FAKE_AUTHORITY",
    title: "Claims to be Police, CBI, ED, TRAI, RBI, or Customs",
    weight: 30,
    category: "fake_authority",
    patterns: [
      /\b(cbi|ed\b|trai|rbi|customs|narcotics|cyber\s*police|supreme\s*court|arrest\s*warrant)\b/gi,
      /(सीबीआई|पुलिस|गिरफ्तारी)/gi,
    ],
    explanation: "Scammers impersonate Indian agencies to intimidate victims.",
    recommendation: "Verify independently with local police; never transfer money for 'clearance'.",
  },
  {
    ruleKey: "MSG_SECRECY_PRESSURE",
    title: "Secrecy or isolation instruction",
    weight: 25,
    category: "threat",
    patterns: [
      /\b(keep\s*(?:this\s*)?secret|do\s*not\s*tell\s*anyone|confidential\s*investigation)\b/gi,
      /(किसी\s*को\s*मत\s*बताना)/gi,
    ],
    explanation: "Demanding secrecy stops you from getting a second opinion from family.",
    recommendation: "Immediately discuss suspicious threats with a trusted family member.",
  },
  {
    ruleKey: "MSG_EMBEDDED_LINK",
    title: "Contains embedded URL or shortener",
    weight: 15,
    category: "link",
    patterns: [/https?:\/\/\S+/gi, /\b(?:bit\.ly|tinyurl\.com|rb\.gy|cutt\.ly)\/\S+/gi],
    explanation: "Unexpected links in SMS or WhatsApp often lead to credential-harvesting pages.",
    recommendation: "Inspect any embedded link with our Link Checker before opening.",
  },
  {
    ruleKey: "MSG_LOTTERY_PRIZE",
    title: "Too-good-to-be-true prize, cashback, or job offer",
    weight: 20,
    category: "urgency",
    patterns: [
      /\b(won\s*(?:a\s*)?(?:lottery|prize|car|iphone)|claim\s*cashback|part[-\s]*time\s*job\s*earn)\b/gi,
    ],
    explanation: "Fake prizes and task-scam offers lure victims into paying 'processing fees' or entering UPI PINs.",
    recommendation: "Ignore unsolicited prize or easy-money job messages.",
  },
  {
    ruleKey: "MSG_REMOTE_ACCESS",
    title: "Mentions remote screen-sharing apps",
    weight: 35,
    category: "threat",
    patterns: [/\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/gi],
    explanation: "Remote access apps let scammers view your OTPs and control your banking apps.",
    recommendation: "Never install remote-support apps for customer care or callers.",
  },
  {
    ruleKey: "MSG_APK_MENTION",
    title: "Prompts to download or install an APK file",
    weight: 35,
    category: "link",
    patterns: [/[^\s]+\.apk\b/gi, /\b(install\s*apk|download\s*app\s*file)\b/gi],
    explanation: "APK files shared over chat bypass Play Store security and can steal SMS/OTPs.",
    recommendation: "Never install `.apk` files from WhatsApp, Telegram, or SMS.",
  },
];

export function evaluateMessage(
  rawText: string,
  overrides: PatternWeightMap = {}
): CheckResultDTO {
  const text = sanitizeText(rawText);
  const triggered: TriggeredRuleDTO[] = [];
  const actions = new Set<string>();
  const rawHighlights: MessageHighlightDTO[] = [];

  for (const rule of MESSAGE_RULES) {
    const ov = overrides[rule.ruleKey];
    if (ov && ov.isActive === false) continue;

    let ruleMatched = false;
    for (const re of rule.patterns) {
      const globalRe = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
      for (const match of text.matchAll(globalRe)) {
        if (match.index === undefined || !match[0]) continue;
        ruleMatched = true;
        rawHighlights.push({
          start: match.index,
          end: match.index + match[0].length,
          text: match[0],
          category: rule.category,
          explanation: ov?.explanation || rule.explanation,
        });
      }
    }

    if (ruleMatched) {
      triggered.push({
        ruleKey: rule.ruleKey,
        title: rule.title,
        weight: ov?.weight ?? rule.weight,
        explanation: ov?.explanation || rule.explanation,
      });
      actions.add(ov?.recommendation || rule.recommendation);
    }
  }

  // Deduplicate overlapping highlights (keep earlier / longer span)
  rawHighlights.sort((a, b) => a.start - b.start || b.end - a.end);
  const highlights: MessageHighlightDTO[] = [];
  let lastEnd = -1;
  for (const h of rawHighlights) {
    if (h.start >= lastEnd) {
      highlights.push(h);
      lastEnd = h.end;
    }
  }

  const score = Math.min(
    100,
    triggered.reduce((sum, r) => sum + r.weight, 0)
  );

  if (actions.size === 0) {
    actions.add("No common scam keywords matched, but always verify unknown senders independently.");
  }

  const hasAuthority = triggered.some((r) => r.ruleKey === "MSG_FAKE_AUTHORITY");
  const hasApk = triggered.some((r) => r.ruleKey === "MSG_APK_MENTION" || r.ruleKey === "MSG_REMOTE_ACCESS");

  return {
    checkerType: "MESSAGE",
    riskLevel: scoreToRiskLevel(score),
    score,
    triggeredRules: triggered,
    recommendedActions: Array.from(actions),
    disclaimer: INDICATIVE_CHECK_DISCLAIMER,
    highlights,
    relatedThreatType: hasAuthority ? "DIGITAL_ARREST" : hasApk ? "MALICIOUS_APP" : "PHISHING",
  };
}
