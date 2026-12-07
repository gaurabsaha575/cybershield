import type { ThreatType } from "@cybershield/shared";

export interface HygieneActivityInput {
  quizAttempts: Array<{
    threatType: ThreatType;
    score: number;
    totalQuestions: number;
    createdAt: Date;
  }>;
  scenarioAttempts: Array<{
    threatType: ThreatType;
    score: number;
    completedAt: Date;
  }>;
  trainerAttempts: Array<{
    slug: string;
    score: number;
    createdAt: Date;
  }>;
  lessonsCompletedCount: number;
  totalLessonsCount: number;
}

export function inferThreatFromTrainerSlug(slug: string): ThreatType {
  if (slug.includes("digital-arrest") || slug.includes("courier")) return "DIGITAL_ARREST";
  if (slug.includes("apk")) return "MALICIOUS_APP";
  return "PHISHING";
}

export function computeStreakDays(dates: Date[], now = new Date()): number {
  if (dates.length === 0) return 0;
  const dayStrings = new Set(dates.map((d) => d.toISOString().slice(0, 10)));
  let streak = 0;
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // If no activity today yet, allow streak starting from yesterday
  if (!dayStrings.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (dayStrings.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function computeNextReviewDate(
  isCorrect: boolean,
  newCorrectStreak: number,
  now = new Date()
): Date {
  if (!isCorrect) {
    // Resurface weak question in 1 hour
    return new Date(now.getTime() + 60 * 60 * 1000);
  }
  const days = Math.min(30, Math.pow(2, Math.max(0, newCorrectStreak - 1)));
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

export function computeHygieneSummary(input: HygieneActivityInput) {
  const buckets: Record<ThreatType, number[]> = {
    PHISHING: [],
    DIGITAL_ARREST: [],
    MALICIOUS_APP: [],
  };

  const allDates: Date[] = [];

  for (const qa of input.quizAttempts) {
    const pct = qa.totalQuestions > 0 ? Math.round((qa.score / qa.totalQuestions) * 100) : 0;
    buckets[qa.threatType].push(pct);
    allDates.push(qa.createdAt);
  }

  for (const sa of input.scenarioAttempts) {
    buckets[sa.threatType].push(sa.score);
    allDates.push(sa.completedAt);
  }

  for (const ta of input.trainerAttempts) {
    buckets[inferThreatFromTrainerSlug(ta.slug)].push(ta.score);
    allDates.push(ta.createdAt);
  }

  const radarScores = (["PHISHING", "DIGITAL_ARREST", "MALICIOUS_APP"] as ThreatType[]).map(
    (threat) => {
      const scores = buckets[threat];
      const avg =
        scores.length > 0 ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0;
      return {
        threatType: threat,
        label:
          threat === "PHISHING"
            ? "Phishing"
            : threat === "DIGITAL_ARREST"
            ? "Digital Arrest"
            : "Malicious Apps",
        score: avg,
      };
    }
  );

  const avgRadar = Math.round(
    radarScores.reduce((s, r) => s + r.score, 0) / radarScores.length
  );
  const lessonBonus =
    input.totalLessonsCount > 0
      ? Math.round((input.lessonsCompletedCount / input.totalLessonsCount) * 20)
      : 0;
  const overallScore = Math.min(100, Math.round(avgRadar * 0.8 + lessonBonus));

  const weakest = [...radarScores].sort((a, b) => a.score - b.score)[0]!;
  const recommendedNext =
    input.lessonsCompletedCount === 0
      ? {
          title: "Start your first awareness lesson",
          reason: "Build foundational knowledge against Phishing, Digital Arrest, and Malicious APKs.",
          href: "/learn",
        }
      : {
          title: `Strengthen ${weakest.label} readiness (${weakest.score}%)`,
          reason: `${weakest.label} is currently your lowest-scoring category.`,
          href: `/learn?threat=${weakest.threatType}`,
        };

  return {
    overallScore,
    radarScores,
    streakDays: computeStreakDays(allDates),
    recommendedNext,
  };
}
