import { useState, type SubmitEvent } from "react";

// Limits for the name a player can choose
const NAME_MIN = 2;
const NAME_MAX = 20;

type UsernameProps = {
  // Saves the name. The parent (App) creates the Supabase row and moves on
  // when this succeeds, or the promise rejects with the reason it failed.
  onSubmit: (name: string) => Promise<void>;
};

// Shown once, to first-time players: asks for the name we save in "quizusers"
function Username({ onSubmit }: UsernameProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page on submit

    // Check the name before talking to Supabase
    const trimmed = name.trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
      setError(`Your name needs ${NAME_MIN}–${NAME_MAX} characters.`);
      return;
    }

    setIsSaving(true); // disables the button so it can't be pressed twice
    setError("");
    try {
      await onSubmit(trimmed);
      // On success App swaps this screen for the quiz, so nothing else to do here
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "We couldn't save your name. Please try again.",
      );
      setIsSaving(false); // let them try again
    }
  }

  return (
    <main>
      <header className="screen-header">
        <h1>Welcome!</h1>
      </header>
      <div className="sheet">
        <form className="username-form" onSubmit={handleSubmit}>
          <h2 className="username-form__title">What should we call you?</h2>
          <p className="username-form__body">
            Pick a name for your quiz profile. You only need to do this once.
          </p>
          <label className="field">
            Your name
            <input
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(""); // clear the old error as they fix it
              }}
              maxLength={NAME_MAX}
              autoComplete="nickname"
              autoFocus
              required
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="btn btn--primary" type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Continue"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default Username;
