import { type ReactNode } from "react";
import { type Level } from "../data/levels.ts";
import Avatar from "../../../components/Avatar.tsx";
import GameHeader from "../../../components/GameHeader.tsx";
import DiffFileView from "./DiffFileView.tsx";
import ReviewActions from "./ReviewActions.tsx";
import { focusOnMount, scrollToCaseStart } from "../../../lib/focus.ts";
function PullRequestIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z" />
    </svg>
  );
}

function formatExplanation(text: string): ReactNode[] {
  return text
    .split(/`([^`]+)`/g)
    .map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

export default function RoundScreen({
  level,
  index,
  count,
  score,
  guess,
  reveal,
  soundEnabled,
  onToggleSound,
  onGuess,
  onNext,
  onRestartGame,
}: {
  level: Level;
  index: number;
  count: number;
  score: number;
  guess: boolean | null;
  reveal: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onGuess: (isFake: boolean) => void;
  onNext: () => void;
  onRestartGame: () => void;
}) {
  const correct = guess === level.fake;
  const fileCount = level.files.length;

  return (
    <>
      <GameHeader
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onRestartGame={onRestartGame}
        progress={{ index, count, score, reveal }}
      />
      <main className="pr" id="main-content">
        <h1 className="f1-light mb-1" tabIndex={-1} ref={scrollToCaseStart}>
          {level.title} <span className="color-fg-muted">#{1000 + index * 7}</span>
        </h1>
        <div className="meta d-flex flex-items-center gap-2 pb-3">
          <span className="state-open">
            <PullRequestIcon /> Open
          </span>
          <span className="color-fg-muted">
            <b className="color-fg-default">{level.author}</b> wants to merge 1 commit into{" "}
            <span className="branch-name">main</span> from{" "}
            <span className="branch-name">{level.branch}</span>
          </span>
        </div>
        <div className="tabs">
          <span>Conversation</span>
          <span>
            Commits <span className="Counter">1</span>
          </span>
          <span className="selected">
            Files changed <span className="Counter">{fileCount}</span>
          </span>
        </div>
        <div className="Box mb-3">
          <div className="Box-header d-flex flex-items-center gap-2 py-2">
            <Avatar name={level.author} />
            <b>{level.author}</b>
            <span className="color-fg-muted">commented</span>
          </div>
          <div className="Box-body">{level.description}</div>
        </div>
        {level.files.map((file) => (
          <DiffFileView file={file} reveal={reveal} key={file.path} />
        ))}
        {reveal ? (
          <section
            className={`Box verdict ${correct ? "ok" : "bad"} p-3 mt-3`}
            aria-labelledby="verdict-title"
          >
            <h2 className="h3 mb-2" id="verdict-title">
              {correct ? "Good call." : "Not quite."}{" "}
              {level.fake ? "This PR introduces a security risk." : "This PR is safe to merge."}
            </h2>
            <p>{formatExplanation(level.explanation)}</p>
            {level.source && (
              <p className="muted mt-2">
                Research:{" "}
                <a href={level.source.url} target="_blank" rel="noopener noreferrer">
                  {level.source.label}
                </a>
              </p>
            )}
            <button
              className="btn btn-primary action-button"
              type="button"
              id="next-pr"
              ref={focusOnMount}
              aria-describedby="verdict-title"
              onClick={onNext}
            >
              {index + 1 >= count ? "See results" : "Next PR"}
            </button>
          </section>
        ) : (
          <ReviewActions onGuess={onGuess} />
        )}
      </main>
    </>
  );
}
