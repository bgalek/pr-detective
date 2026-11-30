import { lazy, Suspense, useEffect, useState } from "react";
import { useMachine } from "@xstate/react";
import { gameMachine } from "../features/game/gameMachine.ts";
import { playAnswerSound } from "../features/game/audio/gameFeedback.ts";
import useSoundPreference from "../features/game/audio/useSoundPreference.ts";
import RoundScreen from "../features/game/components/RoundScreen.tsx";
import InactivityGuard from "../features/game/components/InactivityGuard.tsx";
import Footer from "../components/Footer.tsx";
import { loadGameSnapshot, saveGameSnapshot } from "../features/game/gamePersistence.ts";

function loadResults() {
  return import("../features/game/components/ResultsScreen.tsx");
}
const ResultsScreen = lazy(loadResults);

export default function App() {
  const [restoredSnapshot] = useState(loadGameSnapshot);
  const [snapshot, send, actor] = useMachine(gameMachine, { snapshot: restoredSnapshot });
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { gameId, queue, index, score, guess, answers } = snapshot.context;
  const level = queue[index];

  // Persist the initial shuffle as well as transitions. This subscription synchronizes
  // browser storage; @xstate/react still owns the actor and its React subscription.
  useEffect(
    function persistGame() {
      saveGameSnapshot(actor.getPersistedSnapshot());
      const subscription = actor.subscribe(function persistTransition() {
        saveGameSnapshot(actor.getPersistedSnapshot());
      });
      return function unsubscribe() {
        subscription.unsubscribe();
      };
    },
    [actor],
  );

  function submitGuess(isFake: boolean) {
    if (!snapshot.matches("guess") || !level) return;
    // The decision must be recorded even when browser audio is unavailable.
    send({ type: "GUESS", isFake });
    playAnswerSound(soundEnabled, isFake === level.fake);
    if (index + 1 === queue.length) {
      void loadResults().catch(function ignorePrefetchError() {
        // React will retry the import when the results screen is rendered.
      });
    }
  }

  function nextRound() {
    send({ type: "NEXT" });
  }

  function startGame() {
    send({ type: "START" });
  }

  return (
    <div className="game-shell">
      <InactivityGuard key={gameId} onReset={startGame} />
      <Suspense fallback={null}>
        {snapshot.matches("done") ? (
          <ResultsScreen
            gameId={gameId}
            score={score}
            max={queue.length}
            answers={answers}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onPlayAgain={startGame}
          />
        ) : level ? (
          <RoundScreen
            key={`${gameId}:${level.id}`}
            level={level}
            index={index}
            count={queue.length}
            score={score}
            guess={guess}
            reveal={snapshot.matches("reveal")}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onGuess={submitGuess}
            onNext={nextRound}
            onRestartGame={startGame}
          />
        ) : null}
        <Footer />
      </Suspense>
    </div>
  );
}
