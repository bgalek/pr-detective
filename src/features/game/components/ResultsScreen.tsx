import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import GameHeader from "../../../components/GameHeader.tsx";
import { focusPageHeading } from "../../../lib/focus.ts";
import Leaderboard from "../../leaderboard/components/Leaderboard.tsx";
import useLeaderboard from "../../leaderboard/useLeaderboard.ts";
import { normalizePlayerName, validatePlayerName } from "../../leaderboard/playerName.ts";
import { type GameAnswer } from "../gameMachine.ts";
import DiffFileView from "./DiffFileView.tsx";
import Celebration from "./Celebration.tsx";
import { scoreSaveErrorMessage } from "../../leaderboard/scoreErrors.ts";

function getRank(score: number, max: number): string {
  if (score === max) return "Principal Paranoid Engineer";
  if (score >= max * 0.7) return "Senior Reviewer";
  if (score >= max * 0.4) return "LGTM-er";
  return "Merge-button enthusiast";
}

type ResultsScreenProps = {
  gameId: string;
  score: number;
  max: number;
  answers: GameAnswer[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onPlayAgain: () => void;
};

export default function ResultsScreen({
  gameId,
  score,
  max,
  answers,
  soundEnabled,
  onToggleSound,
  onPlayAgain,
}: ResultsScreenProps) {
  const { standings, submission } = useLeaderboard();
  const [playerName, setPlayerName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const missed = answers.filter(function incorrect(answer) {
    return !answer.correct;
  });

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submission.isPending || submission.isSuccess) return;
    const name = normalizePlayerName(playerName);
    const error = validatePlayerName(name);
    setNameError(error);
    if (error) {
      input.current?.focus();
      return;
    }
    setPlayerName(name);
    submission.mutate({ gameId, displayName: name, score });
  }

  function changeName(event: ChangeEvent<HTMLInputElement>) {
    setPlayerName(event.currentTarget.value);
    setNameError(null);
    if (submission.isError) submission.reset();
  }

  function retryStandings() {
    void standings.refetch();
  }

  const error = nameError ?? (submission.isError ? scoreSaveErrorMessage(submission.error) : null);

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
        <div className="results-columns">
          <section className="results-name-entry">
            <h2 className="name-entry-title">
              <span className="name-entry-trophy" aria-hidden="true">
                🏆
              </span>
              Keep your place
            </h2>
            <p className="muted">Adding a public nickname is optional. No account needed.</p>
            <form
              className="player-login-form"
              onSubmit={submitName}
              aria-busy={submission.isPending}
            >
              <label htmlFor="player-login">Player name</label>
              <input
                ref={input}
                id="player-login"
                name="nickname"
                type="text"
                value={playerName}
                maxLength={24}
                required
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="send"
                onChange={changeName}
                disabled={submission.isPending || submission.isSuccess}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "player-login-error" : undefined}
              />
              <p className="player-login-error" id="player-login-error" aria-live="polite">
                {error}
              </p>
              <button
                className="btn"
                type="submit"
                disabled={submission.isPending || submission.isSuccess}
              >
                {submission.isPending
                  ? "Saving score…"
                  : submission.isSuccess
                    ? "Score saved"
                    : submission.isError
                      ? "Try saving again"
                      : "Save my score"}
              </button>
              <output className="muted">
                {submission.isPaused
                  ? "You’re offline. Your score will be submitted when you reconnect."
                  : submission.isSuccess
                    ? `Saved as ${submission.data.displayName}.`
                    : ""}
              </output>
            </form>
          </section>
          <Leaderboard
            entries={standings.data ?? []}
            max={max}
            loading={standings.isPending}
            error={standings.isError}
            status={
              standings.isError
                ? "Standings unavailable"
                : standings.isPaused
                  ? "You’re offline"
                  : submission.isPending
                    ? "Saving…"
                    : "Top 10 reviewers"
            }
            onRetry={retryStandings}
          />
        </div>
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
                    {level.source && (
                      <a href={level.source.url} target="_blank" rel="noopener noreferrer">
                        Read the research: {level.source.label}
                      </a>
                    )}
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
