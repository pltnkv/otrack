import { ScoreSelector } from "./ScoreSelector";
import type { Goal, Score } from "../types";

type Props = {
  goal: Goal;
  score: Score;
  comment: string;
  onScoreChange: (score: Score) => void;
  onCommentChange: (comment: string) => void;
};

export function GoalEntryCard({
  goal,
  score,
  comment,
  onScoreChange,
  onCommentChange
}: Props): JSX.Element {
  return (
    <article className="goal-card">
      <h3 className="goal-title">{goal.title}</h3>
      <ScoreSelector value={score} onChange={onScoreChange} />
      <textarea
        className="comment-input"
        value={comment}
        maxLength={1000}
        onChange={(event) => onCommentChange(event.target.value)}
        placeholder="Short comment"
        rows={2}
      />
    </article>
  );
}
