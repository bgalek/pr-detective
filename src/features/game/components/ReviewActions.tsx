import { type KeyboardEvent } from "react";
import { getReviewActionTargetIndex } from "../reviewNavigation.ts";
import { focusOnMount } from "../../../lib/focus.ts";
export default function ReviewActions({ onGuess }: { onGuess: (isFake: boolean) => void }) {
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    const group = button.closest("[data-review-actions]");
    if (!group) return;
    const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>("[data-review-action]"));
    const targetIndex = getReviewActionTargetIndex(
      event.key,
      buttons.indexOf(button),
      buttons.map((item) => item.getBoundingClientRect()),
    );
    if (targetIndex === null) return;
    event.preventDefault();
    buttons[targetIndex]?.focus();
  }

  function approve() {
    onGuess(false);
  }
  function requestChanges() {
    onGuess(true);
  }

  return (
    <div className="Box mt-3 actions">
      <div className="Box-header">
        <h2 className="review-heading">Would you merge this?</h2>
      </div>
      <fieldset className="Box-body d-flex gap-2" aria-label="Review decision" data-review-actions>
        <button
          className="btn btn-primary flex-1 action-button"
          data-review-action
          ref={focusOnMount}
          type="button"
          onClick={approve}
          onKeyDown={handleKeyDown}
        >
          Looks Good To Me!
        </button>
        <button
          className="btn btn-danger flex-1 action-button"
          data-review-action
          type="button"
          onClick={requestChanges}
          onKeyDown={handleKeyDown}
        >
          Request changes
        </button>
      </fieldset>
    </div>
  );
}
