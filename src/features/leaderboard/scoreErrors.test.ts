import { describe, expect, it } from "vite-plus/test";
import { scoreSaveErrorMessage } from "./scoreErrors.ts";

describe("score submission errors", function () {
  it("does not present rejected permissions as a connection problem", function () {
    const message = scoreSaveErrorMessage({ code: "permission-denied" });
    expect(message).toContain("rejected");
    expect(message).not.toContain("connection");
  });

  it.each(["auth/network-request-failed", "unavailable", "deadline-exceeded"])(
    "offers connection guidance for %s",
    function networkFailure(code) {
      expect(scoreSaveErrorMessage({ code })).toContain("Check your connection");
    },
  );

  it("handles unavailable anonymous authentication", function () {
    expect(scoreSaveErrorMessage({ code: "auth/operation-not-allowed" })).toContain("unavailable");
  });

  it.each([null, undefined, "failure", new Error("Internal details")])(
    "provides a safe fallback for unknown failures: %s",
    function unknownFailure(error) {
      expect(scoreSaveErrorMessage(error)).toBe("Couldn’t save your score. Please try again.");
    },
  );
});
