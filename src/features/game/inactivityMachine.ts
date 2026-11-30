import { assign, setup } from "xstate";

export const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
export const RESET_COUNTDOWN_MS = 30 * 1000;

type InactivityContext = {
  onReset: () => void;
  warnAt: number;
  resetAt: number;
  secondsRemaining: number;
};

export const inactivityMachine = setup({
  types: {
    context: {} as InactivityContext,
    input: {} as { onReset: () => void },
    events: {} as { type: "ACTIVITY" } | { type: "STAY" },
  },
  delays: {
    idleTimeout: function idleTimeout({ context }) {
      return Math.max(0, context.warnAt - Date.now());
    },
    resetTimeout: function resetTimeout({ context }) {
      return Math.max(0, context.resetAt - Date.now());
    },
  },
  guards: {
    resetDeadlinePassed: function resetDeadlinePassed({ context }) {
      return Date.now() >= context.resetAt;
    },
  },
  actions: {
    scheduleIdle: assign(function scheduleIdle() {
      const warnAt = Date.now() + IDLE_TIMEOUT_MS;
      return {
        warnAt,
        resetAt: warnAt + RESET_COUNTDOWN_MS,
        secondsRemaining: RESET_COUNTDOWN_MS / 1000,
      };
    }),
    updateCountdown: assign(function updateCountdown({ context }) {
      return { secondsRemaining: Math.max(0, Math.ceil((context.resetAt - Date.now()) / 1000)) };
    }),
    resetGame: function resetGame({ context }) {
      context.onReset();
    },
  },
}).createMachine({
  id: "inactivity",
  initial: "active",
  context: function initialContext({ input }) {
    return {
      onReset: input.onReset,
      warnAt: 0,
      resetAt: 0,
      secondsRemaining: RESET_COUNTDOWN_MS / 1000,
    };
  },
  states: {
    active: {
      entry: "scheduleIdle",
      after: { idleTimeout: "warning" },
      on: { ACTIVITY: { target: "active", reenter: true } },
    },
    warning: {
      entry: "updateCountdown",
      initial: "ticking",
      always: { guard: "resetDeadlinePassed", target: "active", actions: "resetGame" },
      after: { resetTimeout: { target: "active", actions: "resetGame" } },
      on: { STAY: "active" },
      states: {
        ticking: {
          after: { 1000: { target: "ticking", reenter: true, actions: "updateCountdown" } },
        },
      },
    },
  },
});
