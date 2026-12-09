import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import CategoryBackground from "./CategoryBackground";
import {
  Button3D,
  EmptyCard,
  MultiplierChip,
  PageHeader,
  ProgressSegment,
  ScoreLine,
  SmallButton,
  type SegmentState,
} from "./components";
import { Icon } from "./icons";
import { calculatePoints, POINTS, type PointsAward } from "./lib/points";
import { canPlayToday } from "./lib/users";
import type { QuizQuestionRow } from "./lib/questions";

const QUESTIONS_PER_ROUND = 5;
const LETTERS = ["A", "B", "C", "D"];

// Where saving this round's points has got to (shown on the results screen)
type SaveStatus =
  | { state: "saving" }
  | { state: "saved"; points: number; streak: number } // the player's new totals
  | { state: "guest" } // no MSISDN, so nothing was saved
  | { state: "error"; message: string };

// Fisher–Yates shuffle (returns a new array)
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Picks 5 random questions from the pool, with each question's options shuffled too
function buildRound(pool: QuizQuestionRow[]): QuizQuestionRow[] {
  return shuffle(pool)
    .slice(0, QUESTIONS_PER_ROUND)
    .map((q) => {
      const order = shuffle(q.options.map((_, i) => i));
      return {
        ...q,
        options: order.map((i) => q.options[i]),
        answerIndex: order.indexOf(q.answerIndex),
      };
    });
}

function Quiz() {
  const { questions: pool, isLoading, loadError, player, onCompleteQuiz } =
    useOutletContext<AppOutletContext>();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<QuizQuestionRow[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  // Right (true) or wrong (false) for each answered question, in order.
  // Only used to colour the progress segments.
  const [outcomes, setOutcomes] = useState<boolean[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  // Points earned this round, and whether they've been saved to Supabase
  const [award, setAward] = useState<PointsAward | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus | null>(null);

  // Build the first round once the questions have loaded from Supabase
  useEffect(() => {
    if (questions.length === 0 && pool.length > 0) setQuestions(buildRound(pool));
  }, [pool, questions.length]);

  const current = questions[index];
  const isAnswered = selected !== null;
  const isLast = index === questions.length - 1;
  const isCorrect = isAnswered && selected === current?.answerIndex;
  const user = player.state === "registered" ? player.user : null;
  // Once a day (devs excepted, see canPlayToday): decided when the page opens.
  // (Checked once, not on every render, so finishing today's quiz doesn't
  // swap the results for this.)
  const [alreadyPlayed] = useState(() => user !== null && !canPlayToday(user));

  // Tapping an answer submits it straight away (answers are locked once chosen)
  function choose(optionIndex: number) {
    if (isAnswered) return;
    const correct = optionIndex === current.answerIndex;
    setSelected(optionIndex);
    setOutcomes((list) => [...list, correct]);
    if (correct) setScore((s) => s + 1);
  }

  // Saves the finished quiz to Supabase (through App): adds this round's points
  // and +1 to the streak, then records the outcome for the results screen
  async function savePoints(earned: number) {
    setSaveStatus({ state: "saving" });
    try {
      const updated = await onCompleteQuiz(earned);
      setSaveStatus(
        updated === null
          ? { state: "guest" }
          : { state: "saved", points: updated.points, streak: updated.streak },
      );
    } catch (error) {
      setSaveStatus({
        state: "error",
        message: error instanceof Error ? error.message : "Unable to save your points.",
      });
    }
  }

  function next() {
    if (isLast) {
      // Every question is answered: the quiz is complete, so work out the points
      // and save them. This runs from the button press (not an effect), so the
      // points are only ever awarded once per round.
      const earned = calculatePoints(score, questions.length);
      setAward(earned);
      setIsFinished(true);
      void savePoints(earned.total);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  // One progress segment per question: green/red once answered,
  // blue for the current one, grey for the rest
  const segments: SegmentState[] = questions.map((_, i) =>
    i < outcomes.length ? (outcomes[i] ? "correct" : "wrong") : i === index ? "current" : "todo",
  );

  // ---------- Results (DQ/ResultsCard, final state) ----------
  if (isFinished && award) {
    return (
      <div className="screen results-screen">
        <div className="screen__scroll">
          <div className="results-scroll">
            <div className="results-card is-entering" aria-live="polite">
              <div className="results-card__band">
                <p className="results-card__overline t-xs-b">Daily Quiz · Complete</p>
                <h2 className="results-card__title t-h4">
                  {resultTitle(score, questions.length, user?.name)}
                </h2>
                <div className="score-big">
                  <span className="t-h1">{award.total}</span>
                  <span className="t-base-b">pts</span>
                </div>
                <p className="results-card__sub t-sm-r">
                  {score} of {questions.length} correct
                </p>
                <div className="results-card__segs">
                  {segments.map((state, i) => (
                    <ProgressSegment key={i} state={state} />
                  ))}
                </div>
              </div>

              {/* Points breakdown for this round (DQ/ScoreLine rows) */}
              <div className="results-card__tally">
                {award.lines.map((line) => (
                  <ScoreLine
                    key={line.label}
                    type={line.label.toLowerCase().includes("bonus") ? "bonus" : "default"}
                    label={line.label}
                    value={`+${line.points}`}
                  />
                ))}
                <ScoreLine type="total" label="Total" value={`${award.total} pts`} />
              </div>

              <div className="results-card__footer">
                <p
                  className={`results-save t-sm-r${saveStatus?.state === "error" ? " results-save--error" : ""}`}
                  role="status"
                >
                  {saveStatus?.state === "saving" && "Saving your progress..."}
                  {saveStatus?.state === "saved" &&
                    `Saved! You now have ${saveStatus.points} Spark Points and a ${saveStatus.streak}-day streak.`}
                  {saveStatus?.state === "guest" &&
                    "Playing as a guest, so your points and streak weren't saved."}
                  {saveStatus?.state === "error" &&
                    `Couldn't save your points: ${saveStatus.message}`}
                </p>
                {saveStatus?.state === "error" && (
                  <SmallButton variant="primary" onClick={() => void savePoints(award.total)}>
                    Try saving again
                  </SmallButton>
                )}
                <Button3D variant="primary" onClick={() => navigate("/leaderboard")}>
                  See leaderboard
                </Button3D>
                <Button3D variant="secondary" onClick={() => navigate("/")}>
                  Back to home
                </Button3D>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Loading / error / no questions ----------
  // ---------- Already played today (e.g. opened /quiz directly) ----------
  if (alreadyPlayed) {
    return (
      <div className="screen screen--quiz">
        <PageHeader variant="shrink" title="Daily Quiz" backTo="/" />
        <div className="page-body">
          <EmptyCard
            icon="clock"
            title="You've played today!"
            text="You've already completed today's quiz. Come back tomorrow for a new one."
            actionLabel="Back to home"
            onAction={() => navigate("/")}
          />
        </div>
      </div>
    );
  }

  if (loadError || isLoading || !current) {
    return (
      <div className="screen screen--quiz">
        <PageHeader variant="shrink" title="Daily Quiz" backTo="/" />
        <div className="page-body">
          {loadError ? (
            <EmptyCard icon="wifi-off" warn title="Couldn't load questions" text={loadError} />
          ) : isLoading || pool.length > 0 ? (
            <p className="t-sm-r c-secondary" role="status">Loading questions...</p>
          ) : (
            <EmptyCard icon="book-open" title="No questions yet" text="Questions added on the Admin page will appear here." />
          )}
        </div>
      </div>
    );
  }

  // ---------- Question (kit's Quiz screen, multiple choice) ----------
  return (
    <div className="screen screen--quiz">
      <PageHeader variant="shrink" title="Daily Quiz" backTo="/" />

      {/* DQ/QuizTopBar (timer off): progress segments + streak and points */}
      <div className="quiz-topbar">
        <div className="quiz-topbar__row">
          <div className="quiz-topbar__segments">
            {segments.map((state, i) => (
              <ProgressSegment key={i} state={state} />
            ))}
          </div>
          <span className="streak-pill t-sm-b" aria-label={`${user?.streak ?? 0}-day streak`}>
            <Icon name="flame" size={16} />
            {user?.streak ?? 0}
          </span>
          {/* The player's saved Spark Points total (registered players only) */}
          {user && <MultiplierChip type="points">{user.points}</MultiplierChip>}
        </div>
      </div>

      <div className="quiz-stage">
        {/* Big faded icon for this question's category, behind the question */}
        <CategoryBackground category={current.category} />
        <div className={`quiz-body${isAnswered ? " has-feedback" : ""}`}>
          <div className="quiz-meta">
            <span className="quiz-meta__label t-xs-b" aria-live="polite">
              Question {index + 1} of {questions.length} · {current.category}
            </span>
          </div>
          <h2 className="quiz-q t-h3" id="quiz-question">
            {current.question}
          </h2>

          {/* DQ/AnswerTile: default → (tap) → correct / wrong / disabled */}
          <div className="answers" role="group" aria-labelledby="quiz-question">
            {current.options.map((option, optionIndex) => {
              const state = !isAnswered
                ? "default"
                : optionIndex === current.answerIndex
                  ? "correct"
                  : optionIndex === selected
                    ? "wrong"
                    : "disabled";
              return (
                <button
                  key={`${index}-${option}`}
                  type="button"
                  className={`answer-tile tone-${state} dq-press${isAnswered ? " is-locked" : ""}`}
                  onClick={() => choose(optionIndex)}
                  aria-disabled={isAnswered || undefined}
                  aria-pressed={optionIndex === selected}
                >
                  <span className="answer-tile__key t-sm-b">{LETTERS[optionIndex]}</span>
                  <span className="answer-tile__label t-base-b">{option}</span>
                  {state === "correct" && <Icon name="check" size={20} className="answer-tile__status" />}
                  {state === "wrong" && <Icon name="x" size={20} className="answer-tile__status" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* DQ/FeedbackPanel: slides up once an answer is chosen */}
      {isAnswered && (
        <section
          className={`feedback feedback--${isCorrect ? "correct" : "wrong"} is-entering`}
          role="status"
          aria-live="polite"
        >
          <div className="feedback__header">
            <span className="feedback__icon">
              <Icon name={isCorrect ? "check" : "x"} size={20} />
            </span>
            <h2 className="feedback__title t-h4">{isCorrect ? "Correct!" : "Not quite"}</h2>
            {isCorrect && <MultiplierChip type="points">+{POINTS.perCorrect} pts</MultiplierChip>}
          </div>
          <p className={`feedback__msg ${isCorrect ? "t-sm-r" : "t-base-b"}`}>
            {isCorrect
              ? `${current.category} · ${current.difficulty}`
              : `The answer is ${current.options[current.answerIndex]}.`}
          </p>
          <Button3D variant={isCorrect ? "success" : "error"} onClick={next}>
            {isLast ? "See results" : isCorrect ? "Continue" : "Got it"}
          </Button3D>
        </section>
      )}
    </div>
  );
}

// Results title, with the player's name when we know it (kit copy)
function resultTitle(score: number, total: number, name?: string) {
  const who = name ? `, ${name}` : "";
  if (score === total) return `Perfect score${who}!`;
  if (score >= total - 1) return `Brilliant${who}!`;
  if (score >= Math.ceil(total / 2)) return `Nice work${who}!`;
  return `Good try${who}!`;
}

export default Quiz;
