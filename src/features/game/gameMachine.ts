import { assign, setup } from "xstate";
import { LEVELS, type Level } from "./data/levels.ts";

export const GAME_ROUND_COUNT = 10;

export type GameContext = {
  gameId: string;
  queue: Level[];
  index: number;
  score: number;
  guess: boolean | null;
  answers: GameAnswer[];
};

export type GameAnswer = { level: Level; guess: boolean; correct: boolean };

type GameEvent = { type: "START" } | { type: "GUESS"; isFake: boolean } | { type: "NEXT" };

export function createGameId(cryptoApi: Pick<Crypto, "getRandomValues" | "randomUUID"> = crypto) {
  if (typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();

  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function newGameContext(): GameContext {
  return {
    gameId: createGameId(),
    queue: shuffle(LEVELS).slice(0, GAME_ROUND_COUNT),
    index: 0,
    score: 0,
    guess: null,
    answers: [],
  };
}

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
    startGame: assign(newGameContext),
    submitGuess: assign(({ context, event }) => {
      if (event.type !== "GUESS") return {};
      const level = context.queue[context.index];
      if (!level) return {};

      const isCorrect = event.isFake === level.fake;
      return {
        guess: event.isFake,
        score: context.score + Number(isCorrect),
        answers: [...context.answers, { level, guess: event.isFake, correct: isCorrect }],
      };
    }),
    nextRound: assign(({ context }) => ({ index: context.index + 1, guess: null })),
  },
}).createMachine({
  id: "game",
  initial: "guess",
  context: newGameContext,
  on: {
    START: { target: ".guess", actions: "startGame" },
  },
  states: {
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
