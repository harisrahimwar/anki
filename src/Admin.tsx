import { useState, type SubmitEvent } from "react";
import { Link, useOutletContext } from "react-router";
import { ChevronIcon,  type AppOutletContext } from "./App";
import { DIFFICULTIES } from "./lib/questions";

const LETTERS = ["A", "B", "C", "D"];
const EMPTY_OPTIONS = ["", "", "", ""];

function Admin() {
  const { player } = useOutletContext<AppOutletContext>();
  const user = player.state === "registered" ? player.user : null;

  const { questions, isLoading, loadError, onAdd, onResetUsers, onResetPoints, onResetDayCompleted } =
    useOutletContext<AppOutletContext>();
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [correctSlot, setCorrectSlot] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  // Testing tools: result message of the last reset, and whether one is running
  const [resetMessage, setResetMessage] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  // Existing categories, offered as suggestions in the Category field
  const categories = [...new Set(questions.map((q) => q.category))].sort();
  // Answer slots (A–D) that have text; only these can be the correct answer
  const filledSlots = options
    .map((text, slot) => ({ text: text.trim(), slot }))
    .filter((option) => option.text !== "");

  function setOption(slot: number, value: string) {
    setOptions((current) => current.map((text, i) => (i === slot ? value : text)));
    // If the correct answer's text is cleared, it can't stay selected
    if (String(slot) === correctSlot && value.trim() === "") setCorrectSlot("");
  }

  async function addQuestion(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    const trimmedCategory = category.trim();
    if (!trimmedQuestion || !trimmedCategory || !difficulty) return;

    if (filledSlots.length < 2) {
      setSaveError("Fill in at least answers A and B.");
      return;
    }
    // Saved options skip empty slots, so map the chosen slot to its saved position
    const answerIndex = filledSlots.findIndex(
      (option) => String(option.slot) === correctSlot,
    );
    if (answerIndex === -1) {
      setSaveError("Choose which answer is correct.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    try {
      await onAdd({
        question: trimmedQuestion,
        category: trimmedCategory,
        difficulty,
        options: filledSlots.map((option) => option.text),
        answerIndex,
      });
      setQuestion("");
      setOptions(EMPTY_OPTIONS);
      setCorrectSlot("");
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Unable to save the question.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  // TESTING ONLY: wipes every player from "quizusers" after a confirmation
  async function resetUsers() {
    // window.confirm shows the browser's OK / Cancel box; Cancel stops here
    const confirmed = window.confirm(
      "Delete ALL players in quizusers (names, points and streaks)? This can't be undone.",
    );
    if (!confirmed) return;

    setIsResetting(true);
    setResetMessage("");
    try {
      const deleted = await onResetUsers();
      setResetMessage(
        `Deleted ${deleted} player${deleted === 1 ? "" : "s"}. The table is empty.`,
      );
    } catch (error) {
      setResetMessage(
        `Reset failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    } finally {
      setIsResetting(false);
    }
  }

  async function resetPoints() {
    // window.confirm shows the browser's OK / Cancel box; Cancel stops here
    const confirmed = window.confirm(
      "Reset points and streaks for the current player? This can't be undone.",
    );
    if (!confirmed) return;

    setIsResetting(true);
    setResetMessage("");
    try {
      const reset = await onResetPoints();
      setResetMessage(
        `Reset ${reset}'s points`,
      );
    } catch (error) {
      setResetMessage(
        `Reset failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    } finally {
      setIsResetting(false);
    }
  }

   async function resetDayCompleted() {
    // window.confirm shows the browser's OK / Cancel box; Cancel stops here
    const confirmed = window.confirm(
      "Reset day completed status for the current player? This can't be undone.",
    );
    if (!confirmed) return;

    setIsResetting(true);
    setResetMessage("");
    try {
      const reset = await onResetDayCompleted();
      setResetMessage(
        `Reset ${reset}'s day completed status`,
      );
    } catch (error) {
      setResetMessage(
        `Reset failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="admin-heading">
      <header className="screen-header">
        <h2 id="admin-heading">Admin Panel</h2>
      </header>
      <div className="sheet">
        <Link className="text-link" to="/">
          <ChevronIcon direction="left" /> Back to home
        </Link>

        {loadError && <p role="alert">Could not load questions: {loadError}</p>}

        <form className="admin-form" onSubmit={addQuestion}>
          <label className="field">
            Question
            <input
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              required
            />
          </label>
          <label className="field">
            Category
            <input
              type="text"
              list="category-suggestions"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
            />
            <datalist id="category-suggestions">
              {categories.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>
          <label className="field">
            Difficulty
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              required
            >
              <option value="" disabled>
                Select a difficulty
              </option>
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
          {options.map((text, slot) => (
            <label className="field" key={slot}>
              Answer {LETTERS[slot]}
              {slot >= 2 ? " (optional)" : ""}
              <input
                type="text"
                value={text}
                onChange={(event) => setOption(slot, event.target.value)}
                required={slot < 2}
              />
            </label>
          ))}
          <label className="field">
            Correct answer
            <select
              value={correctSlot}
              onChange={(event) => setCorrectSlot(event.target.value)}
              required
            >
              <option value="" disabled>
                Select the correct answer
              </option>
              {filledSlots.map((option) => (
                <option key={option.slot} value={String(option.slot)}>
                  {LETTERS[option.slot]}: {option.text}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={isLoading || isSaving}
          >
            {isSaving ? "Saving..." : "Add Question"}
          </button>
        </form>

        {saveError && <p role="alert">Could not save question: {saveError}</p>}

        {/* Testing tools: remove before real customers use the app */}
        <section className="admin-testing" aria-labelledby="admin-testing-heading">
          <h3 id="admin-testing-heading">Testing tools</h3>
          <p>
            Clears every player so you can test the first-visit name prompt again.
          </p>
          <button
            className="btn btn--danger"
            type="button"
            onClick={() => void resetUsers()}
            disabled={isResetting}
          >
            {isResetting ? "Resetting..." : "Reset all players"}
          </button>
          <button className="btn btn--primary" type="button" onClick={() => resetPoints()}>
            Reset Points {/* For testing only. Remove this button in production. */}
         </button>
          <button className="btn btn--primary" type="button" onClick={() => resetDayCompleted()}>
            Reset Day Completed {/* For testing only. Remove this button in production. */}
          </button>
          <p>Completed: {user?.day_completed ? "Yes" : "No"}</p>
          {resetMessage && <p role="status">{resetMessage}</p>}
        </section>

        <div className="admin-table-wrapper">
          <table className="admin-table">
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
              ) : questions.length === 0 ? (
                <tr>
                  <td colSpan={6}>No questions have been added yet.</td>
                </tr>
              ) : (
                questions.map((row) => (
                  <tr key={row.id}>
                    <td>{row.id}</td>
                    <td>{row.question}</td>
                    <td>{row.category}</td>
                    <td>{row.difficulty}</td>
                    <td>{row.options.join(", ")}</td>
                    <td>{row.options[row.answerIndex]}</td>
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
