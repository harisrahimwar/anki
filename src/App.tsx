import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useOutletContext } from "react-router";
import { FLASHCARD_COUNTRIES, type Flashcard, type NewFlashcard } from "./Admin";
import Start from "./Start";
import { getSupabaseClient } from "./lib/supabase";

export type AppOutletContext = {
  flashcards: Flashcard[];
  isLoading: boolean;
  loadError: string | null;
  onAdd: (flashcard: NewFlashcard) => Promise<void>;
};

//Defining Geocoding API response type
type LocationPickerResult = {
  latitude: number;
  longitude: number;
  address?: string;
};

type GeoapifyResponse = {
  results?: Array<{
    country_code?: string;
  }>;
};

const COUNTRY_BY_CODE: Record<string, (typeof FLASHCARD_COUNTRIES)[number]> = {
  MY: "Malaysia",
  JP: "Japan",
  CN: "China",
};

function App() {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    async function loadFlashcards() {
      try {
        const { data, error } = await getSupabaseClient()
          .from("quizquestions")
          .select("id, question, category, difficulty, options, answerIndex")
          .order("created_at", { ascending: true })
          .returns<Flashcard[]>();

        if (error) throw error;
        if (!data) throw new Error("Supabase returned no flashcard data.");

        if (isMounted) {
          setFlashcards(data);
          setLoadError(null);
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load flashcards.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadFlashcards();

    return () => {
      isMounted = false;
    };
  }, []);

  async function addFlashcard(flashcard: NewFlashcard) {
    const { data, error } = await getSupabaseClient()
      .from("quizquestions")
      //.insert(flashcard)
      .select("id, question, category, difficulty, options, answerIndex")
      .single()
      .returns<Flashcard>();

    if (error) throw error;
    if (!data) throw new Error("Supabase returned no saved flashcard.");

    setFlashcards((cards) => [...cards, data]);
  }

  if (!hasStarted) {
    return (
      <Start
        onStart={() => setHasStarted(true)}
        onQuiz={() => {
          setHasStarted(true);
          navigate("/quiz");
        }}
      />
    );
  }

  return (
    <Outlet
      context={{ flashcards, isLoading, loadError, onAdd: addFlashcard }}
    />
  );
}

export function Home() {
  const { flashcards, isLoading, loadError } =
    useOutletContext<AppOutletContext>();
  const [selectedCountry, setSelectedCountry] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const visibleFlashcards = selectedCountry
    ? flashcards.filter((flashcard) => flashcard.country === selectedCountry)
    : flashcards;
  const currentFlashcard = visibleFlashcards[currentIndex];

  function selectCountry(country: string) {
    setSelectedCountry(country);
    setCurrentIndex(0);
    setIsFlipped(false);
  }

  async function chooseCountryFromMap() {
    setLocationError("");
    setIsPickingLocation(true);

    try {
      const apiKey = import.meta.env.VITE_GEOAPIFY_API_KEY;
      if (!apiKey) {
        throw new Error(
          "Geoapify is not configured. Set VITE_GEOAPIFY_API_KEY in .env.local.",
        );
      }

      const cdsdk = (window as Window & {
        cdsdk?: {
          openLocationPicker?: (
            options?: {
              showUserLocation?: boolean;
            },
          ) => Promise<LocationPickerResult> | undefined;
        };
      }).cdsdk;

      if (!cdsdk?.openLocationPicker) {
        throw new Error("The CDSDK location picker is not available.");
      }

      const location = await cdsdk.openLocationPicker({
        showUserLocation: true,
      });
      if (!location) {
        throw new Error("The location picker did not return a location.");
      }

      const query = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
        type: "country",
        format: "json",
        apiKey,
      });
      const response = await fetch(
        `https://api.geoapify.com/v1/geocode/reverse?${query.toString()}`,
      );
      if (!response.ok) {
        throw new Error(`Country lookup failed (HTTP ${response.status}).`);
      }

      const result: GeoapifyResponse = await response.json();
      const countryCode = result.results?.[0]?.country_code?.toUpperCase();
      const country = countryCode ? COUNTRY_BY_CODE[countryCode] : undefined;

      if (!country) {
        throw new Error(
          "The selected location is not in Malaysia, Japan, or China. Choose a country manually.",
        );
      }

      selectCountry(country);
    } catch (error) {
      setLocationError(
        error instanceof Error
          ? error.message
          : "Unable to determine the selected location's country.",
      );
    } finally {
      setIsPickingLocation(false);
    }
  }

  return (
    <main>
      <header className="screen-header">
        <h1>Anki Flashcards</h1>
        <div className="header-links">
          <Link className="header-link" to="/quiz">
            Quiz
          </Link>
          <Link className="header-link" to="/admin">
            Admin
          </Link>
        </div>
      </header>
      <div className="sheet">
      {loadError && <p role="alert">Could not load flashcards: {loadError}</p>}
      <label className="field">
        Filter by country
        <select
          value={selectedCountry}
          onChange={(event) => {
            selectCountry(event.target.value);
            setLocationError("");
          }}
        >
          <option value="">All countries</option>
          {FLASHCARD_COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn btn--secondary"
        type="button"
        onClick={() => void chooseCountryFromMap()}
        disabled={isPickingLocation}
      >
        {isPickingLocation ? "Finding country..." : "Choose country from map"}
      </button>
      {locationError && <p role="alert">{locationError}</p>}
      <section className="flashcard-container" aria-label="Flashcards">
        {isLoading ? (
          <p>Loading flashcards...</p>
        ) : !currentFlashcard ? (
          <p>
            {selectedCountry
              ? `No flashcards found for ${selectedCountry}.`
              : "No flashcards have been added yet."}
          </p>
        ) : (
          <>
            <p className="flashcard-progress" aria-live="polite">
              Card {currentIndex + 1} of {visibleFlashcards.length}
            </p>
            <button
              className="flashcard"
              type="button"
              aria-pressed={isFlipped}
              onClick={() => setIsFlipped((flipped) => !flipped)}
            >
              <span className="flashcard__band" aria-hidden="true">
                {currentFlashcard.country}
              </span>
              <span className="flashcard__body">
                <span className="flashcard__kicker" aria-hidden="true">
                  {isFlipped ? "MEANING" : "WORD"}
                </span>
                <span className="flashcard__text">
                  {isFlipped ? currentFlashcard.meaning : currentFlashcard.word}
                </span>
              </span>
            </button>
            <div className="flashcard-nav">
              <button
                className="flashcard-arrow flashcard-arrow--prev"
                type="button"
                aria-label="Previous flashcard"
                onClick={() => {
                  setCurrentIndex((index) => Math.max(0, index - 1));
                  setIsFlipped(false);
                }}
                disabled={currentIndex === 0}
              >
                <ChevronIcon direction="left" /> Previous
              </button>
              <button
                className="flashcard-arrow flashcard-arrow--next"
                type="button"
                aria-label="Next flashcard"
                onClick={() => {
                  setCurrentIndex((index) =>
                    Math.min(visibleFlashcards.length - 1, index + 1),
                  );
                  setIsFlipped(false);
                }}
                disabled={currentIndex >= visibleFlashcards.length - 1}
              >
                Next <ChevronIcon direction="right" />
              </button>
            </div>
          </>
        )}
      </section>
      </div>
    </main>
  );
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
