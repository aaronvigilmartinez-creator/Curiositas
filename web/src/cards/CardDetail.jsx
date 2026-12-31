import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BackReader from "./BackReader";
import CardForm from "./CardForm";
import PhotoPicker from "./PhotoPicker";
import ValueFinder from "./ValueFinder";
import { deleteCard, photoUrls, updateCard } from "./cardService";
import { describe, toRow } from "./fields";

// If these change, an earlier price match may be for a different card.
const IDENTITY = ["player", "category", "release_year", "set_name", "card_name", "card_number", "version"];

export default function CardDetail({ cards, onSaved, onDeleted }) {
  const { id } = useParams();
  const card = cards.find((c) => c.id === id);
  if (!card) return <p>That card isn't in your archive.</p>;
  return <Detail key={card.id} card={card} onSaved={onSaved} onDeleted={onDeleted} />;
}

function Detail({ card, onSaved, onDeleted }) {
  const navigate = useNavigate();
  const [urls, setUrls] = useState({});
  const [photos, setPhotos] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const form = useRef(null);
  const { front_path: front, back_path: back } = card;

  useEffect(() => {
    photoUrls([front, back]).then(setUrls).catch((e) => setMessage(e.message));
  }, [front, back]);

  async function save(row) {
    setBusy(true);
    setMessage("");
    const changes = { ...row };
    if (IDENTITY.some((k) => (row[k] ?? "") !== (card[k] ?? ""))) Object.assign(changes, { price_ref: null, price_finish: null });
    // A range belongs to the estimate it came with, not to a value typed in by hand.
    if (Number(row.current_value ?? NaN) !== Number(card.current_value ?? NaN)) Object.assign(changes, { value_low: null, value_high: null });
    try {
      onSaved(await updateCard(card, changes, photos));
      setPhotos({});
      setMessage("Changes saved.");
    } finally {
      setBusy(false);
    }
  }

  async function savePhotos() {
    setBusy(true);
    setMessage("");
    try {
      onSaved(await updateCard(card, {}, photos));
      setPhotos({});
      setMessage("Photos saved.");
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEstimate(values) {
    onSaved(await updateCard(card, values));
    form.current?.fill(values);
  }

  async function saveScan(values) {
    const row = toRow({ ...form.current.read(), ...values });
    await save(row);
    form.current?.fill(row);
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteCard(card);
      navigate("/cards", { replace: true });
      onDeleted(card.id);
    } catch (e) {
      setMessage(e.message);
      setBusy(false);
    }
  }

  return (
    <section>
      <button className="ca-link" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/cards"))}>
        Back to cards
      </button>
      <h1>{card.player}</h1>
      <p className="ca-muted">{describe(card)}</p>
      <div className="ca-photos">
        <PhotoPicker label="Front" photo={photos.front} currentUrl={urls[front]} currentPath={front} onPhoto={(p) => setPhotos((x) => ({ ...x, front: p }))} />
        <PhotoPicker label="Back" photo={photos.back} currentUrl={urls[back]} currentPath={back} onPhoto={(p) => setPhotos((x) => ({ ...x, back: p }))} />
      </div>
      {(photos.front || photos.back) && (
        <div className="ca-actions">
          <button className="ca-primary" disabled={busy} onClick={savePhotos}>{busy ? "Saving…" : photos.front && photos.back ? "Save these photos" : "Save this photo"}</button>
          <span className="ca-small">This replaces the photo saved now.</span>
        </div>
      )}
      <BackReader card={card} photos={photos} readForm={() => form.current.read()} onUse={saveScan} />
      <ValueFinder key={IDENTITY.map((k) => card[k]).join("|")} card={card} onUse={saveEstimate} />
      <CardForm handle={form} initial={card} saveLabel="Save changes" busy={busy} onSave={save} />
      {message && <p role="status">{message}</p>}
      <div className="ca-foot">
        {confirming ? (
          <p>
            Delete this card and its photos? This can't be undone.{" "}
            <button className="ca-danger" disabled={busy} onClick={remove}>Delete card</button>{" "}
            <button disabled={busy} onClick={() => setConfirming(false)}>Keep it</button>
          </p>
        ) : (
          <button className="ca-link" onClick={() => setConfirming(true)}>Delete this card</button>
        )}
      </div>
    </section>
  );
}
