import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import CardForm from "./CardForm";
import PhotoPicker from "./PhotoPicker";
import { deleteCard, photoUrls, updateCard } from "./cardService";
import { describe } from "./fields";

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
  const { front_path: front, back_path: back } = card;

  useEffect(() => {
    photoUrls([front, back]).then(setUrls).catch((e) => setMessage(e.message));
  }, [front, back]);

  async function save(row) {
    setBusy(true);
    setMessage("");
    try {
      onSaved(await updateCard(card, row, photos));
      setPhotos({});
      setMessage("Changes saved.");
    } finally {
      setBusy(false);
    }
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
        <PhotoPicker label="Front" photo={photos.front} currentUrl={urls[front]} onPhoto={(p) => setPhotos((x) => ({ ...x, front: p }))} />
        <PhotoPicker label="Back" photo={photos.back} currentUrl={urls[back]} onPhoto={(p) => setPhotos((x) => ({ ...x, back: p }))} />
      </div>
      <CardForm initial={card} saveLabel="Save changes" busy={busy} onSave={save} />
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
