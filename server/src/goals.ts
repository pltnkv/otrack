import { atomicWriteJson, goalsFilePath, readJsonFile } from "./storage.js";
import type { Goal, GoalsFile } from "./types.js";

const INITIAL_SEED_TITLES = [
  "Goal: RP + German",
  "Goal: House",
  "Goal: Car + DL",
  "Goal: Tabme 5k$/M",
  "Goal: Use DCD by 10ppl",
  "Magichka",
  "health & sport",
  "family::wife",
  "family::maks",
  "family::maiia",
  "wealth (stocks)",
  "network",
  "homyak",
  "effort at work"
] as const;

function nowIso(): string {
  return new Date().toISOString();
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/::/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return slug || "goal";
}

function ensureUniqueId(baseId: string, taken: Set<string>): string {
  if (!taken.has(baseId)) {
    taken.add(baseId);
    return baseId;
  }

  let index = 2;
  while (taken.has(`${baseId}-${index}`)) {
    index += 1;
  }

  const next = `${baseId}-${index}`;
  taken.add(next);
  return next;
}

function buildSeedGoals(): Goal[] {
  const taken = new Set<string>();
  const createdAt = nowIso();

  return INITIAL_SEED_TITLES.map((title, idx) => {
    const id = ensureUniqueId(slugify(title), taken);
    return {
      id,
      title,
      completed: false,
      order: (idx + 1) * 10,
      createdAt,
      updatedAt: createdAt
    };
  });
}

export async function readGoalsFile(): Promise<GoalsFile> {
  const file = await readJsonFile<GoalsFile>(goalsFilePath());
  if (!file || !Array.isArray(file.goals)) {
    return { version: 1, goals: [] };
  }

  if (file.goals.length === 0) {
    const seeded = buildSeedGoals();
    const seededFile: GoalsFile = { version: 1, goals: seeded };
    await atomicWriteJson(goalsFilePath(), seededFile);
    return seededFile;
  }

  return file;
}

export async function saveGoalsFile(file: GoalsFile): Promise<void> {
  await atomicWriteJson(goalsFilePath(), file);
}

export async function listGoals(): Promise<Goal[]> {
  const file = await readGoalsFile();
  return [...file.goals].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
}

export async function listActiveGoals(): Promise<Goal[]> {
  const goals = await listGoals();
  return goals.filter((goal) => !goal.completed);
}

export async function getGoalById(goalId: string): Promise<Goal | null> {
  const goals = await listGoals();
  return goals.find((goal) => goal.id === goalId) ?? null;
}

export async function createGoal(title: string): Promise<Goal> {
  const file = await readGoalsFile();
  const taken = new Set(file.goals.map((goal) => goal.id));
  const id = ensureUniqueId(slugify(title), taken);
  const currentMaxOrder = file.goals.reduce((max, goal) => Math.max(max, goal.order), 0);
  const timestamp = nowIso();

  const goal: Goal = {
    id,
    title,
    completed: false,
    order: currentMaxOrder + 10,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  file.goals.push(goal);
  await saveGoalsFile(file);
  return goal;
}

export async function patchGoal(
  goalId: string,
  patch: Partial<Pick<Goal, "title" | "completed" | "order">>
): Promise<Goal | null> {
  const file = await readGoalsFile();
  const idx = file.goals.findIndex((goal) => goal.id === goalId);
  if (idx === -1) {
    return null;
  }

  const existing = file.goals[idx];
  if (!existing) {
    return null;
  }

  const updated: Goal = {
    id: existing.id,
    createdAt: existing.createdAt,
    title: patch.title ?? existing.title,
    completed: patch.completed ?? existing.completed,
    order: patch.order ?? existing.order,
    updatedAt: nowIso()
  };

  file.goals[idx] = updated;
  await saveGoalsFile(file);
  return updated;
}
