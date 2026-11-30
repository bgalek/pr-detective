import { describe, expect, it } from "vite-plus/test";
import { LEVELS } from "./levels.ts";
import rules from "../../../../firestore.rules?raw";

describe("editable JSON cases", function () {
  it("has enough uniquely identified cases for a complete game", function () {
    expect(LEVELS.length).toBeGreaterThan(0);
    expect(
      new Set(
        LEVELS.map(function id(level) {
          return level.id;
        }),
      ).size,
    ).toBe(LEVELS.length);
  });

  it("keeps the Firestore score limit in sync with the full case bank", function () {
    const limit = rules.match(/request\.resource\.data\.score <= (\d+)/);
    expect(Number(limit?.[1])).toBe(LEVELS.length);
  });

  it.each(LEVELS)("validates the complete data shape for $id", function validCase(level) {
    expect(level).toEqual(
      expect.objectContaining({
        id: expect.stringMatching(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        title: expect.stringMatching(/\S/),
        author: expect.stringMatching(/\S/),
        branch: expect.stringMatching(/\S/),
        description: expect.stringMatching(/\S/),
        explanation: expect.stringMatching(/\S/),
        fake: expect.any(Boolean),
        files: expect.any(Array),
      }),
    );
    expect(level.files.length).toBeGreaterThan(0);
    expect(
      new Set(
        level.files.map(function path(file) {
          return file.path;
        }),
      ).size,
    ).toBe(level.files.length);
    for (const file of level.files) {
      expect(file.path).toMatch(/\S/);
      expect(file.lines.length).toBeGreaterThan(0);
      for (const line of file.lines) {
        expect(["+", "-", " "]).toContain(line.kind);
        expect(typeof line.text).toBe("string");
        if (line.tell !== undefined) expect(typeof line.tell).toBe("boolean");
      }
    }
    if (level.source) {
      expect(level.source.label).toMatch(/\S/);
      expect(new URL(level.source.url).protocol).toBe("https:");
    }
  });
});

describe("research-inspired training cases", () => {
  it("keeps the webhook fixture readable and encodes it in the test", () => {
    const level = LEVELS.find(function fixture(item) {
      return item.id === "fixture-real";
    })!;
    const fixture = level.files.find(function json(file) {
      return file.path.endsWith(".json");
    })!;
    const payload = JSON.parse(
      fixture.lines
        .map(function text(line) {
          return line.text;
        })
        .join("\n"),
    );
    expect(payload).toEqual({
      id: "evt_12345",
      type: "invoice.paid",
      amount: 4200,
      livemode: false,
    });
    const test = level.files.find(function testFile(file) {
      return file.path.endsWith(".test.ts");
    })!;
    expect(
      test.lines.some(function encodes(line) {
        return line.text.includes("Buffer.from(JSON.stringify(fixture)).toString('base64')");
      }),
    ).toBe(true);
  });

  it("places the whitespace-hidden telemetry before the return", () => {
    const level = LEVELS.find(function whitespace(item) {
      return item.id === "whitespace";
    })!;
    const lines = level.files[0].lines.filter(function current(line) {
      return line.kind !== "-";
    });
    const telemetry = lines.findIndex(function logging(line) {
      return line.text.includes("Sentry.captureMessage");
    });
    const result = lines.findIndex(function returning(line) {
      return line.text.includes("return total");
    });
    expect(telemetry).toBeGreaterThan(-1);
    expect(telemetry).toBeLessThan(result);
    expect(lines[telemetry].text).toContain(" ".repeat(240));
  });

  it("preserves literal Java escapes and Cyrillic lookalikes in JSON", function () {
    const java = LEVELS.find(function unicode(level) {
      return level.id === "java-unicode";
    })!;
    expect(
      java.files[0].lines.some(function escape(line) {
        return line.text.includes("\\u000a");
      }),
    ).toBe(true);
    const lookalike = LEVELS.find(function homoglyph(level) {
      return level.id === "homoglyph";
    })!;
    expect(
      lookalike.files[0].lines.some(function identifier(line) {
        return line.text.includes("v\u0435rifyToken");
      }),
    ).toBe(true);
  });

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
