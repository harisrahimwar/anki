import { useState, type SubmitEvent } from "react";
import { useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import { Button3D, PageHeader, SectionTitle, TabBar } from "./components";
import { DIFFICULTIES } from "./lib/questions";
import { todayInMalaysia } from "./lib/time";

const LETTERS = ["A", "B", "C", "D"];
const EMPTY_OPTIONS = ["", "", "", ""];

function Admin() {
  const { player } = useOutletContext<AppOutletContext>();
  const user = player.state === "registered" ? player.user : null;

  const { questions, isLoading, loadError, onAdd, onResetUsers, onResetPoints, onSetLastPlayed } =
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

  // TESTING ONLY: pretend the player last played never / yesterday
  async function setLastPlayed(when: "never" | "yesterday") {
    setIsResetting(true);
    setResetMessage("");
    try {
      const updated = await onSetLastPlayed(when);
      setResetMessage(
        updated
          ? `${updated.name}'s last played date is now ${updated.last_date_played ?? "never"}.`
          : "Guests have no saved player to change.",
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
    <div className="screen">
      <div className="screen__scroll">
        <PageHeader title="Admin" />
        <div className="page-body page-body--tabbed">
        {loadError && <p className="form-error t-sm-b" role="alert">Could not load questions: {loadError}</p>}

        <form className="form admin-card" onSubmit={addQuestion}>
          <SectionTitle title="Add a question" />
          <label className="field t-sm-b">
            Question
            <input
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              required
            />
          </label>
          <label className="field t-sm-b">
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
          <label className="field t-sm-b">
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
            <label className="field t-sm-b" key={slot}>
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
          <label className="field t-sm-b">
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
          {saveError && <p className="form-error t-sm-b" role="alert">Could not save question: {saveError}</p>}
          <Button3D variant="primary" type="submit" disabled={isLoading || isSaving}>
            {isSaving ? "Saving..." : "Add Question"}
          </Button3D>
        </form>

        {/* Testing tools: remove before real customers use the app */}
        <section className="admin-card admin-card--testing" aria-labelledby="admin-testing-heading">
          <h2 className="t-h5" id="admin-testing-heading">Testing tools</h2>
          <p className="t-sm-r c-secondary">
            "Reset all players" clears every player so you can test the name prompt again. The last-played buttons let you replay today's quiz, or test the day streak carrying on from yesterday.
          </p>
          <div className="admin-card__actions">
            <button
              className="lib-btn lib-btn--destructive t-base-b"
              type="button"
              onClick={() => void resetUsers()}
              disabled={isResetting}
            >
              {isResetting ? "Resetting..." : "Reset all players"}
            </button>
            {/* For testing only. Remove these buttons in production. */}
            <button className="lib-btn lib-btn--secondary t-base-b" type="button" onClick={() => resetPoints()}>
              Reset Points
            </button>
            <button className="lib-btn lib-btn--secondary t-base-b" type="button" onClick={() => void setLastPlayed("never")} disabled={isResetting}>
              Clear last played date
            </button>
            <button className="lib-btn lib-btn--secondary t-base-b" type="button" onClick={() => void setLastPlayed("yesterday")} disabled={isResetting}>
              Set last played to yesterday
            </button>
          </div>
          <p className="t-sm-b">
            Last played: {user?.last_date_played ?? "never"} · Today (Malaysia): {todayInMalaysia()}
            {" · "}Developer (is_Dev): {user?.is_Dev ? "yes, can replay" : "no"}
          </p>
          {resetMessage && <p className="t-sm-r" role="status">{resetMessage}</p>}
        </section>

        <SectionTitle title={`Question bank (${questions.length})`} />
        <div className="admin-table-wrap">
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
      </div>
      <TabBar active="admin" />
    </div>
  );
}

export default Admin;
