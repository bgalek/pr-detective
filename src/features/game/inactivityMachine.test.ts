import { createActor } from "xstate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { IDLE_TIMEOUT_MS, RESET_COUNTDOWN_MS, inactivityMachine } from "./inactivityMachine.ts";

const actors = new Set<{ stop: () => void }>();

function startGuard() {
  const onReset = vi.fn();
  const actor = createActor(inactivityMachine, { input: { onReset } }).start();
  actors.add(actor);
  return { actor, onReset };
}

beforeEach(function fakeTime() {
  vi.useFakeTimers();
});

afterEach(function cleanup() {
  for (const actor of actors) actor.stop();
  actors.clear();
  vi.useRealTimers();
});

describe("shared-device inactivity", function () {
  it("warns after five idle minutes and resets once after thirty more seconds", function () {
    const { actor, onReset } = startGuard();
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1);
    expect(actor.getSnapshot().matches("active")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(actor.getSnapshot().matches("warning")).toBe(true);
    expect(actor.getSnapshot().context.secondsRemaining).toBe(30);
    vi.advanceTimersByTime(RESET_COUNTDOWN_MS - 1000);
    expect(actor.getSnapshot().context.secondsRemaining).toBe(1);
    expect(onReset).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(actor.getSnapshot().matches("active")).toBe(true);
  });

  it("starts a new five-minute idle period after interaction", function () {
    const { actor, onReset } = startGuard();
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1000);
    actor.send({ type: "ACTIVITY" });
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 1);
    expect(actor.getSnapshot().matches("active")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(actor.getSnapshot().matches("warning")).toBe(true);
    expect(onReset).not.toHaveBeenCalled();
  });

  it("requires the presence button once the warning is visible", function () {
    const { actor, onReset } = startGuard();
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS);
    actor.send({ type: "ACTIVITY" });
    vi.advanceTimersByTime(RESET_COUNTDOWN_MS);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("keeps progress and cancels the pending reset when the player stays", function () {
    const { actor, onReset } = startGuard();
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS + RESET_COUNTDOWN_MS - 1000);
    actor.send({ type: "STAY" });
    vi.advanceTimersByTime(RESET_COUNTDOWN_MS);
    expect(actor.getSnapshot().matches("active")).toBe(true);
    expect(onReset).not.toHaveBeenCalled();
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS - RESET_COUNTDOWN_MS);
    expect(actor.getSnapshot().matches("warning")).toBe(true);
  });

  it("uses elapsed wall time when a suspended tab resumes", function () {
    const { actor, onReset } = startGuard();
    vi.setSystemTime(Date.now() + 60 * 60 * 1000);
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(actor.getSnapshot().matches("active")).toBe(true);
  });

  it("cancels timers when the game session is replaced", function () {
    const { actor, onReset } = startGuard();
    vi.advanceTimersByTime(IDLE_TIMEOUT_MS);
    actor.stop();
    vi.advanceTimersByTime(RESET_COUNTDOWN_MS);
    expect(onReset).not.toHaveBeenCalled();
  });
});
