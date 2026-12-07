import { Router } from "express";
import { contactMessageSchema } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { authLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";

export const contactRouter = Router();

contactRouter.post("/", authLimiter, validateBody(contactMessageSchema), async (req, res, next) => {
  try {
    const msg = await prisma.contactMessage.create({
      data: req.body,
      select: { id: true, createdAt: true },
    });
    res.status(201).json({
      id: msg.id,
      message: "Thank you for reaching out. Our awareness team will review your message.",
    });
  } catch (err) {
    next(err);
  }
});
