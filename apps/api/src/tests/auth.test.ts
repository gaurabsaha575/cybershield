import { describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { requireRole } from "../middleware/auth.js";
import { isOriginAllowed } from "../middleware/security.js";
import { signAccessToken, verifyAccessToken } from "../utils/crypto.js";

describe("Auth & RBAC unit tests", () => {
  it("signs and verifies JWT access tokens with role claim", () => {
    const token = signAccessToken({
      sub: "user_123",
      email: "test@example.in",
      role: "ADMIN",
      name: "Test Admin",
      language: "en",
    });

    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe("user_123");
    expect(decoded.role).toBe("ADMIN");
  });

  it("blocks unauthenticated requests in requireRole", () => {
    const middleware = requireRole("ADMIN", "SUPER_ADMIN");
    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);
    const err = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err?.statusCode).toBe(401);
  });

  it("blocks USER role from ADMIN routes with 403", () => {
    const middleware = requireRole("ADMIN", "SUPER_ADMIN");
    const req = {
      user: { sub: "u1", email: "u@e.in", role: "USER", name: "User", language: "en" },
    } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);
    const err = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(err?.statusCode).toBe(403);
  });

  it("allows SUPER_ADMIN on ADMIN routes", () => {
    const middleware = requireRole("ADMIN", "SUPER_ADMIN");
    const req = {
      user: { sub: "sa1", email: "sa@e.in", role: "SUPER_ADMIN", name: "SA", language: "en" },
    } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);
    expect((next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]).toEqual([]);
  });

  it("normalizes trailing slashes in CORS origin checks", () => {
    expect(isOriginAllowed("http://localhost:3000/")).toBe(true);
    expect(isOriginAllowed("https://evil-domain.example")).toBe(false);
  });
});
