import airplane from "./assets/start/airplane.webp";
import globe from "./assets/start/globe.webp";
import passport from "./assets/start/passport.webp";
import ticket from "./assets/start/ticket.webp";

import { Button3D } from "./components";
import type { MsisdnStatus } from "./lib/cdsdk";
import type { PlayerStatus } from "./lib/users";

type StartProps = {
  msisdn: MsisdnStatus;
  player: PlayerStatus;
  onStart: () => void;
};

// Start page from the design prototype (CD Flash Cards.html, "Landing" screen)
function Start({ msisdn, player, onStart }: StartProps) {
  return (
    <div className="screen screen--white">
      <div className="screen__scroll">
        <header className="start-top">
          <PlaneIcon />
          <span className="t-base-b">Pocket Passport</span>
        </header>

        {/* Landing hero / Travel (3D globe, passport, ticket, airplane) on the
            kit's navy hero colour */}
        <div className="start-hero" aria-hidden="true">
          <div className="start-scene">
            <img className="is-ticket" src={ticket} alt="" />
            <img className="is-globe" src={globe} alt="" />
            <img className="is-passport" src={passport} alt="" />
            <img className="is-airplane" src={airplane} alt="" />
          </div>
        </div>

        <section className="page-body start-body" aria-labelledby="start-title">
          <h2 className="t-h3" id="start-title">
            Let's learn about your travel destination
          </h2>
          <p className="t-base-r c-secondary">
            Pick the country you're in and flip through bite-sized travel trivia.
          </p>
          <Button3D variant="primary" onClick={onStart}>
            Choose my destination
          </Button3D>
          <p className="t-xs-r c-tertiary">No scores, no pressure. Just fun facts.</p>
          {/* Temporary: shows whether the CDSDK gave us the customer's number */}
          <p className="debug-line t-xs-r" role="status">
            MSISDN:{" "}
            {msisdn.state === "loading"
              ? "checking…"
              : msisdn.state === "captured"
                ? msisdn.msisdn
                : `not captured (${msisdn.reason})`}
          </p>
          {/* Temporary: shows what Supabase said about this MSISDN */}
          <p className="debug-line t-xs-r" role="status">
            Player: {describePlayer(player)}
          </p>
        </section>
      </div>
    </div>
  );
}

// Temporary text for the player check line on the start page
function describePlayer(player: PlayerStatus): string {
  switch (player.state) {
    case "waiting":
      return "waiting for MSISDN…";
    case "checking":
      return "checking Supabase…";
    case "registered":
      return `${player.user.name} (id ${player.user.id}, ${player.user.points} pts, streak ${player.user.streak})`;
    case "new":
      return "new player, will ask for a name";
    case "guest":
      return "guest (no MSISDN, nothing saved)";
    case "error":
      return `lookup failed (${player.message})`;
  }
}

// Plane icon from the design prototype (i-plane)
function PlaneIcon() {
  return (
    <svg
      className="ic"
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
      <path d="M17.8 19.2L16 11L19.5 7.5C21 6 21.5 4 21 3C20 2.5 18 3 16.5 4.5L13 8L4.8 6.2C4.3 6.1 3.9 6.3 3.7 6.7L3.4 7.2C3.2 7.7 3.3 8.2 3.7 8.5L9 12L7 15H4L3 16L6 18L8 21L9 20V17L12 15L15.5 20.3C15.8 20.7 16.3 20.8 16.8 20.6L17.3 20.4C17.7 20.1 17.9 19.7 17.8 19.2Z" />
    </svg>
  );
}

export default Start;
