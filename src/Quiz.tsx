import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { ChevronIcon, type AppOutletContext } from "./App";
import { SparkIcon } from "./icons";
import { calculatePoints, type PointsAward } from "./lib/points";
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
  const [questions, setQuestions] = useState<QuizQuestionRow[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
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
  const answeredCount = index + (isAnswered ? 1 : 0);

  function choose(optionIndex: number) {
    if (isAnswered) return;
    setSelected(optionIndex);
    if (optionIndex === current.answerIndex) setScore((s) => s + 1);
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

  function playAgain() {
    setQuestions(buildRound(pool));
    setIndex(0);
    setSelected(null);
    setScore(0);
    setIsFinished(false);
    setAward(null);
    setSaveStatus(null);
  }

  return (
    <main>
      <header className="screen-header quiz-header">
        <Link className="icon-btn" to="/" aria-label="Back to home">
          <ChevronIcon direction="left" />
        </Link>
        <div className="quiz-header__title">
          <span className="quiz-header__eyebrow">QUIZ</span>
          <h1>General Trivia</h1>
        </div>
        {/* The player's saved Spark Points total (comes from "quizusers") */}
        {player.state === "registered" && (
          <span className="points-pill" aria-label={`${player.user.points} Spark Points`}>
            <SparkIcon />
            {player.user.points}
          </span>
        )}
      </header>

      <div className="sheet">
        {loadError ? (
          <p role="alert">Could not load questions: {loadError}</p>
        ) : isLoading || (!current && pool.length > 0) ? (
          <p>Loading questions...</p>
        ) : !current ? (
          <p>No questions have been added yet.</p>
        ) : isFinished ? (
          <section className="quiz-result" aria-live="polite">
            <div className="quiz-result__score" aria-hidden="true">
              <span>{score}</span>
              <span className="quiz-result__total">/{questions.length}</span>
            </div>
            <h2 className="quiz-result__title">{resultTitle(score, questions.length)}</h2>
            <p className="quiz-result__body">
              You got {score} of {questions.length} questions right.
            </p>

            {/* Points breakdown for this round */}
            {award && (
              <div className="points-award">
                {award.lines.map((line) => (
                  <div className="points-award__row" key={line.label}>
                    <span>{line.label}</span>
                    <span>+{line.points}</span>
                  </div>
                ))}
                <div className="points-award__row points-award__row--total">
                  <span>Spark Points earned</span>
                  <span>+{award.total}</span>
                </div>
                <p className="points-award__status" role="status">
                  {saveStatus?.state === "saving" && "Saving your progress..."}
                  {saveStatus?.state === "saved" &&
                    `Saved! You now have ${saveStatus.points} Spark Points and a ${saveStatus.streak}-quiz streak.`}
                  {saveStatus?.state === "guest" &&
                    "Playing as a guest, so your points and streak weren't saved."}
                  {saveStatus?.state === "error" &&
                    `Couldn't save your points: ${saveStatus.message}`}
                </p>
                {saveStatus?.state === "error" && (
                  <button
                    className="btn btn--secondary"
                    type="button"
                    onClick={() => void savePoints(award.total)}
                  >
                    Try saving again
                  </button>
                )}
              </div>
            )}
            <div className="quiz-result__actions">
              <button className="btn btn--primary" type="button" onClick={playAgain}>
                Play again
              </button>
              <Link className="btn btn--tertiary" to="/">
                Back to home
              </Link>
            </div>
          </section>
        ) : (
          <>
            <div className="progress">
              <div className="progress__row">
                <span className="progress__label" aria-live="polite">
                  Question {index + 1} of {questions.length}
                </span>
                <span className="progress__score">Score {score}</span>
              </div>
              <div className="progress__track" aria-hidden="true">
                <div
                  className="progress__fill"
                  style={{ width: `${(answeredCount / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <h2 className="quiz-question" id="quiz-question">
              {current.question}
            </h2>

            <div className="quiz-options" role="group" aria-labelledby="quiz-question">
              {current.options.map((option, optionIndex) => {
                const state = !isAnswered
                  ? ""
                  : optionIndex === current.answerIndex
                    ? "is-correct"
                    : optionIndex === selected
                      ? "is-wrong"
                      : "is-dimmed";
                return (
                  <button
                    key={`${index}-${option}`}
                    className={`quiz-option ${state}`}
                    type="button"
                    onClick={() => choose(optionIndex)}
                    disabled={isAnswered}
                    aria-pressed={optionIndex === selected}
                  >
                    <span className="quiz-option__letter" aria-hidden="true">
                      {state === "is-correct" ? (
                        <CheckIcon />
                      ) : state === "is-wrong" ? (
                        <CrossIcon />
                      ) : (
                        LETTERS[optionIndex]
                      )}
                    </span>
                    <span className="quiz-option__text">{option}</span>
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="quiz-feedback" role="status">
                <span className="quiz-feedback__head">
                  {selected === current.answerIndex ? "Correct!" : "Not quite"}
                </span>
                <p>
                  The answer is {current.options[current.answerIndex]}.
                </p>
                <p className="quiz-feedback__meta">
                  {current.category} · {current.difficulty}
                </p>
              </div>
            )}

            <button
              className="btn btn--primary quiz-next"
              type="button"
              onClick={next}
              disabled={!isAnswered}
            >
              {isLast ? "See results" : "Next question"}
              {!isLast && <ChevronIcon direction="right" />}
            </button>
          </>
        )}
      </div>
    </main>
  );
}

function resultTitle(score: number, total: number) {
  if (score === total) return "Perfect score!";
  if (score >= total - 1) return "So close!";
  if (score >= Math.ceil(total / 2)) return "Nice work!";
  return "Good try!";
}

// Check and close icons from the design prototype (i-check / i-x)
function CheckIcon() {
  return (
    <svg className="icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.3333 4L6 11.3333L2.66667 8" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg className="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6L6 18M6 6L18 18" />
    </svg>
  );
}

export default Quiz;
