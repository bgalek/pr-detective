import {
  HotkeysProvider,
  defineAppHotkeys,
  useAppHotkeyList,
  useAppHotkeys,
  useCustomHotkeys,
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
  useHotkeyRecorder,
} from "@tanstack/react-hotkeys";
import type { CustomHotkeys, RegisteredAppHotkeyListItem } from "@tanstack/react-hotkeys";
import { createElement, Fragment, useEffect, useRef, useState } from "react";

export const appHotkeys = defineAppHotkeys({
  "game.legit": { hotkey: "L", meta: { name: "Mark the pull request as legitimate" } },
  "game.report": { hotkey: "F", meta: { name: "Report the pull request as fake" } },
  "game.next": { hotkey: "Enter", meta: { name: "Continue to the next pull request" } },
  "help.shortcuts": { hotkey: "Mod+/", meta: { name: "Show keyboard shortcuts" } },
});

declare module "@tanstack/react-hotkeys" {
  interface Register {
    appHotkeys: typeof appHotkeys;
  }
}

type GameActions = {
  choose: (isFake: boolean) => void;
  next: () => void;
};

const STORAGE_KEY = "pr-detective-hotkeys";

function readSavedHotkeys(): CustomHotkeys<typeof appHotkeys> {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as CustomHotkeys<typeof appHotkeys>) : {};
  } catch {
    return {};
  }
}

export function HotkeysLayer({ actions }: { actions: GameActions }) {
  const [customHotkeys, setCustomHotkeys] = useState(readSavedHotkeys);

  return createElement(HotkeysProvider, {
    appHotkeys,
    customHotkeys,
    onCustomHotkeysChange: (custom) => {
      setCustomHotkeys(custom);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      } catch {
        // Keep the in-memory bindings when browser storage is unavailable.
      }
    },
    children: createElement(ShortcutApp, { actions }),
  });
}

function ShortcutApp({ actions }: { actions: GameActions }) {
  const [isOpen, setIsOpen] = useState(false);
  const appHotkeys = useAppHotkeys();
  const hotkeyList = useAppHotkeyList();

  useHotkey(appHotkeys["game.legit"], () => actions.choose(false));
  useHotkey(appHotkeys["game.report"], () => actions.choose(true));
  useHotkey(appHotkeys["game.next"], actions.next);
  useHotkey(appHotkeys["help.shortcuts"], () => setIsOpen(true));
  useHotkey(["G", "G"], () => window.scrollTo({ top: 0, behavior: "smooth" }), { timeout: 600 });

  return createElement(
    Fragment,
    null,
    createElement(ShortcutLabels),
    createElement(
      "aside",
      { className: "shortcut-hints", "aria-label": "Keyboard shortcut hints" },
      hotkeyList.map((item) => createElement(ShortcutHint, { key: item.appHotkey.id, item })),
    ),
    isOpen &&
      createElement(HotkeysProvider, {
        scope: "shortcuts-dialog",
        exclusive: true,
        children: createElement(ShortcutsDialog, {
          items: hotkeyList,
          onClose: () => setIsOpen(false),
        }),
      }),
  );
}

function ShortcutLabels() {
  const appHotkeys = useAppHotkeys();
  const formatForDisplay = useFormatForDisplay();

  useEffect(() => {
    const updateLabels = () => {
      const bindings = [
        ["legit", appHotkeys["game.legit"].hotkey],
        ["report", appHotkeys["game.report"].hotkey],
        ["next", appHotkeys["game.next"].hotkey],
      ] as const;

      for (const [action, hotkey] of bindings) {
        const label = document.querySelector<HTMLElement>(`[data-hotkey-hint="${action}"]`);
        if (!label) continue;
        label.textContent = hotkey ? formatForDisplay(hotkey) : "";
        label.hidden = !hotkey;
      }
    };

    updateLabels();
    document.addEventListener("pr-detective:render", updateLabels);
    return () => document.removeEventListener("pr-detective:render", updateLabels);
  }, [appHotkeys, formatForDisplay]);

  return null;
}

function ShortcutHint({ item }: { item: RegisteredAppHotkeyListItem }) {
  const showHint = useHotkeyHint(item.appHotkey);
  const formatForDisplay = useFormatForDisplay();

  if (!showHint || !item.appHotkey.hotkey) return null;

  return createElement(
    "span",
    { className: "shortcut-hint" },
    item.appHotkey.meta?.name,
    createElement("kbd", null, formatForDisplay(item.appHotkey.hotkey)),
  );
}

function ShortcutsDialog({
  items,
  onClose,
}: {
  items: RegisteredAppHotkeyListItem[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formatForDisplay = useFormatForDisplay();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return createElement(
    "dialog",
    {
      ref: dialogRef,
      className: "shortcuts-dialog",
      "aria-labelledby": "shortcuts-title",
      onClose,
    },
    createElement(
      "div",
      { className: "shortcuts-dialog-header" },
      createElement(
        "div",
        null,
        createElement("p", { className: "eyebrow" }, "Detective toolkit"),
        createElement("h1", { id: "shortcuts-title" }, "Keyboard shortcuts"),
      ),
      createElement(
        "form",
        { method: "dialog", className: "dialog-close-form" },
        createElement(
          "button",
          {
            type: "submit",
            className: "dialog-close",
            autoFocus: true,
            "aria-label": "Close shortcuts",
          },
          "×",
        ),
      ),
    ),
    createElement(
      "p",
      { className: "shortcuts-description" },
      "Use these commands to review faster. Rebind any shortcut to a key combination that suits you.",
    ),
    createElement(
      "ul",
      { className: "shortcuts-list", role: "list" },
      items.map((item) => createElement(ShortcutRow, { key: item.appHotkey.id, item })),
      createElement(
        "li",
        { className: "shortcut-row" },
        createElement(
          "div",
          null,
          createElement("strong", null, "Scroll to top"),
          createElement("span", { className: "shortcut-status" }, "Sequence"),
        ),
        createElement("kbd", null, formatForDisplay(["G", "G"])),
      ),
    ),
    createElement(
      "p",
      { className: "shortcuts-footnote" },
      "Press Enter to save a recorded sequence, Escape to cancel, or Backspace to clear it.",
    ),
  );
}

function ShortcutRow({ item }: { item: RegisteredAppHotkeyListItem }) {
  const { setCustomHotkey, resetCustomHotkey } = useCustomHotkeys();
  const formatForDisplay = useFormatForDisplay();
  const [error, setError] = useState<string | null>(null);
  const recorder = useHotkeyRecorder({
    maxSteps: Infinity,
    detectConflicts: {
      scope: "all",
      exclude: (registration) => registration.options.appHotkeyId === item.appHotkey.id,
    },
    onReject: ({ message, reason }) =>
      setError(message ?? `That shortcut was rejected (${reason}).`),
    onRecord: (hotkey, context) => {
      const conflicts = setCustomHotkey(item.appHotkey.id, hotkey, context);
      setError(
        conflicts.length
          ? `Already used by ${conflicts.map((conflict) => conflict.meta?.name ?? conflict.id).join(", ")}.`
          : null,
      );
    },
    onClear: () => {
      setCustomHotkey(item.appHotkey.id, null);
      setError(null);
    },
  });

  const hotkey = item.appHotkey.hotkey;
  const display = hotkey ? formatForDisplay(hotkey) : "Unassigned";
  const status =
    item.status === "active" ? "Ready" : item.status === "unbound" ? "Unassigned" : "Not active";

  return createElement(
    "li",
    { className: "shortcut-row" },
    createElement(
      "div",
      null,
      createElement("strong", null, item.appHotkey.meta?.name ?? item.appHotkey.id),
      createElement("span", { className: "shortcut-status" }, status),
      error && createElement("span", { className: "shortcut-error", role: "status" }, error),
    ),
    createElement("kbd", null, recorder.isRecording ? "Press keys…" : display),
    createElement(
      "div",
      { className: "shortcut-actions" },
      createElement(
        "button",
        { type: "button", className: "btn btn-sm", onClick: recorder.startRecording },
        recorder.isRecording ? "Recording…" : "Record",
      ),
      createElement(
        "button",
        {
          type: "button",
          className: "shortcut-reset",
          onClick: () => resetCustomHotkey(item.appHotkey.id),
        },
        "Reset",
      ),
    ),
  );
}
