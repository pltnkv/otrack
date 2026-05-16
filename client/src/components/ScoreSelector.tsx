import type { Score } from "../types";

type Props = {
  value: Score;
  onChange: (value: Score) => void;
};

export function ScoreSelector({ value, onChange }: Props): JSX.Element {
  return (
    <div className="score-selector" role="radiogroup" aria-label="Score selector">
      {[0, 1, 2].map((score) => {
        const scoreValue = score as Score;
        return (
          <button
            key={score}
            type="button"
            className={`score-btn score-${score} ${value === score ? "is-active" : ""}`}
            onClick={() => onChange(scoreValue)}
          >
            {score}
          </button>
        );
      })}
    </div>
  );
}
