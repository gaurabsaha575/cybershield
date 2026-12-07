import {
  DIGITAL_ARREST_WARNING,
  INDICATIVE_CHECK_DISCLAIMER,
  type CheckResultDTO,
  type TriggeredRuleDTO,
} from "@cybershield/shared";
import type { PatternWeightMap } from "./linkChecker.js";
import { scoreToRiskLevel } from "./utils.js";

export interface DigitalArrestInput {
  claimedAgency: boolean;
  videoCallUsed: boolean;
  demandedMoneyOrTransfer: boolean;
  toldToKeepSecret: boolean;
  threatenedImmediateArrest: boolean;
  askedForPersonalDocsOrBank?: boolean;
}

export function evaluateDigitalArrest(
  input: DigitalArrestInput,
  overrides: PatternWeightMap = {}
): CheckResultDTO {
  const triggered: TriggeredRuleDTO[] = [];
  const actions = new Set<string>();

  const checkFlag = (
    active: boolean | undefined,
    ruleKey: string,
    title: string,
    weight: number,
    explanation: string,
    recommendation: string
  ) => {
    if (!active) return;
    const ov = overrides[ruleKey];
    if (ov && ov.isActive === false) return;
    triggered.push({
      ruleKey,
      title,
      weight: ov?.weight ?? weight,
      explanation: ov?.explanation || explanation,
    });
    actions.add(ov?.recommendation || recommendation);
  };

  checkFlag(
    input.claimedAgency,
    "DA_CLAIMED_AGENCY",
    "Impersonated Police, CBI, ED, TRAI, or Customs",
    20,
    "Scammers routinely impersonate central agencies or courier departments to establish fear.",
    "Hang up and verify directly at your local police station."
  );
  checkFlag(
    input.videoCallUsed,
    "DA_VIDEO_CALL",
    "Conducted interrogation/arrest over video call",
    25,
    "Indian law does not permit 'digital arrests' over WhatsApp, Skype, or Zoom video calls.",
    "Disconnect the video call immediately."
  );
  checkFlag(
    input.demandedMoneyOrTransfer,
    "DA_DEMANDED_MONEY",
    "Demanded money for 'verification', 'bail', or 'safe account'",
    35,
    "Genuine agencies never ask you to transfer funds to verify innocence.",
    "Do not transfer any money. If you already transferred funds, call 1930 immediately."
  );
  checkFlag(
    input.toldToKeepSecret,
    "DA_SECRECY",
    "Instructed you to keep the call secret from family",
    20,
    "Isolation is a core tactic used to prevent family members from spotting the scam.",
    "Speak to a trusted family member or friend right away."
  );
  checkFlag(
    input.threatenedImmediateArrest,
    "DA_ARREST_THREAT",
    "Threatened immediate arrest or non-bailable warrant",
    20,
    "Urgent arrest threats are designed to trigger panic.",
    "Report the caller's number at cybercrime.gov.in."
  );
  checkFlag(
    input.askedForPersonalDocsOrBank,
    "DA_DOCS_OR_BANK",
    "Requested Aadhaar, PAN, or bank balance details",
    15,
    "Scammers collect financial details to calculate how much money they can extort.",
    "Never share bank balances or identity documents on video calls."
  );

  const score = Math.min(
    100,
    triggered.reduce((sum, r) => sum + r.weight, 0)
  );

  if (actions.size === 0) {
    actions.add("Stay alert: if any caller later threatens arrest or demands money, disconnect immediately.");
  }

  return {
    checkerType: "DIGITAL_ARREST",
    riskLevel: scoreToRiskLevel(score),
    score,
    triggeredRules: triggered,
    recommendedActions: Array.from(actions),
    disclaimer: INDICATIVE_CHECK_DISCLAIMER,
    bannerWarning: DIGITAL_ARREST_WARNING,
    relatedThreatType: "DIGITAL_ARREST",
  };
}
