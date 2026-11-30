import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { getLeaderboard, saveScoreOnce, type ScoreSubmission } from "./leaderboardApi.ts";

export const leaderboardOptions = queryOptions({
  queryKey: ["leaderboard"],
  queryFn: getLeaderboard,
  staleTime: 30_000,
  retry: 1,
});

export function scoreMutationOptions(client: QueryClient) {
  return mutationOptions({
    mutationFn: saveScoreOnce,
    retry: false,
    onMutate: async function showPendingScore(entry: ScoreSubmission) {
      await client.cancelQueries({ queryKey: leaderboardOptions.queryKey });
      const previous = client.getQueryData(leaderboardOptions.queryKey);
      client.setQueryData(leaderboardOptions.queryKey, function insertScore(entries = []) {
        return [
          ...entries.filter(function otherGame(item) {
            return item.id !== `pending:${entry.gameId}`;
          }),
          { id: `pending:${entry.gameId}`, displayName: entry.displayName, score: entry.score },
        ]
          .sort(function byScore(a, b) {
            return b.score - a.score;
          })
          .slice(0, 10);
      });
      return { previous };
    },
    onError: function restoreStandings(_error, _entry, context) {
      client.setQueryData(leaderboardOptions.queryKey, context?.previous ?? []);
    },
    onSuccess: function confirmScore(saved, entry) {
      client.setQueryData(leaderboardOptions.queryKey, function replacePending(entries = []) {
        return entries
          .filter(function otherGame(item) {
            return item.id !== `pending:${entry.gameId}` && item.id !== saved.id;
          })
          .concat(saved)
          .sort(function byScore(a, b) {
            return b.score - a.score;
          })
          .slice(0, 10);
      });
    },
    onSettled: function refreshStandings() {
      void client.invalidateQueries({ queryKey: leaderboardOptions.queryKey });
    },
  });
}

export default function useLeaderboard() {
  const client = useQueryClient();
  const standings = useQuery(leaderboardOptions);
  const submission = useMutation(scoreMutationOptions(client));
  return { standings, submission };
}
