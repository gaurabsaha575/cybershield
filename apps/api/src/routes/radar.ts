import { Router } from "express";
import { prisma } from "../config/prisma.js";

export const radarRouter = Router();

radarRouter.get("/alerts", async (req, res, next) => {
  try {
    const limit = Math.min(20, Math.max(1, Number(req.query.limit || 10)));
    const alerts = await prisma.radarAlert.findMany({
      where: {
        status: { in: ["PUBLISHED", "CORRECTED"] },
        deletedAt: null,
      },
      include: {
        sources: {
          select: { sourceName: true, sourceDomain: true, trustTier: true },
        },
      },
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      take: limit,
    });
    res.json({ alerts });
  } catch (err) {
    next(err);
  }
});
