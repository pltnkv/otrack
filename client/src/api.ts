import type { DailyGoalEntry, Goal, MonthEntriesFile, MonthlyAnalytics } from "./types";

class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    ...init
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message = data?.error ?? `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export async function getAuthMe(): Promise<{ authenticated: boolean }> {
  return apiRequest<{ authenticated: boolean }>("/api/auth/me");
}

export async function login(accessKey: string): Promise<void> {
  await apiRequest<{ ok: true }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ accessKey })
  });
}

export async function logout(): Promise<void> {
  await apiRequest<{ ok: true }>("/api/auth/logout", {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function getGoals(): Promise<Goal[]> {
  const response = await apiRequest<{ goals: Goal[] }>("/api/goals");
  return response.goals;
}

export async function createGoal(title: string): Promise<Goal> {
  const response = await apiRequest<{ goal: Goal }>("/api/goals", {
    method: "POST",
    body: JSON.stringify({ title })
  });
  return response.goal;
}

export async function patchGoal(
  goalId: string,
  patch: Partial<Pick<Goal, "title" | "completed" | "order">>
): Promise<Goal> {
  const response = await apiRequest<{ goal: Goal }>(`/api/goals/${encodeURIComponent(goalId)}`, {
    method: "PATCH",
    body: JSON.stringify(patch)
  });
  return response.goal;
}

export async function getDefaultDate(): Promise<string> {
  const response = await apiRequest<{ date: string }>("/api/entries/default-date");
  return response.date;
}

export async function getDayEntries(date: string): Promise<{ date: string; entries: DailyGoalEntry[]; summaryText: string }> {
  return apiRequest<{ date: string; entries: DailyGoalEntry[]; summaryText: string }>(
    `/api/entries/day/${encodeURIComponent(date)}`
  );
}

export async function saveDayEntries(date: string, entries: DailyGoalEntry[], summaryText: string): Promise<void> {
  await apiRequest<{ ok: true }>(`/api/entries/day/${encodeURIComponent(date)}`, {
    method: "PUT",
    body: JSON.stringify({ entries, summaryText })
  });
}

export async function parseDayWithAi(date: string, text: string): Promise<DailyGoalEntry[]> {
  const response = await apiRequest<{ date: string; entries: DailyGoalEntry[] }>("/api/ai/parse-day", {
    method: "POST",
    body: JSON.stringify({ date, text })
  });
  return response.entries;
}

export async function getMonthEntries(month: string): Promise<MonthEntriesFile> {
  return apiRequest<MonthEntriesFile>(`/api/entries/month/${encodeURIComponent(month)}`);
}

export async function getMonthAnalytics(month: string): Promise<MonthlyAnalytics> {
  return apiRequest<MonthlyAnalytics>(`/api/analytics/month/${encodeURIComponent(month)}`);
}
