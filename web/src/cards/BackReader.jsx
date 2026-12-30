import { useState } from "react";
import { identifyCard, loadPhoto } from "./cardService";
import { applyScan, compareScan } from "./fields";

// Reads the card's photos again and shows what would change. Nothing is saved until you say so.
export default function BackReader({ card, photos, readForm, onUse }) {
  const [result, setResult] = useState(null);
  const [chosen, setChosen] = useState(new Set());
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  if (!photos.back && !card.back_path) return null;

  async function run(name, work) {
    setBusy(name);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  const read = () => run("read", async () => {
    const back = photos.back ?? await loadPhoto(card.back_path);
    const front = photos.front ?? (card.front_path ? await loadPhoto(card.front_path) : null);
    const scan = await identifyCard(front ? { front, back } : { front: back });
    const current = readForm();
    const changes = compareScan(current, scan);
    setResult({ scan, changes });
    setChosen(new Set(changes.found.filter((f) => f.use).map((f) => f.key)));
  });

  const use = () => run("save", async () => {
    await onUse(applyScan(readForm(), result.scan, result.changes, chosen));
    setResult(null);
  });

  const toggle = (key) => setChosen((set) => {
    const next = new Set(set);
    if (!next.delete(key)) next.add(key);
    return next;
  });

  const { found, settled } = result?.changes ?? { found: [], settled: [] };
  return (
    <section className="ca-panel ca-value">
      <h2>Details from the photos</h2>
      {!result && (
        <>
          <p className="ca-muted">Read the back to fill in the card number, year and other missing details.</p>
          <button type="button" className="ca-primary" disabled={Boolean(busy)} onClick={read}>{busy ? "Reading…" : "Read the back"}</button>
        </>
      )}
      {result && (
        <>
          {found.length > 0 ? (
            <fieldset className="ca-to">
              <legend>Which of these should be used?</legend>
              {found.map((f) => (
                <label key={f.key} className={chosen.has(f.key) ? "ca-option ca-option-on" : "ca-option"}>
                  <input type="checkbox" checked={chosen.has(f.key)} disabled={Boolean(busy)} onChange={() => toggle(f.key)} />
                  <span>
                    <strong>{f.label}: {f.read}</strong>
                    {f.now && <><br />Now: {f.now}</>}
                    {f.unsure && <><br /><span className="ca-check">The AI is not certain about this one.</span></>}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p>Everything on the card matches what you have.</p>
          )}
          {settled.length > 0 && <p className="ca-small">{settled.length} {settled.length === 1 ? "detail" : "details"} you were asked to check {settled.length === 1 ? "was" : "were"} confirmed.</p>}
          <div className="ca-actions">
            <button type="button" className="ca-primary" disabled={Boolean(busy)} onClick={use}>{busy === "save" ? "Saving…" : "Save to this card"}</button>
            <button type="button" className="ca-link" disabled={Boolean(busy)} onClick={() => setResult(null)}>Cancel</button>
          </div>
        </>
      )}
      {error && <p role="alert" className="ca-error">{error}</p>}
    </section>
  );
}
