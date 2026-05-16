export type Score = 0 | 1 | 2;

export type Goal = {
  id: string;
  title: string;
  completed: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
};

export type GoalsFile = {
  version: 1;
  goals: Goal[];
};

export type DailyGoalEntry = {
  goalId: string;
  score: Score;
  comment: string;
};

export type DayRecord = {
  date: string;
  updatedAt: string;
  summaryText: string;
  entries: DailyGoalEntry[];
};

export type MonthEntriesFile = {
  version: 1;
  month: string;
  days: Record<string, DayRecord>;
};

export type AiParseResult = {
  date: string;
  entries: DailyGoalEntry[];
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
