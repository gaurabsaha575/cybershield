import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@cybershield/shared";
import { prisma } from "../config/prisma.js";
import { verifyAccessToken, type AccessTokenPayload } from "../utils/crypto.js";
import { AppError } from "./errorHandler.js";

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

function extractAccessToken(req: Request): string | null {
  if (req.cookies?.cs_access) {
    return String(req.cookies.cs_access);
  }
  const authHeader = req.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      next(new AppError(401, "Authentication required", "UNAUTHORIZED"));
      return;
    }

    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findFirst({
      where: { id: decoded.sub, deletedAt: null },
      select: { id: true, email: true, role: true, name: true, language: true },
    });

    if (!user) {
      next(new AppError(401, "Account not found or deactivated", "UNAUTHORIZED"));
      return;
    }

    req.user = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      language: user.language,
    };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired access token", "UNAUTHORIZED"));
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractAccessToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findFirst({
      where: { id: decoded.sub, deletedAt: null },
      select: { id: true, email: true, role: true, name: true, language: true },
    });
    if (user) {
      req.user = {
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        language: user.language,
      };
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Authentication required", "UNAUTHORIZED"));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(403, "Insufficient permissions", "FORBIDDEN"));
      return;
    }
    next();
  };
}
