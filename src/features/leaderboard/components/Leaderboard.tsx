import { type LeaderboardEntry } from "../leaderboardApi.ts";
export default function Leaderboard({
  entries,
  max,
  loading,
  status,
  error = false,
  onRetry,
}: {
  entries: LeaderboardEntry[];
  max: number;
  loading: boolean;
  status: string;
  error?: boolean;
  onRetry: () => void;
}) {
  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <div className="leaderboard-panel">
        <div className="leaderboard-heading">
          <span className="leaderboard-trophy" aria-hidden="true">
            🏆
          </span>
          <h2 id="leaderboard-title" tabIndex={-1}>
            Leaderboard
          </h2>
          <p className="leaderboard-status" aria-live="polite">
            {status}
          </p>
        </div>
        <section
          className="leaderboard-shell leaderboard-table-scroll"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allows keyboard scrolling on narrow screens.
          tabIndex={0}
          aria-labelledby="leaderboard-title"
          aria-busy={loading}
        >
          <table>
            <caption className="visually-hidden">Top player scores</caption>
            <thead>
              <tr>
                <th scope="col">Place</th>
                <th scope="col">Player</th>
                <th scope="col">Score</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map(function skeletonRow(row) {
                  return (
                    <tr className="leaderboard-skeleton" aria-hidden="true" key={row}>
                      <th scope="row" aria-hidden="true">
                        <span className="leaderboard-skeleton-rank" />
                      </th>
                      <td aria-hidden="true">
                        <span
                          className={`leaderboard-skeleton-name leaderboard-skeleton-name--${row}`}
                        />
                      </td>
                      <td aria-hidden="true">
                        <span className="leaderboard-skeleton-score" />
                      </td>
                    </tr>
                  );
                })
              ) : entries.length ? (
                entries.map((entry, index) => (
                  <tr
                    className={`leaderboard-row leaderboard-row--${Math.min(index + 1, 4)}`}
                    key={entry.id}
                  >
                    <th scope="row">
                      <span className="leaderboard-place">{index + 1}</span>
                    </th>
                    <td>{entry.displayName}</td>
                    <td aria-label={`${entry.score} of ${max}`}>
                      <span className="leaderboard-score">
                        <strong>{entry.score}</strong>
                        <span>/{max}</span>
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="leaderboard-empty" colSpan={3}>
                    {error ? "Check your connection and try again." : "No scores yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
      {error ? (
        <button className="btn leaderboard-retry" type="button" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </section>
  );
}
