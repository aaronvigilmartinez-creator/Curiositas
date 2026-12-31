import { useEffect, useMemo, useState } from "react";
import { getGpkCards } from "../services/gpkService";
import { recordUse, reportError } from "../services/siteService";

const SHOWN = 24;
const FIELDS = ["title", "subtitle", "series", "set_name", "card_number", "variant", "artist", "subject", "release_year"];
const whole = (n) => n.toLocaleString("en-US");

export default function GpkCollection() {
  const [cards, setCards] = useState(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(SHOWN);
  const [error, setError] = useState("");

  useEffect(() => {
    getGpkCards().then(setCards).catch((e) => {
      console.error(e);
      reportError(`GPK catalog did not load: ${e.message}`);
      setError(e.message);
    });
  }, []);

  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !cards) return cards ?? [];
    return cards.filter((c) => FIELDS.some((k) => c[k] && String(c[k]).toLowerCase().includes(q)));
  }, [cards, search]);

  if (error) return <><h2>Garbage Pail Kids</h2><p role="alert">The catalog could not be loaded. {error}</p></>;
  if (!cards) return <><h2>Garbage Pail Kids</h2><p role="status" className="hm-soft">Loading the catalog…</p></>;

  return (
    <>
      <h2>Garbage Pail Kids</h2>
      <p className="hm-lead">The first living collection in Curiositas, with {whole(cards.length)} cards cataloged so far.</p>
      <label className="hm-search" htmlFor="gpk-search">
        Search by name, number, series or artist
        <input id="gpk-search" type="search" autoComplete="off" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(SHOWN); recordUse("gpk-search"); }} />
      </label>
      <p className="hm-soft" role="status">{search.trim() ? `${whole(found.length)} of ${whole(cards.length)} cards` : ""}</p>
      {found.length === 0 && <p>No cards match your search.</p>}
      <ul className="hm-catalog">
        {found.slice(0, limit).map((c) => (
          <li key={c.id}>
            <span className="hm-number">{c.card_number || "?"}</span>
            <span>
              <strong>{c.title || "Untitled"}</strong>
              <span className="hm-soft">{[c.subtitle, c.series, c.set_name !== c.series && c.set_name, c.release_year, c.variant].filter(Boolean).join(" · ")}</span>
            </span>
          </li>
        ))}
      </ul>
      {found.length > limit && <button type="button" className="hm-button" onClick={() => setLimit((n) => n + SHOWN * 2)}>Show more</button>}
    </>
  );
}
