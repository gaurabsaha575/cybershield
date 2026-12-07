import { Router } from "express";
import { LOCALES } from "@cybershield/shared";
import { z } from "zod";
import {
  detectLegalOrRecoveryRequest,
  detectVictimUrgency,
  rankKnowledgeDocs,
  type KnowledgeDoc,
} from "../ai/coachRetrieval.js";
import { redactPII } from "../ai/piiRedactor.js";
import { AI_LABEL, aiProvider } from "../ai/provider.js";
import { prisma } from "../config/prisma.js";
import { aiLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";

export const coachRouter = Router();

const coachChatSchema = z.object({
  message: z.string().trim().min(2).max(1500),
  locale: z.enum(LOCALES).optional().default("en"),
});

async function loadKnowledgeBase(): Promise<KnowledgeDoc[]> {
  const [lessons, guides, patterns] = await Promise.all([
    prisma.lesson.findMany({ where: { isPublished: true, deletedAt: null } }),
    prisma.reportGuide.findMany(),
    prisma.threatPattern.findMany({ where: { isActive: true }, take: 50 }),
  ]);

  const docs: KnowledgeDoc[] = [];

  for (const l of lessons) {
    const titleObj = l.title as { en?: string };
    const sumObj = l.summary as { en?: string };
    const contentObj = l.content as { overview?: { en?: string } };
    docs.push({
      id: l.id,
      kind: "LESSON",
      title: titleObj?.en || l.slug,
      slug: l.slug,
      url: `/learn/${l.slug}`,
      body: `${sumObj?.en || ""} ${contentObj?.overview?.en || ""}`,
    });
  }

  for (const g of guides) {
    const titleObj = g.title as { en?: string };
    const steps = Array.isArray(g.stepsJson) ? (g.stepsJson as string[]).join(" ") : "";
    docs.push({
      id: g.id,
      kind: "REPORT_GUIDE",
      title: titleObj?.en || g.incidentType,
      url: "/report-help",
      body: steps,
    });
  }

  for (const p of patterns) {
    const exp = (p.explanation as { en?: string })?.en || "";
    const rec = (p.recommendation as { en?: string })?.en || "";
    docs.push({
      id: p.id,
      kind: "THREAT_PATTERN",
      title: `${p.checkerType}: ${p.ruleKey}`,
      url: "/checkers",
      body: `${exp} ${rec}`,
    });
  }

  return docs;
}

export function buildGroundedFallbackReply(params: {
  retrieved: KnowledgeDoc[];
  victimUrgent: boolean;
  legalOrRecovery: boolean;
}): string {
  const parts: string[] = [];

  if (params.victimUrgent) {
    parts.push(
      "URGENT GOLDEN HOUR STEPS: Call 1930 immediately, report at https://cybercrime.gov.in, and call your bank to block your card/UPI right away."
    );
  }

  if (params.legalOrRecovery) {
    parts.push(
      "Awareness Notice: CyberShield India is an education tool only—it cannot provide legal advice or guarantee money recovery. Only your bank, 1930, and law enforcement via cybercrime.gov.in can act on fraud."
    );
  }

  if (params.retrieved.length === 0) {
    parts.push(
      "I could not find an exact match in our knowledge base for that question. For active cyber fraud or suspicious incidents in India, please call 1930 or visit https://cybercrime.gov.in."
    );
  } else {
    parts.push("Based on CyberShield India's awareness guides:");
    for (const doc of params.retrieved.slice(0, 3)) {
      parts.push(`• ${doc.title}: ${doc.body.slice(0, 220).trim()}`);
    }
  }

  return parts.join("\n\n");
}

coachRouter.post("/chat", aiLimiter, validateBody(coachChatSchema), async (req, res) => {
  const { message, locale } = req.body as z.infer<typeof coachChatSchema>;
  const { redactedText } = redactPII(message);

  const victimUrgent = detectVictimUrgency(redactedText);
  const legalOrRecovery = detectLegalOrRecoveryRequest(redactedText);
  const docs = await loadKnowledgeBase();
  const retrieved = rankKnowledgeDocs(docs, redactedText, 4);

  const citations = retrieved
    .filter((d) => d.kind === "LESSON" || d.kind === "REPORT_GUIDE")
    .map((d) => ({ title: d.title, url: d.url, kind: d.kind }));

  const fallbackReply = buildGroundedFallbackReply({
    retrieved,
    victimUrgent,
    legalOrRecovery,
  });

  let replyText = fallbackReply;
  let fallbackUsed = true;

  if (retrieved.length > 0 && !legalOrRecovery) {
    try {
      const contextText = retrieved
        .map((d) => `[${d.kind}] ${d.title} (${d.url}): ${d.body}`)
        .join("\n");
      const langName = locale === "hi" ? "Hindi" : locale === "kn" ? "Kannada" : "simple English";

      const aiRes = await aiProvider.generate({
        systemPrompt: `You are the CyberShield India Scam Coach. Answer in ${langName} ONLY using the retrieved facts below. Do not invent facts, never give legal advice, and never promise money recovery. ${
          victimUrgent
            ? "Start immediately with: Call 1930 and your bank right now, and report at cybercrime.gov.in."
            : ""
        }\n\nRETRIEVED KNOWLEDGE:\n${contextText}`,
        userInput: redactedText,
      });

      if (aiRes.text.trim().length > 10) {
        replyText = aiRes.text.trim();
        fallbackUsed = false;
      }
    } catch {
      replyText = fallbackReply;
      fallbackUsed = true;
    }
  }

  // Stream as SSE chunks so UI receives real-time streaming + final metadata
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const meta = JSON.stringify({
    type: "meta",
    citations,
    victimUrgent,
    legalOrRecovery,
    fallbackUsed,
    label: AI_LABEL,
  });
  res.write(`data: ${meta}\n\n`);

  const words = replyText.split(/(\s+)/);
  for (const chunk of words) {
    res.write(`data: ${JSON.stringify({ type: "token", text: chunk })}\n\n`);
  }
  res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
  res.end();
});
