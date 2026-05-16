import { useState } from "react";
import type { Goal, MonthEntriesFile } from "../types";

type Props = {
  goals: Goal[];
  monthFile: MonthEntriesFile;
};

function getDaysInMonth(month: string): string[] {
  const [yearPart, monthPart] = month.split("-");
  const year = Number(yearPart);
  const monthNum = Number(monthPart);

  if (!Number.isFinite(year) || !Number.isFinite(monthNum) || monthNum < 1 || monthNum > 12) {
    return [];
  }

  const days = new Date(year, monthNum, 0).getDate();
  return Array.from({ length: days }, (_, idx) => `${month}-${String(idx + 1).padStart(2, "0")}`);
}

function scoreForDay(goalId: string, day: string, monthFile: MonthEntriesFile): { score: number; comment: string } {
  const dayEntries = monthFile.days[day]?.entries ?? [];
  const entry = dayEntries.find((candidate) => candidate.goalId === goalId);
  return {
    score: entry?.score ?? 0,
    comment: entry?.comment ?? ""
  };
}

export function MonthTable({ goals, monthFile }: Props): JSX.Element {
  const days = getDaysInMonth(monthFile.month);
  const [tooltip, setTooltip] = useState<{
    goalId: string;
    day: string;
    comment: string;
  } | null>(null);

  return (
    <div className="month-table-wrap">
      <table className="month-table">
        <thead>
          <tr>
            <th>Goal</th>
            {days.map((day) => (
              <th key={day}>{day.slice(-2)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {goals.map((goal) => (
            <tr key={goal.id}>
              <th>{goal.title}</th>
              {days.map((day) => {
                const cell = scoreForDay(goal.id, day, monthFile);
                const isOpen = tooltip?.goalId === goal.id && tooltip.day === day;
                return (
                  <td
                    key={day}
                    className={`score-cell score-${cell.score} score-cell-clickable`}
                    onClick={() =>
                      setTooltip((current) => {
                        if (current?.goalId === goal.id && current.day === day) {
                          return null;
                        }
                        return {
                          goalId: goal.id,
                          day,
                          comment: cell.comment
                        };
                      })
                    }
                  >
                    {cell.score}
                    {isOpen && (
                      <div className="score-tooltip" role="tooltip">
                        {tooltip.comment || "No comment"}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
