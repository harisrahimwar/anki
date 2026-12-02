// Spark Points rules (game rules, section 3). Values are "illustrative and
// subject to finalisation", so they live here in one place to change easily.
// Streak bonuses (3-day +10, 7-day +30) are not implemented yet.
export const POINTS = {
  completeQuiz: 5, // finishing all the questions
  perCorrect: 2, // each correct answer
  perfectBonus: 5, // extra for getting every question right
} as const;

// One line of the results breakdown, e.g. { label: "4 correct answers", points: 8 }
export type PointsLine = { label: string; points: number };

export type PointsAward = {
  lines: PointsLine[];
  total: number;
};

// Works out the points for a finished quiz.
// `correct` = questions answered right, `total` = questions in the quiz.
// Only call this once the player has answered every question.
export function calculatePoints(correct: number, total: number): PointsAward {
  const lines: PointsLine[] = [
    { label: "Quiz completed", points: POINTS.completeQuiz },
    {
      label: `${correct} correct answer${correct === 1 ? "" : "s"}`,
      points: correct * POINTS.perCorrect,
    },
  ];

  // The perfect-score bonus only applies when every answer was right
  if (correct === total) {
    lines.push({ label: "Perfect score bonus", points: POINTS.perfectBonus });
  }

  const totalPoints = lines.reduce((sum, line) => sum + line.points, 0);
  return { lines, total: totalPoints };
}
