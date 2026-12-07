import airplane from "./assets/start/airplane.webp";
import globe from "./assets/start/globe.webp";
import passport from "./assets/start/passport.webp";
import ticket from "./assets/start/ticket.webp";

import { Button3D } from "./components";
import { Icon } from "./icons";
import type { MsisdnStatus } from "./lib/cdsdk";
import type { PlayerStatus } from "./lib/users";

type StartProps = {
  msisdn: MsisdnStatus;
  player: PlayerStatus;
  onStart: () => void;
};

// Start (landing) page: the first screen everyone sees.
// Layout from the earlier prototype, styled with the cd-daily-quiz-web kit.
function Start({ msisdn, player, onStart }: StartProps) {
  return (
    <div className="screen screen--white">
      <div className="screen__scroll">
        <header className="start-top">
          <Icon name="sparkles" />
          <span className="t-base-b">CelcomDigi Daily Quiz</span>
        </header>

        {/* Hero art (3D globe, passport, ticket, airplane) from the earlier
            prototype, on the kit's navy hero colour */}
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
            Test your knowledge every day
          </h2>
          <p className="t-base-r c-secondary">
            Answer 5 quick trivia questions. Earn Spark Points for every right answer
            and keep your streak going.
          </p>
          <Button3D variant="primary" onClick={onStart}>
            Let's play
          </Button3D>
          <p className="t-xs-r c-tertiary">5 questions · about 2 minutes</p>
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

export default Start;
