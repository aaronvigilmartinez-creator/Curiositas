export const CARD_TYPES = ["Base", "Insert", "Parallel", "Relic", "Autograph", "On-demand", "Novelty"];

export const DETAIL_FIELDS = [
  ["player", "Player or subject"],
  ["team", "Team"],
  ["category", "Category"],
  ["release_year", "Year"],
  ["set_name", "Set"],
  ["card_name", "Card or insert"],
  ["card_type", "Type"],
  ["parallel", "Parallel or finish"],
  ["card_number", "Card number"],
  ["serial_number", "Serial number"],
];
export const FLAGS = [
  ["is_rookie", "Rookie"],
  ["is_autograph", "Autograph"],
  ["is_relic", "Relic"],
];
export const VALUE_FIELDS = [
  ["purchase_price", "What you paid ($)", "money"],
  ["purchase_date", "Date bought", "date"],
  ["current_value", "Current value ($)", "money"],
  ["value_date", "Value as of", "date"],
  ["value_source", "Value source"],
];
export const GRADING_FIELDS = [
  ["grading_company", "Grading company"],
  ["grade", "Grade"],
  ["cert_number", "Cert number"],
];

const TEXT = [
  ...DETAIL_FIELDS.map(([k]) => k),
  ...VALUE_FIELDS.map(([k]) => k),
  ...GRADING_FIELDS.map(([k]) => k),
  "storage_location",
  "notes",
];
const MONEY = ["purchase_price", "current_value"];

export function toForm(card = {}) {
  const form = { needs_check: card.needs_check ?? [], grading_status: card.grading_status || "raw" };
  TEXT.forEach((k) => (form[k] = card[k] == null ? "" : String(card[k])));
  FLAGS.forEach(([k]) => (form[k] = Boolean(card[k])));
  if (!card.grading_status && form.grade) form.grading_status = "graded";
  return form;
}

export function toRow(form) {
  if (!form.player.trim()) throw new Error("Add a player or subject before saving.");
  const row = { grading_status: form.grading_status, needs_check: form.needs_check };
  TEXT.forEach((k) => (row[k] = form[k].trim() || null));
  FLAGS.forEach(([k]) => (row[k] = form[k]));
  MONEY.forEach((k) => {
    if (row[k] === null) return;
    const amount = Number(row[k].replace(/[$,\s]/g, ""));
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error("Prices need to be plain numbers, such as 12.50.");
    }
    row[k] = amount;
  });
  return row;
}

export const money = (n) =>
  Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });

export const describe = (c) =>
  [c.release_year, c.set_name, c.card_name, c.parallel].filter(Boolean).join(" · ");

// Details the scan found that the saved card does not have yet. Never overwrites.
export function fillBlanks(card, scan) {
  const changes = {};
  TEXT.forEach((k) => {
    if (!card[k] && scan[k]) changes[k] = scan[k];
  });
  if (changes.grade && (card.grading_status ?? "raw") === "raw") changes.grading_status = "graded";
  const unsure = (scan.needs_check ?? []).filter((k) => k in changes);
  changes.needs_check = [
    ...new Set([...(card.needs_check ?? []).filter((k) => !(k in changes)), ...unsure]),
  ];
  return changes;
}

// Player A to Z, then oldest year first. Cards with no year come last for that player.
export const byPlayerThenYear = (a, b) =>
  a.player.localeCompare(b.player, "en", { sensitivity: "base" }) ||
  (a.release_year || "9999").localeCompare(b.release_year || "9999") ||
  (a.set_name || "").localeCompare(b.set_name || "") ||
  (a.card_name || "").localeCompare(b.card_name || "") ||
  a.id.localeCompare(b.id);
