import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

const app = createApp();

describe("API validation & security headers", () => {
  it("rejects invalid link check payload with 400 VALIDATION_ERROR", async () => {
    const res = await request(app).post("/api/check/link").send({ url: "a" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects unauthenticated access to /api/admin/lessons with 401", async () => {
    const res = await request(app).get("/api/admin/lessons");
    expect(res.status).toBe(401);
  });

  it("sets Helmet security headers on responses", async () => {
    const res = await request(app).get("/api/auth/csrf");
    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.body.csrfToken).toBeTruthy();
  });
});
