import { createActor } from "xstate";
import { describe, expect, it, vi } from "vite-plus/test";
import { LEVELS } from "./data/levels.ts";
import { createGameId, GAME_ROUND_COUNT, gameMachine } from "./gameMachine.ts";

describe("gameMachine", () => {
  it("creates a UUID when randomUUID is unavailable", () => {
    const cryptoWithoutRandomUUID = {
      getRandomValues: function fill(bytes: Uint8Array) {
        bytes.fill(0);
        return bytes;
      },
    } as unknown as Crypto;

    expect(createGameId(cryptoWithoutRandomUUID)).toBe("00000000-0000-4000-8000-000000000000");
  });

  it("randomly selects different sets of 10 cases", () => {
    const random = vi.spyOn(Math, "random");
    random.mockReturnValue(0);
    const first = createActor(gameMachine).start();
    random.mockReturnValue(0.999);
    const second = createActor(gameMachine).start();
    expect(first.getSnapshot().context.queue.map((level) => level.id)).not.toEqual(
      second.getSnapshot().context.queue.map((level) => level.id),
    );
    expect(first.getSnapshot().context.queue).toHaveLength(GAME_ROUND_COUNT);
    expect(second.getSnapshot().context.queue).toHaveLength(GAME_ROUND_COUNT);
    first.stop();
    second.stop();
    random.mockRestore();
  });
  it("ignores duplicate guesses and next events before a decision", () => {
    const actor = createActor(gameMachine).start();
    const first = actor.getSnapshot().context.queue[0];
    actor.send({ type: "NEXT" });
    expect(actor.getSnapshot().context.index).toBe(0);
    actor.send({ type: "GUESS", isFake: first.fake });
    actor.send({ type: "GUESS", isFake: !first.fake });
    expect(actor.getSnapshot().context.score).toBe(1);
    expect(actor.getSnapshot().context.answers).toEqual([
      { level: first, guess: first.fake, correct: true },
    ]);
    actor.stop();
  });

  it("selects 10 unique cases and keeps the complete review history through results", () => {
    const actor = createActor(gameMachine).start();
    const queue = actor.getSnapshot().context.queue;
    expect(
      new Set(
        queue.map(function id(level) {
          return level.id;
        }),
      ).size,
    ).toBe(GAME_ROUND_COUNT);
    expect(
      queue.every(function knownCase(level) {
        return LEVELS.includes(level);
      }),
    ).toBe(true);
    for (const [index, level] of queue.entries()) {
      actor.send({ type: "GUESS", isFake: index === 0 ? !level.fake : level.fake });
      actor.send({ type: "NEXT" });
    }
    expect(actor.getSnapshot().matches("done")).toBe(true);
    expect(actor.getSnapshot().context).toMatchObject({
      score: GAME_ROUND_COUNT - 1,
    });
    expect(actor.getSnapshot().context.answers).toHaveLength(GAME_ROUND_COUNT);
    actor.send({ type: "NEXT" });
    actor.send({ type: "GUESS", isFake: false });
    expect(actor.getSnapshot().context.answers).toHaveLength(GAME_ROUND_COUNT);
    actor.send({ type: "START" });
    expect(actor.getSnapshot().context.answers).toEqual([]);
    actor.stop();
  });

  it("scores correct guesses and leaves the score unchanged after a wrong answer", () => {
    const actor = createActor(gameMachine).start();
    actor.send({ type: "START" });

    const firstLevel = actor.getSnapshot().context.queue[0];
    actor.send({ type: "GUESS", isFake: firstLevel.fake });
    expect(actor.getSnapshot().value).toBe("reveal");
    expect(actor.getSnapshot().context.score).toBe(1);

    actor.send({ type: "NEXT" });
    const secondLevel = actor.getSnapshot().context.queue[1];
    actor.send({ type: "GUESS", isFake: !secondLevel.fake });
    expect(actor.getSnapshot().context.score).toBe(1);

    actor.stop();
  });

  it("starts directly in a fresh review", () => {
    const actor = createActor(gameMachine).start();
    expect(actor.getSnapshot().value).toBe("guess");
    expect(actor.getSnapshot().context).toMatchObject({
      index: 0,
      score: 0,
      guess: null,
    });
    expect(actor.getSnapshot().context.queue).toHaveLength(GAME_ROUND_COUNT);

    actor.stop();
  });

  it("starts a fresh review directly from the results screen", () => {
    const actor = createActor(gameMachine).start();
    actor.send({ type: "START" });

    for (let index = 0; index < GAME_ROUND_COUNT; index++) {
      const level = actor.getSnapshot().context.queue[index];
      actor.send({ type: "GUESS", isFake: level.fake });
      actor.send({ type: "NEXT" });
    }

    actor.send({ type: "START" });
    expect(actor.getSnapshot().value).toBe("guess");
    expect(actor.getSnapshot().context).toMatchObject({
      index: 0,
      score: 0,
      guess: null,
    });
    expect(actor.getSnapshot().context.queue).toHaveLength(GAME_ROUND_COUNT);

    actor.stop();
  });
});
