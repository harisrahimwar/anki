import { useState, type SubmitEvent } from "react";
import { Link, useOutletContext } from "react-router";
import { ChevronIcon, type AppOutletContext } from "./App";

export type Flashcard = {
  id: string;
  word: string;
  meaning: string;
  country: string;
};

export type NewFlashcard = Omit<Flashcard, "id">;

// Row shape of the Supabase "quizquestions" table (display only, for checking the API)
type QuizQuestionRow = {
  id: number;
  question: string;
  category: string;
  difficulty: string;
  options: string[];
  answerIndex: number;
};

export const FLASHCARD_COUNTRIES = ["Malaysia", "Japan", "China"] as const;

function Admin() {
  const { flashcards, isLoading, loadError, onAdd } =
    useOutletContext<AppOutletContext>();
  // App still types this list as Flashcard[]; the query now returns quizquestions rows
  const quizQuestions = flashcards as unknown as QuizQuestionRow[];
  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [country, setCountry] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function addFlashcard(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedWord = word.trim();
    const trimmedMeaning = meaning.trim();
    const trimmedCountry = country.trim();
    if (!trimmedWord || !trimmedMeaning || !trimmedCountry) return;

    setIsSaving(true);
    setSaveError("");
    try {
      await onAdd({ word: trimmedWord, meaning: trimmedMeaning, country: trimmedCountry });
      setWord("");
      setMeaning("");
      setCountry("");
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Unable to save the flashcard.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="admin-heading">
      <header className="screen-header">
        <h2 id="admin-heading">Admin Panel</h2>
      </header>
      <div className="sheet">
      <Link className="text-link" to="/">
        <ChevronIcon direction="left" /> Back to flashcards
      </Link>

      {loadError && <p role="alert">Could not load flashcards: {loadError}</p>}

      <form className="flashcard-form" onSubmit={addFlashcard}>
        <label className="field">
          Word
          <input
            type="text"
            value={word}
            onChange={(event) => setWord(event.target.value)}
            required
          />
        </label>
        <label className="field">
          Meaning
          <input
            type="text"
            value={meaning}
            onChange={(event) => setMeaning(event.target.value)}
            required
          />
        </label>
        <label className="field">
          Country
          <select
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            required
          >
            <option value="" disabled>
              Select a country
            </option>
            {FLASHCARD_COUNTRIES.map((countryOption) => (
              <option key={countryOption} value={countryOption}>
                {countryOption}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn btn--primary"
          type="submit"
          disabled={isLoading || isSaving}
        >
          {isSaving ? "Saving..." : "Add Flashcard"}
        </button>
      </form>

      {saveError && <p role="alert">Could not save flashcard: {saveError}</p>}

      <div className="flashcard-table-wrapper">
        <table className="flashcard-table">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Question</th>
              <th scope="col">Category</th>
              <th scope="col">Difficulty</th>
              <th scope="col">Options</th>
              <th scope="col">Answer</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6}>Loading questions...</td>
              </tr>
            ) : quizQuestions.length === 0 ? (
              <tr>
                <td colSpan={6}>No questions found.</td>
              </tr>
            ) : (
              quizQuestions.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>{row.question}</td>
                  <td>{row.category}</td>
                  <td>{row.difficulty}</td>
                  <td>{row.options?.join(", ")}</td>
                  <td>
                    {row.answerIndex} ({row.options?.[row.answerIndex]})
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>
    </section>
  );
}

export default Admin;
