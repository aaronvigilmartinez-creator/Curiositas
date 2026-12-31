import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import Binder from "./Binder";
import CardDetail from "./CardDetail";
import CardList from "./CardList";
import Dashboard from "./Dashboard";
import GroupScan from "./GroupScan";
import ScanCard from "./ScanCard";
import SignIn from "./SignIn";
import SiteStatus from "./SiteStatus";
import { listCards } from "./cardService";
import "./cards.css";

export default function CardArchive() {
  const { user, loading, signOut, isOwner } = useAuth();
  const userId = loading ? undefined : user?.id ?? null;

  return (
    <div className="ca">
      <header>
        <Link to="/" className="ca-brand">Curiositas</Link>
        {userId && (
          <nav>
            <NavLink to="/cards" end>My Universe</NavLink>
            <NavLink to="/cards/dashboard">Dashboard</NavLink>
            <NavLink to="/cards/scan">Scan</NavLink>
            {isOwner && <NavLink to="/cards/site">Site</NavLink>}
            <button className="ca-link" onClick={signOut}>Sign out</button>
          </nav>
        )}
      </header>
      <main>
        {userId === undefined && <p>Loading…</p>}
        {userId === null && <SignIn />}
        {userId && <Archive key={userId} />}
      </main>
    </div>
  );
}

function Archive() {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => listCards().then((data) => { setCards(data); setError(""); }).catch((e) => setError(e.message)),
    []
  );
  useEffect(() => { load(); }, [load]);

  const saved = (card) =>
    setCards((list) => list.some((c) => c.id === card.id)
      ? list.map((c) => (c.id === card.id ? card : c))
      : [card, ...list]);

  if (error) {
    return (
      <div role="alert">
        <p>Your cards could not be loaded. {error}</p>
        <button onClick={load}>Try again</button>
      </div>
    );
  }
  if (!cards) return <p>Loading your cards…</p>;

  return (
    <Routes>
      <Route index element={<CardList cards={cards} onImported={load} />} />
      <Route path="dashboard" element={<Dashboard cards={cards} />} />
      <Route path="binder" element={<Binder cards={cards} />} />
      <Route path="site" element={<SiteStatus />} />
      <Route path="scan" element={<ScanCard cards={cards} onSaved={saved} />} />
      <Route path="scan/group" element={<GroupScan cards={cards} onSaved={saved} />} />
      <Route path=":id" element={
        <CardDetail cards={cards} onSaved={saved} onDeleted={(id) => setCards((l) => l.filter((c) => c.id !== id))} />
      } />
    </Routes>
  );
}
