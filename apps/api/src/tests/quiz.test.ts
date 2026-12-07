import { describe, expect, it } from "vitest";
import { scoreQuizAttempt } from "../utils/quizScoring.js";

describe("Quiz scoring logic", () => {
  const questions = [
    { id: "q1", correctIndex: 1, explanation: { en: "Check official app." } },
    { id: "q2", correctIndex: 2, explanation: { en: "PIN is only for sending." } },
    { id: "q3", correctIndex: 0, explanation: { en: "No digital arrest exists." } },
  ];

  it("calculates 100% when all answers match", () => {
    const res = scoreQuizAttempt(questions, [
      { questionId: "q1", selectedIndex: 1 },
      { questionId: "q2", selectedIndex: 2 },
      { questionId: "q3", selectedIndex: 0 },
    ]);
    expect(res.score).toBe(3);
    expect(res.total).toBe(3);
    expect(res.percentage).toBe(100);
  });

  it("calculates partial score and marks wrong answers with explanations", () => {
    const res = scoreQuizAttempt(questions, [
      { questionId: "q1", selectedIndex: 1 },
      { questionId: "q2", selectedIndex: 0 },
      { questionId: "q3", selectedIndex: 2 },
    ]);
    expect(res.score).toBe(1);
    expect(res.percentage).toBe(33);
    expect(res.breakdown[1]?.isCorrect).toBe(false);
    expect(res.breakdown[1]?.correctIndex).toBe(2);
  });
});
