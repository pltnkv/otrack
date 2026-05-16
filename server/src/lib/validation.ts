import type { DailyGoalEntry, Score } from "../types.js";

export function normalizeTitle(title: string): string {
  return title.trim();
}

export function validateTitle(title: string): string | null {
  const normalized = normalizeTitle(title);
  if (!normalized) {
    return "Goal title is required";
  }
  if (normalized.length > 120) {
    return "Goal title must be at most 120 characters";
  }
  return null;
}

export function normalizeComment(comment: string): string {
  return comment.trim();
}

export function validateComment(comment: string): string | null {
  if (comment.length > 1000) {
    return "Comment must be at most 1000 characters";
  }
  return null;
}

export function toScore(value: unknown): Score | null {
  if (value === 0 || value === 1 || value === 2) {
    return value;
  }
  return null;
}

export function normalizeEntry(entry: DailyGoalEntry): DailyGoalEntry {
  return {
    goalId: entry.goalId,
    score: entry.score,
    comment: normalizeComment(entry.comment)
  };
}
