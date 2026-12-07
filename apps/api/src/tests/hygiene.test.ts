import { describe, expect, it } from "vitest";
import {
  computeHygieneSummary,
  computeNextReviewDate,
  computeStreakDays,
} from "../utils/hygieneEngine.js";

describe("Stage 7: Hygiene Score & Spaced Repetition", () => {
  it("computes overall hygiene score, radar scores, and weakest recommendation", () => {
    const now = new Date("2026-12-07T10:00:00Z");
    const summary = computeHygieneSummary({
      quizAttempts: [
        { threatType: "PHISHING", score: 9, totalQuestions: 10, createdAt: now },
        { threatType: "DIGITAL_ARREST", score: 4, totalQuestions: 10, createdAt: now },
      ],
      scenarioAttempts: [
        { threatType: "MALICIOUS_APP", score: 80, completedAt: now },
      ],
      trainerAttempts: [],
      lessonsCompletedCount: 3,
      totalLessonsCount: 9,
    });

    expect(summary.overallScore).toBeGreaterThan(0);
    expect(summary.radarScores).toHaveLength(3);
    expect(summary.recommendedNext.href).toBe("/learn?threat=DIGITAL_ARREST");
  });

  it("computes consecutive day streaks accurately", () => {
    const now = new Date("2026-12-07T12:00:00Z");
    const streak = computeStreakDays(
      [
        new Date("2026-12-07T09:00:00Z"),
        new Date("2026-12-06T18:00:00Z"),
        new Date("2026-12-05T11:00:00Z"),
      ],
      now
    );
    expect(streak).toBe(3);
  });

  it("resurfaces wrong questions in 1 hour and spaces correct ones exponentially", () => {
    const now = new Date("2026-12-07T10:00:00Z");
    const wrongDue = computeNextReviewDate(false, 0, now);
    expect(wrongDue.getTime() - now.getTime()).toBe(60 * 60 * 1000);

    const right1 = computeNextReviewDate(true, 1, now);
    const right2 = computeNextReviewDate(true, 2, now);
    expect(right2.getTime()).toBeGreaterThan(right1.getTime());
  });
});
