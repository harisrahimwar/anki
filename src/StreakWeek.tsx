import { FlameOutlineIcon } from "./icons";

// One letter per day, Monday to Sunday
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

// Week streak tracker on Home: seven circles, Monday to Sunday.
//
// For now it is a simple counter, like the streak itself: the first
// `streak` circles are filled (capped at 7). The circle right after them
// is outlined, as "the next one to earn". Later this should fill by the
// actual days the player completed the quiz.
function StreakWeek({ streak }: { streak: number }) {
  const filled = Math.min(streak, DAYS.length);

  return (
    <div className="streak-week" aria-label={`Streak: ${filled} of 7 days this week`}>
      {DAYS.map((letter, index) => {
        // Each circle is in one of three states
        const state =
          index < filled ? "done" : index === filled ? "next" : "empty";

        return (
          <div className={`streak-day streak-day--${state}`} key={index}>
            <span className="streak-day__circle">
              {state !== "empty" && <FlameOutlineIcon size={22} />}
            </span>
            <span className="streak-day__label">{letter}</span>
          </div>
        );
      })}
    </div>
  );
}

export default StreakWeek;
