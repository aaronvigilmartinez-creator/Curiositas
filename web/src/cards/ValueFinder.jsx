import { useState } from "react";
import { findPriceMatches, getPrices } from "./cardService";
import { money } from "./fields";
import { estimate, finishes, recordsFor } from "./values";

const COVERED = ["Basketball", "Baseball", "Football", "Soccer", "Hockey"];
const day = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const today = () => new Date().toLocaleDateString("en-CA");
const matchName = (m) => [m.year, m.release, m.set, m.number && `#${m.number}`].filter(Boolean).join(" · ");
const web = (url) => (/^https:\/\//i.test(url ?? "") ? url : null);

export default function ValueFinder({ card, onUse }) {
  const [matches, setMatches] = useState(null);
  const [search, setSearch] = useState("");
  const [ref, setRef] = useState(card.price_ref ?? "");
  const [found, setFound] = useState(null);
  const [finish, setFinish] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function run(name, work) {
    setBusy(name);
    setError("");
    setDone("");
    try {
      await work();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function price(id) {
    const result = await getPrices(id);
    const choices = finishes(recordsFor(card, result).records);
    setRef(id);
    setFound(result);
    setMatches(null);
    // A finish is only chosen for you when it was saved before, or there is just one.
    setFinish(choices.find((f) => f.id === card.price_finish && id === card.price_ref)?.id ?? (choices.length === 1 ? choices[0].id : ""));
  }

  const look = (words = "") => run("find", async () => {
    setFound(null);
    const result = await findPriceMatches(card.id, words);
    if (result.sure) await price(result.sure);
    else setMatches(result.matches);
  });

  if (!COVERED.includes(card.category)) {
    return (
      <section className="ca-panel ca-value">
        <h2>Estimated value</h2>
        <p className="ca-muted">Automatic prices are not available for {card.category || "cards without a category"} yet. You can type a value in below.</p>
      </section>
    );
  }

  const { records, label } = found ? recordsFor(card, found) : { records: [], label: "" };
  const choices = finishes(records);
  const result = finish ? estimate(records, finish) : null;

  const use = () => run("save", async () => {
    await onUse({
      current_value: result.likely, value_low: result.low, value_high: result.high, value_date: today(),
      value_source: `CardSight: ${result.sales} ${label} sales in ${result.days} days`,
      price_ref: ref, price_finish: finish,
    });
    setFound(null);
    setDone("Estimate saved to this card.");
  });

  return (
    <section className="ca-panel ca-value">
      <h2>Estimated value</h2>
      {card.current_value != null && !found && (
        <p>
          <strong className="ca-big">{money(card.current_value)}</strong>
          {card.value_low != null && <><br />Range {money(card.value_low)} to {money(card.value_high)}</>}
          {card.value_date && <><br /><span className="ca-small">As of {day(card.value_date)}{card.value_source ? `. ${card.value_source}` : ""}</span></>}
        </p>
      )}
      {!matches && !found && (
        <div className="ca-actions">
          <button type="button" className="ca-primary" disabled={Boolean(busy)} onClick={() => (ref ? run("find", () => price(ref)) : look())}>
            {busy === "find" ? "Looking…" : card.current_value != null ? "Update value" : "Look up value"}
          </button>
        </div>
      )}

      {matches && (
        <>
          <p><strong>{matches.length > 0 ? "Which one is your card?" : "No match was found."}</strong></p>
          <ul className="ca-picks">
            {matches.map((m) => (
              <li key={m.id}>
                <button type="button" disabled={Boolean(busy)} onClick={() => run("price", () => price(m.id))}>
                  <span><strong>{m.name}</strong><br />{matchName(m)}</span>
                </button>
              </li>
            ))}
          </ul>
          <form className="ca-search" onSubmit={(e) => { e.preventDefault(); look(search); }}>
            <label htmlFor="value-search">Not listed? Search by player, set and year</label>
            <input id="value-search" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button disabled={Boolean(busy) || search.trim().length < 2}>{busy === "find" ? "Searching…" : "Search"}</button>
          </form>
        </>
      )}

      {found && (
        <>
          {choices.length === 0 && <p>No {label} sales were found for this card in the last year. You can type a value in below.</p>}
          {choices.length > 0 && (
            <div className="ca-field">
              <label htmlFor="value-finish">Which finish is yours?</label>
              <select id="value-finish" value={finish} onChange={(e) => setFinish(e.target.value)}>
                <option value="" disabled>Choose a finish</option>
                {choices.map((f) => (
                  <option key={f.id} value={f.id}>{f.name} ({f.sales} {f.sales === 1 ? "sale" : "sales"})</option>
                ))}
              </select>
            </div>
          )}
          {result && (
            <>
              {result.likely !== null ? (
                <p>
                  <strong className="ca-big">{money(result.low)} to {money(result.high)}</strong><br />
                  Most likely around <strong>{money(result.likely)}</strong><br />
                  <span className="ca-small">From {result.sales} {label} sales in the last {result.days} days</span>
                </p>
              ) : (
                <p><strong>Not enough sales for an estimate.</strong> {result.sold.length === 0 ? "None" : `Only ${result.sold.length}`} in the last year.</p>
              )}
              {result.asking !== null && <p className="ca-small">Sellers are asking about {money(result.asking)}. Asking prices are not counted in the estimate.</p>}
              {result.sold.length > 0 && (
                <details>
                  <summary>See recent sales</summary>
                  <ul className="ca-special">
                    {result.sold.slice(0, 10).map((s, i) => (
                      <li key={i}>
                        <span>{web(s.url) ? <a href={web(s.url)} target="_blank" rel="noreferrer">{s.title || s.source}</a> : s.title || s.source}<br /><span className="ca-small">{day(s.date)}</span></span>
                        <span className="ca-bar-number">{money(s.price)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
          <div className="ca-actions">
            {result?.likely != null && (
              <button type="button" className="ca-primary" disabled={Boolean(busy)} onClick={use}>{busy === "save" ? "Saving…" : "Use this estimate"}</button>
            )}
            <button type="button" className="ca-link" disabled={Boolean(busy)} onClick={() => look()}>Not the right card? Choose again</button>
          </div>
        </>
      )}
      {done && <p role="status" className="ca-done">{done}</p>}
      {error && <p role="alert" className="ca-error">{error}</p>}
    </section>
  );
}
