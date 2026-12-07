import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import {
  Button3D,
  Dialog,
  MultiplierChip,
  PageHeader,
  SectionTitle,
  StatPill,
  TabBar,
} from "./components";
import StreakWeek from "./StreakWeek";

// Today's date for the hero card, e.g. "Mon 7 Dec"
function todayLabel() {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// Home page: shown after the start page (and the name prompt for new players).
// Shows the player's name, Spark Points and streak from "quizusers",
// this week's streak strip, and the card that starts the daily quiz.
// Layout follows the kit's Home screen (Q-01).
function Home() {
  const { player } = useOutletContext<AppOutletContext>();
  const navigate = useNavigate();

  // Registered players have a saved row; guests (no MSISDN) don't
  const user = player.state === "registered" ? player.user : null;

  // Whether the "already played today" dialog is open
  const [showDoneMessage, setShowDoneMessage] = useState(false);

  // Hero card button: start the quiz, unless today's quiz is already done.
  // A click handler can't display JSX it returns, so instead it flips
  // state, and the dialog below renders because of that state.
  function startQuiz() {
    if (user?.day_completed) {
      setShowDoneMessage(true);
      return;
    }
    navigate("/quiz");
  }

  return (
    <div className="screen">
      <div className="screen__scroll">
        <PageHeader
          title={user ? `Hi, ${user.name}` : "Hi, Guest"}
          sub="Welcome to the Daily Quiz"
        />

        <div className="page-body page-body--tabbed">
          {/* Stat pills: values come straight from the player's Supabase row.
              Guests show a dash, because they have nothing saved. */}
          <div className="stat-row">
            <StatPill type="streak" value={user ? user.streak : "–"} label="day streak" />
            <StatPill type="points" value={user ? user.points : "–"} label="Spark Points" />
          </div>

          {!user && (
            <p className="guest-note t-sm-r">
              You're playing as a guest, so points and streaks aren't saved.
            </p>
          )}

          {/* DQ/QuizHeroCard (Ready): the call to action for today's quiz */}
          <section className="hero-card">
            <div className="hero-card__top">
              <span className="hero-card__overline t-xs-b">Today · {todayLabel()}</span>
              {user && user.streak > 0 && (
                <MultiplierChip type="streak">{user.streak}-day streak</MultiplierChip>
              )}
            </div>
            <h2 className="hero-card__title t-h4">Daily Quiz</h2>
            <p className="hero-card__sub t-sm-r">
              {"5 questions · general trivia\nEarn Spark Points for every one you get right"}
            </p>
            <Button3D variant="yellow" onClick={startQuiz}>
              Take the Daily Quiz!
            </Button3D>
          </section>

          {/* Monday–Sunday streak strip; guests have no streak, so it shows 0 */}
          <SectionTitle title="This week" />
          <StreakWeek streak={user ? user.streak : 0} />
        </div>
      </div>

      <TabBar active="home" />

      {/* Dialog: only rendered while showDoneMessage is true.
          "Got it" or a tap on the dark scrim closes it. */}
      {showDoneMessage && (
        <Dialog
          icon="clock"
          tone="info"
          title="You've played today!"
          body="You've already completed today's quiz. Come back tomorrow for a new set of questions."
          onClose={() => setShowDoneMessage(false)}
        >
          <Button3D variant="primary" onClick={() => setShowDoneMessage(false)}>
            Got it
          </Button3D>
        </Dialog>
      )}
    </div>
  );
}

export default Home;
