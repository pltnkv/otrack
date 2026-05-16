import { FormEvent, useEffect, useState } from "react";
import { createGoal, getGoals, isUnauthorizedError, patchGoal } from "../api";
import type { Goal } from "../types";

type Props = {
  onUnauthorized: () => void;
};

export function GoalsSettingsPage({ onUnauthorized }: Props): JSX.Element {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function loadGoals(): Promise<void> {
    try {
      const all = await getGoals();
      setGoals(all.sort((a, b) => a.order - b.order));
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not load goals");
    }
  }

  useEffect(() => {
    void loadGoals();
  }, []);

  async function onAddGoal(event: FormEvent): Promise<void> {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");

    try {
      await createGoal(newTitle);
      setNewTitle("");
      setMessage("Goal added");
      await loadGoals();
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not add goal");
    } finally {
      setPending(false);
    }
  }

  async function onGoalPatch(goalId: string, patch: Partial<Pick<Goal, "title" | "completed" | "order">>): Promise<void> {
    setError("");
    setMessage("");

    try {
      await patchGoal(goalId, patch);
      setMessage("Goal updated");
      await loadGoals();
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not update goal");
    }
  }

  const activeGoals = goals.filter((goal) => !goal.completed);
  const completedGoals = goals.filter((goal) => goal.completed);

  return (
    <main className="page">
      <section className="panel">
        <h1>Goals Settings</h1>

        <form onSubmit={(event) => void onAddGoal(event)} className="inline-form">
          <input
            type="text"
            value={newTitle}
            maxLength={120}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="Goal title"
            required
          />
          <button type="submit" disabled={pending}>
            Add goal
          </button>
        </form>

        {message && <p className="ok-text">{message}</p>}
        {error && <p className="error-text">{error}</p>}

        <h2>Active goals</h2>
        <div className="goal-settings-list">
          {activeGoals.map((goal) => (
            <GoalEditor key={goal.id} goal={goal} onPatch={onGoalPatch} />
          ))}
        </div>

        <h2>Completed goals</h2>
        <div className="goal-settings-list">
          {completedGoals.map((goal) => (
            <GoalEditor key={goal.id} goal={goal} onPatch={onGoalPatch} />
          ))}
        </div>
      </section>
    </main>
  );
}

type GoalEditorProps = {
  goal: Goal;
  onPatch: (goalId: string, patch: Partial<Pick<Goal, "title" | "completed" | "order">>) => Promise<void>;
};

function GoalEditor({ goal, onPatch }: GoalEditorProps): JSX.Element {
  const [title, setTitle] = useState(goal.title);
  const [order, setOrder] = useState(String(goal.order));

  return (
    <article className="goal-settings-item">
      <label>
        Title
        <input type="text" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        Order
        <input type="number" value={order} onChange={(event) => setOrder(event.target.value)} />
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={goal.completed}
          onChange={(event) => void onPatch(goal.id, { completed: event.target.checked })}
        />
        Completed
      </label>
      <button type="button" onClick={() => void onPatch(goal.id, { title, order: Number(order) })}>
        Save
      </button>
    </article>
  );
}
