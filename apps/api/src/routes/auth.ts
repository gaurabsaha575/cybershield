import argon2 from "argon2";
import { Router } from "express";
import {
  APP_CONFIG,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from "@cybershield/shared";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { authLimiter } from "../middleware/security.js";
import { validateBody } from "../middleware/validate.js";
import {
  clearAuthCookies,
  generateOpaqueToken,
  setAuthCookies,
  setCsrfCookie,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/crypto.js";
import { sendMail } from "../utils/mailer.js";

export const authRouter = Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

authRouter.get("/csrf", (_req, res) => {
  const csrfToken = setCsrfCookie(res);
  res.json({ csrfToken });
});

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Register a new user account
 *     tags: [Auth]
 */
authRouter.post("/register", authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, language } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, "An account with this email already exists", "EMAIL_EXISTS");
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        language,
        role: "USER",
        emailVerifiedAt: env.DEV_AUTO_VERIFY ? new Date() : null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        language: true,
        emailVerifiedAt: true,
        leaderboardOptIn: true,
        createdAt: true,
      },
    });

    const rawVerifyToken = generateOpaqueToken(32);
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: "EMAIL_VERIFY",
        tokenHash: sha256(rawVerifyToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const verifyUrl = `${env.NEXT_PUBLIC_APP_URL}/auth/verify-email?token=${rawVerifyToken}`;
    await sendMail({
      to: user.email,
      subject: `Verify your ${APP_CONFIG.name} account`,
      text: `Welcome to ${APP_CONFIG.name}! Verify your email: ${verifyUrl}`,
      html: `<p>Welcome to <strong>${APP_CONFIG.name}</strong>!</p><p><a href="${verifyUrl}">Verify your email address</a></p>`,
    });

    const session = await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sha256(generateOpaqueToken(32)),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    const refreshToken = signRefreshToken({ sub: user.id, sessionId: session.id });
    await prisma.session.update({
      where: { id: session.id },
      data: { tokenHash: sha256(refreshToken) },
    });

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      language: user.language,
    });

    setAuthCookies(res, accessToken, refreshToken);
    res.status(201).json({
      user,
      message: "Account created. Please check your email to verify your address.",
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Sign in with email and password
 *     tags: [Auth]
 */
authRouter.post("/login", authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
    });

    if (!user) {
      throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AppError(
        423,
        "Account temporarily locked due to multiple failed login attempts. Try again later.",
        "ACCOUNT_LOCKED"
      );
    }

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      const attempts = user.failedLoginAttempts + 1;
      const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : attempts,
          lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000) : null,
        },
      });
      throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });

    const session = await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sha256(generateOpaqueToken(32)),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    const refreshToken = signRefreshToken({ sub: user.id, sessionId: session.id });
    await prisma.session.update({
      where: { id: session.id },
      data: { tokenHash: sha256(refreshToken) },
    });

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      language: user.language,
    });

    setAuthCookies(res, accessToken, refreshToken);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        language: user.language,
        emailVerifiedAt: user.emailVerifiedAt,
        leaderboardOptIn: user.leaderboardOptIn,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.cs_refresh;
    if (!rawRefresh) {
      throw new AppError(401, "Refresh token missing", "UNAUTHORIZED");
    }

    const decoded = verifyRefreshToken(String(rawRefresh));
    const session = await prisma.session.findUnique({
      where: { id: decoded.sessionId },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt < new Date() ||
      session.tokenHash !== sha256(String(rawRefresh)) ||
      session.user.deletedAt
    ) {
      clearAuthCookies(res);
      throw new AppError(401, "Session expired or revoked", "UNAUTHORIZED");
    }

    const newRefresh = signRefreshToken({ sub: session.userId, sessionId: session.id });
    await prisma.session.update({
      where: { id: session.id },
      data: {
        tokenHash: sha256(newRefresh),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const newAccess = signAccessToken({
      sub: session.user.id,
      email: session.user.email,
      role: session.user.role,
      name: session.user.name,
      language: session.user.language,
    });

    setAuthCookies(res, newAccess, newRefresh);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.cs_refresh;
    if (rawRefresh) {
      try {
        const decoded = verifyRefreshToken(String(rawRefresh));
        await prisma.session.updateMany({
          where: { id: decoded.sessionId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      } catch {
        // ignore invalid refresh token during logout
      }
    }
    clearAuthCookies(res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/verify-email", validateBody(verifyEmailSchema), async (req, res, next) => {
  try {
    const tokenHash = sha256(req.body.token);
    const record = await prisma.verificationToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.type !== "EMAIL_VERIFY" ||
      record.usedAt ||
      record.expiresAt < new Date()
    ) {
      throw new AppError(400, "Invalid or expired verification token", "INVALID_TOKEN");
    }

    await prisma.$transaction([
      prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: new Date() },
      }),
    ]);

    res.json({ message: "Email verified successfully." });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  "/forgot-password",
  authLimiter,
  validateBody(forgotPasswordSchema),
  async (req, res, next) => {
    try {
      const user = await prisma.user.findFirst({
        where: { email: req.body.email, deletedAt: null },
      });

      if (user) {
        const rawToken = generateOpaqueToken(32);
        await prisma.verificationToken.create({
          data: {
            userId: user.id,
            type: "PASSWORD_RESET",
            tokenHash: sha256(rawToken),
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        });

        const resetUrl = `${env.NEXT_PUBLIC_APP_URL}/auth/reset-password?token=${rawToken}`;
        await sendMail({
          to: user.email,
          subject: `Reset your ${APP_CONFIG.name} password`,
          text: `Reset your password (valid for 1 hour): ${resetUrl}`,
          html: `<p>Click below to reset your ${APP_CONFIG.name} password (valid for 1 hour):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
        });
      }

      res.json({
        message: "If an account exists for this email, a password reset link has been sent.",
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  "/reset-password",
  authLimiter,
  validateBody(resetPasswordSchema),
  async (req, res, next) => {
    try {
      const tokenHash = sha256(req.body.token);
      const record = await prisma.verificationToken.findUnique({
        where: { tokenHash },
      });

      if (
        !record ||
        record.type !== "PASSWORD_RESET" ||
        record.usedAt ||
        record.expiresAt < new Date()
      ) {
        throw new AppError(400, "Invalid or expired reset token", "INVALID_TOKEN");
      }

      const passwordHash = await argon2.hash(req.body.password, { type: argon2.argon2id });

      await prisma.$transaction([
        prisma.verificationToken.update({
          where: { id: record.id },
          data: { usedAt: new Date() },
        }),
        prisma.user.update({
          where: { id: record.userId },
          data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
        }),
        prisma.session.updateMany({
          where: { userId: record.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        }),
      ]);

      res.json({ message: "Password updated successfully. Please sign in." });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        language: true,
        emailVerifiedAt: true,
        leaderboardOptIn: true,
        createdAt: true,
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

authRouter.patch("/me", authenticate, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.user!.sub },
      data: req.body,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        language: true,
        emailVerifiedAt: true,
        leaderboardOptIn: true,
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});
