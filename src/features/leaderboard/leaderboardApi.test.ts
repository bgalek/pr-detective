import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const mocks = vi.hoisted(function apiMocks() {
  return {
    auth: { authStateReady: vi.fn(), currentUser: null as { uid: string } | null },
    signIn: vi.fn(),
    signOut: vi.fn(),
    doc: vi.fn(),
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    setDoc: vi.fn(),
    storage: new Map<string, string>(),
    documents: new Map<string, unknown>(),
  };
});
vi.mock("../../lib/firebase.ts", function firebase() {
  return { auth: mocks.auth, db: {} };
});
vi.mock("firebase/auth", function authentication() {
  return { signInAnonymously: mocks.signIn, signOut: mocks.signOut };
});
vi.mock("firebase/firestore", function firestore() {
  return {
    doc: mocks.doc,
    collection: vi.fn(),
    limit: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
    getDoc: mocks.getDoc,
    getDocs: mocks.getDocs,
    setDoc: mocks.setDoc,
    serverTimestamp: function timestamp() {
      return "server-timestamp";
    },
  };
});

beforeEach(function reset() {
  vi.resetModules();
  vi.resetAllMocks();
  mocks.storage.clear();
  mocks.documents.clear();
  mocks.auth.currentUser = null;
  mocks.auth.authStateReady.mockResolvedValue(undefined);
  let userNumber = 0;
  mocks.signIn.mockImplementation(async function signIn() {
    const user = { uid: `player-${++userNumber}` };
    mocks.auth.currentUser = user;
    return { user };
  });
  mocks.signOut.mockImplementation(async function signOut() {
    mocks.auth.currentUser = null;
  });
  mocks.doc.mockImplementation(function document(_db, _collection, uid: string) {
    return uid;
  });
  mocks.getDoc.mockImplementation(async function read(uid: string) {
    return {
      exists: function exists() {
        return mocks.documents.has(uid);
      },
      data: function data() {
        return mocks.documents.get(uid);
      },
    };
  });
  mocks.setDoc.mockImplementation(async function write(uid: string, data: unknown) {
    mocks.documents.set(uid, data);
  });
  vi.stubGlobal("window", {
    localStorage: {
      getItem: function get(key: string) {
        return mocks.storage.get(key) ?? null;
      },
      setItem: function set(key: string, value: string) {
        mocks.storage.set(key, value);
      },
    },
  });
});
afterEach(function cleanup() {
  vi.unstubAllGlobals();
});

const score = { gameId: "game-one", displayName: "Ada", score: 12 };
const saved = { id: "player-1", displayName: "Ada", score: 12 };

describe("leaderboard persistence", function () {
  it("does not authenticate or save anything when only viewing the leaderboard", async function () {
    mocks.getDocs.mockResolvedValue({ docs: [] });
    const { getLeaderboard } = await import("./leaderboardApi.ts");
    await getLeaderboard();
    expect(mocks.signIn).not.toHaveBeenCalled();
    expect(mocks.setDoc).not.toHaveBeenCalled();
  });

  it("writes under the authenticated UID using exactly the deployed schema", async function () {
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await expect(saveScoreOnce(score)).resolves.toEqual(saved);
    expect(mocks.doc).toHaveBeenCalledWith({}, "users", "player-1");
    expect(mocks.setDoc).toHaveBeenCalledWith("player-1", {
      displayName: "Ada",
      score: 12,
      best: 0,
      completedAt: "server-timestamp",
    });
  });

  it("coalesces double submissions of the same game", async function () {
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await expect(Promise.all([saveScoreOnce(score), saveScoreOnce(score)])).resolves.toEqual([
      saved,
      saved,
    ]);
    expect(mocks.signIn).toHaveBeenCalledTimes(1);
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
  });

  it("restores a submitted game after reload without adding another score", async function () {
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await saveScoreOnce(score);
    vi.resetModules();
    const reloaded = await import("./leaderboardApi.ts");
    await expect(reloaded.saveScoreOnce(score)).resolves.toEqual(saved);
    expect(mocks.signIn).toHaveBeenCalledTimes(1);
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
  });

  it("saves separate games with the same nickname as separate UID entries", async function () {
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    const results = await Promise.all([
      saveScoreOnce(score),
      saveScoreOnce({ ...score, gameId: "game-two" }),
    ]);
    expect(
      results.map(function id(entry) {
        return entry.id;
      }),
    ).toEqual(["player-1", "player-2"]);
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.documents.size).toBe(2);
  });

  it("leaves an earlier shared-device score intact when a new game is submitted", async function () {
    mocks.auth.currentUser = { uid: "previous-player" };
    mocks.documents.set("previous-player", { displayName: "Previous", score: 5 });
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await saveScoreOnce(score);
    expect(mocks.documents.get("previous-player")).toEqual({ displayName: "Previous", score: 5 });
    expect(mocks.setDoc).toHaveBeenCalledWith("player-1", expect.anything());
  });

  it("reuses the same identity when retrying a failed write", async function () {
    mocks.setDoc.mockRejectedValueOnce(
      Object.assign(new Error("Disconnected"), { code: "unavailable" }),
    );
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await expect(saveScoreOnce(score)).rejects.toThrow("Disconnected");
    await expect(saveScoreOnce(score)).resolves.toEqual(saved);
    expect(mocks.signIn).toHaveBeenCalledTimes(1);
    expect(
      mocks.setDoc.mock.calls.map(function uid(call) {
        return call[0];
      }),
    ).toEqual(["player-1", "player-1"]);
  });

  it("confirms a write whose acknowledgement was lost instead of duplicating it", async function () {
    mocks.setDoc.mockImplementationOnce(async function uncertainWrite(uid: string, data: unknown) {
      mocks.documents.set(uid, data);
      throw new Error("Connection lost after commit");
    });
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await expect(saveScoreOnce(score)).resolves.toEqual(saved);
    await expect(saveScoreOnce(score)).resolves.toEqual(saved);
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid names before authenticating or writing", async function () {
    const { saveScoreOnce } = await import("./leaderboardApi.ts");
    await expect(saveScoreOnce({ ...score, displayName: "../Ada" })).rejects.toThrow();
    expect(mocks.signIn).not.toHaveBeenCalled();
    expect(mocks.setDoc).not.toHaveBeenCalled();
  });

  it("keeps document IDs and ignores malformed leaderboard records", async function () {
    mocks.getDocs.mockResolvedValue({
      docs: [
        {
          id: "old",
          data: function old() {
            return { displayName: "Ada", score: 5, best: 2 };
          },
        },
        {
          id: "new",
          data: function current() {
            return { displayName: "Ada", score: 12, best: 0 };
          },
        },
        {
          id: "invalid",
          data: function invalid() {
            return { displayName: "Ada", score: "12" };
          },
        },
      ],
    });
    const { getLeaderboard } = await import("./leaderboardApi.ts");
    await expect(getLeaderboard()).resolves.toEqual([
      { id: "old", displayName: "Ada", score: 5 },
      { id: "new", displayName: "Ada", score: 12 },
    ]);
  });
});
