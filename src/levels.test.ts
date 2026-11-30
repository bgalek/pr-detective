import { describe, expect, it } from "vite-plus/test";
import { LEVELS } from "./levels.ts";

describe("research-inspired training cases", () => {
  it("includes a sourced package lifecycle-hook scenario", () => {
    const level = LEVELS.find((item) => item.id === "npm-postinstall");

    expect(level).toMatchObject({
      fake: true,
      source: { url: expect.stringContaining("gitguardian.com") },
    });
    expect(
      level?.files.some((file) => file.lines.some((line) => line.text.includes("postinstall"))),
    ).toBe(true);
  });

  it("includes a sourced mutable action-tag scenario", () => {
    const level = LEVELS.find((item) => item.id === "mutable-action-tag");

    expect(level).toMatchObject({
      fake: true,
      source: { url: expect.stringContaining("unit42.paloaltonetworks.com") },
    });
    expect(level?.files.some((file) => file.lines.some((line) => line.text.includes("@v35")))).toBe(
      true,
    );
  });
});
