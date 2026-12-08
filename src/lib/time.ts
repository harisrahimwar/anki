// Malaysia time (UTC+8 all year, no daylight saving). The daily quiz runs
// from midnight to midnight in Malaysia, whatever time zone the phone is in.
//
// Dates are "YYYY-MM-DD" strings, the same format as the Supabase `date`
// column `quizusers.last_date_played`, so they can be compared directly.
//
// Note: these use the phone's clock. Good enough for now; to make the once-a-day
// rule tamper-proof, the date should come from the database (see TECHNICAL.md).

export const MALAYSIA_TZ = "Asia/Kuala_Lumpur";

// "2026-12-08" for a moment in time, in Malaysia. ("en-CA" formats dates as
// YYYY-MM-DD.) Never use toISOString() for this: that's the UTC date, which
// changes at 8am in Malaysia, not midnight.
export function malaysiaDate(at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: MALAYSIA_TZ }).format(at);
}

// Today's date in Malaysia
export function todayInMalaysia(): string {
  return malaysiaDate();
}

// Yesterday's date in Malaysia (24 hours earlier is always the previous
// day there, because Malaysia has no daylight saving)
export function yesterdayInMalaysia(): string {
  return malaysiaDate(new Date(Date.now() - 24 * 60 * 60 * 1000));
}

// A short label for today in Malaysia, e.g. "Tue 8 Dec"
export function todayLabelInMalaysia(): string {
  return new Date().toLocaleDateString("en-GB", {
    timeZone: MALAYSIA_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
