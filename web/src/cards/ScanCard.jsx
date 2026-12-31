import { useState } from "react";
import CardForm from "./CardForm";
import PhotoPicker from "./PhotoPicker";
import ScanTabs from "./ScanTabs";
import { createCard, identifyCard, updateCard } from "./cardService";
import { describe, fillBlanks } from "./fields";
import { findMatches } from "./match";

export default function ScanCard({ cards, onSaved }) {
  const [photos, setPhotos] = useState({});
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const matches = draft ? findMatches(draft, cards) : [];

  async function read() {
    setBusy("read");
    setError("");
    setDone("");
    try {
      setDraft(await identifyCard(photos));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function finish(work, message) {
    setBusy("save");
    setError("");
    try {
      const saved = await work();
      onSaved(saved);
      setPhotos({});
      setDraft(null);
      setDone(message);
      window.scrollTo({ top: 0 });
    } finally {
      setBusy("");
    }
  }

  const attach = (card) =>
    finish(() => updateCard(card, fillBlanks(card, draft), photos), `Photos added to ${card.player}. Ready for the next card.`)
      .catch((e) => setError(e.message));

  return (
    <section>
      <ScanTabs />
      <h1>Scan a card</h1>
      <p className="ca-muted">Take a photo of one card and avoid glare. The background is trimmed away for you. The back is optional but gives better results.</p>
      {done && <p role="status" className="ca-done">{done}</p>}

      <div className="ca-photos">
        <PhotoPicker label="Front" photo={photos.front} onPhoto={(front) => setPhotos((p) => ({ ...p, front }))} />
        <PhotoPicker label="Back" photo={photos.back} onPhoto={(back) => setPhotos((p) => ({ ...p, back }))} />
      </div>

      {error && <p role="alert" className="ca-error">{error}</p>}

      {!draft && photos.front && (
        <div className="ca-actions">
          <button className="ca-primary" onClick={read} disabled={Boolean(busy)}>
            {busy === "read" ? "Reading card…" : "Read this card"}
          </button>
          <button onClick={() => setDraft({})} disabled={Boolean(busy)}>Fill it in myself</button>
        </div>
      )}

      {draft && (
        <CardForm
          initial={draft}
          busy={busy === "save"}
          saveLabel="Save as a new card"
          onSave={(row) => finish(() => createCard(row, photos), `${row.player} saved. Ready for the next card.`)}
        >
          {matches.length > 0 && (
            <div className="ca-matches">
              <h2>You may already have this card</h2>
              <p className="ca-muted">If this is one you already listed, add these photos to it. Blank details are filled in and nothing you entered is changed. If it is another copy, save it as new below.</p>
              {matches.map((card) => (
                <div key={card.id} className="ca-match">
                  <span>
                    <strong>{card.player}</strong><br />
                    {describe(card)}{card.serial_number ? ` · ${card.serial_number}` : ""}
                  </span>
                  {card.front_path
                    ? <span className="ca-small">Has photos</span>
                    : <button type="button" disabled={Boolean(busy)} onClick={() => attach(card)}>Add photos</button>}
                </div>
              ))}
            </div>
          )}
        </CardForm>
      )}
      {draft && (
        <button className="ca-link" disabled={Boolean(busy)} onClick={() => { setDraft(null); setPhotos({}); }}>
          Discard this scan
        </button>
      )}
    </section>
  );
}
