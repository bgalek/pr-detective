import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { saveScoreOnce, type LeaderboardEntry } from "./leaderboardApi.ts";
import { leaderboardOptions, scoreMutationOptions } from "./useLeaderboard.ts";

vi.mock("./leaderboardApi.ts", function mockApi() {
  return { getLeaderboard: vi.fn(), saveScoreOnce: vi.fn() };
});

const clients: QueryClient[] = [];
function createClient() {
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
  clients.push(client);
  return client;
}

afterEach(function cleanup() {
  clients.forEach(function clear(client) {
    client.clear();
  });
  clients.length = 0;
  vi.resetAllMocks();
});

describe("leaderboard submissions", function () {
  const existing = { id: "previous-player", displayName: "Ada", score: 12 };
  const player = { gameId: "new-game", displayName: "Grace", score: 15 };
  const optimistic = { id: "pending:new-game", displayName: "Grace", score: 15 };
  const saved = { id: "new-player", displayName: "Grace", score: 15 };

  it("shows the pending score in rank order, then confirms it and refreshes standings", async function () {
    const client = createClient();
    client.setQueryData(leaderboardOptions.queryKey, [existing]);
    let confirm!: (saved: LeaderboardEntry) => void;
    vi.mocked(saveScoreOnce).mockReturnValue(
      new Promise(function pending(resolve) {
        confirm = resolve;
      }),
    );
    const mutation = new MutationObserver(client, scoreMutationOptions(client));
    const pending = mutation.mutate(player);

    await vi.waitFor(function checkOptimisticScore() {
      expect(client.getQueryData(leaderboardOptions.queryKey)).toEqual([optimistic, existing]);
    });
    expect(mutation.getCurrentResult().isPending).toBe(true);
    confirm(saved);
    await expect(pending).resolves.toEqual(saved);
    expect(mutation.getCurrentResult().isSuccess).toBe(true);
    expect(client.getQueryState(leaderboardOptions.queryKey)?.isInvalidated).toBe(true);
  });

  it("restores the previous standings when saving fails", async function () {
    const client = createClient();
    client.setQueryData(leaderboardOptions.queryKey, [existing]);
    let fail!: (error: Error) => void;
    vi.mocked(saveScoreOnce).mockReturnValue(
      new Promise(function pending(_resolve, reject) {
        fail = reject;
      }),
    );
    const mutation = new MutationObserver(client, scoreMutationOptions(client));
    const pending = expect(mutation.mutate(player)).rejects.toThrow("Disconnected");

    await vi.waitFor(function checkOptimisticScore() {
      expect(client.getQueryData(leaderboardOptions.queryKey)).toEqual([optimistic, existing]);
    });
    fail(new Error("Disconnected"));
    await pending;
    expect(client.getQueryData(leaderboardOptions.queryKey)).toEqual([existing]);
    expect(vi.mocked(saveScoreOnce)).toHaveBeenCalledTimes(1);
  });

  it("keeps separate entries with the same nickname", async function () {
    const client = createClient();
    client.setQueryData(leaderboardOptions.queryKey, [existing]);
    const sameName = { ...saved, displayName: existing.displayName };
    vi.mocked(saveScoreOnce).mockResolvedValue(sameName);
    const mutation = new MutationObserver(client, scoreMutationOptions(client));
    await mutation.mutate({ ...player, displayName: existing.displayName });
    expect(client.getQueryData(leaderboardOptions.queryKey)).toEqual([sameName, existing]);
  });
});
