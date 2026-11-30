import { useState } from "react";
import { Link } from "react-router";
import { ChevronIcon } from "./App";

type QuizQuestion = {
  question: string;
  options: string[];
  answerIndex: number;
  funFact: string;
  category?: string;
};

// Sample questions for testing — nothing is stored yet
const QUESTIONS: QuizQuestion[] = [
  {
    question: "What is the largest planet in our solar system?",
    options: ["Earth", "Saturn", "Jupiter", "Neptune"],
    answerIndex: 2,
    funFact: "Jupiter is so big that all the other planets could fit inside it.",
    category: "Science",
  },
  {
    question: "How many continents are there on Earth?",
    options: ["5", "6", "7", "8"],
    answerIndex: 2,
    funFact: "Asia is the largest continent, covering about 30% of Earth's land.",
    category: "Geography",
  },
  {
    question: "Which gas do plants absorb from the air?",
    options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Helium"],
    answerIndex: 1,
    funFact: "Plants use sunlight to turn carbon dioxide and water into sugar.",
    category: "Science",
  },
  {
    question: "What is the capital city of Australia?",
    options: ["Sydney", "Melbourne", "Perth", "Canberra"],
    answerIndex: 3,
    funFact: "Canberra was purpose-built as a compromise between Sydney and Melbourne.",
    category: "Travel",
  },
  {
    question: "Who painted the Mona Lisa?",
    options: [
      "Leonardo da Vinci",
      "Vincent van Gogh",
      "Pablo Picasso",
      "Michelangelo",
    ],
    answerIndex: 0,
    funFact: "The Mona Lisa has its own room and bulletproof glass at the Louvre.",
    category: "Art",
  },
];

const LETTERS = ["A", "B", "C", "D"];

// Fisher–Yates shuffle (returns a new array)
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// New random question order, with each question's options shuffled too
function buildRound(): QuizQuestion[] {
  return shuffle(QUESTIONS).map((q) => {
    const order = shuffle(q.options.map((_, i) => i));
    return {
      ...q,
      options: order.map((i) => q.options[i]),
      answerIndex: order.indexOf(q.answerIndex),
    };
  });
}

function Quiz() {
  const [questions, setQuestions] = useState(buildRound);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const current = questions[index];
  const isAnswered = selected !== null;
  const isLast = index === questions.length - 1;
  const answeredCount = index + (isAnswered ? 1 : 0);

  function choose(optionIndex: number) {
    if (isAnswered) return;
    setSelected(optionIndex);
    if (optionIndex === current.answerIndex) setScore((s) => s + 1);
  }

  function next() {
    if (isLast) {
      setIsFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  function playAgain() {
    setQuestions(buildRound());
    setIndex(0);
    setSelected(null);
    setScore(0);
    setIsFinished(false);
  }

  return (
    <main>
      <header className="screen-header quiz-header">
        <Link className="icon-btn" to="/" aria-label="Back to flashcards">
          <ChevronIcon direction="left" />
        </Link>
        <div className="quiz-header__title">
          <span className="quiz-header__eyebrow">QUIZ</span>
          <h1>General Trivia</h1>
        </div>
      </header>

      <div className="sheet">
        {isFinished ? (
          <section className="quiz-result" aria-live="polite">
            <div className="quiz-result__score" aria-hidden="true">
              <span>{score}</span>
              <span className="quiz-result__total">/{QUESTIONS.length}</span>
            </div>
            <h2 className="quiz-result__title">{resultTitle(score)}</h2>
            <p className="quiz-result__body">
              You got {score} of {QUESTIONS.length} questions right.
            </p>
            <div className="quiz-result__actions">
              <button className="btn btn--primary" type="button" onClick={playAgain}>
                Play again
              </button>
              <Link className="btn btn--tertiary" to="/">
                Back to flashcards
              </Link>
            </div>
          </section>
        ) : (
          <>
            <div className="progress">
              <div className="progress__row">
                <span className="progress__label" aria-live="polite">
                  Question {index + 1} of {QUESTIONS.length}
                </span>
                <span className="progress__score">Score {score}</span>
              </div>
              <div className="progress__track" aria-hidden="true">
                <div
                  className="progress__fill"
                  style={{ width: `${(answeredCount / QUESTIONS.length) * 100}%` }}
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
                <p>{current.category}: {current.funFact}</p>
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

function resultTitle(score: number) {
  if (score === QUESTIONS.length) return "Perfect score!";
  if (score >= QUESTIONS.length - 1) return "So close!";
  if (score >= Math.ceil(QUESTIONS.length / 2)) return "Nice work!";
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
