export interface QuestionKey {
  id: string;
  correctIndex: number;
  explanation: unknown;
}

export interface SubmittedAnswer {
  questionId: string;
  selectedIndex: number;
}

export function scoreQuizAttempt(questions: QuestionKey[], answers: SubmittedAnswer[]) {
  const questionMap = new Map(questions.map((q) => [q.id, q]));
  let score = 0;

  const breakdown = answers.map((ans) => {
    const q = questionMap.get(ans.questionId);
    const isCorrect = Boolean(q && q.correctIndex === ans.selectedIndex);
    if (isCorrect) score += 1;
    return {
      questionId: ans.questionId,
      selectedIndex: ans.selectedIndex,
      correctIndex: q?.correctIndex ?? -1,
      isCorrect,
      explanation: q?.explanation ?? null,
    };
  });

  const total = answers.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  return { score, total, percentage, breakdown };
}
