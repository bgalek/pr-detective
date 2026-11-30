import "@primer/css/dist/primitives.css";
import "@primer/css/dist/color-modes.css";
import "@primer/css/dist/base.css";
import "@primer/css/dist/buttons.css";
import "@primer/css/dist/box.css";
import "@primer/css/dist/header.css";
import "@primer/css/dist/branch-name.css";
import "@primer/css/dist/navigation.css";
import "@primer/css/dist/utilities.css";
import "./style.css";
import { init } from "@plausible-analytics/tracker";
import { createActor } from "xstate";
import { generateUsername } from "unique-username-generator";
import { LEVELS, type DiffFile, type Level } from "./levels.ts";
import { gameMachine, restoreGameSnapshot } from "./gameMachine.ts";
import { getReviewActionTargetIndex } from "./reviewNavigation.ts";
import {
  celebrate,
  playKeyboardReviewSound,
  playWrongAnswerSound,
  wireReviewButtonSounds,
} from "./gameFeedback.ts";
import { soundEnabledForPreference } from "./soundPreferences.ts";

init({ domain: "pr.ananasy.it" });

const app = document.querySelector<HTMLDivElement>("#app")!;
const PLAYER_NAME_KEY = "pr-detective-player-name";
const GAME_STATE_KEY = "pr-detective-game-state-v1";
const SOUND_ENABLED_KEY = "pr-detective-sound-enabled";

function loadSoundPreference(): boolean {
  try {
    return soundEnabledForPreference(window.localStorage.getItem(SOUND_ENABLED_KEY));
  } catch {
    return true;
  }
}

let soundEnabled = loadSoundPreference();
let cleanupReviewButtonSounds = () => {};

function soundToggle(): string {
  return `<button class="sound-toggle" type="button" data-action="toggle-sound" data-sound-toggle aria-label="Sound effects" aria-pressed="${soundEnabled}" title="${soundEnabled ? "Mute" : "Enable"} sound effects">${soundIcon()}</button>`;
}

function soundIcon(): string {
  return soundEnabled
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 9a5 5 0 0 1 0 6m2.5-8.5a8.5 8.5 0 0 1 0 11"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="m17 9 5 6m0-6-5 6"/></svg>';
}

function updateSoundToggle(): void {
  app.querySelectorAll<HTMLButtonElement>("[data-sound-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", String(soundEnabled));
    button.title = `${soundEnabled ? "Mute" : "Enable"} sound effects`;
    button.innerHTML = soundIcon();
  });
}

function updateReviewButtonSounds(): void {
  cleanupReviewButtonSounds();
  cleanupReviewButtonSounds = wireReviewButtonSounds(
    Array.from(app.querySelectorAll<HTMLButtonElement>("[data-review-action]")),
    soundEnabled,
  );
}

function loadPlayerName(): string {
  try {
    const saved = window.localStorage.getItem(PLAYER_NAME_KEY)?.trim();
    if (saved) return saved.slice(0, 24);
  } catch {
    // Generate an in-memory name when browser storage is unavailable.
  }

  const generated = generateUsername("-", 3, 24);
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, generated);
  } catch {
    // Keep the generated name for this session when browser storage is unavailable.
  }
  return generated;
}

function savePlayerName(name: string): void {
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Keep the selected name in memory when browser storage is unavailable.
  }
}

function saveIntroPlayerName(): boolean {
  const input = document.querySelector<HTMLInputElement>("#player-login");
  if (!input) return true;

  const name = input.value.trim().slice(0, 24);
  if (!name) {
    input.setCustomValidity("Enter a player login.");
    input.setAttribute("aria-invalid", "true");
    const error = document.querySelector<HTMLElement>("#player-login-error");
    if (error) {
      error.textContent = "Enter a player login.";
      error.hidden = false;
    }
    input.reportValidity();
    return false;
  }

  input.setCustomValidity("");
  input.removeAttribute("aria-invalid");
  const error = document.querySelector<HTMLElement>("#player-login-error");
  if (error) error.hidden = true;
  playerName = name;
  savePlayerName(playerName);
  return true;
}

let playerName = loadPlayerName();

function loadGameSnapshot() {
  try {
    return restoreGameSnapshot(window.localStorage.getItem(GAME_STATE_KEY));
  } catch {
    return undefined;
  }
}

const gameActor = createActor(gameMachine, { snapshot: loadGameSnapshot() }).start();
let gameSnapshot = gameActor.getSnapshot();

gameActor.subscribe((snapshot) => {
  gameSnapshot = snapshot;
  try {
    window.localStorage.setItem(GAME_STATE_KEY, JSON.stringify(gameActor.getPersistedSnapshot()));
  } catch {
    // Keep the game playable when browser storage is unavailable.
  }
  render();
});

const ICON_FILE =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z"/></svg>';
const ICON_PR =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"/></svg>';

function avatar(name: string): string {
  let hue = 0;
  for (const ch of name) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
  return `<span class="avatar-fake" style="background:hsl(${hue} 55% 45%)" aria-hidden="true">${escapeHtml(name[0].toUpperCase())}</span>`;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** On reveal, expose invisible tricks: non-ASCII chars and long whitespace runs. */
function renderCode(text: string, reveal: boolean): string {
  const safe = escapeHtml(text);
  if (!reveal) return safe;
  return safe
    .replace(/ {20,}/g, (m) => `<span class="ws" title="${m.length} spaces">${m}</span>`)
    .replace(
      /[^\x00-\x7F]/g,
      (c) => `<mark title="U+${c.codePointAt(0)!.toString(16)}">${c}</mark>`,
    );
}

function renderFile(file: DiffFile, reveal: boolean): string {
  let oldNo = 1;
  let newNo = 1;
  const rows = file.lines
    .map((line) => {
      const o = line.kind === "+" ? "" : String(oldNo++);
      const n = line.kind === "-" ? "" : String(newNo++);
      const cls = [
        line.kind === "+" ? "add" : line.kind === "-" ? "del" : "ctx",
        reveal && line.tell ? "tell" : "",
      ].join(" ");
      return `<tr class="${cls}"><td class="num">${o}</td><td class="num">${n}</td><td class="sign">${line.kind}</td><td class="code">${renderCode(line.text, reveal)}</td></tr>`;
    })
    .join("");
  const adds = file.lines.filter((l) => l.kind === "+").length;
  const dels = file.lines.filter((l) => l.kind === "-").length;
  return `<section class="Box file mb-3">
    <div class="Box-header d-flex flex-items-center gap-2 py-2">
      <span class="color-fg-muted">${ICON_FILE}</span>
      <span class="path flex-auto">${escapeHtml(file.path)}</span>
      <span class="diffstat"><b class="color-fg-success">+${adds}</b> <b class="color-fg-danger">−${dels}</b></span>
    </div>
    <div class="scroll"><table>${rows}</table></div>
  </section>`;
}

function renderHud(preview = false, progress = "", showSoundToggle = true): string {
  return `<header class="Header">
    <div class="Header-inner">
      ${showSoundToggle ? soundToggle() : ""}
      ${progress}
      ${preview ? "" : `<div class="Header-item player-name">${avatar(playerName)}<b>${escapeHtml(playerName)}</b></div>`}
    </div>
  </header>`;
}

function renderFooter(): string {
  return `<footer class="site-footer"><span>made with</span><span class="footer-heart" aria-hidden="true">♥</span><span>by</span><a href="https://ananasy.it">ananasy.it</a></footer>`;
}

function renderIntro(): string {
  return `${renderRound(LEVELS[0], true)}
    <dialog id="intro-dialog" class="intro-dialog" aria-labelledby="intro-title">
      <div class="intro-dialog-header">${soundToggle()}</div>
      <div class="intro-layout">
        <div class="intro-art" aria-hidden="true">
          <div class="intro-file-label"><span>INCOMING PULL REQUEST</span><span class="intro-file-status">NEEDS REVIEW</span></div>
          <div class="intro-diff-preview" aria-hidden="true">
            <div class="intro-diff-lines"><span><i>+</i> verify_signature(key)</span><span><i>+</i> trust_the_payload()</span><span><i> </i> return success</span></div>
            <span class="intro-lens"><svg viewBox="0 0 96 96" fill="none"><circle cx="40" cy="40" r="25" stroke="currentColor" stroke-width="8"/><path d="m58 58 22 22" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path d="m31 41 6 6 13-15" stroke="#b8f36b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          </div>
          <p class="intro-art-caption">A clean diff can hide a dirty trick.</p>
        </div>
        <section class="intro-content">
          <p class="intro-kicker">Your next code review</p>
          <h1 id="intro-title">Would you merge this?</h1>
          <p class="intro-copy">Read the changes. Catch the quiet little lies. Decide whether to merge or report.</p>
          <p class="intro-round-count"><b>${LEVELS.length} pull requests</b><span>Hidden payloads, comment tricks, and suspicious CI changes.</span></p>
          <form id="start-form" class="player-login-form">
            <label for="player-login">Your player login</label>
            <p class="muted" id="player-login-hint">Saved on this device for future leaderboard support.</p>
            <input id="player-login" name="player-login" value="${escapeHtml(playerName)}" maxlength="24" autocomplete="nickname" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" aria-describedby="player-login-hint player-login-error" required autofocus />
            <p class="player-login-error" id="player-login-error" hidden></p>
            <button class="btn btn-primary btn-large" type="submit">Open the case</button>
          </form>
        </section>
      </div>
    </dialog>
    <button class="intro-reopen" type="button" data-action="show-intro">Open the case briefing</button>`;
}

function renderRound(level: Level, preview = false): string {
  const { index, queue, guess, score, streak } = gameSnapshot.context;
  const reveal = gameSnapshot.value === "reveal";
  const correct = guess === level.fake;
  const progress = preview
    ? ""
    : `<div class="Header-item header-round-progress">
        <div class="round-progress-meta" aria-live="polite" aria-atomic="true">
          <span>Case <b>${index + 1}</b> of ${queue.length}</span>
          <span>${score} right · ${streak} streak</span>
        </div>
        <progress class="round-progress-track" aria-label="Review progress" value="${index + 1}" max="${queue.length}">Case ${index + 1} of ${queue.length}</progress>
      </div>`;
  const verdict = reveal
    ? `<div class="Box verdict ${correct ? "ok" : "bad"} p-3 mt-3">
        <h2 class="h3 mb-2">${correct ? "Correct" : "Incorrect"} - this PR was ${level.fake ? "FAKE" : "legitimate"}</h2>
        <p>${escapeHtml(level.explanation).replace(/`([^`]+)`/g, "<code>$1</code>")}</p>
        ${level.source ? `<p class="muted mt-2">Research: <a href="${escapeHtml(level.source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(level.source.label)}</a></p>` : ""}
        <button class="btn btn-primary action-button" data-action="next" autofocus><span>${index + 1 >= queue.length ? "See results" : "Next PR"}</span></button>
      </div>`
    : preview
      ? ""
      : `<div class="Box mt-3 actions">
        <div class="Box-header"><b>Finish your review</b></div>
        <div class="Box-body d-flex gap-2" role="group" aria-label="Review decision" data-review-actions>
          <button class="btn btn-primary flex-1 action-button" data-action="legit" data-review-action>LGTM</button>
          <button class="btn btn-danger flex-1 action-button" data-action="fake" data-review-action>NEED MORE WORK</button>
        </div>
      </div>`;
  const fileCount = level.files.length;
  return `${renderHud(preview, progress, !preview)}<main class="pr ${preview ? "pr-preview" : ""}">
    <h1 class="f1-light mb-1">${escapeHtml(level.title)} <span class="color-fg-muted">#${1000 + (preview ? 0 : index * 7)}</span></h1>
    <div class="meta d-flex flex-items-center gap-2 pb-3">
      <span class="state-open">${ICON_PR} Open</span>
      <span class="color-fg-muted"><b class="color-fg-default">${escapeHtml(level.author)}</b> wants to merge 1 commit into <span class="branch-name">main</span> from <span class="branch-name">${escapeHtml(level.branch)}</span></span>
    </div>
    <nav class="tabs"><span>Conversation</span><span>Commits <span class="Counter">1</span></span><span class="selected">Files changed <span class="Counter">${fileCount}</span></span></nav>
    <div class="Box mb-3">
      <div class="Box-header d-flex flex-items-center gap-2 py-2">${avatar(level.author)}<b>${escapeHtml(level.author)}</b><span class="color-fg-muted">commented</span></div>
      <div class="Box-body">${escapeHtml(level.description)}</div>
    </div>
    ${level.files.map((f) => renderFile(f, reveal)).join("")}
    ${verdict}
  </main>`;
}

function renderDone(): string {
  const { queue, score, best } = gameSnapshot.context;
  const max = queue.length;
  const rank =
    score === max
      ? "Principal Paranoid Engineer"
      : score >= max * 0.7
        ? "Senior Reviewer"
        : score >= max * 0.4
          ? "LGTM-er"
          : "Merge-button enthusiast";
  const message =
    score === max
      ? "Perfect review. You spotted every trick in the diff."
      : score >= max * 0.7
        ? "Sharp eyes. You caught most of the sneaky stuff."
        : "Every miss is a clue learned. Ready for another round?";
  return `${renderHud(true)}<main class="Box card center p-5 results-card" aria-labelledby="results-title">
      <p class="results-kicker">Review complete</p>
      <h1 class="results-score" id="results-title">${score}<span>/${max}</span></h1>
      <h2>${rank}</h2>
      <p class="results-message">${message}</p>
      <p class="muted">Best streak: ${best}</p>
      <div class="results-actions">
        <button class="btn btn-primary btn-large" data-action="start">Play again</button>
        <button class="btn btn-large" data-action="reset">Back to welcome</button>
      </div>
    </main>`;
}

function render(): void {
  if (gameSnapshot.value === "intro") {
    app.innerHTML = renderIntro();
    app.querySelector<HTMLDialogElement>("#intro-dialog")?.showModal();
  } else if (gameSnapshot.value === "done") app.innerHTML = renderDone();
  else {
    const level = gameSnapshot.context.queue[gameSnapshot.context.index];
    app.innerHTML = level ? renderRound(level) : renderIntro();
  }
  app.insertAdjacentHTML("beforeend", renderFooter());
  updateReviewButtonSounds();
  if (gameSnapshot.value === "reveal") {
    app.querySelector<HTMLButtonElement>('[data-action="next"]')?.focus();
  } else if (gameSnapshot.value === "guess") {
    app.querySelector<HTMLButtonElement>("[data-review-action]")?.focus();
  }
}

function startGame(): void {
  gameActor.send({ type: "START" });
}

function resetGame(): void {
  gameActor.send({ type: "RESET" });
}

function submitGuess(isFake: boolean): void {
  gameActor.send({ type: "GUESS", isFake });
  document.querySelector(".verdict")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function submitReviewAction(
  button: HTMLElement,
  isFake: boolean,
  keyboardActivation: boolean,
): void {
  playKeyboardReviewSound(soundEnabled, keyboardActivation);
  const level = gameSnapshot.context.queue[gameSnapshot.context.index];
  if (gameSnapshot.value === "guess" && level) {
    if (isFake === level.fake) celebrate(button);
    else playWrongAnswerSound(soundEnabled);
  }
  submitGuess(isFake);
}

function nextRound(): void {
  gameActor.send({ type: "NEXT" });
  window.scrollTo(0, 0);
}

app.addEventListener("click", (event) => {
  const actionButton = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
  const action = actionButton?.dataset.action;
  if (action === "start") startGame();
  else if (action === "reset") resetGame();
  else if (action === "show-intro") {
    app.querySelector<HTMLDialogElement>("#intro-dialog")?.showModal();
  } else if (action === "toggle-sound") {
    soundEnabled = !soundEnabled;
    try {
      window.localStorage.setItem(SOUND_ENABLED_KEY, String(soundEnabled));
    } catch {
      // Keep the preference for this session when browser storage is unavailable.
    }
    updateSoundToggle();
    updateReviewButtonSounds();
  } else if (action === "legit" && actionButton)
    submitReviewAction(actionButton, false, event.detail === 0);
  else if (action === "fake" && actionButton)
    submitReviewAction(actionButton, true, event.detail === 0);
  else if (action === "next") nextRound();
});

app.addEventListener("keydown", (event) => {
  const button = event.target;
  if (!(button instanceof HTMLButtonElement) || !button.matches("[data-review-action]")) return;

  const group = button.closest<HTMLElement>("[data-review-actions]");
  if (!group) return;

  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>("[data-review-action]"));
  const currentIndex = buttons.indexOf(button);
  const targetIndex = getReviewActionTargetIndex(
    event.key,
    currentIndex,
    buttons.map((item) => item.getBoundingClientRect()),
    event.shiftKey,
  );
  if (targetIndex === null) return;

  event.preventDefault();
  buttons[targetIndex]?.focus();
});

app.addEventListener("submit", (event) => {
  const form = event.target as HTMLFormElement;
  if (form.id !== "start-form") return;
  event.preventDefault();
  if (saveIntroPlayerName()) startGame();
});

app.addEventListener("input", (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id !== "player-login") return;
  input.setCustomValidity("");
  input.removeAttribute("aria-invalid");
  const error = document.querySelector<HTMLElement>("#player-login-error");
  if (error) error.hidden = true;
});

render();
