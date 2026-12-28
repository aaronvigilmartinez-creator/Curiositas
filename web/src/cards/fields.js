export const CARD_TYPES = ["Base", "Insert", "Parallel", "Relic", "Autograph", "On-demand", "Novelty"];

// Keep in step with CATEGORIES in supabase/functions/identify-card.
export const CATEGORIES = [
  "Basketball", "Baseball", "Football", "Soccer", "Golf", "Hockey", "Garbage Pail Kids", "Other",
];

export const DETAIL_FIELDS = [
  ["category", "Category"],
  ["player", "Player or subject"],
  ["team", "Team"],
  ["release_year", "Year"],
  ["set_name", "Set"],
  ["card_name", "Card or insert"],
  ["card_type", "Type"],
  ["parallel", "Parallel or finish"],
  ["card_number", "Card number"],
  ["version", "Version"],
  ["serial_number", "Serial number"],
];
export const FLAGS = [
  ["is_rookie", "Rookie"],
  ["is_autograph", "Autograph"],
  ["is_relic", "Relic"],
];

// Names that fit each kind of card. null leaves a field out, unless the card already has something in it.
const WORDING = {
  Soccer: { team: "Club or country" },
  Golf: { team: "Tour or team" },
  "Garbage Pail Kids": {
    player: "Character name", team: null, set_name: "Series", card_name: "Card type or theme",
    version: "Version (A, B or C)", is_rookie: null,
  },
};
export const fitFields = (list, card) =>
  list.flatMap(([key, label, ...rest]) => {
    const words = { version: null, ...WORDING[card.category] };
    if (!(key in words)) return [[key, label, ...rest]];
    if (words[key]) return [[key, words[key], ...rest]];
    return card[key] ? [[key, label, ...rest]] : [];
  });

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
  if (row.version) row.version = row.version.toUpperCase();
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
  [c.release_year, c.set_name, c.card_name, c.parallel, c.version && `Version ${c.version}`].filter(Boolean).join(" · ");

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
