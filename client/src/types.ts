export type Score = 0 | 1 | 2;

export type Goal = {
  id: string;
  title: string;
  completed: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
};

export type DailyGoalEntry = {
  goalId: string;
  score: Score;
  comment: string;
};

export type MonthEntriesFile = {
  version: 1;
  month: string;
  days: Record<
    string,
    {
      date: string;
      updatedAt: string;
      summaryText: string;
      entries: DailyGoalEntry[];
    }
  >;
};

export type GoalAnalytics = {
  goalId: string;
  title: string;
  activeDays: number;
  score1Days: number;
  score2Days: number;
  totalScore: number;
  activityRate: number;
};

export type MonthlyAnalytics = {
  month: string;
  filledDays: number;
  totalScore: number;
  goals: GoalAnalytics[];
  bestGoalByTotalScore: string | null;
  weakestGoalByActiveDays: string | null;
  mostConsistentGoal: string | null;
};
