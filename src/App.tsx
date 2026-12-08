import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router";
import { EmptyCard, PageHeader, Skeleton } from "./components";
import Start from "./Start";
import Username from "./Username";
import { captureMsisdn, type MsisdnStatus } from "./lib/cdsdk";
import {
  QUESTION_COLUMNS,
  type NewQuizQuestion,
  type QuizQuestionRow,
} from "./lib/questions";
import { findVoucher, type OwnedVoucher } from "./lib/rewards";
import { getSupabaseClient } from "./lib/supabase";
import { yesterdayInMalaysia } from "./lib/time";
import {
  createUser,
  deleteAllUsers,
  findUserByMsisdn,
  recordQuizCompletion,
  clearPoints,
  currentStreak,
  setLastPlayed,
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
  // Testing only: sets the player's last played date to "never" (can play
  // today, streak 0) or "yesterday" (can play today, streak carries on)
  onSetLastPlayed: (when: "never" | "yesterday") => Promise<QuizUser | null>;
  // Saves a finished quiz for the signed-in player: adds the points, updates
  // the day streak and marks today (Malaysia) as played. Returns their updated
  // row, or null for a guest. Throws AlreadyPlayedError if they'd played today.
  onCompleteQuiz: (earned: number) => Promise<QuizUser | null>;
  // Rewards shop (SIMULATION, kept in memory only): vouchers bought this
  // session, and buying one. `player.points` above already has the points
  // spent on vouchers taken off.
  vouchers: OwnedVoucher[];
  onBuyVoucher: (voucherId: string) => void;
};

function App() {
  const [questions, setQuestions] = useState<QuizQuestionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [msisdn, setMsisdn] = useState<MsisdnStatus>({ state: "loading" });
  const [player, setPlayer] = useState<PlayerStatus>({ state: "waiting" });
  // Rewards shop (SIMULATION): nothing is saved to Supabase. Reloading the
  // app empties both, so the vouchers are gone and the points show their
  // saved Supabase total again.
  const [vouchers, setVouchers] = useState<OwnedVoucher[]>([]);
  const [spentPoints, setSpentPoints] = useState(0);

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

  // TESTING ONLY: true once a number was typed into the test login, so the
  // CDSDK result arriving late can't replace it with "guest"
  const usedTestLogin = useRef(false);

  // TESTING ONLY (Start page): logs in as whoever owns this MSISDN, as if the
  // CDSDK had given us that number. Not found -> the name screen creates a
  // new player with it. Throws if the number has no digits.
  async function testLogin(number: string) {
    const digits = number.replace(/\D/g, "");
    // if (digits.length < 8 || digits.length > 15) {
    //   throw new Error("Enter a phone number with 8 to 15 digits, e.g. 60123456789.");
    // }
    usedTestLogin.current = true;
    setMsisdn({ state: "captured", msisdn: digits });
    // A different account: start the rewards simulation over
    setVouchers([]);
    setSpentPoints(0);
    await lookUpPlayer(digits);
    setHasStarted(true); // go straight in (Home, or the name screen if new)
  }

  // When the app opens: 1) get the MSISDN from the CDSDK,
  // 2) if we got one, check Supabase for an existing player with that number.
  useEffect(() => {
    let isMounted = true;
    const isCurrent = () => isMounted;

    void captureMsisdn().then((status) => {
      // Stop if App has gone, or if a test login already picked the number
      if (!isMounted || usedTestLogin.current) return;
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
    // Supabase doesn't know about vouchers, so take this session's spending
    // off the total shown on the results screen too
    return { ...updated, points: updated.points - spentPoints };
  }

  // Rewards shop (SIMULATION): buys a voucher with Spark Points, in memory only.
  // Throws (with a message for the player) if it can't be bought.
  function buyVoucher(voucherId: string) {
    const voucher = findVoucher(voucherId);
    if (!voucher) throw new Error("That voucher isn't available.");
    if (player.state !== "registered") {
      throw new Error("Guests can't exchange points.");
    }
    if (vouchers.some((owned) => owned.voucherId === voucherId)) {
      throw new Error("You already have this voucher."); // one of each voucher
    }
    if (player.user.points - spentPoints < voucher.cost) {
      throw new Error("You don't have enough Spark Points yet.");
    }
    setSpentPoints((spent) => spent + voucher.cost);
    setVouchers((list) => [
      { voucherId, purchasedAt: new Date().toISOString() },
      ...list, // newest first
    ]);
  }

  // TESTING ONLY (Admin page): deletes every player in "quizusers", then
  // checks the current number again. Our own row is gone too, so this turns
  // us back into a "new" player who will be asked for a name next time.
  async function resetUsers() {
    const deleted = await deleteAllUsers();
    setVouchers([]); // the shop simulation starts over too
    setSpentPoints(0);
    if (msisdn.state === "captured") {
      await lookUpPlayer(msisdn.msisdn);
    }
    return deleted;
  }
  
  async function resetPoints() {
    if (player.state !== "registered") 
      return null; // guests can't save progress
    const reset = await clearPoints(player.user.id);
    setSpentPoints(0); // points are 0 now, so there's no spending to take off
    if (msisdn.state === "captured") {
      await lookUpPlayer(msisdn.msisdn);
    }
    return reset;
  }

  // TESTING ONLY (Admin page): pretend the player last played never / yesterday,
  // so today's quiz can be played again and the streak logic can be tested
  async function setLastPlayedForTesting(when: "never" | "yesterday") {
    if (player.state !== "registered") return null; // guests have no saved row
    const updated = await setLastPlayed(
      player.user.id,
      when === "never" ? null : yesterdayInMalaysia(),
    );
    setPlayer({ state: "registered", user: updated });
    return updated;
  }

  // What every page receives through the Outlet (see AppOutletContext)
  // The player as every page sees it:
  //   points - their saved points minus what they've spent in the rewards
  //            shop this session (never below 0)
  //   streak - the streak as it stands today: 0 if they've missed a day
  //            (see currentStreak in lib/users.ts)
  const shownPlayer: PlayerStatus =
    player.state === "registered"
      ? {
          state: "registered",
          user: {
            ...player.user,
            points: Math.max(0, player.user.points - spentPoints),
            streak: currentStreak(player.user),
          },
        }
      : player;

  const context: AppOutletContext = {
    msisdn,
    player: shownPlayer,
    questions,
    isLoading,
    loadError,
    onAdd: addQuestion,
    onResetUsers: resetUsers,
    onResetPoints: resetPoints,
    onSetLastPlayed: setLastPlayedForTesting,
    onCompleteQuiz: completeQuiz,
    vouchers,
    onBuyVoucher: buyVoucher,
  };

  // Every screen sits inside the kit's ".app" frame: phone-width, full
  // height, white. Each screen scrolls inside it (see styles/ds/base.css).
  return <div className="app">{renderScreen()}</div>;

  // Picks which screen to show, in this order:
  function renderScreen() {
    // 1) Everyone sees the start page first
    if (!hasStarted) {
      return (
        <Start
          msisdn={msisdn}
          player={player}
          onStart={() => setHasStarted(true)}
          onTestLogin={testLogin}
        />
      );
    }

    // 2) After pressing start, we may still be waiting on the CDSDK or Supabase.
    //    Shows the kit's skeleton placeholders in the shape of the Home page.
    if (player.state === "waiting" || player.state === "checking") {
      return (
        <div className="screen" aria-busy="true">
          <div className="screen__scroll">
            <PageHeader title="Daily Quiz" />
            <div className="page-body">
              <p className="t-sm-r c-secondary" role="status">Loading your profile...</p>
              <div className="stat-row">
                <Skeleton height={59} style={{ flex: 1 }} />
                <Skeleton height={59} style={{ flex: 1 }} />
              </div>
              <Skeleton height={200} />
              <Skeleton height={86} />
            </div>
          </div>
        </div>
      );
    }

    // 3) A first-time player picks a name, which creates their Supabase row
    if (player.state === "new") {
      return <Username onSubmit={registerPlayer} />;
    }

    // 4) The lookup failed (e.g. no connection): let them retry it
    if (player.state === "error") {
      return (
        <div className="screen">
          <div className="screen__scroll">
            <PageHeader title="Daily Quiz" />
            <div className="page-body">
              <EmptyCard
                icon="wifi-off"
                warn
                title="Couldn't load your profile"
                text={player.message}
                actionLabel="Try again"
                onAction={() => {
                  if (msisdn.state === "captured") void lookUpPlayer(msisdn.msisdn);
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    // 5) Registered players (and guests without an MSISDN) go on to the pages:
    //    Home ("/"), Quiz ("/quiz"), Leaderboard ("/leaderboard") and Admin ("/admin").
    //    Each page draws its own tab bar (the quiz has none).
    return <Outlet context={context} />;
  }
}

export default App;
