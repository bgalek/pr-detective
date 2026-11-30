import { describe, expect, it } from "vite-plus/test";
import { soundEnabledForPreference } from "./soundPreferences.ts";

describe("sound preference defaults", () => {
  it("enables sound unless the player has explicitly muted it", () => {
    expect(soundEnabledForPreference(null)).toBe(true);
    expect(soundEnabledForPreference("true")).toBe(true);
    expect(soundEnabledForPreference("false")).toBe(false);
  });
});
