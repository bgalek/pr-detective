import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import confetti from "@hiseb/confetti";
import { press, release, wireUp } from "button-sounds";
import {
  celebrate,
  playKeyboardReviewSound,
  playWrongAnswerSound,
  wireReviewButtonSounds,
} from "./gameFeedback.ts";

vi.mock("@hiseb/confetti", () => ({ default: vi.fn() }));
vi.mock("button-sounds", () => ({
  press: vi.fn(),
  release: vi.fn(),
  wireUp: vi.fn(() => vi.fn()),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("correct-answer celebration", () => {
  it("fires a fast burst from the center of the selected button", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const button = {
      ownerDocument: { visibilityState: "visible" },
      getBoundingClientRect: () => ({ left: 10, top: 20, width: 100, height: 40 }),
    } as HTMLElement;

    celebrate(button);

    expect(confetti).toHaveBeenCalledWith({
      position: { x: 60, y: 40 },
      count: 72,
      size: 1.4,
      velocity: 340,
      fade: true,
      color: ["#2da44e", "#8250df", "#0969da", "#bf8700", "#cf222e"],
    });
  });

  it("does not animate when reduced motion is enabled", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    const button = {
      ownerDocument: { visibilityState: "visible" },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 40, height: 40 }),
    } as HTMLElement;

    celebrate(button);

    expect(confetti).not.toHaveBeenCalled();
  });
});

describe("review button sounds", () => {
  it("wires both decisions to varied, quiet button sounds", () => {
    const lgtm = {} as HTMLElement;
    const moreWork = {} as HTMLElement;

    wireReviewButtonSounds([lgtm, moreWork], true);

    expect(wireUp).toHaveBeenNthCalledWith(1, lgtm, "hi75-soft", {
      volume: 0.3,
      pitchVariation: 0.05,
    });
    expect(wireUp).toHaveBeenNthCalledWith(2, moreWork, "hi75-soft", {
      volume: 0.3,
      pitchVariation: 0.05,
    });
  });

  it("cleans up sound handlers when they are disabled or replaced", () => {
    const cleanupFirst = vi.fn();
    const cleanupSecond = vi.fn();
    vi.mocked(wireUp).mockReturnValueOnce(cleanupFirst).mockReturnValueOnce(cleanupSecond);

    wireReviewButtonSounds([{} as HTMLElement, {} as HTMLElement], true)();

    expect(cleanupFirst).toHaveBeenCalledOnce();
    expect(cleanupSecond).toHaveBeenCalledOnce();
  });

  it("does not wire sounds when muted", () => {
    wireReviewButtonSounds([{} as HTMLElement], false);

    expect(wireUp).not.toHaveBeenCalled();
  });

  it("plays a paired sound for keyboard and assistive-technology activation", () => {
    playKeyboardReviewSound(true, true);

    expect(press).toHaveBeenCalledWith("hi75-soft", { volume: 0.3 });
    expect(release).toHaveBeenCalledWith("hi75-soft", { volume: 0.3 });
  });

  it("does not play keyboard sounds when muted or for pointer activation", () => {
    playKeyboardReviewSound(false, true);
    playKeyboardReviewSound(true, false);

    expect(press).not.toHaveBeenCalled();
    expect(release).not.toHaveBeenCalled();
  });

  it("plays a distinct quiet cue for wrong answers unless muted", () => {
    playWrongAnswerSound(true);

    expect(press).toHaveBeenCalledWith("popper-empty", { volume: 0.3 });
    expect(release).toHaveBeenCalledWith("popper-empty", { volume: 0.3 });

    vi.clearAllMocks();
    playWrongAnswerSound(false);

    expect(press).not.toHaveBeenCalled();
    expect(release).not.toHaveBeenCalled();
  });
});
