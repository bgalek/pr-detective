import confetti from "@hiseb/confetti";
import { press, release, wireUp } from "button-sounds";

const REVIEW_SOUND = "hi75-soft";
const REVIEW_SOUND_OPTIONS = { volume: 0.3, pitchVariation: 0.05 };
const WRONG_ANSWER_SOUND = "popper-empty";

export function wireReviewButtonSounds(
  buttons: readonly HTMLElement[],
  enabled: boolean,
): () => void {
  if (!enabled) return () => {};

  const cleanups = buttons.map((button) => wireUp(button, REVIEW_SOUND, REVIEW_SOUND_OPTIONS));
  return () => cleanups.forEach((cleanup) => cleanup());
}

export function playKeyboardReviewSound(enabled: boolean, keyboardActivation: boolean): void {
  if (!enabled || !keyboardActivation) return;

  press(REVIEW_SOUND, { volume: REVIEW_SOUND_OPTIONS.volume });
  release(REVIEW_SOUND, { volume: REVIEW_SOUND_OPTIONS.volume });
}

export function playWrongAnswerSound(enabled: boolean): void {
  if (!enabled) return;

  press(WRONG_ANSWER_SOUND, { volume: REVIEW_SOUND_OPTIONS.volume });
  release(WRONG_ANSWER_SOUND, { volume: REVIEW_SOUND_OPTIONS.volume });
}

export function celebrate(button: HTMLElement): void {
  if (
    typeof window === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    button.ownerDocument.visibilityState === "hidden"
  ) {
    return;
  }

  const { left, top, width, height } = button.getBoundingClientRect();
  confetti({
    position: { x: left + width / 2, y: top + height / 2 },
    count: 72,
    size: 1.4,
    velocity: 340,
    fade: true,
    color: ["#2da44e", "#8250df", "#0969da", "#bf8700", "#cf222e"],
  });
}
