import { createActor } from "xstate";
import { describe, expect, it } from "vite-plus/test";
import { LEVELS } from "./levels.ts";
import { gameMachine, restoreGameSnapshot } from "./gameMachine.ts";

describe("gameMachine", () => {
  it("scores guesses and resets a streak after a wrong answer", () => {
    const actor = createActor(gameMachine).start();
    actor.send({ type: "START" });

    const firstLevel = actor.getSnapshot().context.queue[0];
    actor.send({ type: "GUESS", isFake: firstLevel.fake });
    expect(actor.getSnapshot().value).toBe("reveal");
    expect(actor.getSnapshot().context.score).toBe(1);
    expect(actor.getSnapshot().context.streak).toBe(1);

    actor.send({ type: "NEXT" });
    const secondLevel = actor.getSnapshot().context.queue[1];
    actor.send({ type: "GUESS", isFake: !secondLevel.fake });
    expect(actor.getSnapshot().context.score).toBe(1);
    expect(actor.getSnapshot().context.streak).toBe(0);
    expect(actor.getSnapshot().context.best).toBe(1);

    actor.stop();
  });

  it("resets a completed review to the welcome state", () => {
    const actor = createActor(gameMachine).start();
    actor.send({ type: "START" });

    for (let index = 0; index < LEVELS.length; index++) {
      const level = actor.getSnapshot().context.queue[index];
      actor.send({ type: "GUESS", isFake: !level.fake });
      actor.send({ type: "NEXT" });
    }

    expect(actor.getSnapshot().value).toBe("done");
    expect(actor.getSnapshot().context.index).toBe(LEVELS.length);

    actor.send({ type: "RESET" });
    expect(actor.getSnapshot().value).toBe("intro");
    expect(actor.getSnapshot().context).toMatchObject({
      queue: [],
      index: 0,
      score: 0,
      streak: 0,
      best: 0,
      guess: null,
    });

    actor.stop();
  });

  it("starts a fresh review directly from the results screen", () => {
    const actor = createActor(gameMachine).start();
    actor.send({ type: "START" });

    for (let index = 0; index < LEVELS.length; index++) {
      const level = actor.getSnapshot().context.queue[index];
      actor.send({ type: "GUESS", isFake: level.fake });
      actor.send({ type: "NEXT" });
    }

    actor.send({ type: "START" });
    expect(actor.getSnapshot().value).toBe("guess");
    expect(actor.getSnapshot().context).toMatchObject({
      index: 0,
      score: 0,
      streak: 0,
      best: 0,
      guess: null,
    });
    expect(actor.getSnapshot().context.queue).toHaveLength(LEVELS.length);

    actor.stop();
  });

  it("restores a valid persisted snapshot and rejects invalid data", () => {
    const actor = createActor(gameMachine).start();
    actor.send({ type: "START" });
    actor.send({ type: "GUESS", isFake: actor.getSnapshot().context.queue[0].fake });

    const serialized = JSON.stringify(actor.getPersistedSnapshot());
    const restoredSnapshot = restoreGameSnapshot(serialized);
    expect(restoredSnapshot).toBeDefined();

    const restoredActor = createActor(gameMachine, { snapshot: restoredSnapshot }).start();
    expect(restoredActor.getSnapshot().value).toBe("reveal");
    expect(restoredActor.getSnapshot().context).toEqual(actor.getSnapshot().context);
    expect(restoreGameSnapshot("not valid JSON")).toBeUndefined();
    expect(restoreGameSnapshot(JSON.stringify({ value: "guess", context: {} }))).toBeUndefined();

    actor.stop();
    restoredActor.stop();
  });
});
