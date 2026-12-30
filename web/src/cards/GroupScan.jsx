import { useEffect, useMemo, useState } from "react";
import CardForm from "./CardForm";
import OutlineEditor from "./OutlineEditor";
import ScanTabs from "./ScanTabs";
import { createCard, findCards, identifyCard, updateCard } from "./cardService";
import { describe, fillBlanks, toForm, toRow } from "./fields";
import { cutCard, prepareGroupPhoto } from "./image";
import { planGroup } from "./match";

const AT_ONCE = 3;
const MARGIN = 0.02;
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// A little room on each side, so a slightly tight outline does not cut off an edge.
const loosen = (box) => {
  const x = (box.x2 - box.x1) * MARGIN;
  const y = (box.y2 - box.y1) * MARGIN;
  return {
    ...box,
    id: crypto.randomUUID(),
    x1: Math.max(0, box.x1 - x), y1: Math.max(0, box.y1 - y),
    x2: Math.min(1, box.x2 + x), y2: Math.min(1, box.y2 + y),
  };
};

function CardPhoto({ blob, alt }) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return <img src={url} alt={alt} />;
}

const label = (c) => [describe(c), c.serial_number].filter(Boolean).join(" · ") || c.player;

// Asks where one photo should go. "picking" means the full list is open and nothing is chosen yet.
function Destination({ number, item, plan, disabled, onChange }) {
  const { choice, options, suggested, note } = plan;
  const option = (checked, values, text, off = false) => (
    <label className={checked ? "ca-option ca-option-on" : "ca-option"}>
      <input type="radio" name={`to-${item.id}`} checked={checked} disabled={disabled || off} onChange={() => onChange(values)} />
      <span>{text}</span>
    </label>
  );
  const elsewhere = options.filter((c) => c.id !== suggested?.id);
  return (
    <fieldset className="ca-to">
      <legend>Where should photo {number} go?</legend>
      {suggested && option(
        !item.picking && choice === suggested.id,
        { choice: suggested.id, picking: false },
        <>Add it to this card on my list:<br /><strong>{label(suggested)}</strong></>
      )}
      {elsewhere.length > 0 && option(
        Boolean(item.picking),
        { choice: "skip", picking: true },
        suggested ? "Add it to a different card on my list" : "Add it to a card on my list"
      )}
      {item.picking && (
        <select
          aria-label={`Card on my list for photo ${number}`}
          value=""
          disabled={disabled}
          onChange={(e) => onChange({ choice: e.target.value, picking: false })}
        >
          <option value="" disabled>Choose a card</option>
          {options.map((c) => <option key={c.id} value={c.id}>{label(c)}</option>)}
        </select>
      )}
      {option(
        !item.picking && choice === "new",
        { choice: "new", picking: false },
        "It is not on my list. Add a new card",
        !item.draft.player
      )}
      {option(!item.picking && choice === "skip", { choice: "skip", picking: false }, "Do not save this photo")}
      {note && !item.picking && <p className="ca-check">{note}</p>}
    </fieldset>
  );
}

export default function GroupScan({ cards, onSaved }) {
  const [side, setSide] = useState("front");
  const [photo, setPhoto] = useState(null);
  const [boxes, setBoxes] = useState(null);
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const url = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const change = (id, values) =>
    setItems((list) => list?.map((i) => (i.id === id ? { ...i, ...values } : i)) ?? null);

  function reset() {
    setPhoto(null);
    setBoxes(null);
    setItems(null);
    setEditing(null);
    setError("");
  }

  async function find(source) {
    setBusy("find");
    setError("");
    try {
      const found = await findCards(source);
      setBoxes(found.map(loosen));
      if (found.length === 0) setError("No cards were found. Try a clearer photo, or add the outlines yourself.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function choose(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    reset();
    setDone("");
    setBusy("find");
    try {
      const prepared = await prepareGroupPhoto(file);
      setPhoto(prepared);
      await find(prepared);
    } catch (e) {
      setError(e.message);
      setBusy("");
    }
  }

  async function readOne(item) {
    change(item.id, { status: "reading", error: "" });
    try {
      change(item.id, { status: "ready", draft: await identifyCard({ front: item.front }) });
    } catch (e) {
      change(item.id, { status: "failed", error: e.message });
    }
  }

  async function readAll() {
    setBusy("read");
    setError("");
    try {
      const list = [];
      for (const box of boxes) {
        list.push({ id: box.id, front: await cutCard(photo, box), status: "waiting", draft: null, choice: "", error: "" });
      }
      setItems(list);
      window.scrollTo({ top: 0 });
      const queue = [...list];
      const worker = async () => {
        while (queue.length > 0) await readOne(queue.shift());
      };
      await Promise.all(Array.from({ length: AT_ONCE }, worker));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  const plan = items ? planGroup(items, cards, `${side}_path`) : [];
  const toSave = items
    ? items.map((item, i) => ({ item, choice: plan[i].choice }))
      .filter(({ item, choice }) => item.status === "ready" && choice !== "skip")
    : [];
  const adding = toSave.filter(({ choice }) => choice === "new").length;
  const picking = items?.some((i) => i.picking) ?? false;
  const savedBefore = items?.filter((i) => i.status === "saved") ?? [];

  async function saveAll() {
    setBusy("save");
    setError("");
    setEditing(null);
    // Lock in what is on screen, so saving one card cannot change the plan for the next.
    toSave.forEach(({ item, choice }) => change(item.id, { choice }));
    const results = savedBefore.map((i) => i.choice);
    let failed = 0;
    for (const { item, choice } of toSave) {
      try {
        const listed = cards.find((c) => c.id === choice);
        const saved = listed
          ? await updateCard(listed, fillBlanks(listed, item.draft), { [side]: item.front })
          : await createCard(toRow(toForm(item.draft)), { [side]: item.front });
        onSaved(saved);
        change(item.id, { status: "saved", error: "" });
        results.push(choice);
      } catch (e) {
        failed += 1;
        change(item.id, { error: e.message });
      }
    }
    setBusy("");
    window.scrollTo({ top: 0 });
    if (failed > 0) {
      setError(`${count(failed, "card")} could not be saved. The rest are done. Tap Save to try again.`);
      return;
    }
    const added = results.filter((c) => c === "new").length;
    const left = items.length - results.length;
    reset();
    setDone([
      `${side === "front" ? "Photos" : "Backs"} added to ${count(results.length - added, "listed card")}`,
      `${count(added, "new card")} saved`,
      left ? `${left} left out` : "",
    ].filter(Boolean).join(", ") + ".");
  }

  const waiting = items?.filter((i) => i.status === "waiting" || i.status === "reading").length ?? 0;

  return (
    <section>
      <ScanTabs />
      <h1>Scan a group photo</h1>
      {!items && (
        <>
          <div className="ca-toggle" role="group" aria-label="Which side is in the photo">
            {[["front", "Fronts"], ["back", "Backs"]].map(([value, name]) => (
              <button key={value} type="button" aria-pressed={side === value} disabled={Boolean(busy)} onClick={() => { setSide(value); setDone(""); }}>{name}</button>
            ))}
          </div>
          <p className="ca-muted">
            {side === "front"
              ? "Lay the cards flat with a small gap between them. Up to about 10 works best."
              : "Lay the cards face down with a small gap between them. Each back is matched to a card on your list, and missing details such as the card number are filled in."}
          </p>
        </>
      )}
      {done && <p role="status" className="ca-done">{done}</p>}
      {error && <p role="alert" className="ca-error">{error}</p>}

      {!items && (
        <>
          <div className="ca-actions">
            <label className={photo ? "ca-button" : "ca-button ca-primary"}>
              {photo ? "Use a different photo" : "Choose or take a photo"}
              <input type="file" accept="image/*" onChange={choose} disabled={Boolean(busy)} aria-label="Group photo" />
            </label>
            {photo && !boxes && !busy && (
              <>
                <button className="ca-primary" onClick={() => find(photo)}>Try again</button>
                <button onClick={() => { setBoxes([]); setError(""); }}>Outline the cards myself</button>
              </>
            )}
          </div>
          {busy === "find" && <p role="status">Looking for cards…</p>}
          {photo && !boxes && <img className="ca-group-photo" src={url} alt="Your group photo" />}
          {boxes && (
            <>
              <p role="status"><strong>{count(boxes.length, "card")} outlined.</strong> Check that each card has one outline around it.</p>
              <OutlineEditor url={url} boxes={boxes} onChange={setBoxes} disabled={Boolean(busy)} />
              <div className="ca-actions">
                <button className="ca-primary" onClick={readAll} disabled={Boolean(busy) || boxes.length === 0}>
                  {busy === "read" ? "Preparing…" : `Read ${count(boxes.length, "card")}`}
                </button>
                <span className="ca-small">Each card counts as one scan.</span>
              </div>
            </>
          )}
        </>
      )}

      {items && (
        <>
          <p role="status" className="ca-muted">
            {waiting > 0
              ? `Reading ${items.length - waiting + 1} of ${items.length}. Keep this page open.`
              : "Check where each photo will go, then save. If a card is already on your list, add the photo to it so you do not get a duplicate."}
          </p>
          <ol className="ca-review">
            {items.map((item, i) => (
              <li key={item.id}>
                <CardPhoto blob={item.front} alt={`Card ${i + 1}`} />
                <div>
                  {(item.status === "waiting" || item.status === "reading") && <p className="ca-muted">{item.status === "reading" ? "Reading…" : "Waiting…"}</p>}
                  {item.status === "failed" && (
                    <>
                      <p className="ca-error">{item.error}</p>
                      <button onClick={() => readOne(item)}>Try again</button>
                    </>
                  )}
                  {item.draft && (
                    <>
                      <strong>{item.draft.player || "Unknown player"}</strong>
                      <p>{[describe(item.draft), item.draft.serial_number].filter(Boolean).join(" · ")}</p>
                    </>
                  )}
                  {item.status === "saved" && <p className="ca-small">Saved</p>}
                  {item.status === "ready" && (
                    <>
                      <Destination
                        number={i + 1}
                        item={item}
                        plan={plan[i]}
                        disabled={busy === "save"}
                        onChange={(values) => change(item.id, values)}
                      />
                      {item.error && <p className="ca-error">{item.error}</p>}
                      <button className="ca-link" disabled={busy === "save"} onClick={() => setEditing(editing === item.id ? null : item.id)}>
                        {editing === item.id ? "Close details" : "Edit details"}
                      </button>
                    </>
                  )}
                </div>
                {editing === item.id && (
                  <div className="ca-review-form">
                    <CardForm
                      initial={item.draft}
                      saveLabel="Use these details"
                      onSave={(row) => { change(item.id, { draft: row }); setEditing(null); }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
          {waiting === 0 && toSave.length > 0 && (
            <p className="ca-summary">
              {count(toSave.length - adding, "photo")} will go to cards already on your list.{" "}
              {adding > 0 ? <strong>{count(adding, "new card")} will be added.</strong> : "No new cards will be added."}
            </p>
          )}
          {picking && <p className="ca-check">Choose a card from your list for each photo before saving.</p>}
          <div className="ca-actions">
            <button className="ca-primary" onClick={saveAll} disabled={Boolean(busy) || waiting > 0 || picking || toSave.length === 0}>
              {busy === "save" ? "Saving…" : `Save ${count(toSave.length, "card")}`}
            </button>
            <button className="ca-link" onClick={reset} disabled={Boolean(busy)}>Discard this photo</button>
          </div>
        </>
      )}
    </section>
  );
}
