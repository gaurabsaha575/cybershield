import {
  INDICATIVE_CHECK_DISCLAIMER,
  type CheckResultDTO,
  type TriggeredRuleDTO,
} from "@cybershield/shared";
import type { PatternWeightMap } from "./linkChecker.js";
import { sanitizeText, scoreToRiskLevel } from "./utils.js";

interface MessageRuleDef {
  ruleKey: string;
  title: string;
  weight: number;
  patterns: RegExp[];
  explanation: string;
  recommendation: string;
}

const MESSAGE_RULES: MessageRuleDef[] = [
  {
    ruleKey: "MSG_URGENCY_EN",
    title: "High-urgency / panic wording (English)",
    weight: 20,
    patterns: [
      /\b(immediately|urgent|within\s+\d+\s*(hours?|hrs?|minutes?|mins?)|tonight|last\s+warning|account\s+(will\s+be\s+)?(blocked|suspended|frozen)|disconnected)\b/i,
    ],
    explanation: "Fraudsters create artificial deadlines so you act before verifying.",
    recommendation: "Pause and verify directly with your bank or utility provider's official app.",
  },
  {
    ruleKey: "MSG_URGENCY_HI",
    title: "High-urgency wording (Hindi)",
    weight: 20,
    patterns: [/(तुरंत|आज\s*ही|बंद\s*हो\s*जाएगा|अंतिम\s*चेतावनी|अभी\s*अपडेट)/i],
    explanation: "Hindi urgency phrases are used to rush victims into clicking links or calling fake helplines.",
    recommendation: "Do not panic; check your official bank app or call the number on your bank card.",
  },
  {
    ruleKey: "MSG_OTP_PIN_CVV",
    title: "Requests OTP, PIN, CVV, or password",
    weight: 35,
    patterns: [/\b(otp|atm\s*pin|upi\s*pin|mpin|cvv|netbanking\s*password)\b/i, /(ओटीपी|पिन)/i],
    explanation: "No genuine bank, RBI, or government officer ever asks for your OTP, PIN, or CVV.",
    recommendation: "Never share OTP, PIN, or CVV with anyone on call, SMS, or web forms.",
  },
  {
    ruleKey: "MSG_KYC_BILL_THREAT",
    title: "Fake KYC, PAN, or utility disconnection threat",
    weight: 25,
    patterns: [
      /\b(kyc\s*(expired|pending|update)|pan\s*(update|link)|electricity\s*(bill|disconnect)|power\s*cut|sim\s*(block|kyc))\b/i,
      /(केवाईसी|बिजली\s*बिल)/i,
    ],
    explanation: "Fake KYC and electricity disconnection threats are among India's top phishing lures.",
    recommendation: "Update KYC only inside your official bank branch or verified app.",
  },
  {
    ruleKey: "MSG_FAKE_AUTHORITY",
    title: "Claims to be Police, CBI, ED, TRAI, RBI, or Customs",
    weight: 30,
    patterns: [
      /\b(cbi|ed\b|trai|rbi|customs|narcotics|cyber\s*police|supreme\s*court|arrest\s*warrant)\b/i,
      /(सीबीआई|पुलिस|गिरफ्तारी)/i,
    ],
    explanation: "Scammers impersonate Indian agencies to intimidate victims.",
    recommendation: "Verify independently with local police; never transfer money for 'clearance'.",
  },
  {
    ruleKey: "MSG_SECRECY_PRESSURE",
    title: "Secrecy or isolation instruction",
    weight: 25,
    patterns: [
      /\b(keep\s*(this\s*)?secret|do\s*not\s*tell\s*anyone|confidential\s*investigation)\b/i,
      /(किसी\s*को\s*मत\s*बताना)/i,
    ],
    explanation: "Demanding secrecy stops you from getting a second opinion from family.",
    recommendation: "Immediately discuss suspicious threats with a trusted family member.",
  },
  {
    ruleKey: "MSG_EMBEDDED_LINK",
    title: "Contains embedded URL or shortener",
    weight: 15,
    patterns: [/https?:\/\/\S+/i, /\b(bit\.ly|tinyurl\.com|rb\.gy|cutt\.ly)\/\S+/i],
    explanation: "Unexpected links in SMS or WhatsApp often lead to credential-harvesting pages.",
    recommendation: "Inspect any embedded link with our Link Checker before opening.",
  },
  {
    ruleKey: "MSG_LOTTERY_PRIZE",
    title: "Too-good-to-be-true prize, cashback, or job offer",
    weight: 20,
    patterns: [
      /\b(won\s*(a\s*)?(lottery|prize|car|iphone)|claim\s*cashback|part[-\s]*time\s*job\s*earn)\b/i,
    ],
    explanation: "Fake prizes and task-scam offers lure victims into paying 'processing fees' or entering UPI PINs.",
    recommendation: "Ignore unsolicited prize or easy-money job messages.",
  },
  {
    ruleKey: "MSG_REMOTE_ACCESS",
    title: "Mentions remote screen-sharing apps",
    weight: 35,
    patterns: [/\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/i],
    explanation: "Remote access apps let scammers view your OTPs and control your banking apps.",
    recommendation: "Never install remote-support apps for customer care or callers.",
  },
  {
    ruleKey: "MSG_APK_MENTION",
    title: "Prompts to download or install an APK file",
    weight: 35,
    patterns: [/\.apk\b/i, /\b(install\s*apk|download\s*app\s*file)\b/i],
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

  for (const rule of MESSAGE_RULES) {
    const ov = overrides[rule.ruleKey];
    if (ov && ov.isActive === false) continue;

    if (rule.patterns.some((re) => re.test(text))) {
      triggered.push({
        ruleKey: rule.ruleKey,
        title: rule.title,
        weight: ov?.weight ?? rule.weight,
        explanation: ov?.explanation || rule.explanation,
      });
      actions.add(ov?.recommendation || rule.recommendation);
    }
  }

  const score = Math.min(
    100,
    triggered.reduce((sum, r) => sum + r.weight, 0)
  );

  if (actions.size === 0) {
    actions.add("No common scam keywords matched, but always verify unknown senders independently.");
  }

  return {
    checkerType: "MESSAGE",
    riskLevel: scoreToRiskLevel(score),
    score,
    triggeredRules: triggered,
    recommendedActions: Array.from(actions),
    disclaimer: INDICATIVE_CHECK_DISCLAIMER,
  };
}
