import { Icon } from "./icons";

// One letter per day, Monday to Sunday
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

// The kit's DQ/StreakDay states: done (yellow, flame), today (yellow ring,
// flame) and future (grey). "missed" exists in the kit but isn't used yet.
type DayState = "done" | "today" | "future";

// Week streak strip on Home (the kit's WeekStrip): seven days, Monday to Sunday.
//
// For now it is a simple counter, like the streak itself: the first
// `streak` days are "done" (capped at 7), and the day right after them is
// "today" (the next one to earn). Later this should follow the actual days
// the player completed the quiz.
function StreakWeek({ streak }: { streak: number }) {
  const filled = Math.min(streak, DAYS.length);

  return (
    <div className="week-strip" aria-label={`Streak: ${filled} of 7 days this week`}>
      {DAYS.map((letter, index) => {
        const state: DayState =
          index < filled ? "done" : index === filled ? "today" : "future";
        return (
          <span className={`streak-day streak-day--${state}`} key={index}>
            <span className="streak-day__circle">
              {state !== "future" && <Icon name="flame" size={18} />}
            </span>
            <span className="streak-day__label t-xs-b">{letter}</span>
          </span>
        );
      })}
    </div>
  );
}

export default StreakWeek;
