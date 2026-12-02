let feedbackAudioContext: AudioContext | undefined;

function getFeedbackAudioContext(): AudioContext {
  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) throw new Error("Audio is unavailable");

  const context = (feedbackAudioContext ??= new AudioContextConstructor());
  if (context.state === "suspended") void context.resume().catch(() => {});
  return context;
}

export function playWrongAnswerSound(enabled: boolean): void {
  if (!enabled) return;

  const context = getFeedbackAudioContext();

  [392, 329.63].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.13;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
    gain.gain.setValueAtTime(0.13, start + 0.09);
    gain.gain.linearRampToValueAtTime(0, start + 0.22);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.23);
  });
}

export function playSuccessSound(enabled: boolean): void {
  if (!enabled) return;

  const context = getFeedbackAudioContext();
  [523.25, 659.25, 783.99].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.1;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
    gain.gain.setValueAtTime(0.13, start + 0.09);
    gain.gain.linearRampToValueAtTime(0, start + 0.22);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.23);
  });
}

export function playAnswerSound(enabled: boolean, isCorrect: boolean): void {
  try {
    if (isCorrect) playSuccessSound(enabled);
    else playWrongAnswerSound(enabled);
  } catch {
    // Audio is optional: blocked or unsupported audio must never interrupt a review.
  }
}
