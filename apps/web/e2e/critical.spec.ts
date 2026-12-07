import { expect, test } from "@playwright/test";

test.describe("CyberShield India — 3 Critical E2E Flows", () => {
  test("Flow 1: Register -> Learning Hub -> Quizzes", async ({ page }) => {
    const email = `e2e_${Date.now()}@example.in`;
    await page.goto("/auth/register");
    await page.fill("#name", "E2E Citizen");
    await page.fill("#email", email);
    await page.fill("#password", "Shield@2026!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/profile");

    await page.goto("/learn");
    await expect(page.getByText("Awareness Learning Hub")).toBeVisible();

    await page.goto("/quizzes");
    await expect(page.getByText("Quizzes & Interactive Scenarios")).toBeVisible();
  });

  test("Flow 2: Link Checker detects phishing sample with indicative disclaimer", async ({ page }) => {
    await page.goto("/checkers");
    await page.getByRole("button", { name: "Fake SBI KYC Link" }).click();
    await page.getByRole("button", { name: "Check Link" }).click();
    await expect(page.getByText(/Critical Risk/i)).toBeVisible();
    await expect(page.getByText(/Indicative result only/i)).toBeVisible();
  });

  test("Flow 3: Admin login -> Lessons CMS", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill("#email", "admin@cybershield.in");
    await page.fill("#password", "Shield@2026!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/profile");

    await page.goto("/admin/lessons");
    await expect(page.getByText("Manage Awareness Lessons")).toBeVisible();
  });
});
