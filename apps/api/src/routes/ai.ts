import { Router } from "express";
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
});

const explainOutputSchema = z.object({
  summary: z.string(),
  why_risky: z.array(z.string()),
  what_to_do: z.array(z.string()),
});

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
    const { text, rules } = req.body as z.infer<typeof explainRequestSchema>;

    const fallback = {
      summary:
        rules.length > 0
          ? `This item triggered ${rules.length} rule-based warning signal(s). Treat it with caution.`
          : "No automated rule fired, but always verify unknown links and messages independently.",
      why_risky:
        rules.length > 0
          ? rules.map((r) => `Rule triggered: ${r}`)
          : ["Automated checks are indicative only."],
      what_to_do: [
        "Never share OTP, PIN, CVV, or bank passwords.",
        "If money was lost or an OTP was shared, call 1930 or report at cybercrime.gov.in.",
      ],
    };

    const result = await generateValidatedJSON(
      aiProvider,
      {
        systemPrompt:
          "You are a cyber-fraud awareness educator. Return JSON only with keys: summary (string), why_risky (string[]), what_to_do (string[]). Never contradict the triggered rules.",
        userInput: `Triggered rules: ${rules.join(", ") || "none"}\nUser item: ${text}`,
      },
      explainOutputSchema,
      fallback
    );

    res.json(result);
  }
);
