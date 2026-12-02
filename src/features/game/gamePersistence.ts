import { type SnapshotFrom } from "xstate";
import {
  createGameId,
  gameMachine,
  GAME_ROUND_COUNT,
  type GameAnswer,
  type GameContext,
} from "./gameMachine.ts";
import { LEVELS, type Level } from "./data/levels.ts";

export const GAME_STORAGE_KEY = "pr-detective-game-state-v1";
const STORAGE_VERSION = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Rebuild from current cases and decisions; never trust serialized scores or case content. */
export function restoreGameSnapshot(value: unknown): SnapshotFrom<typeof gameMachine> | undefined {
  if (!isRecord(value) || value.version !== STORAGE_VERSION || !isRecord(value.snapshot)) return;
  const saved = value.snapshot;
  if (saved.status !== "active" || !isRecord(saved.context)) return;
  if (saved.value !== "guess" && saved.value !== "reveal" && saved.value !== "done") return;
  const context = saved.context;
  if (
    !Array.isArray(context.queue) ||
    context.queue.length !== GAME_ROUND_COUNT ||
    !Array.isArray(context.answers)
  )
    return;

  const levels = new Map(
    LEVELS.map(function entry(level) {
      return [level.id, level];
    }),
  );
  const queue: Level[] = [];
  for (const item of context.queue) {
    if (!isRecord(item) || typeof item.id !== "string") return;
    const level = levels.get(item.id);
    if (!level) return;
    queue.push(level);
    levels.delete(item.id);
  }

  const index = context.index;
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index > queue.length)
    return;
  if (saved.value === "done" ? index !== queue.length : index >= queue.length) return;
  const answeredCount = index + Number(saved.value === "reveal");
  if (context.answers.length !== answeredCount) return;

  let score = 0;
  const answers: GameAnswer[] = [];
  for (const [position, answer] of context.answers.entries()) {
    if (!isRecord(answer) || typeof answer.guess !== "boolean" || !isRecord(answer.level)) return;
    const level = queue[position];
    if (answer.level.id !== level.id) return;
    const correct = answer.guess === level.fake;
    score += Number(correct);
    answers.push({ level, guess: answer.guess, correct });
  }

  const restored: GameContext = {
    gameId:
      typeof context.gameId === "string" && /^[\da-f-]{36}$/i.test(context.gameId)
        ? context.gameId
        : createGameId(),
    queue,
    index,
    score,
    answers,
    guess: saved.value === "reveal" ? answers[answers.length - 1]!.guess : null,
  };
  return gameMachine.resolveState({ value: saved.value, context: restored });
}

export function loadGameSnapshot(): SnapshotFrom<typeof gameMachine> | undefined {
  try {
    const saved = window.localStorage.getItem(GAME_STORAGE_KEY);
    return saved ? restoreGameSnapshot(JSON.parse(saved)) : undefined;
  } catch {
    // Corrupt data or unavailable storage must never prevent playing.
    return undefined;
  }
}

export function saveGameSnapshot(snapshot: unknown): void {
  try {
    window.localStorage.setItem(
      GAME_STORAGE_KEY,
      JSON.stringify({ version: STORAGE_VERSION, snapshot }),
    );
  } catch {
    // The current game remains playable if storage is blocked or full.
  }
}
