export type ReviewActionBounds = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

export function getReviewActionTargetIndex(
  key: string,
  currentIndex: number,
  bounds: readonly ReviewActionBounds[],
  shiftKey = false,
): number | null {
  if (currentIndex < 0 || currentIndex >= bounds.length || bounds.length < 2) return null;

  if (key === "Tab") {
    return (currentIndex + (shiftKey ? -1 : 1) + bounds.length) % bounds.length;
  }

  const directions: Record<string, { axis: "x" | "y"; sign: number }> = {
    ArrowLeft: { axis: "x", sign: -1 },
    ArrowRight: { axis: "x", sign: 1 },
    ArrowUp: { axis: "y", sign: -1 },
    ArrowDown: { axis: "y", sign: 1 },
  };
  const direction = directions[key];
  if (!direction) return null;

  const current = bounds[currentIndex];
  const candidates = bounds
    .map((candidate, index) => {
      if (index === currentIndex) return null;
      const gap =
        direction.axis === "x"
          ? direction.sign > 0
            ? candidate.left - current.right
            : current.left - candidate.right
          : direction.sign > 0
            ? candidate.top - current.bottom
            : current.top - candidate.bottom;
      if (gap < -1) return null;

      const perpendicularOverlap =
        direction.axis === "x"
          ? candidate.top < current.bottom && candidate.bottom > current.top
          : candidate.left < current.right && candidate.right > current.left;
      const perpendicularCenterOffset =
        direction.axis === "x"
          ? Math.abs((candidate.top + candidate.bottom - current.top - current.bottom) / 2)
          : Math.abs((candidate.left + candidate.right - current.left - current.right) / 2);

      return { index, gap, perpendicularOverlap, perpendicularCenterOffset };
    })
    .filter((candidate) => candidate !== null)
    .sort(
      (a, b) =>
        Number(b.perpendicularOverlap) - Number(a.perpendicularOverlap) ||
        a.gap - b.gap ||
        a.perpendicularCenterOffset - b.perpendicularCenterOffset,
    );

  return candidates[0]?.index ?? null;
}
