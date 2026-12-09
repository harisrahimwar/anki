import { getSupabaseClient } from "./supabase";
import { todayInMalaysia, yesterdayInMalaysia } from "./time";

// One player, as stored in the Supabase "quizusers" table
export type QuizUser = {
  id: number;
  msisdn: number; // numeric column, so Supabase sends it back as a number
  name: string;
  points: number;
  streak: number;
  created_at: string;
  last_date_played: string | null; // Malaysia date of the last completed quiz, "YYYY-MM-DD"; null = never
  is_Dev: boolean; // developer account: may play more than once a day (testing)
};

// Columns we read back from Supabase (kept in one place so every query matches)
export const USER_COLUMNS = "id, msisdn, name, points, streak, created_at, last_date_played, is_Dev";

// ---------- Daily rules (Malaysia time) ----------

// Has this player already completed today's quiz (today in Malaysia)?
export function hasPlayedToday(user: QuizUser): boolean {
  return user.last_date_played === todayInMalaysia();
}

// Can this player start a quiz today? Yes if they haven't played today in
// Malaysia, or if they're a developer account (is_Dev), who may replay any
// number of times for testing. Home and the quiz page both use this.
export function canPlayToday(user: QuizUser): boolean {
  return user.is_Dev || !hasPlayedToday(user);
}

// The streak as it stands right now. The saved `streak` is only still alive if
// they played today or yesterday; after a missed day it counts as 0 (it's
// restarted at 1 when they next complete a quiz).
export function currentStreak(user: QuizUser): number {
  const last = user.last_date_played;
  return last === todayInMalaysia() || last === yesterdayInMalaysia() ? user.streak : 0;
}

// Thrown by recordQuizCompletion when today's quiz was already completed
export class AlreadyPlayedError extends Error {
  constructor() {
    super("You've already completed today's quiz. Come back tomorrow!");
    this.name = "AlreadyPlayedError";
  }
}

// The "msisdn" column is numeric, so the number must be sent as a number.
// This strips spaces, "+" signs and dashes first, e.g. "+60 12-345 6789" -> 60123456789.
// (Phone numbers are well under JavaScript's safe-integer limit, so no digits are lost.)
export function toMsisdnNumber(msisdn: string): number {
  const digits = msisdn.replace(/\D/g, "");
  if (!digits) throw new Error(`"${msisdn}" is not a valid MSISDN.`);
  return Number(digits);
}

// Looks up the player with this MSISDN.
// Returns the player if they've registered before, or null if they're new.
export async function findUserByMsisdn(msisdn: string): Promise<QuizUser | null> {
  const { data, error } = await getSupabaseClient()
    .from("quizusers")
    .select(USER_COLUMNS)
    .eq("msisdn", toMsisdnNumber(msisdn)) // WHERE msisdn = <digits>
    .limit(1) // if duplicates ever exist, just take the first
    .maybeSingle() // one row -> that row, no rows -> null (instead of an error)
    .returns<QuizUser | null>();

  if (error) throw error;
  return data;
}

// Registers a new player with their MSISDN and chosen name.
// points and streak aren't sent: Supabase fills them in with their default of 0.
// Returns the saved row, so the app gets the new id and the starting values.
export async function createUser(msisdn: string, name: string): Promise<QuizUser> {
  const { data, error } = await getSupabaseClient()
    .from("quizusers")
    .insert({ msisdn: toMsisdnNumber(msisdn), name: name.trim() })
    .select(USER_COLUMNS) // ask Supabase to send back the row it just created
    .single() // exactly one row was inserted
    .returns<QuizUser>();

  if (error) throw error;
  if (!data) throw new Error("Supabase returned no saved user.");
  return data;
}

// Records a finished quiz for a player and returns their updated row.
// The quiz day runs midnight to midnight in Malaysia (lib/time.ts):
//   points           -> points + earned
//   streak           -> streak + 1 if they last played yesterday (Malaysia),
//                       otherwise 1 (first quiz, or they missed a day)
//   last_date_played -> today (Malaysia)
// Only one completion per Malaysia day is allowed: if they've already played
// today it saves nothing and throws AlreadyPlayedError.
// Developer accounts (is_Dev) skip that rule; a replay on the same day adds
// the points but leaves the streak as it is (it already counts today).
export async function recordQuizCompletion(
  userId: number,
  earned: number,
): Promise<QuizUser> {
  const client = getSupabaseClient();
  const today = todayInMalaysia();
  const yesterday = yesterdayInMalaysia();

  // 1) Read the latest values (not the app's copy, which could be out of date)
  const { data: latest, error: readError } = await client
    .from("quizusers")
    .select("points, streak, last_date_played, is_Dev")
    .eq("id", userId)
    .single();
  if (readError) throw readError;
  const isDev = latest.is_Dev;
  if (latest.last_date_played === today && !isDev) throw new AlreadyPlayedError();

  // New streak: unchanged if today already counted (only possible for devs),
  // +1 if they last played yesterday, otherwise restart at 1
  const streak =
    latest.last_date_played === today
      ? latest.streak
      : latest.last_date_played === yesterday
        ? latest.streak + 1
        : 1;

  // 2) Save everything in ONE update
  let update = client
    .from("quizusers")
    .update({ points: latest.points + earned, streak, last_date_played: today })
    .eq("id", userId); // only this player's row
  // For everyone but devs, an extra filter only matches the row if it still
  // hasn't been played today, so if two saves race (say, two tabs), only the
  // first one updates and the second gets no row back.
  if (!isDev) {
    update = update.or(`last_date_played.is.null,last_date_played.neq.${today}`);
  }
  const { data, error } = await update
    .select(USER_COLUMNS)
    .maybeSingle()
    .returns<QuizUser | null>();

  if (error) throw error;
  if (!data) throw new AlreadyPlayedError(); // the filter didn't match: already played
  return data;
}

export async function clearPoints(userId: number): Promise<QuizUser> { //Debug func to reset player points and streak
  const client = getSupabaseClient();

  const { data, error } = await client
    .from("quizusers")
    .update({ points: 0, streak: 0 })
    .eq("id", userId)
    .select(USER_COLUMNS)
    .single()
    .returns<QuizUser>();

  if (error) throw error;
  if (!data) throw new Error("Supabase returned no updated player.");
  return data;
}

// TESTING ONLY: sets (or clears, with null) the player's last played date.
//   null        -> "never played": they can play today; streak shows 0
//   yesterday   -> "played yesterday": they can play today and the streak
//                  continues (+1) when they finish
export async function setLastPlayed(userId: number, date: string | null): Promise<QuizUser> {
  const { data, error } = await getSupabaseClient()
    .from("quizusers")
    .update({ last_date_played: date })
    .eq("id", userId)
    .select(USER_COLUMNS)
    .single()
    .returns<QuizUser>();

  if (error) throw error;
  if (!data) throw new Error("Supabase returned no updated player.");
  return data;
}

// One row on the leaderboard. Only the public bits of a player are read
// (no MSISDN), because every player can see this list.
export type LeaderboardEntry = {
  id: number;
  name: string;
  points: number;
  rank: number; // 1 = top. Players with equal points share a rank (1, 1, 3...)
};

// Reads every player, highest points first, and gives each one a rank.
// Ties: players with the same points share a rank, and the next rank skips
// ahead ("competition ranking"): 50, 50, 40 -> ranks 1, 1, 3.
// Among equal points, whoever registered first is listed first (lower id).
export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const { data, error } = await getSupabaseClient()
    .from("quizusers")
    .select("id, name, points")
    .order("points", { ascending: false }) // ORDER BY points DESC
    .order("id", { ascending: true }); //      then by id, so ties stay stable

  if (error) throw error;

  const entries: LeaderboardEntry[] = [];
  (data ?? []).forEach((row, index) => {
    const above = entries[index - 1]; // the player listed just above (if any)
    // Same points as the player above -> share their rank.
    // Otherwise the rank is the position in the list (index + 1).
    const rank = above && above.points === row.points ? above.rank : index + 1;
    entries.push({ id: row.id, name: row.name, points: row.points, rank });
  });
  return entries;
}

// TESTING ONLY: deletes every row in "quizusers" (all players, points and streaks).
// Supabase refuses a delete with no filter, so we match every row with "id >= 0".
// Returns how many players were deleted.
export async function deleteAllUsers(): Promise<number> {
  const { data, error } = await getSupabaseClient()
    .from("quizusers")
    .delete()
    .gte("id", 0) // WHERE id >= 0  -> every row
    .select("id"); // send back the deleted rows' ids so we can count them

  if (error) throw error;
  return data?.length ?? 0;
}

// Where the app is in working out who the player is:
//   waiting    - still waiting for the CDSDK to give us the MSISDN
//   checking   - asking Supabase whether this MSISDN is already registered
//   registered - found (or just created) in "quizusers"
//   new        - MSISDN not in "quizusers" yet, so we must ask for a name
//   guest      - no MSISDN (e.g. a normal browser), so nothing can be saved
//   error      - the Supabase lookup or save failed
export type PlayerStatus =
  | { state: "waiting" }
  | { state: "checking" }
  | { state: "registered"; user: QuizUser }
  | { state: "new" }
  | { state: "guest" }
  | { state: "error"; message: string };
