import { useState, useSyncExternalStore } from "react";
import Confetti from "react-confetti";

export function subscribeToMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (typeof media.addEventListener === "function") media.addEventListener("change", onChange);
  else media.addListener(onChange);
  return function unsubscribe() {
    if (typeof media.removeEventListener === "function")
      media.removeEventListener("change", onChange);
    else media.removeListener(onChange);
  };
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function Celebration() {
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion);
  const [finished, setFinished] = useState(false);
  function finish() {
    setFinished(true);
  }
  if (reducedMotion || finished) return null;
  return (
    <Confetti
      aria-hidden="true"
      width={window.innerWidth}
      height={window.innerHeight}
      numberOfPieces={100}
      recycle={false}
      tweenDuration={1800}
      gravity={0.16}
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        pointerEvents: "none",
        zIndex: 1000,
      }}
      onConfettiComplete={finish}
    />
  );
}
