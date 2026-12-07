import { Router } from "express";
import PDFDocument from "pdfkit";
import { APP_CONFIG, AWARENESS_DISCLAIMER, INCIDENT_TYPES, type IncidentType } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

export const reportsRouter = Router();

reportsRouter.get("/guides", async (_req, res, next) => {
  try {
    const guides = await prisma.reportGuide.findMany({
      orderBy: { incidentType: "asc" },
    });
    res.json({ guides });
  } catch (err) {
    next(err);
  }
});

reportsRouter.get("/guides/:incidentType/pdf", async (req, res, next) => {
  try {
    const incidentType = String(req.params.incidentType) as IncidentType;
    if (!INCIDENT_TYPES.includes(incidentType)) {
      throw new AppError(400, "Invalid incident type", "VALIDATION_ERROR");
    }

    const guide = await prisma.reportGuide.findUnique({
      where: { incidentType },
    });
    if (!guide) {
      throw new AppError(404, "Guide not found", "NOT_FOUND");
    }

    const title = (guide.title as { en?: string }).en || incidentType;
    const steps = guide.stepsJson as string[];

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="CyberShield-${incidentType}-Checklist.pdf"`
    );

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).fillColor("#16325b").text(`${APP_CONFIG.name} — Incident Action Checklist`);
    doc.moveDown(0.5);
    doc.fontSize(14).fillColor("#0d9488").text(title);
    doc.moveDown(1);
    doc.fontSize(11).fillColor("#dc2626").text("URGENT HELPLINE (INDIA): Call 1930  |  Portal: https://cybercrime.gov.in");
    doc.moveDown(1);

    steps.forEach((step, idx) => {
      doc.fontSize(11).fillColor("#0f172a").text(`[ ] Step ${idx + 1}: ${step}`);
      doc.moveDown(0.6);
    });

    doc.moveDown(1.5);
    doc.fontSize(9).fillColor("#64748b").text(AWARENESS_DISCLAIMER);
    doc.end();
  } catch (err) {
    next(err);
  }
});
