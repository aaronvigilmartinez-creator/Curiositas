import { useEffect, useMemo, useState } from "react";
import OutlineEditor from "./OutlineEditor";
import { loadPhoto } from "./cardService";
import { cutCard, prepareGroupPhoto } from "./image";
import { startOutline, trimToCard, wholePhoto } from "./trim";

const useUrl = (blob) => {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  return url;
};

export default function PhotoPicker({ label, photo, currentUrl, currentPath, onPhoto }) {
  const [source, setSource] = useState(null);
  const [box, setBox] = useState(null);
  const [adjusting, setAdjusting] = useState(false);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const preview = useUrl(photo);
  const sourceUrl = useUrl(source);

  async function run(name, work) {
    setBusy(name);
    setError("");
    setNote("");
    setAdjusting(false);
    try {
      await work();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  // A new photo is always kept, even when the card's edges can't be found.
  async function trim(full, keepWhole) {
    setSource(full);
    setBox(null);
    let found = null;
    let problem = "";
    try {
      found = await trimToCard(full);
    } catch (e) {
      problem = e.message;
    }
    if (found) {
      setBox(found.box);
      onPhoto(found.photo);
      return;
    }
    if (keepWhole) onPhoto(await wholePhoto(full));
    setNote(`${problem || "The card's edges couldn't be found."} ${keepWhole ? "The whole photo is kept." : "Nothing was changed."} You can set the outline yourself.`);
  }

  function choose(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (file) run("trim", async () => trim(await prepareGroupPhoto(file), true));
  }

  const zoom = () => run("trim", async () => trim(await loadPhoto(currentPath), false));
  const recut = () => run("cut", async () => onPhoto(await cutCard(source, box)));

  function adjust() {
    if (!box) setBox(startOutline());
    setNote("");
    setAdjusting(true);
  }

  const shown = preview || currentUrl;
  return (
    <div className={adjusting ? "ca-picker ca-picker-wide" : "ca-picker"}>
      {!adjusting && (
        <label className="ca-photo">
          {busy ? <span role="status">Finding the card…</span> : shown ? <img src={shown} alt={`${label} of card`} /> : <span>Add {label.toLowerCase()} photo</span>}
          <input type="file" accept="image/*" onChange={choose} disabled={Boolean(busy)} aria-label={`${label} photo`} />
        </label>
      )}
      {adjusting && box && (
        <>
          <p className="ca-small">Drag the corners to the card’s edges.</p>
          <OutlineEditor single url={sourceUrl} boxes={[box]} onChange={(next) => setBox((b) => next([b])[0])} disabled={Boolean(busy)} />
          <div className="ca-actions">
            <button type="button" className="ca-primary" onClick={recut}>Use this outline</button>
            <button type="button" className="ca-link" onClick={() => setAdjusting(false)}>Cancel</button>
          </div>
        </>
      )}
      {!adjusting && !busy && shown && (
        <>
          <p className="ca-small">{label}. Tap to replace</p>
          {source ? (
            <button type="button" className="ca-link" onClick={adjust}>Adjust the outline</button>
          ) : currentPath && !photo && (
            <button type="button" className="ca-link" onClick={zoom}>Zoom in on the card</button>
          )}
        </>
      )}
      {note && <p role="status" className="ca-check">{note}</p>}
      {error && <p role="alert" className="ca-error">{error}</p>}
    </div>
  );
}
