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

function newGameContext(): GameContext {
  return {
    gameId: crypto.randomUUID(),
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
