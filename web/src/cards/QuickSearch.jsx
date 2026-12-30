import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { photoUrls } from "./cardService";
import { describe, money } from "./fields";
import { searchCards } from "./search";

const SHOWN = 6;

export default function QuickSearch({ cards, value, onChange }) {
  const [urls, setUrls] = useState({});
  const asked = value.trim();
  const found = useMemo(() => (asked ? searchCards(cards, asked) : []), [cards, asked]);
  const top = useMemo(() => found.slice(0, SHOWN), [found]);

  useEffect(() => {
    const paths = top.map((c) => c.thumb_path).filter(Boolean);
    if (paths.length === 0) return undefined;
    // Wait for a pause in typing before fetching photos.
    const timer = setTimeout(() => {
      photoUrls(paths).then((more) => setUrls((u) => ({ ...u, ...more }))).catch(console.error);
    }, 300);
    return () => clearTimeout(timer);
  }, [top]);

  return (
    <div className="ca-quick">
      <label htmlFor="quick-search">Search your cards</label>
      <input id="quick-search" type="search" autoComplete="off" placeholder="Player, card name or any detail" value={value} onChange={(e) => onChange(e.target.value)} />
      {asked && (
        <div className="ca-panel">
          <p role="status"><strong>{found.length === 0 ? "No cards match." : `${found.length} ${found.length === 1 ? "card" : "cards"} found`}</strong></p>
          {found.length > 0 && (
            <ul className="ca-hits">
              {top.map((c) => (
                <li key={c.id}>
                  <Link to={`/cards/${c.id}`}>
                    <span className="ca-hit-photo">{urls[c.thumb_path] && <img src={urls[c.thumb_path]} alt="" />}</span>
                    <span><strong>{c.player}</strong><br />{[describe(c), c.card_number && `#${c.card_number}`].filter(Boolean).join(" · ")}</span>
                    {c.current_value != null && <span className="ca-bar-number">{money(c.current_value)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {found.length > SHOWN && <Link className="ca-more" to={`/cards?${new URLSearchParams({ q: asked })}`}>See all {found.length} cards</Link>}
        </div>
      )}
    </div>
  );
}
