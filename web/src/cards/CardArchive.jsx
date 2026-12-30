import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import CardDetail from "./CardDetail";
import CardList from "./CardList";
import CodeStep from "./CodeStep";
import Dashboard from "./Dashboard";
import GroupScan from "./GroupScan";
import ScanCard from "./ScanCard";
import SignIn from "./SignIn";
import SiteStatus from "./SiteStatus";
import { supabase } from "../services/supabaseClient";
import { listCards } from "./cardService";
import "./cards.css";

async function stepNeeded() {
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    return data.nextLevel === "aal2" && data.currentLevel !== "aal2" ? "code" : "open";
  } catch (e) {
    console.error(e);
    return "failed";
  }
}

export default function CardArchive() {
  const { user, loading, signOut, isOwner } = useAuth();
  const userId = loading ? undefined : user?.id ?? null;
  // "open" once this sign-in has passed every step the account needs. The database checks this too.
  const [access, setAccess] = useState(null);

  const checkAccess = useCallback(
    () => stepNeeded().then((state) => setAccess({ userId, state })),
    [userId]
  );
  useEffect(() => { if (userId) checkAccess(); }, [userId, checkAccess]);
  const step = access?.userId === userId ? access.state : null;

  return (
    <div className="ca">
      <header>
        <Link to="/" className="ca-brand">Curiositas</Link>
        {userId && step === "open" && (
          <nav>
            <NavLink to="/cards" end>My cards</NavLink>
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
        {userId && step === null && <p>Loading…</p>}
        {userId && step === "failed" && (
          <div role="alert"><p>Your sign-in could not be checked.</p><button onClick={checkAccess}>Try again</button></div>
        )}
        {userId && step === "code" && <CodeStep onDone={checkAccess} />}
        {userId && step === "open" && <Archive key={userId} />}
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
      <Route path="site" element={<SiteStatus />} />
      <Route path="scan" element={<ScanCard cards={cards} onSaved={saved} />} />
      <Route path="scan/group" element={<GroupScan cards={cards} onSaved={saved} />} />
      <Route path=":id" element={
        <CardDetail cards={cards} onSaved={saved} onDeleted={(id) => setCards((l) => l.filter((c) => c.id !== id))} />
      } />
    </Routes>
  );
}
