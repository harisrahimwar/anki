import { getSupabaseClient } from "./supabase";

// One player, as stored in the Supabase "quizusers" table
export type QuizUser = {
  id: number;
  msisdn: number; // numeric column, so Supabase sends it back as a number
  name: string;
  points: number;
  streak: number;
  created_at: string;
  day_completed: boolean; 
};

// Columns we read back from Supabase (kept in one place so every query matches)
export const USER_COLUMNS = "id, msisdn, name, points, streak, created_at, day_completed";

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

// Records a finished quiz for a player and returns their updated row:
//   points -> points + earned   (Spark Points for this round)
//   streak -> streak + 1        (simple counter: +1 for every completed quiz)
// Both change in ONE update, so points and streak can't get out of step.
// It reads the current values from Supabase first (not the copy the app already
// has), so progress saved in another session or tab isn't overwritten.
// Note: two saves at the exact same moment could still clash; a Supabase function
// that does "points = points + earned, streak = streak + 1" in one step would fix that.
export async function recordQuizCompletion(
  userId: number,
  earned: number,
): Promise<QuizUser> {
  const client = getSupabaseClient();

  // 1) Read the latest points and streak
  const { data: latest, error: readError } = await client
    .from("quizusers")
    .select("points, streak")
    .eq("id", userId)
    .single();
  if (readError) throw readError;

  // 2) Save both new values and get the whole updated row back
  const { data, error } = await client
    .from("quizusers")
    .update({
      points: latest.points + earned,
      streak: latest.streak + 1,
      day_completed: true, 
    })
    .eq("id", userId) // only this player's row
    .select(USER_COLUMNS)
    .single()
    .returns<QuizUser>();

  if (error) throw error;
  if (!data) throw new Error("Supabase returned no updated player.");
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

export async function clearDayCompleted(userId: number): Promise<QuizUser> { //Debug func to reset player day_completed status to false
  const client = getSupabaseClient();

  const { data, error } = await client
    .from("quizusers")
    .update({ day_completed: false })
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
