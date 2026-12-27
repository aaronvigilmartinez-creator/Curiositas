import { useEffect, useMemo, useState } from "react";
import { preparePhoto } from "./image";

export default function PhotoPicker({ label, photo, currentUrl, onPhoto }) {
  const [error, setError] = useState("");
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  async function choose(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      onPhoto(await preparePhoto(file));
    } catch (e) {
      setError(e.message);
    }
  }

  const shown = preview || currentUrl;
  return (
    <div>
      <label className="ca-photo">
        {shown ? <img src={shown} alt={`${label} of card`} /> : <span>Add {label.toLowerCase()} photo</span>}
        <input type="file" accept="image/*" onChange={choose} aria-label={`${label} photo`} />
      </label>
      {shown && <p className="ca-small">{label}. Tap to replace</p>}
      {error && <p role="alert" className="ca-error">{error}</p>}
    </div>
  );
}
