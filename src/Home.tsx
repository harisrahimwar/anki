import { Link, useNavigate, useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import { FlameIcon, SparkIcon } from "./icons";
import { resetPoints } from "./lib/users"; //Reset points for testing only. Remove this import in production.

// Home page: shown after the start page (and the name prompt for new players).
// Shows the player's name, Spark Points and streak from "quizusers",
// and the button that starts the daily quiz.
function Home() {
  const { player } = useOutletContext<AppOutletContext>();
  const navigate = useNavigate();

  // Registered players have a saved row; guests (no MSISDN) don't
  const user = player.state === "registered" ? player.user : null;

  return (
    <main>
      <header className="screen-header">
        <div className="home-header__title">
          <span className="home-header__eyebrow">
            {user ? "WELCOME BACK" : "WELCOME"}
          </span>
          <h1>{user ? user.name : "Guest"}</h1>
        </div>
        <Link className="header-link" to="/admin">
          Admin
        </Link>
      </header>

      <div className="sheet home">
        <h2 className="home__heading">Your progress</h2>

        {/* Stat cards: values come straight from the player's Supabase row.
            Guests show a dash, because they have nothing saved. */}
        <div className="home__stats">
          <div className="stat-card">
            <span className="stat-card__icon stat-card__icon--points">
              <SparkIcon size={20} />
            </span>
            <span className="stat-card__value">{user ? user.points : "–"}</span>
            <span className="stat-card__label">Spark Points</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon stat-card__icon--streak">
              <FlameIcon size={20} />
            </span>
            <span className="stat-card__value">{user ? user.streak : "–"}</span>
            <span className="stat-card__label">Day streak</span>
          </div>
        </div>

        {!user && (
          <p className="home__note">
            You're playing as a guest, so points and streaks aren't saved.
          </p>
        )}

        {/* Call to action: takes the player to the quiz route */}
        <div className="home__cta">
          <p className="home__cta-text">5 questions. Earn Spark Points for every one you get right.</p>
          <button className="btn btn--primary" type="button" onClick={() => navigate("/quiz")}>
            Take the Daily Quiz!
          </button>
          <button className="btn btn--primary" type="button" onClick={() => resetPoints(user?.id ?? 0)}>
            Reset Points {/* For testing only. Remove this button in production. */}
          </button>
        </div>
      </div>
    </main>
  );
}

export default Home;
