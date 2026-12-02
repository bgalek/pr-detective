import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { subscribeToMotion } from "./Celebration.tsx";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reduced-motion subscription", () => {
  it("uses MediaQueryList listeners supported by older Safari", () => {
    const media = {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    };
    vi.stubGlobal("window", { matchMedia: vi.fn(() => media) });
    const onChange = vi.fn();

    const unsubscribe = subscribeToMotion(onChange);
    unsubscribe();

    expect(media.addListener).toHaveBeenCalledWith(onChange);
    expect(media.removeListener).toHaveBeenCalledWith(onChange);
  });
});
