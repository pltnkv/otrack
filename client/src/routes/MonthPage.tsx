import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getGoals, getMonthEntries, isUnauthorizedError } from "../api";
import { MonthTable } from "../components/MonthTable";
import type { Goal, MonthEntriesFile } from "../types";

type Props = {
  onUnauthorized: () => void;
};

function currentMonthValue(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit"
  }).format(new Date());
}

export function MonthPage({ onUnauthorized }: Props): JSX.Element {
  const navigate = useNavigate();
  const params = useParams();
  const currentMonth = params.month ?? currentMonthValue();

  const [goals, setGoals] = useState<Goal[]>([]);
  const [monthFile, setMonthFile] = useState<MonthEntriesFile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      setError("");
      try {
        const [allGoals, monthData] = await Promise.all([getGoals(), getMonthEntries(currentMonth)]);
        if (cancelled) {
          return;
        }
        setGoals(allGoals.sort((a, b) => a.order - b.order));
        setMonthFile(monthData);
      } catch (err) {
        if (isUnauthorizedError(err)) {
          onUnauthorized();
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load month view");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [currentMonth, onUnauthorized]);

  const monthInputValue = useMemo(() => currentMonth, [currentMonth]);

  return (
    <main className="page">
      <section className="panel">
        <h1>Month View</h1>
        <label htmlFor="month">Month</label>
        <input
          id="month"
          type="month"
          value={monthInputValue}
          onChange={(event) => navigate(`/month/${event.target.value}`)}
        />

        {error && <p className="error-text">{error}</p>}
        {monthFile ? <MonthTable goals={goals} monthFile={monthFile} /> : <p>Loading...</p>}
      </section>
    </main>
  );
}
