import { describe, expect, it } from "vite-plus/test";
import { normalizePlayerName, validatePlayerName } from "./playerName.ts";

describe("player names", () => {
  it("trims names but preserves case and punctuation", () => {
    const name = normalizePlayerName("  Casey-42  ");

    expect(name).toBe("Casey-42");
    expect(validatePlayerName(name)).toBeNull();
  });

  it("rejects empty names, paths, and reserved document IDs", () => {
    for (const name of ["", "/", "../case", ".", "..", "__reserved__"]) {
      expect(validatePlayerName(name)).not.toBeNull();
    }
  });

  it("rejects names longer than the leaderboard limit", () => {
    expect(validatePlayerName("x".repeat(25))).not.toBeNull();
  });
});
