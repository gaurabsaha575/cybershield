import { Router } from "express";
import { LOCALES, RISK_LEVELS } from "@cybershield/shared";
import { z } from "zod";
import {
  AI_LABEL,
  aiProvider,
  generateValidatedJSON,
  getDailyBudgetRemaining,
} from "../ai/provider.js";
import { env } from "../config/env.js";
import { aiLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";

export const aiRouter = Router();

const explainRequestSchema = z.object({
  text: z.string().trim().min(3).max(2000),
  rules: z.array(z.string()).max(20).optional().default([]),
  riskLevel: z.enum(RISK_LEVELS).optional().default("MEDIUM"),
  locale: z.enum(LOCALES).optional().default("en"),
});

const explainOutputSchema = z.object({
  summary: z.string(),
  why_risky: z.array(z.string()),
  what_to_do: z.array(z.string()),
});

const LOCALIZED_FALLBACK_TIPS: Record<string, { noRule: string; withRules: (n: number, level: string) => string; todo: string[] }> = {
  en: {
    noRule: "No automated rule fired, but always verify unknown links and messages independently.",
    withRules: (n, level) =>
      `This item was rated ${level} risk because it triggered ${n} rule-based warning signal(s).`,
    todo: [
      "Never share OTP, PIN, CVV, or bank passwords.",
      "If money was lost or an OTP was shared, call 1930 or report at cybercrime.gov.in.",
    ],
  },
  hi: {
    noRule: "कोई स्वचालित नियम ट्रिगर नहीं हुआ, लेकिन अनजान लिंक और संदेशों की जांच हमेशा स्वयं करें।",
    withRules: (n, level) =>
      `इसे ${level} जोखिम माना गया है क्योंकि इसमें ${n} नियम-आधारित चेतावनी संकेत मिले हैं।`,
    todo: [
      "कभी भी OTP, PIN, CVV या बैंक पासवर्ड साझा न करें।",
      "यदि पैसे कटे हैं या OTP साझा हुआ है, तो तुरंत 1930 पर कॉल करें या cybercrime.gov.in पर रिपोर्ट करें।",
    ],
  },
  kn: {
    noRule: "ಯಾವುದೇ ಸ್ವಯಂಚಾಲಿತ ನಿಯಮ ಟ್ರಿಗರ್ ಆಗಿಲ್ಲ, ಆದರೆ ಅಪರಿಚಿತ ಲಿಂಕ್ ಮತ್ತು ಸಂದೇಶಗಳನ್ನು ಸ್ವತಂತ್ರವಾಗಿ ಪರಿಶೀಲಿಸಿ.",
    withRules: (n, level) =>
      `ಇದರಲ್ಲಿ ${n} ಎಚ್ಚರಿಕೆಯ ಸಂಕೇತಗಳು ಕಂಡುಬಂದಿರುವುದರಿಂದ ಇದನ್ನು ${level} ಅಪಾಯ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.`,
    todo: [
      "OTP, PIN, CVV ಅಥವಾ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಎಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
      "ಹಣ ಕಳೆದುಹೋಗಿದ್ದರೆ ಅಥವಾ OTP ಹಂಚಿಕೊಂಡಿದ್ದರೆ, ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
    ],
  },
};

aiRouter.get("/status", (_req, res) => {
  res.json({
    enabled: env.AI_ENABLED,
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL,
    dailyBudgetRemaining: getDailyBudgetRemaining(),
    label: AI_LABEL,
  });
});

aiRouter.post(
  "/explain",
  aiLimiter,
  validateBody(explainRequestSchema),
  async (req, res) => {
    const { text, rules, riskLevel, locale } = req.body as z.infer<typeof explainRequestSchema>;
    const langCopy = LOCALIZED_FALLBACK_TIPS[locale] ?? LOCALIZED_FALLBACK_TIPS.en!;

    const fallback = {
      summary: rules.length > 0 ? langCopy.withRules(rules.length, riskLevel) : langCopy.noRule,
      why_risky:
        rules.length > 0
          ? rules.map((r) => `Signal: ${r}`)
          : [langCopy.noRule],
      what_to_do: langCopy.todo,
    };

    const langName = locale === "hi" ? "Hindi" : locale === "kn" ? "Kannada" : "simple English";

    const result = await generateValidatedJSON(
      aiProvider,
      {
        systemPrompt: `You are a cyber-fraud awareness educator. Respond in ${langName}. Return JSON only with keys: summary (string), why_risky (string[]), what_to_do (string[]). The rule-based risk level is ${riskLevel}. You MUST NOT contradict or lower this risk level.`,
        userInput: `Risk level: ${riskLevel}\nTriggered rules: ${rules.join(", ") || "none"}\nUser item: ${text}`,
      },
      explainOutputSchema,
      fallback
    );

    res.json(result);
  }
);
