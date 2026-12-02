import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import Start from "./Start";
import { captureMsisdn, type MsisdnStatus } from "./lib/cdsdk";
import {
  QUESTION_COLUMNS,
  type NewQuizQuestion,
  type QuizQuestionRow,
} from "./lib/questions";
import { getSupabaseClient } from "./lib/supabase";

export type AppOutletContext = {
  msisdn: MsisdnStatus;
  questions: QuizQuestionRow[];
  isLoading: boolean;
  loadError: string | null;
  onAdd: (question: NewQuizQuestion) => Promise<void>;
};

function App() {
  const [questions, setQuestions] = useState<QuizQuestionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [msisdn, setMsisdn] = useState<MsisdnStatus>({ state: "loading" });

  // Capture the customer's number from the CDSDK once, when the app opens
  useEffect(() => {
    let isMounted = true;
    void captureMsisdn().then((status) => {
      if (isMounted) setMsisdn(status);
    });
    return () => {
      isMounted = false;
    };
  }, []);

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

  if (!hasStarted) {
    return <Start msisdn={msisdn} onStart={() => setHasStarted(true)} />;
  }

  const context: AppOutletContext = {
    msisdn,
    questions,
    isLoading,
    loadError,
    onAdd: addQuestion,
  };

  return <Outlet context={context} />;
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
