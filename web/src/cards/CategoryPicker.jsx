import { CATEGORIES } from "./fields";

// Every category is always shown, so empty ones can be found too.
export default function CategoryPicker({ cards, value, onChange }) {
  const count = (name) => cards.filter((c) => c.category === name).length;
  const extra = [...new Set(cards.map((c) => c.category).filter((c) => c && !CATEGORIES.includes(c)))].sort();
  const option = (name, label, n) => (
    <button key={name} type="button" aria-pressed={value === name} onClick={() => onChange(name)}>
      {label} <span>{n}</span>
    </button>
  );
  return (
    <div className="ca-categories" role="group" aria-label="Card category">
      {option("", "All", cards.length)}
      {[...CATEGORIES, ...extra].map((name) => option(name, name, count(name)))}
    </div>
  );
}
