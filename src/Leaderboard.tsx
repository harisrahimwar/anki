import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import { SparkIcon } from "./icons";
import { fetchLeaderboard, type LeaderboardEntry } from "./lib/users";

// What the page is doing: loading the list, showing it, or showing an error
type LeaderboardStatus =
  | { state: "loading" }
  | { state: "loaded"; entries: LeaderboardEntry[] }
  | { state: "error"; message: string };

// Leaderboard page ("/leaderboard"): a podium for the top 3 players,
// then every player's rank and Spark Points.
function Leaderboard() {
  const { player } = useOutletContext<AppOutletContext>();
  const [status, setStatus] = useState<LeaderboardStatus>({ state: "loading" });

  // The signed-in player's id, so their row can be highlighted (guests: none)
  const myId = player.state === "registered" ? player.user.id : null;

  // Load the list every time the page opens, so it's always current.
  // `isCurrent` ignores a late answer if the page was left before it arrived.
  useEffect(() => {
    let isCurrent = true;
    fetchLeaderboard()
      .then((entries) => {
        if (isCurrent) setStatus({ state: "loaded", entries });
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setStatus({
            state: "error",
            message: error instanceof Error ? error.message : "Unknown error",
          });
        }
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  return (
    <main>
      <header className="screen-header">
        <h1>Leaderboard</h1>
      </header>

      <div className="sheet leaderboard">
        {status.state === "loading" && <p role="status">Loading the leaderboard...</p>}
        {status.state === "error" && (
          <p role="alert">Could not load the leaderboard: {status.message}</p>
        )}
        {status.state === "loaded" && status.entries.length === 0 && (
          <p>No players yet. Be the first to take the quiz!</p>
        )}

        {status.state === "loaded" && status.entries.length > 0 && (
          <>
            <Podium entries={status.entries.slice(0, 3)} myId={myId} />

            <h2 className="leaderboard__heading">All players</h2>
            <ol className="leaderboard__list">
              {status.entries.map((entry) => (
                <li
                  key={entry.id}
                  className={`leaderboard-row${entry.id === myId ? " is-me" : ""}`}
                >
                  <span className="leaderboard-row__rank">{entry.rank}</span>
                  <span className="leaderboard-row__name">
                    {entry.name}
                    {entry.id === myId && <span className="leaderboard-row__you"> (You)</span>}
                  </span>
                  <span className="leaderboard-row__points">
                    <SparkIcon size={14} />
                    {entry.points}
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </main>
  );
}

// The podium: 2nd on the left, 1st in the (tallest) middle, 3rd on the right.
// `entries` is the top of the list, so it has 1–3 players.
function Podium({ entries, myId }: { entries: LeaderboardEntry[]; myId: number | null }) {
  // Display order left-to-right, as positions in `entries` (0 = top player).
  // Any position with no player (fewer than 3 players) is skipped.
  const order = [1, 0, 2]
    .map((position) => ({ position, entry: entries[position] }))
    .filter((spot) => spot.entry !== undefined);

  return (
    <div className="podium" aria-label="Top 3 players">
      {order.map(({ position, entry }) => (
        // `place` (1st/2nd/3rd) sets the step height and colour in the CSS
        <div
          key={entry.id}
          className={`podium__spot podium__spot--${position + 1}${entry.id === myId ? " is-me" : ""}`}
        >
          <span className="podium__avatar" aria-hidden="true">
            {entry.name.charAt(0).toUpperCase()}
          </span>
          <span className="podium__name">{entry.name}</span>
          <span className="podium__points">
            <SparkIcon size={12} />
            {entry.points}
          </span>
          <div className="podium__step">{entry.rank}</div>
        </div>
      ))}
    </div>
  );
}

export default Leaderboard;
