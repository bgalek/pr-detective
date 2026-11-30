import { useState, type MouseEvent } from "react";
import SoundToggle from "./SoundToggle.tsx";
import GameDialog from "./GameDialog.tsx";

type GameHeaderProps = {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRestartGame: () => void;
  restartOnHome?: boolean;
  progress?: { index: number; count: number; score: number; reveal: boolean };
};

export default function GameHeader({
  soundEnabled,
  onToggleSound,
  onRestartGame,
  restartOnHome = false,
  progress,
}: GameHeaderProps) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const canRestart = !progress || progress.index > 0;

  function requestRestart() {
    setConfirmRestart(true);
  }

  function cancelRestart() {
    setConfirmRestart(false);
  }

  function restartGame() {
    setConfirmRestart(false);
    onRestartGame();
  }

  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    if (!restartOnHome || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onRestartGame();
  }

  return (
    <header className="Header">
      <div className="Header-inner">
        <a
          className="game-brand"
          href="/"
          onClick={goHome}
          aria-label={restartOnHome ? "PR Detective — play again" : "PR Detective home"}
        >
          <img src="/pr-detective-icon.svg" width="32" height="32" alt="" />
          PR Detective
        </a>
        {progress && (
          <div className="header-round-progress">
            <div className="round-progress-meta">
              <span>
                Case <b>{progress.index + 1}</b> of {progress.count}
              </span>
              <span>{progress.score} right</span>
            </div>
            <progress
              className="round-progress-track"
              aria-label="Cases reviewed"
              value={progress.index + Number(progress.reveal)}
              max={progress.count}
            />
          </div>
        )}
        <div className="header-actions">
          {canRestart && (
            <button
              className="header-control"
              type="button"
              onClick={requestRestart}
              aria-label="Restart game"
              title="Restart game"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6" />
              </svg>
            </button>
          )}
          <SoundToggle enabled={soundEnabled} onToggle={onToggleSound} />
        </div>
      </div>
      {confirmRestart && (
        <GameDialog title="Restart this game?" onDismiss={cancelRestart}>
          <p>Your current progress will be cleared.</p>
          <div className="game-dialog-actions">
            <button
              className="btn"
              type="button"
              onClick={cancelRestart}
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- Focus the safe action inside the modal.
              autoFocus
            >
              Keep playing
            </button>
            <button className="btn btn-danger" type="button" onClick={restartGame}>
              Restart game
            </button>
          </div>
        </GameDialog>
      )}
    </header>
  );
}
