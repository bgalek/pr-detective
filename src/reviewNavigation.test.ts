import { describe, expect, it } from "vite-plus/test";
import { getReviewActionTargetIndex, type ReviewActionBounds } from "./reviewNavigation.ts";

const horizontalButtons: ReviewActionBounds[] = [
  { left: 0, right: 100, top: 0, bottom: 40 },
  { left: 110, right: 210, top: 0, bottom: 40 },
];

const verticalButtons: ReviewActionBounds[] = [
  { left: 0, right: 210, top: 0, bottom: 40 },
  { left: 0, right: 210, top: 50, bottom: 90 },
];

describe("review action keyboard navigation", () => {
  it("moves with arrows in the buttons' visual direction", () => {
    expect(getReviewActionTargetIndex("ArrowRight", 0, horizontalButtons)).toBe(1);
    expect(getReviewActionTargetIndex("ArrowLeft", 1, horizontalButtons)).toBe(0);
    expect(getReviewActionTargetIndex("ArrowDown", 0, verticalButtons)).toBe(1);
    expect(getReviewActionTargetIndex("ArrowUp", 1, verticalButtons)).toBe(0);
  });

  it("leaves arrow keys alone when there is no action in that direction", () => {
    expect(getReviewActionTargetIndex("ArrowRight", 1, horizontalButtons)).toBeNull();
    expect(getReviewActionTargetIndex("ArrowLeft", 0, horizontalButtons)).toBeNull();
    expect(getReviewActionTargetIndex("ArrowDown", 0, horizontalButtons)).toBeNull();
  });

  it("loops Tab and Shift+Tab between the review buttons", () => {
    expect(getReviewActionTargetIndex("Tab", 0, horizontalButtons)).toBe(1);
    expect(getReviewActionTargetIndex("Tab", 1, horizontalButtons)).toBe(0);
    expect(getReviewActionTargetIndex("Tab", 0, horizontalButtons, true)).toBe(1);
    expect(getReviewActionTargetIndex("Tab", 1, horizontalButtons, true)).toBe(0);
  });

  it("ignores unrelated keys and invalid focus positions", () => {
    expect(getReviewActionTargetIndex("Enter", 0, horizontalButtons)).toBeNull();
    expect(getReviewActionTargetIndex("Tab", -1, horizontalButtons)).toBeNull();
  });
});
