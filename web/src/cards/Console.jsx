import { NavLink } from "react-router-dom";

const ICONS = {
  universe: <><circle cx="12" cy="12" r="3.5" /><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-24 12 12)" /></>,
  dashboard: <><path d="M3.5 17a9 9 0 1 1 17 0" /><path d="M12 14l4-5" /><circle cx="12" cy="14" r="1.2" /></>,
  binder: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 3v18M12 8h4M12 12h4" /></>,
  scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" /></>,
  site: <><path d="M12 20V10M8.5 13.5a5 5 0 1 1 7 0M5.8 16.2a9 9 0 1 1 12.4 0M9 20h6" /></>,
};

function Key({ to, end, icon, children }) {
  return <NavLink to={to} end={end}><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[icon]}</svg>{children}</NavLink>;
}

export default function Console({ isOwner }) {
  return (
    <nav className="ck-console" aria-label="My Universe">
      <Key to="/cards" end icon="universe">My Universe</Key>
      <Key to="/cards/dashboard" icon="dashboard">Dashboard</Key>
      <Key to="/cards/binder" icon="binder">Binder</Key>
      <Key to="/cards/scan" icon="scan">Scan</Key>
      {isOwner && <Key to="/cards/site" icon="site">Site</Key>}
    </nav>
  );
}
