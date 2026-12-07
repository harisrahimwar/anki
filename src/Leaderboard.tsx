import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import { Avatar, EmptyCard, PageHeader, Skeleton, TabBar } from "./components";
import PixelCharacter, { type CharacterName } from "./PixelCharacter";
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

  const entries = status.state === "loaded" ? status.entries : [];
  const me = entries.find((entry) => entry.id === myId);

  return (
    <div className="screen">
      <div className="screen__scroll">
        <PageHeader title="Leaderboard" />

        <div className="page-body page-body--g16 page-body--tabbed">
          {/* Loading: the kit's skeleton in the shape of the podium and rows */}
          {status.state === "loading" && (
            <div aria-busy="true" style={{ display: "contents" }}>
              <p className="t-sm-r c-secondary" role="status">Loading the leaderboard...</p>
              <Skeleton height={258} />
              <Skeleton height={68} />
              <Skeleton height={68} />
            </div>
          )}
          {status.state === "error" && (
            <EmptyCard icon="wifi-off" warn title="Couldn't load the leaderboard" text={status.message} />
          )}
          {status.state === "loaded" && entries.length === 0 && (
            <EmptyCard icon="trophy" title="No players yet" text="Be the first to take the quiz!" />
          )}

          {entries.length > 0 && (
            <>
              <Podium entries={entries.slice(0, 3)} />
              {/* Every player, top 3 included (DQ/LeaderRow) */}
              <ol className="leader-list">
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <LeaderRow entry={entry} isYou={entry.id === myId} />
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>

      {/* The kit pins your own row above the tab bar, so it's always visible */}
      {me && (
        <div className="screen__pinned">
          <LeaderRow entry={me} isYou />
        </div>
      )}
      <TabBar active="leaderboard" />
    </div>
  );
}

// DQ/LeaderRow: rank, avatar, name and points. Your own row is highlighted.
function LeaderRow({ entry, isYou }: { entry: LeaderboardEntry; isYou: boolean }) {
  return (
    <div className={`leader-row${isYou ? " leader-row--you" : ""}`}>
      <span className="leader-row__rank t-base-b">{entry.rank}</span>
      <Avatar name={entry.name} />
      <span className="leader-row__text">
        <span className="t-base-b">{entry.name}</span>
        {isYou && <span className="t-xs-r c-secondary">You</span>}
      </span>
      <span className="leader-row__points t-base-b">{entry.points} pts</span>
    </div>
  );
}

// Which pixel character stands on each podium place. It goes by place,
// not by player: whoever is 1st is Santa.
const PODIUM_CHARACTERS: Record<1 | 2 | 3, CharacterName> = {
  1: "santa",
  2: "frost",
  3: "elf",
};

// DQ/Podium: 2nd on the left, 1st (tallest) in the middle, 3rd on
// the right. `entries` is the top of the list, so it has 1–3 players; an
// empty place keeps its space so the podium doesn't shift.
// As in the kit, each block shows its place (1, 2, 3); with tied points the
// rank in the list below can differ (e.g. two players ranked 2).
function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="podium" aria-label="Top 3 players">
      {([2, 1, 3] as const).map((place) => {
        const entry = entries[place - 1];
        if (!entry) {
          return <div key={place} className={`podium-place podium-place--${place}`} style={{ visibility: "hidden" }} />;
        }
        return (
          <div key={place} className={`podium-place podium-place--${place}`}>
            {/* Pixel art character for this place (Santa wears his own crown,
                so the kit's crown icon isn't shown) */}
            <span className="podium-place__sprite">
              <PixelCharacter character={PODIUM_CHARACTERS[place]} />
            </span>
            <span className="podium-place__name t-sm-b">{entry.name}</span>
            <span className="t-xs-b c-secondary">{entry.points} pts</span>
            <span className="podium-place__block">
              <span className="t-h3">{place}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default Leaderboard;
