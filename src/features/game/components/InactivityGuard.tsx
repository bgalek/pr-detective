import { useEffect } from "react";
import { useMachine } from "@xstate/react";
import GameDialog from "../../../components/GameDialog.tsx";
import { inactivityMachine } from "../inactivityMachine.ts";

export default function InactivityGuard({ onReset }: { onReset: () => void }) {
  const [snapshot, send] = useMachine(inactivityMachine, { input: { onReset } });

  useEffect(
    function trackInteraction() {
      let lastMovement = 0;

      function recordActivity(event: Event) {
        if (event.type === "pointermove" || event.type === "touchmove" || event.type === "wheel") {
          const now = Date.now();
          if (now - lastMovement < 1000) return;
          lastMovement = now;
        }
        send({ type: "ACTIVITY" });
      }

      const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove"];
      for (const event of events) window.addEventListener(event, recordActivity, { passive: true });
      return function stopTracking() {
        for (const event of events) window.removeEventListener(event, recordActivity);
      };
    },
    [send],
  );

  function keepPlaying() {
    send({ type: "STAY" });
  }

  if (!snapshot.matches("warning")) return null;

  return (
    <GameDialog title="Are you still here?">
      <p>
        This game looks inactive. It will restart in{" "}
        <span role="timer" aria-live="off">
          {snapshot.context.secondsRemaining}
        </span>{" "}
        seconds.
      </p>
      <p className="muted">Press “I'm here” to keep your progress.</p>
      <div className="game-dialog-actions">
        <button
          className="btn btn-primary"
          type="button"
          onClick={keepPlaying}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- The modal's only action confirms presence.
          autoFocus
        >
          I'm here
        </button>
      </div>
    </GameDialog>
  );
}
