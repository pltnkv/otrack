import { listGoals } from "./goals.js";
import { readMonthEntries } from "./entries.js";
import type { GoalAnalytics, MonthlyAnalytics } from "./types.js";

function roundTo3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function firstGoalIdOrNull(items: GoalAnalytics[]): string | null {
  const first = items[0];
  return first ? first.goalId : null;
}

export async function computeMonthlyAnalytics(month: string): Promise<MonthlyAnalytics> {
  const [goals, monthFile] = await Promise.all([listGoals(), readMonthEntries(month)]);

  const dayRecords = Object.values(monthFile.days).filter((day) => day.entries.length > 0);
  const filledDays = dayRecords.length;
  let monthlyTotalScore = 0;

  const goalAnalytics: GoalAnalytics[] = goals.map((goal) => {
    let score1Days = 0;
    let score2Days = 0;
    let totalScore = 0;

    for (const day of dayRecords) {
      const entry = day.entries.find((candidate) => candidate.goalId === goal.id);
      const score = entry?.score ?? 0;
      totalScore += score;
      if (score === 1) {
        score1Days += 1;
      }
      if (score === 2) {
        score2Days += 1;
      }
    }

    const activeDays = score1Days + score2Days;
    monthlyTotalScore += totalScore;

    return {
      goalId: goal.id,
      title: goal.title,
      activeDays,
      score1Days,
      score2Days,
      totalScore,
      activityRate: filledDays === 0 ? 0 : roundTo3(activeDays / filledDays)
    };
  });

  const bestGoalByTotalScore = firstGoalIdOrNull(
    [...goalAnalytics].sort((a, b) => b.totalScore - a.totalScore || b.activeDays - a.activeDays)
  );

  const weakestGoalByActiveDays = firstGoalIdOrNull(
    [...goalAnalytics].sort((a, b) => a.activeDays - b.activeDays || a.totalScore - b.totalScore)
  );

  const mostConsistentGoal = firstGoalIdOrNull(
    [...goalAnalytics].sort(
      (a, b) => b.activityRate - a.activityRate || b.activeDays - a.activeDays || b.totalScore - a.totalScore
    )
  );

  return {
    month,
    filledDays,
    totalScore: monthlyTotalScore,
    goals: goalAnalytics,
    bestGoalByTotalScore,
    weakestGoalByActiveDays,
    mostConsistentGoal
  };
}
