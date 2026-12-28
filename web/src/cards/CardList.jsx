import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CategoryPicker from "./CategoryPicker";
import { cardsFromCsv } from "./csv";
import { importCards, photoUrls } from "./cardService";
import { byPlayerThenYear, describe, money } from "./fields";

const SHOWN = 60;
const unique = (cards, key) =>
  [...new Set(cards.map((c) => c[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

export default function CardList({ cards, onImported }) {
  // Filters live in the address, so Back from a card returns to the same view.
  const [params, setParams] = useSearchParams();
  const [limit, setLimit] = useState(SHOWN);
  const [urls, setUrls] = useState({});
  const [message, setMessage] = useState("");
  const asked = useRef(new Set());

  const get = (k) => params.get(k) ?? "";
  const set = (k, v) => {
    setLimit(SHOWN);
    setParams((p) => {
      const next = new URLSearchParams(p);
      if (v) next.set(k, v);
      else next.delete(k);
      return next;
    }, { replace: true });
  };

  const q = get("q");
  const player = get("player");
  const setName = get("set");
  const year = get("year");
  const category = get("category");
  const type = get("type");
  const show = get("show");

  const found = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const shows = {
      rookie: (c) => c.is_rookie,
      auto: (c) => c.is_autograph,
      relic: (c) => c.is_relic,
      serial: (c) => c.serial_number,
      graded: (c) => c.grading_status !== "raw",
      check: (c) => c.needs_check.length > 0,
      nophoto: (c) => !c.front_path,
      valued: (c) => c.current_value != null,
      novalue: (c) => c.current_value == null,
    };
    return cards.filter((c) => {
      if (player && c.player !== player) return false;
      if (setName && c.set_name !== setName) return false;
      if (year && c.release_year !== year) return false;
      if (category && c.category !== category) return false;
      if (type && c.card_type !== type) return false;
      if (shows[show] && !shows[show](c)) return false;
      const text = [
        c.player, c.team, c.category, c.release_year, c.set_name, c.card_name, c.card_type, c.parallel,
        c.card_number, c.version, c.serial_number, c.storage_location, c.cert_number, c.notes,
      ].filter(Boolean).join(" ").toLowerCase();
      return terms.every((t) => text.includes(t));
    }).sort(byPlayerThenYear);
  }, [cards, q, player, setName, year, category, type, show]);

  const visible = useMemo(() => found.slice(0, limit), [found, limit]);

  useEffect(() => {
    const paths = visible.map((c) => c.thumb_path).filter((p) => p && !asked.current.has(p));
    if (paths.length === 0) return;
    paths.forEach((p) => asked.current.add(p));
    photoUrls(paths)
      .then((more) => setUrls((u) => ({ ...u, ...more })))
      .catch((e) => {
        paths.forEach((p) => asked.current.delete(p));
        console.error(e);
      });
  }, [visible]);

  const valued = found.filter((c) => c.current_value != null);
  const costed = found.filter((c) => c.purchase_price != null);
  const sum = (list, key) => money(list.reduce((t, c) => t + Number(c[key]), 0));

  async function chooseFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setMessage("Importing…");
    try {
      const rows = cardsFromCsv(await file.text());
      const added = await importCards(rows);
      await onImported();
      const skipped = rows.length - added;
      setMessage(`${added} cards added.${skipped ? ` ${skipped} were already here.` : ""}`);
    } catch (e) {
      setMessage(e.message);
    }
  }

  const importer = (
    <label className="ca-button">
      Import a card list
      <input type="file" accept=".csv,text/csv" onChange={chooseFile} />
    </label>
  );

  if (cards.length === 0) {
    return (
      <section className="ca-empty">
        <h1>My cards</h1>
        <p>Your archive is empty. Scan your first card, or import a list you already have.</p>
        <div className="ca-actions">
          <Link className="ca-button ca-primary" to="/cards/scan">Scan a card</Link>
          {importer}
        </div>
        {message && <p role="status">{message}</p>}
      </section>
    );
  }

  const select = (key, label, options) => (
    <select aria-label={label} value={get(key)} onChange={(e) => set(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
  const plain = (key) => unique(cards, key).map((v) => [v, v]);

  return (
    <section>
      <h1>My cards</h1>
      <p className="ca-muted">
        {found.length === cards.length ? `${cards.length} cards` : `${found.length} of ${cards.length} cards`}
        {valued.length > 0 && ` · ${sum(valued, "current_value")} value (${valued.length} priced)`}
        {costed.length > 0 && ` · ${sum(costed, "purchase_price")} paid (${costed.length} entered)`}
      </p>

      <CategoryPicker cards={cards} value={category} onChange={(v) => set("category", v)} />
      <div className="ca-filters">
        <input type="search" aria-label="Search cards" placeholder="Search player, set, serial, box…" value={q} onChange={(e) => set("q", e.target.value)} />
        {select("player", "All players", plain("player"))}
        {select("set", "All sets", plain("set_name"))}
        {select("year", "All years", plain("release_year"))}
        {select("type", "All types", plain("card_type"))}
        {select("show", "All cards", [
          ["rookie", "Rookies"], ["auto", "Autographs"], ["relic", "Relics"], ["serial", "Serial numbered"],
          ["graded", "Graded or sent"], ["check", "Needs checking"], ["nophoto", "No photo yet"], ["valued", "Has a value"], ["novalue", "No value yet"],
        ])}
      </div>

      {found.length === 0 && (
        <p>No cards match. <button className="ca-link" onClick={() => setParams({}, { replace: true })}>Clear search and filters</button></p>
      )}

      <ul className="ca-cards">
        {visible.map((c) => (
          <li key={c.id}>
            <Link to={`/cards/${c.id}`}>
              <div className="ca-thumb">
                {urls[c.thumb_path] ? <img src={urls[c.thumb_path]} alt="" loading="lazy" /> : <span>{c.thumb_path ? "" : "No photo yet"}</span>}
              </div>
              <strong>{c.player}</strong>
              <span>{describe(c)}</span>
              <span className="ca-small">
                {[
                  c.is_rookie && "Rookie", c.is_relic && "Relic", c.serial_number,
                  c.grade && [c.grading_company, c.grade].filter(Boolean).join(" "),
                  c.current_value != null && money(c.current_value),
                ].filter(Boolean).join(" · ")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {found.length > limit && <button onClick={() => setLimit((n) => n + SHOWN)}>Show more</button>}

      <div className="ca-foot">{importer}{message && <p role="status">{message}</p>}</div>
    </section>
  );
}
