import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import BottomNav from "./BottomNav";
import Start from "./Start";
import Username from "./Username";
import { captureMsisdn, type MsisdnStatus } from "./lib/cdsdk";
import {
  QUESTION_COLUMNS,
  type NewQuizQuestion,
  type QuizQuestionRow,
} from "./lib/questions";
import { getSupabaseClient } from "./lib/supabase";
import {
  createUser,
  deleteAllUsers,
  findUserByMsisdn,
  recordQuizCompletion,
  clearPoints,
  clearDayCompleted,
  type PlayerStatus,
  type QuizUser,
} from "./lib/users";

export type AppOutletContext = {
  msisdn: MsisdnStatus;
  player: PlayerStatus;
  questions: QuizQuestionRow[];
  isLoading: boolean;
  loadError: string | null;
  onAdd: (question: NewQuizQuestion) => Promise<void>;
  onResetUsers: () => Promise<number>; // testing only: empties "quizusers"
  onResetPoints: () => Promise<QuizUser | null>; // testing only: resets points and streak to 0
  onResetDayCompleted: () => Promise<QuizUser | null>; // testing only: resets day_completed to false
  // Saves a finished quiz for the signed-in player (adds the points and +1 streak).
  // Returns their updated row, or null for a guest (no MSISDN, nowhere to save).
  onCompleteQuiz: (earned: number) => Promise<QuizUser | null>;
};

function App() {
  const [questions, setQuestions] = useState<QuizQuestionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [msisdn, setMsisdn] = useState<MsisdnStatus>({ state: "loading" });
  const [player, setPlayer] = useState<PlayerStatus>({ state: "waiting" });
  // Which page is open; used to hide the footer during the quiz
  const { pathname } = useLocation();

  // Asks Supabase whether this MSISDN is already a player, and records the answer.
  // `isCurrent` lets the caller ignore the answer if the screen has gone away.
  async function lookUpPlayer(number: string, isCurrent: () => boolean = () => true) {
    setPlayer({ state: "checking" });
    try {
      const user = await findUserByMsisdn(number);
      if (!isCurrent()) return;
      // Found -> returning player. Not found -> new player who must pick a name.
      setPlayer(user ? { state: "registered", user } : { state: "new" });
    } catch (error) {
      if (!isCurrent()) return;
      setPlayer({
        state: "error",
        message: error instanceof Error ? error.message : "Unable to load your profile.",
      });
    }
  }

  // When the app opens: 1) get the MSISDN from the CDSDK,
  // 2) if we got one, check Supabase for an existing player with that number.
  useEffect(() => {
    let isMounted = true;
    const isCurrent = () => isMounted;

    void captureMsisdn().then((status) => {
      if (!isMounted) return;
      setMsisdn(status);

      if (status.state === "captured") {
        void lookUpPlayer(status.msisdn, isCurrent);
      } else {
        // No MSISDN means we can't identify or save the player: play as a guest
        setPlayer({ state: "guest" });
      }
    });

    return () => {
      isMounted = false; // stops a late reply updating an unmounted App
    };
  }, []);

  // Called by the username screen. Creates the player's row in "quizusers"
  // (Supabase sets points and streak to 0), then marks them as registered.
  // If it fails, the error goes back to the username screen to show.
  async function registerPlayer(name: string) {
    if (msisdn.state !== "captured") {
      throw new Error("We couldn't read your number, so your name can't be saved.");
    }
    const user = await createUser(msisdn.msisdn, name);
    setPlayer({ state: "registered", user });
  }

  useEffect(() => {
    let isMounted = true;

    async function loadQuestions() {
      try {
        const { data, error } = await getSupabaseClient()
          .from("quizquestions")
          .select(QUESTION_COLUMNS)
          .order("created_at", { ascending: true })
          .returns<QuizQuestionRow[]>();

        if (error) throw error;
        if (!data) throw new Error("Supabase returned no question data.");

        if (isMounted) {
          setQuestions(data);
          setLoadError(null);
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error instanceof Error ? error.message : "Unable to load questions.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadQuestions();

    return () => {
      isMounted = false;
    };
  }, []);

  async function addQuestion(question: NewQuizQuestion) {
    const { data, error } = await getSupabaseClient()
      .from("quizquestions")
      .insert(question)
      .select(QUESTION_COLUMNS)
      .single()
      .returns<QuizQuestionRow>();

    if (error) throw error;
    if (!data) throw new Error("Supabase returned no saved question.");

    setQuestions((current) => [...current, data]);
  }

  // Called by the quiz when a round is finished. Adds the points and +1 streak
  // in Supabase, then keeps the updated row so every screen (Home, the quiz's
  // points pill) shows the new values.
  async function completeQuiz(earned: number) {
    if (player.state !== "registered") return null; // guests can't save progress
    const updated = await recordQuizCompletion(player.user.id, earned);
    setPlayer({ state: "registered", user: updated });
    return updated;
  }

  // TESTING ONLY (Admin page): deletes every player in "quizusers", then
  // checks the current number again. Our own row is gone too, so this turns
  // us back into a "new" player who will be asked for a name next time.
  async function resetUsers() {
    const deleted = await deleteAllUsers();
    if (msisdn.state === "captured") {
      await lookUpPlayer(msisdn.msisdn);
    }
    return deleted;
  }
  
  async function resetPoints() {
    if (player.state !== "registered") 
      return null; // guests can't save progress
    const reset = await clearPoints(player.user.id);
    if (msisdn.state === "captured") {
      await lookUpPlayer(msisdn.msisdn);
    }
    return reset;
  }

  async function resetDayCompleted() {
    if (player.state !== "registered") 
      return null; // guests can't save progress
    const reset = await clearDayCompleted(player.user.id);
    if (msisdn.state === "captured") {
      await lookUpPlayer(msisdn.msisdn);
    }
    return reset;
  }

  // 1) Everyone sees the start page first
  if (!hasStarted) {
    return (
      <Start msisdn={msisdn} player={player} onStart={() => setHasStarted(true)} />
    );
  }

  // 2) After pressing start, we may still be waiting on the CDSDK or Supabase
  if (player.state === "waiting" || player.state === "checking") {
    return (
      <main>
        <header className="screen-header">
          <h1>Welcome!</h1>
        </header>
        <div className="sheet">
          <p role="status">Loading your profile...</p>
        </div>
      </main>
    );
  }

  // 3) A first-time player picks a name, which creates their Supabase row
  if (player.state === "new") {
    return <Username onSubmit={registerPlayer} />;
  }

  // 4) The lookup failed (e.g. no connection): let them retry it
  if (player.state === "error") {
    return (
      <main>
        <header className="screen-header">
          <h1>Welcome!</h1>
        </header>
        <div className="sheet">
          <p role="alert">Could not load your profile: {player.message}</p>
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => {
              if (msisdn.state === "captured") void lookUpPlayer(msisdn.msisdn);
            }}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  // 5) Registered players (and guests without an MSISDN) go on to the pages:
  //    Home ("/"), Quiz ("/quiz") and Admin ("/admin")
  const context: AppOutletContext = {
    msisdn,
    player,
    questions,
    isLoading,
    loadError,
    onAdd: addQuestion,
    onResetUsers: resetUsers,
    onResetPoints: resetPoints,
    onResetDayCompleted: resetDayCompleted,
    onCompleteQuiz: completeQuiz,
  };

  // The page, plus the footer tab bar (Home / Leaderboard / Admin).
  // The footer is hidden during the quiz so it can't be left by accident.
  const showNav = pathname !== "/quiz";
  return (
    <div className="app-shell">
      <Outlet context={context} />
      {showNav && <BottomNav />}
    </div>
  );
}

// Chevron icons from the design prototype (i-chevron-left / i-chevron-right)
export function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      className="icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === "left" ? "M15 18L9 12L15 6" : "M9 18L15 12L9 6"} />
    </svg>
  );
}

export default App;
