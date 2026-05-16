import { Router } from "express";
import { config } from "../config.js";
import { getDefaultDate, readDayEntries, readMonthEntries, writeDayEntries } from "../entries.js";
import { listActiveGoals, listGoals } from "../goals.js";
import { isIsoDate, isIsoMonth } from "../lib/date.js";
import { normalizeComment, toScore, validateComment } from "../lib/validation.js";
import type { DailyGoalEntry } from "../types.js";

function defaultEntriesForGoals(goalIds: string[]): DailyGoalEntry[] {
  return goalIds.map((goalId) => ({ goalId, score: 0, comment: "" }));
}

export const entryRoutes = Router();

entryRoutes.get("/month/:month", async (req, res, next) => {
  try {
    const month = req.params.month;
    if (!isIsoMonth(month)) {
      res.status(400).json({ error: "Invalid month" });
      return;
    }

    const file = await readMonthEntries(month);
    res.json(file);
  } catch (error) {
    next(error);
  }
});

entryRoutes.get("/day/:date", async (req, res, next) => {
  try {
    const date = req.params.date;
    if (!isIsoDate(date)) {
      res.status(400).json({ error: "Invalid date" });
      return;
    }

    const [activeGoals, savedDay] = await Promise.all([listActiveGoals(), readDayEntries(date)]);
    const activeGoalIds = activeGoals.map((goal) => goal.id);

    const byGoalId = new Map((savedDay?.entries ?? []).map((entry) => [entry.goalId, entry]));
    const entries = defaultEntriesForGoals(activeGoalIds).map((entry) => byGoalId.get(entry.goalId) ?? entry);

    res.json({ date, entries, summaryText: savedDay?.summaryText ?? "" });
  } catch (error) {
    next(error);
  }
});

entryRoutes.put("/day/:date", async (req, res, next) => {
  try {
    const date = req.params.date;
    if (!isIsoDate(date)) {
      res.status(400).json({ error: "Invalid date" });
      return;
    }

    if (!Array.isArray(req.body?.entries)) {
      res.status(400).json({ error: "entries must be an array" });
      return;
    }

    const summaryTextRaw = req.body?.summaryText;
    const summaryText = typeof summaryTextRaw === "string" ? summaryTextRaw.trim().slice(0, 5000) : "";

    const knownGoals = new Set((await listGoals()).map((goal) => goal.id));
    const seen = new Set<string>();
    const normalized: DailyGoalEntry[] = [];

    for (const row of req.body.entries) {
      if (!row || typeof row !== "object") {
        res.status(400).json({ error: "Invalid entry payload" });
        return;
      }

      const goalId = (row as { goalId?: unknown }).goalId;
      const scoreRaw = (row as { score?: unknown }).score;
      const commentRaw = (row as { comment?: unknown }).comment;

      if (typeof goalId !== "string" || !goalId) {
        res.status(400).json({ error: "goalId must be a non-empty string" });
        return;
      }
      if (!knownGoals.has(goalId)) {
        res.status(400).json({ error: `Unknown goal: ${goalId}` });
        return;
      }
      if (seen.has(goalId)) {
        res.status(400).json({ error: `Duplicate goalId: ${goalId}` });
        return;
      }
      seen.add(goalId);

      const score = toScore(scoreRaw);
      if (score === null) {
        res.status(400).json({ error: "score must be 0, 1, or 2" });
        return;
      }

      if (typeof commentRaw !== "string") {
        res.status(400).json({ error: "comment must be a string" });
        return;
      }

      const comment = normalizeComment(commentRaw);
      const commentValidation = validateComment(comment);
      if (commentValidation) {
        res.status(400).json({ error: commentValidation });
        return;
      }

      normalized.push({ goalId, score, comment });
    }

    await writeDayEntries(date, normalized, summaryText);
    res.json({ ok: true, date });
  } catch (error) {
    next(error);
  }
});

entryRoutes.get("/default-date", async (_req, res, next) => {
  try {
    const date = await getDefaultDate(config.timezone);
    res.json({ date });
  } catch (error) {
    next(error);
  }
});
