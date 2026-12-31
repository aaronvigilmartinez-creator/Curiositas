import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PAGES, PER_PAGE, POCKETS, STARS, fillBinder } from "./binder";
import { photoUrls } from "./cardService";
import sky from "../assets/orion.jpg";
import "./binder.css";

const INKS = ["#f2b632", "#6fb7e0", "#ec7a5c", "#7fc08a", "#c9a2dc"];
const fold = (t) => t.normalize("NFD").toLowerCase().replace(/[^a-z0-9 ]/g, "");
const long = (name) => name.split(" ").some((w) => w.length > 7);

const GoldStar = () => (
  <svg className="kb-gold" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 2l5.3 11.6 12.7 1.5-9.4 8.6 2.5 12.5L20 30l-11.1 6.2 2.5-12.5L2 15.1l12.7-1.5z" fill="#e2ad2c" stroke="#fbe3a0" strokeWidth="1.4" />
  </svg>
);

function Pocket({ pocket, chosen, urls, onChoose }) {
  const { name, number, star, cards, unsure } = pocket;
  const card = cards.find((c) => c.thumb_path) ?? cards[0];
  const label = `${name}, number ${number}, ${STARS[star]}, ${card ? "in the binder" : "open pocket"}`;
  return (
    <button className="kb-pocket" aria-pressed={chosen} aria-label={label} onClick={onChoose}>
      {cards.length > 1 && <span className="kb-behind" />}
      {!card && <span className="kb-open">{name}</span>}
      {card && (
        <span className="kb-card">
          {chosen ? (
            <span className="kb-back"><b>{unsure ? "?" : "✻".repeat(star + 1)}</b>{unsure ? "check the back" : star ? "two stars" : "one star"}</span>
          ) : urls[card.thumb_path] ? (
            <img src={urls[card.thumb_path]} alt="" />
          ) : (
            <span className={long(name) ? "kb-face kb-long" : "kb-face"} style={{ background: INKS[number % 5] }}><i>{number}</i>{name}</span>
          )}
        </span>
      )}
      {star === 0 && <GoldStar />}
    </button>
  );
}

function Slip({ pocket, pockets }) {
  if (!pocket) return <p>Tap a card to turn it over and count its stars.</p>;
  const { name, number, star, cards, unsure, index } = pocket;
  const other = STARS[1 - star];
  const twin = pockets[index ^ 1];
  let note = `The ${other} pocket is still open.`;
  if (twin.cards.length) note = cards.length ? `Its ${other} twin is here too.` : `You already have the ${other} version.`;
  return (
    <>
      <p className="kb-title">{name}, {star ? "two stars" : "one star"}</p>
      {unsure ? (
        <p>{twin.cards.length ? "You have more than one of these, but the star isn’t recorded on every copy." : "You have this card, but its star isn’t recorded."} Check the back, then fill in “One star” or “Two stars” under Parallel or finish.</p>
      ) : (
        <p>{cards.length > 1 ? `You have ${cards.length} copies of this one.` : cards.length ? "You have this one." : `This pocket is open. It’s waiting for the ${STARS[star]} version.`} {note}</p>
      )}
      {cards.length > 0 && (
        <p className="kb-links">{cards.map((c, i) => <Link key={c.id} to={`/cards/${c.id}`}>{cards.length > 1 ? `Open copy ${i + 1}` : `Open card ${number}`}</Link>)}</p>
      )}
    </>
  );
}

const answer = (one, two) => {
  if (one && two) return "Yes, you have both stars.";
  if (one) return "You have one star. Two stars is still open.";
  if (two) return "You have two stars. One star is still open.";
  return "Not yet. Both pockets are open.";
};

export default function Binder({ cards }) {
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useState(null);
  const [asked, setAsked] = useState("");
  const [urls, setUrls] = useState({});
  const [motion, setMotion] = useState("");
  const timers = useRef([]);
  const book = useRef(null);
  const drag = useRef(null);

  const pockets = useMemo(() => fillBinder(cards), [cards]);
  const page = Math.min(PAGES, Math.max(1, Number(params.get("page")) || 1));
  const leaf = useMemo(() => pockets.slice((page - 1) * PER_PAGE, page * PER_PAGE), [pockets, page]);
  const filled = pockets.filter((p) => p.cards.length).length;
  const people = pockets.filter((p) => p.star === 0 && (p.cards.length || pockets[p.index + 1].cards.length)).length;

  useEffect(() => {
    const paths = leaf.flatMap((p) => p.cards.map((c) => c.thumb_path)).filter(Boolean);
    if (paths.length) photoUrls(paths).then((more) => setUrls((u) => ({ ...u, ...more }))).catch(console.error);
  }, [leaf]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const go = (to, pick = null) => {
    if (motion || to < 1 || to > PAGES) return;
    const land = () => { setParams({ page: String(to) }, { replace: true }); setChosen(pick); };
    if (to === page || matchMedia("(prefers-reduced-motion: reduce)").matches) { land(); return; }
    const forward = to > page;
    setMotion(forward ? "kb-away" : "kb-from-left");
    later(() => { land(); setMotion("kb-settle"); }, forward ? 560 : 40);
    later(() => setMotion(""), forward ? 1280 : 760);
  };
  const jump = (to, pick) => {
    go(to, pick);
    if (innerWidth < 860) book.current?.scrollIntoView({ block: "start" });
  };

  const q = fold(asked.replace("#", "")).trim();
  const found = q ? pockets.filter((p) => p.star === 0 && (/^\d+$/.test(q) ? String(p.number) === q : fold(p.name).includes(q))) : [];

  return (
    <section className="kb" style={{ backgroundImage: `linear-gradient(#02040aa6, #02040aa6), url(${sky})` }}>
      <h1>Topps Kids, 1992</h1>
      <p className="kb-sum">{filled} of {POCKETS} pockets filled, {POCKETS - filled} still open. {people === POCKETS / 2 ? "All 132 cards are here in at least one version." : `You have ${people} of the 132 cards in at least one version.`}</p>
      <div className="kb-cols">
        <div ref={book}>
          <div className="kb-book">
            <div
              className={`kb-leaf ${motion}`}
              onPointerDown={(e) => { drag.current = e.clientX; }}
              onPointerUp={(e) => {
                const moved = drag.current === null ? 0 : e.clientX - drag.current;
                drag.current = null;
                if (Math.abs(moved) > 60) go(page + (moved < 0 ? 1 : -1));
              }}
              onPointerCancel={() => { drag.current = null; }}
            >
              {leaf.map((p) => (
                <Pocket key={p.index} pocket={p} urls={urls} chosen={chosen === p.index} onChoose={() => setChosen(chosen === p.index ? null : p.index)} />
              ))}
              {Array.from({ length: PER_PAGE - leaf.length }, (_, i) => <div key={i} className="kb-pocket kb-none" />)}
            </div>
          </div>
          <div className="kb-turn">
            <button onClick={() => go(page - 1)} disabled={page === 1}>Turn back</button>
            <span role="status">Page {page} of {PAGES}</span>
            <button onClick={() => go(page + 1)} disabled={page === PAGES}>Turn page</button>
          </div>
        </div>
        <div className="kb-side">
          <h2>Do I have it?</h2>
          <label htmlFor="kb-q">Player or card number</label>
          <input id="kb-q" type="search" autoComplete="off" value={asked} onChange={(e) => setAsked(e.target.value)} />
          <ul aria-live="polite">
            {found.slice(0, 6).map((p) => {
              const two = pockets[p.index + 1];
              const target = p.cards.length || !two.cards.length ? p.index : two.index;
              return (
                <li key={p.index}>
                  <button className="kb-hit" onClick={() => jump(Math.floor(target / PER_PAGE) + 1, target)}>
                    <b>{p.name}, number {p.number}</b><br />{answer(p.cards.length, two.cards.length)}
                  </button>
                </li>
              );
            })}
            {found.length > 6 && <li>{found.length - 6} more. Keep typing.</li>}
            {q && found.length === 0 && <li>No one by that name is in this set.</li>}
          </ul>
          <h2>In this pocket</h2>
          <div className="kb-slip" aria-live="polite"><Slip pocket={chosen === null ? null : pockets[chosen]} pockets={pockets} /></div>
          <h2>The whole binder</h2>
          <div className="kb-map">
            {Array.from({ length: PAGES }, (_, k) => (
              <button key={k} aria-label={`Go to page ${k + 1}`} aria-current={k + 1 === page ? "page" : undefined} onClick={() => jump(k + 1)}>
                {pockets.slice(k * PER_PAGE, (k + 1) * PER_PAGE).map((p) => <i key={p.index} className={p.cards.length ? "kb-lit" : ""} />)}
              </button>
            ))}
          </div>
          <p className="kb-note">Each cluster is a page. A lit point is a card you hold. An outline is a pocket still open.</p>
        </div>
      </div>
      <p className="kb-note">Sky: Orion Nebula, Nancy Grace Roman Space Telescope. Image: NASA, STScI, Caltech/IPAC. Image processing: Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Alyssa Pagan (STScI), Dario Fadda (STScI), Maxime Rizzo (NASA Goddard). Darkened and cropped here.</p>
    </section>
  );
}
