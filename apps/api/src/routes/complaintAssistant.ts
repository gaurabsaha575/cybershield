import { Router } from "express";
import PDFDocument from "pdfkit";
import { APP_CONFIG, AWARENESS_DISCLAIMER, LOCALES } from "@cybershield/shared";
import { z } from "zod";
import {
  analyzeComplaintStory,
  complaintPackSchema,
  type ScamCategory,
} from "../ai/complaintEngine.js";
import { AI_LABEL } from "../ai/provider.js";
import { aiLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";

export const complaintAssistantRouter = Router();

// Anonymous aggregate counters ONLY (never stores story or identifiers)
const aggregateAnalytics = {
  totalSessions: 0,
  byScamType: {} as Record<ScamCategory, number>,
  byLanguage: {} as Record<string, number>,
};

const analyzeSchema = z.object({
  tokenizedStory: z.string().trim().min(3).max(4000),
  locale: z.enum(LOCALES).optional().default("en"),
});

complaintAssistantRouter.post(
  "/analyze",
  aiLimiter,
  validateBody(analyzeSchema),
  async (req, res) => {
    const { tokenizedStory, locale } = req.body as z.infer<typeof analyzeSchema>;
    const { analysis, fallbackUsed } = await analyzeComplaintStory({
      tokenizedStory,
      locale,
    });

    aggregateAnalytics.totalSessions += 1;
    aggregateAnalytics.byScamType[analysis.pack.scamType] =
      (aggregateAnalytics.byScamType[analysis.pack.scamType] ?? 0) + 1;
    aggregateAnalytics.byLanguage[locale] =
      (aggregateAnalytics.byLanguage[locale] ?? 0) + 1;

    res.json({
      analysis,
      fallbackUsed,
      label: AI_LABEL,
      disclaimer:
        "AI-assisted draft, please review before using. Field names on cybercrime.gov.in may change; always follow the portal's current form.",
    });
  }
);

complaintAssistantRouter.post(
  "/pdf",
  validateBody(complaintPackSchema),
  (req, res) => {
    const pack = req.body as z.infer<typeof complaintPackSchema>;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="CyberShield-Complaint-Pack.pdf"'
    );

    const doc = new PDFDocument({ size: "A4", margin: 45 });
    doc.pipe(res);

    doc.fontSize(18).fillColor("#16325b").text(`${APP_CONFIG.name} — Prepared Complaint Pack`);
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#dc2626").text("Helpline: Call 1930  |  Official Portal: https://cybercrime.gov.in");
    doc.fontSize(9).fillColor("#64748b").text("Draft only — verify all fields on cybercrime.gov.in before submitting.");
    doc.moveDown(0.8);

    const addField = (label: string, value: string) => {
      doc.fontSize(10).fillColor("#0f172a").text(`${label}: `, { continued: true });
      doc.fillColor("#334155").text(value || "[Please confirm]");
      doc.moveDown(0.3);
    };

    addField("1. Incident Category (Suggestion)", pack.incidentCategory);
    addField("2. Incident Date & Time", pack.incidentDateTime);
    addField("3. Discovery Date & Time", pack.discoveryDateTime);
    addField("4. Contact Channel", pack.contactChannel);
    addField("5. Scammer Phone(s)", pack.scammerIdentifiers.phones);
    addField("6. Scammer UPI ID(s)", pack.scammerIdentifiers.upiIds);
    addField("7. Scammer Account(s)", pack.scammerIdentifiers.bankAccounts);
    addField("8. Suspicious Link(s)", pack.scammerIdentifiers.links);
    addField("9. Amount Lost", pack.moneyLost.amount);
    addField("10. Payment Method & Bank", `${pack.moneyLost.paymentMethod} ${pack.moneyLost.bankOrWallet}`.trim());
    addField("11. Transaction / UTR ID(s)", pack.moneyLost.transactionIds);
    addField("12. Bank Action Already Taken", pack.bankActionTaken);
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor("#16325b").text("13. Chronological Narrative (English)");
    doc.fontSize(10).fillColor("#334155").text(pack.englishNarrative);
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor("#16325b").text("14. Evidence Checklist");
    pack.evidenceChecklist.forEach((item) => {
      doc.fontSize(10).fillColor("#334155").text(`[ ] ${item}`);
    });
    doc.moveDown(1);
    doc.fontSize(8).fillColor("#64748b").text(AWARENESS_DISCLAIMER);
    doc.end();
  }
);

complaintAssistantRouter.get("/stats", (_req, res) => {
  res.json(aggregateAnalytics);
});
