/** A stable callback ref: focus once when a screen or verdict mounts. */
export function focusOnMount(element: HTMLElement | null): void {
  element?.focus({ preventScroll: true });
}

export function scrollToCaseStart(element: HTMLElement | null): void {
  if (!element) return;
  if (window.scrollX !== 0 || window.scrollY !== 0) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

export function focusPageHeading(element: HTMLElement | null): void {
  scrollToCaseStart(element);
  focusOnMount(element);
}
