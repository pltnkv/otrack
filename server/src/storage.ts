import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config.js";
import type { GoalsFile, MonthEntriesFile } from "./types.js";

const GOALS_FILE = "goals.json";
const ENTRIES_DIR = "entries";

export function goalsFilePath(): string {
  return path.join(config.dataDir, GOALS_FILE);
}

export function entriesDirPath(): string {
  return path.join(config.dataDir, ENTRIES_DIR);
}

export function monthFilePath(month: string): string {
  return path.join(entriesDirPath(), `${month}.json`);
}

async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function atomicWriteJson(filePath: string, value: unknown): Promise<void> {
  await ensureDir(path.dirname(filePath));
  const tempPath = `${filePath}.tmp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const payload = `${JSON.stringify(value, null, 2)}\n`;
  await fs.writeFile(tempPath, payload, "utf8");
  await fs.rename(tempPath, filePath);
}

export async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function initializeDataDir(): Promise<void> {
  await ensureDir(config.dataDir);
  await ensureDir(entriesDirPath());

  if (!(await fileExists(goalsFilePath()))) {
    const emptyGoals: GoalsFile = { version: 1, goals: [] };
    await atomicWriteJson(goalsFilePath(), emptyGoals);
  }
}

export function createEmptyMonth(month: string): MonthEntriesFile {
  return {
    version: 1,
    month,
    days: {}
  };
}
