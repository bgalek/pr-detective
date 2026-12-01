import GameHeader from "../../../components/GameHeader.tsx";
import { focusPageHeading } from "../../../lib/focus.ts";
import { type GameAnswer } from "../gameMachine.ts";
import DiffFileView from "./DiffFileView.tsx";
import Celebration from "./Celebration.tsx";

function getRank(score: number, max: number): string {
  if (score === max) return "Principal Paranoid Engineer";
  if (score >= max * 0.7) return "Senior Reviewer";
  if (score >= max * 0.4) return "LGTM-er";
  return "Merge-button enthusiast";
}

type ResultsScreenProps = {
  score: number;
  max: number;
  answers: GameAnswer[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onPlayAgain: () => void;
};

export default function ResultsScreen({
  score,
  max,
  answers,
  soundEnabled,
  onToggleSound,
  onPlayAgain,
}: ResultsScreenProps) {
  const missed = answers.filter(function incorrect(answer) {
    return !answer.correct;
  });

  return (
    <>
      <GameHeader
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onRestartGame={onPlayAgain}
        restartOnHome
      />
      <Celebration />
      <main id="main-content" className="results-page">
        <section className="results-summary">
          <h1 id="results-title" tabIndex={-1} ref={focusPageHeading}>
            Review complete
          </h1>
          <div className="results-summary-content">
            <div className="results-score-summary">
              <p className="results-score">
                <strong>{score}</strong>
                <span> / {max} correct</span>
              </p>
              <h2 className="results-rank">{getRank(score, max)}</h2>
            </div>
            <div className="results-summary-detail">
              <button className="btn btn-primary action-button" type="button" onClick={onPlayAgain}>
                Play again
              </button>
            </div>
          </div>
        </section>
        {missed.length > 0 && (
          <section className="case-recap">
            <h2>A second look</h2>
            <p className="muted">
              Revisit the calls you missed. The highlighted lines show what to watch for.
            </p>
            {missed.map(function missedCase({ level }) {
              return (
                <details key={level.id} className="Box">
                  <summary>
                    {level.title}
                    <span>{level.fake ? "Risky change" : "Safe to merge"}</span>
                  </summary>
                  <div className="Box-body">
                    <p>{level.explanation}</p>
                    {level.files.map(function reviewFile(file) {
                      return <DiffFileView key={file.path} file={file} reveal />;
                    })}
                  </div>
                </details>
              );
            })}
          </section>
        )}
      </main>
    </>
  );
}
