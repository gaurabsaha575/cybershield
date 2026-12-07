import { describe, expect, it } from "vitest";
import { evaluateLink } from "../engine/linkChecker.js";
import { buildCampaignAggregate } from "../routes/campus.js";

describe("Stage 8: Campus Mode & Threat Feeds", () => {
  it("flags URLs matching public threat feeds (URLhaus / OpenPhish)", () => {
    const res = evaluateLink(
      "https://some-new-phish.example/login",
      [],
      {},
      {
        hosts: new Set(["some-new-phish.example"]),
        urls: new Set(),
      }
    );
    expect(res.triggeredRules.some((r) => r.ruleKey === "LINK_THREAT_FEED_MATCH")).toBe(true);
    expect(["HIGH", "CRITICAL"]).toContain(res.riskLevel);
  });

  it("aggregates campus campaign scores without exposing non-opted-in users", () => {
    const report = buildCampaignAggregate([
      {
        user: {
          name: "Private Student",
          leaderboardOptIn: false,
          quizAttempts: [{ threatType: "PHISHING", score: 5, totalQuestions: 10 }],
          lessonProgress: [{ completedAt: new Date() }],
        },
      },
      {
        user: {
          name: "Opted-In Student",
          leaderboardOptIn: true,
          quizAttempts: [{ threatType: "DIGITAL_ARREST", score: 9, totalQuestions: 10 }],
          lessonProgress: [],
        },
      },
    ]);

    expect(report.memberCount).toBe(2);
    expect(report.completionRatePct).toBe(50);
    expect(report.avgScorePct).toBe(70);
    expect(report.weakestTopics[0]?.threatType).toBe("PHISHING");
    expect(report.optedInParticipants).toEqual([{ name: "Opted-In Student", avgScorePct: 90 }]);
  });
});
