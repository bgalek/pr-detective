import { assign, setup, type SnapshotFrom } from "xstate";
import { LEVELS, type Level } from "./levels.ts";

export type GameContext = {
  queue: Level[];
  index: number;
  score: number;
  streak: number;
  best: number;
  guess: boolean | null;
};

type GameEvent =
  | { type: "START" }
  | { type: "RESET" }
  | { type: "GUESS"; isFake: boolean }
  | { type: "NEXT" };

const levelById = new Map(LEVELS.map((level) => [level.id, level]));

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const gameMachine = setup({
  types: {
    context: {} as GameContext,
    events: {} as GameEvent,
  },
  guards: {
    isLastRound: ({ context }) => context.index + 1 >= context.queue.length,
  },
  actions: {
    resetGame: assign(() => ({
      queue: [],
      index: 0,
      score: 0,
      streak: 0,
      best: 0,
      guess: null,
    })),
    startGame: assign(() => ({
      queue: shuffle(LEVELS),
      index: 0,
      score: 0,
      streak: 0,
      best: 0,
      guess: null,
    })),
    submitGuess: assign(({ context, event }) => {
      if (event.type !== "GUESS") return {};
      const level = context.queue[context.index];
      if (!level) return {};

      const isCorrect = event.isFake === level.fake;
      const streak = isCorrect ? context.streak + 1 : 0;
      return {
        guess: event.isFake,
        score: context.score + Number(isCorrect),
        streak,
        best: Math.max(context.best, streak),
      };
    }),
    nextRound: assign(({ context }) => ({ index: context.index + 1, guess: null })),
  },
}).createMachine({
  id: "game",
  initial: "intro",
  context: {
    queue: [],
    index: 0,
    score: 0,
    streak: 0,
    best: 0,
    guess: null,
  },
  on: {
    START: { target: ".guess", actions: "startGame" },
    RESET: { target: ".intro", actions: "resetGame" },
  },
  states: {
    intro: {},
    guess: {
      on: { GUESS: { target: "reveal", actions: "submitGuess" } },
    },
    reveal: {
      on: {
        NEXT: [
          { guard: "isLastRound", target: "done", actions: "nextRound" },
          { target: "guess", actions: "nextRound" },
        ],
      },
    },
    done: {},
  },
});

export function restoreGameSnapshot(
  serialized: string | null,
): SnapshotFrom<typeof gameMachine> | undefined {
  if (!serialized) return undefined;

  try {
    const snapshot: unknown = JSON.parse(serialized);
    if (!isValidGameSnapshot(snapshot)) return undefined;

    return {
      ...snapshot,
      context: {
        ...snapshot.context,
        queue: snapshot.context.queue.map((level) => levelById.get(level.id)!),
      },
    } as SnapshotFrom<typeof gameMachine>;
  } catch {
    return undefined;
  }
}

function isValidGameSnapshot(value: unknown): value is SnapshotFrom<typeof gameMachine> {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Record<string, unknown>;
  const context = snapshot.context as Partial<GameContext> | null;
  const phase = snapshot.value;
  if (!context || typeof context !== "object") return false;
  if (phase !== "intro" && phase !== "guess" && phase !== "reveal" && phase !== "done") {
    return false;
  }

  const { queue, index, score, streak, best, guess } = context;
  if (
    !Array.isArray(queue) ||
    !Number.isInteger(index) ||
    !Number.isInteger(score) ||
    !Number.isInteger(streak) ||
    !Number.isInteger(best) ||
    typeof index !== "number" ||
    typeof score !== "number" ||
    typeof streak !== "number" ||
    typeof best !== "number" ||
    !queue.every((level) => level && typeof level === "object" && levelById.has(level.id)) ||
    new Set(queue.map((level) => level.id)).size !== queue.length ||
    score < 0 ||
    score > queue.length ||
    streak < 0 ||
    streak > score ||
    best < streak ||
    best > score ||
    (guess !== null && typeof guess !== "boolean")
  ) {
    return false;
  }

  if (phase === "intro") {
    return (
      queue.length === 0 &&
      index === 0 &&
      score === 0 &&
      streak === 0 &&
      best === 0 &&
      guess === null
    );
  }
  if (queue.length !== LEVELS.length) return false;
  if (phase === "guess") return index < queue.length && guess === null;
  if (phase === "reveal") return index < queue.length && typeof guess === "boolean";
  return index === queue.length && guess === null;
}
