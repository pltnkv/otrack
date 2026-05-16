import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getDayEntries,
  getDefaultDate,
  getGoals,
  isUnauthorizedError,
  parseDayWithAi,
  saveDayEntries
} from "../api";
import { GoalEntryCard } from "../components/GoalEntryCard";
import type { DailyGoalEntry, Goal, Score } from "../types";

type EntryState = {
  score: Score;
  comment: string;
};

type Props = {
  onUnauthorized: () => void;
};

function toMap(entries: DailyGoalEntry[]): Record<string, EntryState> {
  return entries.reduce<Record<string, EntryState>>((acc, entry) => {
    acc[entry.goalId] = { score: entry.score, comment: entry.comment };
    return acc;
  }, {});
}

export function DailyEntryPage({ onUnauthorized }: Props): JSX.Element {
  const navigate = useNavigate();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [summary, setSummary] = useState("");
  const [entries, setEntries] = useState<Record<string, EntryState>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const activeGoals = useMemo(
    () => [...goals].filter((goal) => !goal.completed).sort((a, b) => a.order - b.order),
    [goals]
  );

  async function loadDateData(date: string, sourceGoals: Goal[]): Promise<void> {
    const active = sourceGoals.filter((goal) => !goal.completed);
    const day = await getDayEntries(date);
    const map = toMap(day.entries);
    const normalized: Record<string, EntryState> = {};

    for (const goal of active) {
      normalized[goal.id] = map[goal.id] ?? { score: 0, comment: "" };
    }

    setEntries(normalized);
    setSummary(day.summaryText ?? "");
  }

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      setLoading(true);
      setError("");
      try {
        const [defaultDate, allGoals] = await Promise.all([getDefaultDate(), getGoals()]);
        if (cancelled) {
          return;
        }
        setGoals(allGoals);
        setSelectedDate(defaultDate);
        await loadDateData(defaultDate, allGoals);
      } catch (err) {
        if (isUnauthorizedError(err)) {
          onUnauthorized();
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load daily entry");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  async function onDateChange(date: string): Promise<void> {
    setSelectedDate(date);
    setMessage("");
    setError("");

    try {
      await loadDateData(date, goals);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not load entries for this date");
    }
  }

  function updateScore(goalId: string, score: Score): void {
    setEntries((prev) => ({
      ...prev,
      [goalId]: {
        ...(prev[goalId] ?? { score: 0 as Score, comment: "" }),
        score
      }
    }));
  }

  function updateComment(goalId: string, comment: string): void {
    setEntries((prev) => ({
      ...prev,
      [goalId]: {
        ...(prev[goalId] ?? { score: 0 as Score, comment: "" }),
        comment
      }
    }));
  }

  async function onParseWithAi(): Promise<void> {
    if (!summary.trim()) {
      setError("Please enter your daily summary first");
      return;
    }

    setParsing(true);
    setError("");
    setMessage("");

    try {
      const parsedEntries = await parseDayWithAi(selectedDate, summary);
      const parsedMap = toMap(parsedEntries);
      const normalized: Record<string, EntryState> = {};
      for (const goal of activeGoals) {
        normalized[goal.id] = parsedMap[goal.id] ?? { score: 0, comment: "" };
      }
      setEntries(normalized);
      setMessage("AI parse complete. Review and edit before saving.");
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError("Could not parse with AI. Please try again or fill manually.");
    } finally {
      setParsing(false);
    }
  }

  async function onSave(): Promise<void> {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload: DailyGoalEntry[] = activeGoals.map((goal) => ({
        goalId: goal.id,
        score: entries[goal.id]?.score ?? 0,
        comment: entries[goal.id]?.comment ?? ""
      }));

      await saveDayEntries(selectedDate, payload, summary);
      setMessage("Entries saved.");
      navigate(`/month/${selectedDate.slice(0, 7)}`);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError("Could not save entries.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="page">Loading...</main>;
  }

  return (
    <main className="page">
      <section className="panel">
        <h1>Daily Entry</h1>

        <label htmlFor="date">Date</label>
        <input id="date" type="date" value={selectedDate} onChange={(event) => void onDateChange(event.target.value)} />

        <label htmlFor="summary">Daily summary</label>
        <textarea
          id="summary"
          rows={4}
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          placeholder="Dictate your day summary here"
        />

        <button type="button" onClick={() => void onParseWithAi()} disabled={parsing || !activeGoals.length}>
          {parsing ? "Parsing..." : "Parse with AI"}
        </button>

        {!activeGoals.length ? (
          <p>No active goals yet. Add your first goal in Settings.</p>
        ) : (
          <div className="goal-list">
            {activeGoals.map((goal) => (
              <GoalEntryCard
                key={goal.id}
                goal={goal}
                score={entries[goal.id]?.score ?? 0}
                comment={entries[goal.id]?.comment ?? ""}
                onScoreChange={(score) => updateScore(goal.id, score)}
                onCommentChange={(comment) => updateComment(goal.id, comment)}
              />
            ))}
          </div>
        )}

        <button type="button" onClick={() => void onSave()} disabled={saving || !activeGoals.length}>
          {saving ? "Saving..." : "Save"}
        </button>

        {message && <p className="ok-text">{message}</p>}
        {error && <p className="error-text">{error}</p>}
      </section>
    </main>
  );
}
