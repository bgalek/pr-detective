import { useId, type ReactNode, type SyntheticEvent } from "react";
import dialogPolyfill from "dialog-polyfill";
import "dialog-polyfill/dist/dialog-polyfill.css";

function showDialog(element: HTMLDialogElement | null) {
  if (!element) return;
  if (typeof element.showModal !== "function") dialogPolyfill.registerDialog(element);
  element.showModal();
  return function closeDialog() {
    element.close();
  };
}

export default function GameDialog({
  title,
  children,
  onDismiss,
}: {
  title: string;
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const titleId = useId();

  function cancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onDismiss?.();
  }

  return (
    <dialog
      className="game-dialog"
      ref={showDialog}
      aria-labelledby={titleId}
      closedby={onDismiss ? "closerequest" : "none"}
      onCancel={cancel}
    >
      <h1 id={titleId}>{title}</h1>
      {children}
    </dialog>
  );
}
