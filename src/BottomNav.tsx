import { NavLink } from "react-router";
import { HomeIcon, ShieldIcon, TrophyIcon } from "./icons";

// Footer tab bar: Home, Leaderboard and Admin.
// NavLink adds the "active" class to the tab for the page you're on,
// which the CSS uses to colour it. `end` on Home stops "/" from also
// matching every other page (all routes start with "/").
function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main">
      <NavLink className="bottom-nav__tab" to="/" end>
        <HomeIcon />
        <span>Home</span>
      </NavLink>
      <NavLink className="bottom-nav__tab" to="/leaderboard">
        <TrophyIcon />
        <span>Leaderboard</span>
      </NavLink>
      {/* Admin's icon is always red, to mark it as a staff/testing area */}
      <NavLink className="bottom-nav__tab bottom-nav__tab--admin" to="/admin">
        <ShieldIcon />
        <span>Admin</span>
      </NavLink>
    </nav>
  );
}

export default BottomNav;
