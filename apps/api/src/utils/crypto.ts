import crypto from "node:crypto";
import type { Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@cybershield/shared";
import { env } from "../config/env.js";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
  language: string;
}

export interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string
): void {
  const secure = env.COOKIE_SECURE || env.NODE_ENV === "production";
  res.cookie("cs_access", accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000,
  });
  res.cookie("cs_refresh", refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  const csrfToken = generateOpaqueToken(24);
  res.cookie("cs_csrf", csrfToken, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function setCsrfCookie(res: Response): string {
  const secure = env.COOKIE_SECURE || env.NODE_ENV === "production";
  const csrfToken = generateOpaqueToken(24);
  res.cookie("cs_csrf", csrfToken, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie("cs_access", { path: "/" });
  res.clearCookie("cs_refresh", { path: "/api/auth" });
  res.clearCookie("cs_csrf", { path: "/" });
}
