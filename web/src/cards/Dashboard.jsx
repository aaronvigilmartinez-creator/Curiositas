import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CategoryPicker from "./CategoryPicker";
import QuickSearch from "./QuickSearch";
import { POCKETS, fillBinder, inSet } from "./binder";
import { CATEGORIES, describe, money } from "./fields";
import { breakdown, distinct, mostValuable, portfolio } from "./stats";

const FIRST = 8;
const GPK = "Garbage Pail Kids";
const cardCount = (n) => `${n} ${n === 1 ? "card" : "cards"}`;
const whole = (n) => n.toLocaleString("en-US");

function Bars({ title, groups, measure, link, first = FIRST }) {
  const [all, setAll] = useState(false);
  if (groups.length === 0) return null;
  const most = Math.max(...groups.map((g) => g[measure]));
  const shown = all ? groups : groups.slice(0, first);
  return (
    <section className="ca-panel">
      <h2>{title}</h2>
      <ul className="ca-bars">
        {shown.map((g) => {
          const row = (
            <>
              <span className="ca-bar-name">{g.name || "Not filled in"}</span>
              <span className="ca-bar-number">{measure === "value" ? money(g.value) : whole(g.count)}</span>
              <span className="ca-bar-track" aria-hidden="true">
                <span className={g.name ? "ca-bar" : "ca-bar ca-bar-blank"} style={{ width: `${(g[measure] / most) * 100}%` }} />
              </span>
            </>
          );
          return <li key={g.name}>{g.name ? <Link to={link(g.name)}>{row}</Link> : <div>{row}</div>}</li>;
        })}
      </ul>
      {groups.length > first && (
        <button className="ca-link" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${groups.length}`}</button>
      )}
    </section>
  );
}

function Progress({ label, done, of, to, action }) {
  const left = of - done;
  return (
    <div className="ca-progress">
      <p><strong>{label}</strong> <span>{whole(done)} of {whole(of)}</span></p>
      <span className="ca-bar-track" aria-hidden="true">{done > 0 && <span className="ca-bar" style={{ width: `${(done / of) * 100}%` }} />}</span>
      {left > 0 ? <Link to={to}>{action(left)}</Link> : <span className="ca-small">All done</span>}
    </div>
  );
}

export default function Dashboard({ cards }) {
  const [params, setParams] = useSearchParams();
  const [byValue, setByValue] = useState(false);
  const setParam = (key, value) => setParams((p) => {
    const next = new URLSearchParams(p);
    if (value) next.set(key, value);
    else next.delete(key);
    return next;
  }, { replace: true });
  const categories = breakdown(cards, "category").filter((g) => g.name);
  const asked = params.get("category") ?? "";
  const category = CATEGORIES.includes(asked) || categories.some((g) => g.name === asked) ? asked : "";
  const mine = category ? cards.filter((c) => c.category === category) : cards;

  if (cards.length === 0) {
    return (
      <section className="ca-empty">
        <h1>Dashboard</h1>
        <p>Your totals will show here once you add some cards.</p>
        <Link className="ca-button ca-primary" to="/cards/scan">Scan a card</Link>
      </section>
    );
  }

  const search = <QuickSearch cards={cards} value={params.get("q") ?? ""} onChange={(v) => setParam("q", v)} />;

  if (mine.length === 0) {
    return (
      <section className="ca-dash">
        <h1>Dashboard</h1>
        {search}
        <CategoryPicker cards={cards} value={category} onChange={(v) => setParam("category", v)} />
        <p>You have no {category === GPK || category === "Other" ? category : category.toLowerCase()} cards yet.</p>
        <Link className="ca-button ca-primary" to="/cards/scan">Scan a card</Link>
      </section>
    );
  }

  const worth = portfolio(mine);
  const measure = byValue && worth.value > 0 ? "value" : "count";
  const to = (key, value) => `/cards?${new URLSearchParams({ ...(category && { category }), [key]: value })}`;
  const groups = (key) => breakdown(mine, key, measure);
  const years = groups("release_year").sort((a, b) => !a.name - !b.name || b.name.localeCompare(a.name));
  const people = category === GPK ? "Characters" : categories.some((g) => g.name === GPK) && !category ? "Players and characters" : "Players";
  const top = mostValuable(mine);
  const special = [
    ["Rookies", "rookie", mine.filter((c) => c.is_rookie).length],
    ["Autographs", "auto", mine.filter((c) => c.is_autograph).length],
    ["Relics", "relic", mine.filter((c) => c.is_relic).length],
    ["Serial numbered", "serial", mine.filter((c) => c.serial_number).length],
    ["Graded or sent", "graded", mine.filter((c) => c.grading_status !== "raw").length],
  ];
  const gained = worth.gain > 0;

  return (
    <section className="ca-dash">
      <h1>Dashboard</h1>
      {search}
      <CategoryPicker cards={cards} value={category} onChange={(v) => setParam("category", v)} />

      <dl className="ca-stats">
        <div><dt>Cards</dt><dd>{whole(mine.length)}</dd></div>
        <div><dt>{people}</dt><dd>{whole(distinct(mine, "player"))}</dd></div>
        <div><dt>Sets</dt><dd>{whole(distinct(mine, "set_name"))}</dd></div>
        {!category && <div><dt>Categories</dt><dd>{whole(categories.length)}</dd></div>}
      </dl>

      {mine.some(inSet) && (
        <section className="ca-panel">
          <h2>Topps Kids binder</h2>
          <p>{fillBinder(mine).filter((p) => p.cards.length).length} of {POCKETS} pockets filled.</p>
          <Link className="ca-more" to="/cards/binder">Open the binder</Link>
        </section>
      )}

      <section className="ca-panel ca-money">
        <h2>Collection value</h2>
        {worth.valued + worth.costed === 0 ? (
          <p className="ca-muted">No values yet. Open any card to look up its value or add what you paid, and your totals will show here.</p>
        ) : (
          <dl className="ca-stats">
            <div>
              <dt>Current value</dt>
              <dd>{worth.valued ? money(worth.value) : "None yet"}</dd>
              {worth.ranged > 0 && <dd>Range {money(worth.low)} to {money(worth.high)}</dd>}
              <dd className="ca-small">{worth.valued} of {cardCount(mine.length)} valued</dd>
            </div>
            <div>
              <dt>What you paid</dt>
              <dd>{worth.costed ? money(worth.paid) : "None yet"}</dd>
              <dd className="ca-small">{worth.costed} of {cardCount(mine.length)} entered</dd>
            </div>
            <div>
              <dt>{worth.gain < 0 ? "Loss" : "Gain"}</dt>
              {worth.compared ? (
                <>
                  <dd className={gained ? "ca-up" : worth.gain < 0 ? "ca-down" : ""}>
                    {gained ? "+" : worth.gain < 0 ? "−" : ""}{money(Math.abs(worth.gain))}
                  </dd>
                  <dd className="ca-small">
                    {worth.percent !== null && `${gained ? "+" : worth.percent < 0 ? "−" : ""}${Math.abs(worth.percent).toFixed(1)}% on `}
                    {cardCount(worth.compared)} with both amounts
                  </dd>
                </>
              ) : (
                <><dd>None yet</dd><dd className="ca-small">Needs a value and a price paid on the same card</dd></>
              )}
            </div>
          </dl>
        )}
      </section>

      <section className="ca-panel">
        <h2>Archive progress</h2>
        <div className="ca-split">
          <Progress label="Photographed" done={mine.filter((c) => c.front_path).length} of={mine.length}
            to={to("show", "nophoto")} action={(n) => `See the ${n} without photos`} />
          <Progress label="Backs photographed" done={mine.filter((c) => c.back_path).length} of={mine.length}
            to={to("show", "noback")} action={(n) => `See the ${n} without backs`} />
          <Progress label="Details confirmed" done={mine.filter((c) => c.needs_check.length === 0).length} of={mine.length}
            to={to("show", "check")} action={(n) => `See the ${n} to check`} />
        </div>
      </section>

      {top.length > 0 && (
        <section className="ca-panel">
          <h2>Most valuable</h2>
          <ol className="ca-top">
            {top.map((c) => (
              <li key={c.id}>
                <Link to={`/cards/${c.id}`}>
                  <span><strong>{c.player}</strong><br />{describe(c)}</span>
                  <span className="ca-bar-number">{money(c.current_value)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {worth.value > 0 && (
        <div className="ca-toggle" role="group" aria-label="Show charts by">
          <button aria-pressed={!byValue} onClick={() => setByValue(false)}>Number of cards</button>
          <button aria-pressed={byValue} onClick={() => setByValue(true)}>Value</button>
        </div>
      )}
      <div className="ca-split">
        {!category && categories.length > 1 && <Bars title="Categories" groups={groups("category")} measure={measure} link={(v) => `/cards?${new URLSearchParams({ category: v })}`} />}
        <Bars key={`p${category}`} title={people} groups={groups("player")} measure={measure} link={(v) => to("player", v)} />
        <Bars key={`s${category}`} title="Sets" groups={groups("set_name")} measure={measure} link={(v) => to("set", v)} />
        <Bars title="Card types" groups={groups("card_type")} measure={measure} link={(v) => to("type", v)} />
        <Bars key={`y${category}`} title="Years" groups={years} measure={measure} link={(v) => to("year", v)} />
        <section className="ca-panel">
          <h2>Special cards</h2>
          <ul className="ca-special">
            {special.map(([name, show, n]) => (
              <li key={show}>{n > 0 ? <Link to={to("show", show)}>{name}</Link> : <span>{name}</span>}<span className="ca-bar-number">{whole(n)}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
