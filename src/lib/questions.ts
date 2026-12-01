// Row shape of the Supabase "quizquestions" table
export type QuizQuestionRow = {
  id: number;
  question: string;
  category: string;
  difficulty: string;
  options: string[];
  answerIndex: number;
};

export type NewQuizQuestion = Omit<QuizQuestionRow, "id">;

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

// Columns the app reads and gets back after saving
export const QUESTION_COLUMNS =
  "id, question, category, difficulty, options, answerIndex";
