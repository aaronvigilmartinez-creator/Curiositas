import { useImperativeHandle, useState } from "react";
import { CARD_TYPES, CATEGORIES, DETAIL_FIELDS, FLAGS, GRADING_FIELDS, VALUE_FIELDS, fitFields, toForm, toRow } from "./fields";

export default function CardForm({ initial, saveLabel, busy, onSave, children, handle }) {
  const [form, setForm] = useState(() => toForm(initial));
  const [error, setError] = useState("");
  // Lets the value finder fill in fields without losing other unsaved edits.
  useImperativeHandle(handle, () => ({
    read: () => form,
    fill: (values) => setForm((f) => {
      const known = toForm(values);
      return { ...f, ...Object.fromEntries(Object.keys(values).filter((k) => k in f).map((k) => [k, known[k]])) };
    }),
  }), [form]);

  const set = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: value,
      needs_check: f.needs_check.filter((k) => k !== key),
    }));
  const confirm = (key) =>
    setForm((f) => ({ ...f, needs_check: f.needs_check.filter((k) => k !== key) }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      await onSave(toRow(form));
    } catch (e) {
      setError(e.message);
    }
  }

  const input = ([key, label, kind]) => {
    const flagged = form.needs_check.includes(key);
    const id = `card-${key}`;
    const choices = { card_type: CARD_TYPES, category: CATEGORIES }[key];
    return (
      <div key={key} className={flagged ? "ca-field ca-flagged" : "ca-field"}>
        <label htmlFor={id}>{label}</label>
        {choices ? (
          <select id={id} value={form[key]} onChange={(e) => set(key, e.target.value)}>
            <option value="">Not set</option>
            {form[key] && !choices.includes(form[key]) && <option>{form[key]}</option>}
            {choices.map((t) => <option key={t}>{t}</option>)}
          </select>
        ) : (
          <input
            id={id}
            type={kind === "date" ? "date" : "text"}
            inputMode={kind === "money" ? "decimal" : undefined}
            value={form[key]}
            onChange={(e) => set(key, e.target.value)}
          />
        )}
        {flagged && (
          <button type="button" className="ca-link" onClick={() => confirm(key)}>
            Please check. Mark as correct
          </button>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={submit} className="ca-form">
      {children}
      <h2>Card details</h2>
      <div className="ca-grid">{fitFields(DETAIL_FIELDS, form).map(input)}</div>
      <div className="ca-checks">
        {fitFields(FLAGS, form).map(([key, label]) => (
          <label key={key}>
            <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />
            {label}
          </label>
        ))}
      </div>

      <h2>Value and cost</h2>
      <div className="ca-grid">{VALUE_FIELDS.map(input)}</div>

      <h2>Grading and location</h2>
      <div className="ca-grid">
        <div className="ca-field">
          <label htmlFor="card-grading_status">Status</label>
          <select id="card-grading_status" value={form.grading_status} onChange={(e) => set("grading_status", e.target.value)}>
            <option value="raw">Not graded</option>
            <option value="submitted">Sent for grading</option>
            <option value="graded">Graded</option>
          </select>
        </div>
        {form.grading_status !== "raw" && GRADING_FIELDS.map(input)}
        {input(["storage_location", "Box, binder or shelf"])}
      </div>

      <div className="ca-field">
        <label htmlFor="card-notes">Notes</label>
        <textarea id="card-notes" rows="3" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </div>

      {error && <p role="alert" className="ca-error">{error}</p>}
      <button className="ca-primary" disabled={busy}>{busy ? "Saving…" : saveLabel}</button>
    </form>
  );
}
