import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getMonthAnalytics, isUnauthorizedError } from "../api";
import type { MonthlyAnalytics } from "../types";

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

export function AnalyticsPage({ onUnauthorized }: Props): JSX.Element {
  const navigate = useNavigate();
  const params = useParams();
  const month = params.month ?? currentMonthValue();

  const [analytics, setAnalytics] = useState<MonthlyAnalytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      setError("");
      try {
        const data = await getMonthAnalytics(month);
        if (!cancelled) {
          setAnalytics(data);
        }
      } catch (err) {
        if (isUnauthorizedError(err)) {
          onUnauthorized();
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load analytics");
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [month, onUnauthorized]);

  return (
    <main className="page">
      <section className="panel">
        <h1>Analytics</h1>
        <label htmlFor="month">Month</label>
        <input id="month" type="month" value={month} onChange={(event) => navigate(`/analytics/${event.target.value}`)} />

        {error && <p className="error-text">{error}</p>}

        {!analytics ? (
          <p>Loading...</p>
        ) : (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <strong>Filled days</strong>
                <span>{analytics.filledDays}</span>
              </div>
              <div className="stat-card">
                <strong>Total score</strong>
                <span>{analytics.totalScore}</span>
              </div>
              <div className="stat-card">
                <strong>Best goal</strong>
                <span>{analytics.bestGoalByTotalScore ?? "-"}</span>
              </div>
              <div className="stat-card">
                <strong>Weakest goal</strong>
                <span>{analytics.weakestGoalByActiveDays ?? "-"}</span>
              </div>
              <div className="stat-card">
                <strong>Most consistent</strong>
                <span>{analytics.mostConsistentGoal ?? "-"}</span>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Goal</th>
                    <th>Active days</th>
                    <th>Score 1 days</th>
                    <th>Score 2 days</th>
                    <th>Total score</th>
                    <th>Activity rate</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.goals.map((goal) => (
                    <tr key={goal.goalId}>
                      <td>{goal.title}</td>
                      <td>{goal.activeDays}</td>
                      <td>{goal.score1Days}</td>
                      <td>{goal.score2Days}</td>
                      <td>{goal.totalScore}</td>
                      <td>{(goal.activityRate * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
