import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { playAnswerSound, playSuccessSound, playWrongAnswerSound } from "./gameFeedback.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const oscillator = {
  connect: vi.fn(),
  frequency: { setValueAtTime: vi.fn() },
  type: "sine",
  start: vi.fn(),
  stop: vi.fn(),
};
const gain = {
  connect: vi.fn(),
  gain: {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  },
};
const audioContext = {
  currentTime: 0,
  destination: {},
  state: "running",
  createOscillator: vi.fn(() => oscillator),
  createGain: vi.fn(() => gain),
};

function stubAudioContext(): typeof audioContext {
  vi.stubGlobal("window", {
    AudioContext: vi.fn(function () {
      return audioContext;
    }),
  });
  return audioContext;
}

describe("answer sounds", () => {
  it("does not throw when the browser cannot create audio", async () => {
    vi.resetModules();
    vi.stubGlobal("window", {
      AudioContext: function unavailableAudio() {
        throw new Error("Audio unavailable");
      },
    });
    const { playAnswerSound: playWithoutAudio } = await import("./gameFeedback.ts");
    expect(function answerWithoutAudio() {
      playWithoutAudio(true, true);
    }).not.toThrow();
  });
  it("uses the Safari-prefixed audio context when needed", async () => {
    vi.resetModules();
    const WebkitAudioContext = vi.fn(function () {
      return audioContext;
    });
    vi.stubGlobal("window", { webkitAudioContext: WebkitAudioContext });
    const { playAnswerSound: playWithWebkitAudio } = await import("./gameFeedback.ts");

    playWithWebkitAudio(true, true);

    expect(WebkitAudioContext).toHaveBeenCalledOnce();
  });
  it("plays one matching cue for each answer result", () => {
    const context = stubAudioContext();

    playAnswerSound(true, true);

    expect(context.createOscillator).toHaveBeenCalledTimes(3);
    vi.clearAllMocks();

    playAnswerSound(true, false);

    expect(context.createOscillator).toHaveBeenCalledTimes(2);
  });

  it("plays an ascending chime for correct answers unless muted", () => {
    const context = stubAudioContext();

    playSuccessSound(true);

    expect(context.createOscillator).toHaveBeenCalledTimes(3);
    expect(oscillator.type).toBe("triangle");
    expect(oscillator.frequency.setValueAtTime).toHaveBeenNthCalledWith(1, 523.25, 0);
    expect(oscillator.frequency.setValueAtTime).toHaveBeenNthCalledWith(2, 659.25, 0.1);
    expect(oscillator.frequency.setValueAtTime).toHaveBeenNthCalledWith(3, 783.99, 0.2);

    vi.clearAllMocks();
    playSuccessSound(false);

    expect(context.createOscillator).not.toHaveBeenCalled();
  });

  it("plays a descending warning cue for wrong answers unless muted", () => {
    stubAudioContext();
    oscillator.type = "sine";

    playWrongAnswerSound(true);

    expect(audioContext.createOscillator).toHaveBeenCalledTimes(2);
    expect(oscillator.type).toBe("triangle");
    expect(oscillator.frequency.setValueAtTime).toHaveBeenNthCalledWith(1, 392, 0);
    expect(oscillator.frequency.setValueAtTime).toHaveBeenNthCalledWith(2, 329.63, 0.13);
    expect(oscillator.start).toHaveBeenNthCalledWith(1, 0);
    expect(oscillator.start).toHaveBeenNthCalledWith(2, 0.13);

    vi.clearAllMocks();
    playWrongAnswerSound(false);

    expect(audioContext.createOscillator).not.toHaveBeenCalled();
  });
});
