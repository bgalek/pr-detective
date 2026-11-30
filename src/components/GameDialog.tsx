import { useId, type ReactNode, type SyntheticEvent } from "react";

function showDialog(element: HTMLDialogElement | null) {
  if (!element) return;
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
