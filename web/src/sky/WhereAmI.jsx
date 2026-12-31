import { useState } from "react";

export default function WhereAmI({ sky }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="where">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Where am I?</button>
      {open && (
        <div className="where-card" role="status">
          <p><strong>You’ve drifted near {sky.at}.</strong> {sky.d}</p>
          <p className="where-credit">Seen by the {sky.by}. {sky.c}. Darkened and cropped here. <a href={sky.u} target="_blank" rel="noreferrer">See it at NASA</a>. NASA doesn’t endorse this site.</p>
        </div>
      )}
    </div>
  );
}
