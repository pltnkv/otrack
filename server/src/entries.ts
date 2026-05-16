import { dateWithOffsetInTimezone, monthFromDate, todayInTimezone } from "./lib/date.js";
import {
  atomicWriteJson,
  createEmptyMonth,
  monthFilePath,
  readJsonFile
} from "./storage.js";
import type { DailyGoalEntry, MonthEntriesFile } from "./types.js";

export async function readMonthEntries(month: string): Promise<MonthEntriesFile> {
  const file = await readJsonFile<MonthEntriesFile>(monthFilePath(month));
  if (!file || typeof file !== "object" || !file.days) {
    return createEmptyMonth(month);
  }
  return file;
}

export async function saveMonthEntries(file: MonthEntriesFile): Promise<void> {
  await atomicWriteJson(monthFilePath(file.month), file);
}

export async function readDayEntries(date: string): Promise<{ entries: DailyGoalEntry[]; summaryText: string } | null> {
  const month = monthFromDate(date);
  const monthFile = await readMonthEntries(month);
  const record = monthFile.days[date];
  if (!record) {
    return null;
  }
  return {
    entries: record.entries,
    summaryText: record.summaryText ?? ""
  };
}

export async function writeDayEntries(date: string, entries: DailyGoalEntry[], summaryText: string): Promise<void> {
  const month = monthFromDate(date);
  const monthFile = await readMonthEntries(month);

  monthFile.days[date] = {
    date,
    updatedAt: new Date().toISOString(),
    summaryText,
    entries
  };

  await saveMonthEntries(monthFile);
}

export async function getDefaultDate(timezone: string): Promise<string> {
  const candidates: string[] = [];
  for (let daysBack = 13; daysBack >= 0; daysBack -= 1) {
    candidates.push(dateWithOffsetInTimezone(timezone, daysBack));
  }

  for (const date of candidates) {
    const dayData = await readDayEntries(date);
    if (!dayData || dayData.entries.length === 0) {
      return date;
    }
  }

  return todayInTimezone(timezone);
}
