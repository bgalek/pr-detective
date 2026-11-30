import { createActor } from "xstate";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { gameMachine } from "./gameMachine.ts";
import { LEVELS } from "./data/levels.ts";
import {
  GAME_STORAGE_KEY,
  loadGameSnapshot,
  restoreGameSnapshot,
  saveGameSnapshot,
} from "./gamePersistence.ts";

afterEach(function cleanup() {
  vi.unstubAllGlobals();
});

describe("saved games", function () {
  it("preserves the original case order and appends new cases to an active run", function () {
    const originalIds = [
      "whitespace",
      "retry-real",
      "java-unicode",
      "actions-bump-real",
      "polyglot-cmd",
      "fixture-real",
      "homoglyph",
      "title-injection",
      "fabric-build-stats",
      "publish-token-metrics",
      "npm-postinstall",
      "mutable-action-tag",
      "release-provenance-real",
      "dep-bump-real",
      "typosquat",
      "toggle-comment",
    ];
    const actor = createActor(gameMachine).start();
    const context = actor.getSnapshot().context;
    const queue = originalIds.map(function originalCase(id) {
      return LEVELS.find(function matching(level) {
        return level.id === id;
      })!;
    });
    const restored = restoreGameSnapshot({
      version: 1,
      snapshot: { ...actor.getPersistedSnapshot(), context: { ...context, queue } },
    });
    expect(
      restored?.context.queue.slice(0, originalIds.length).map(function id(level) {
        return level.id;
      }),
    ).toEqual(originalIds);
    expect(restored?.context.queue).toHaveLength(LEVELS.length);
    expect(
      new Set(
        restored?.context.queue.map(function id(level) {
          return level.id;
        }),
      ).size,
    ).toBe(LEVELS.length);
    expect(restored?.context.gameId).toBe(context.gameId);
    actor.stop();
  });

  it("restores existing saves while dropping removed tracking fields", function () {
    const actor = createActor(gameMachine).start();
    const snapshot = actor.getPersistedSnapshot();
    const restored = restoreGameSnapshot({
      version: 1,
      snapshot: { ...snapshot, context: { ...actor.getSnapshot().context, streak: 4, best: 8 } },
    });
    expect(restored?.context.queue[0].id).toBe(actor.getSnapshot().context.queue[0].id);
    expect(restored?.context).not.toHaveProperty("streak");
    expect(restored?.context).not.toHaveProperty("best");
    actor.stop();
  });
  it("restores the initial shuffle without cycling the first case", function () {
    const actor = createActor(gameMachine).start();
    const snapshot = restoreGameSnapshot(
      JSON.parse(JSON.stringify({ version: 1, snapshot: actor.getPersistedSnapshot() })),
    );
    const restored = createActor(gameMachine, { snapshot }).start();
    expect(
      restored.getSnapshot().context.queue.map(function id(level) {
        return level.id;
      }),
    ).toEqual(
      actor.getSnapshot().context.queue.map(function id(level) {
        return level.id;
      }),
    );
    expect(restored.getSnapshot().matches("guess")).toBe(true);
    expect(restored.getSnapshot().context.gameId).toBe(actor.getSnapshot().context.gameId);
    actor.stop();
    restored.stop();
  });

  it("restores a revealed answer and continues with the next case", function () {
    const actor = createActor(gameMachine).start();
    const first = actor.getSnapshot().context.queue[0];
    actor.send({ type: "GUESS", isFake: first.fake });
    const snapshot = restoreGameSnapshot({ version: 1, snapshot: actor.getPersistedSnapshot() });
    const restored = createActor(gameMachine, { snapshot }).start();
    expect(restored.getSnapshot().matches("reveal")).toBe(true);
    expect(restored.getSnapshot().context).toMatchObject({
      score: 1,
      guess: first.fake,
    });
    restored.send({ type: "NEXT" });
    expect(restored.getSnapshot().matches("guess")).toBe(true);
    expect(restored.getSnapshot().context.index).toBe(1);
    actor.stop();
    restored.stop();
  });

  it("restores completed results and replay still starts fresh", function () {
    const actor = createActor(gameMachine).start();
    for (const level of actor.getSnapshot().context.queue) {
      actor.send({ type: "GUESS", isFake: level.fake });
      actor.send({ type: "NEXT" });
    }
    const snapshot = restoreGameSnapshot({ version: 1, snapshot: actor.getPersistedSnapshot() });
    const restored = createActor(gameMachine, { snapshot }).start();
    expect(restored.getSnapshot().matches("done")).toBe(true);
    expect(restored.getSnapshot().context.score).toBe(actor.getSnapshot().context.queue.length);
    const completedGameId = restored.getSnapshot().context.gameId;
    restored.send({ type: "START" });
    expect(restored.getSnapshot().context).toMatchObject({ index: 0, score: 0, answers: [] });
    expect(restored.getSnapshot().context.gameId).not.toBe(completedGameId);
    actor.stop();
    restored.stop();
  });

  it("assigns an identity to legacy saves without losing the active game", function () {
    const actor = createActor(gameMachine).start();
    const { gameId: _gameId, ...legacyContext } = actor.getSnapshot().context;
    const restored = restoreGameSnapshot({
      version: 1,
      snapshot: { ...actor.getPersistedSnapshot(), context: legacyContext },
    });
    expect(restored?.context.gameId).toMatch(/^[\da-f-]{36}$/i);
    expect(restored?.context.queue[0].id).toBe(legacyContext.queue[0].id);
    expect(restored?.context.index).toBe(0);
    actor.stop();
  });

  it("rejects corrupt, incompatible, and incomplete snapshots", function () {
    const actor = createActor(gameMachine).start();
    const snapshot = actor.getPersistedSnapshot();
    expect(restoreGameSnapshot(null)).toBeUndefined();
    expect(restoreGameSnapshot({ version: 0, snapshot })).toBeUndefined();
    expect(
      restoreGameSnapshot({ version: 1, snapshot: { ...snapshot, value: "unknown" } }),
    ).toBeUndefined();
    const context = actor.getSnapshot().context;
    expect(
      restoreGameSnapshot({
        version: 1,
        snapshot: { ...snapshot, context: { ...context, queue: [] } },
      }),
    ).toBeUndefined();
    expect(
      restoreGameSnapshot({
        version: 1,
        snapshot: { ...snapshot, context: { ...context, index: 2 } },
      }),
    ).toBeUndefined();
    actor.stop();
  });

  it("persists with the XState snapshot API and tolerates unavailable browser storage", function () {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: function read(key: string) {
          return values.get(key) ?? null;
        },
        setItem: function write(key: string, value: string) {
          values.set(key, value);
        },
      },
    });
    const actor = createActor(gameMachine).start();
    saveGameSnapshot(actor.getPersistedSnapshot());
    expect(values.has(GAME_STORAGE_KEY)).toBe(true);
    expect(loadGameSnapshot()?.context.queue[0].id).toBe(actor.getSnapshot().context.queue[0].id);
    values.set(GAME_STORAGE_KEY, "not JSON");
    expect(loadGameSnapshot()).toBeUndefined();
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("Storage blocked");
      },
    });
    expect(loadGameSnapshot()).toBeUndefined();
    expect(function saveWithBlockedStorage() {
      saveGameSnapshot(actor.getPersistedSnapshot());
    }).not.toThrow();
    actor.stop();
  });
});
