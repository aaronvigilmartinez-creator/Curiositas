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
  const doubted = scan.needs_check ?? [];
  // A detail you were asked to check is settled once a clear scan reads the same thing.
  const agreed = (k) => Boolean(scan[k]) && alike(card[k], scan[k]) && !doubted.includes(k);
  changes.needs_check = [...new Set([
    ...(card.needs_check ?? []).filter((k) => !(k in changes) && !agreed(k)),
    ...doubted.filter((k) => k in changes),
  ])];
  return changes;
}

export const alike = (a, b) => {
  const simple = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return simple(a) === simple(b);
};

// What a new scan of a listed card says differently, for you to accept or leave.
export function compareScan(card, scan) {
  const flagged = card.needs_check ?? [];
  const doubted = scan.needs_check ?? [];
  const found = [];
  [...fitFields(DETAIL_FIELDS, { ...card, category: scan.category || card.category }), ...GRADING_FIELDS].forEach(([key, label]) => {
    const now = String(card[key] ?? "").trim();
    const read = String(scan[key] ?? "").trim();
    if (!read || alike(now, read)) return;
    const unsure = doubted.includes(key);
    // Blank or doubtful details are ticked for you. Anything you may have typed yourself is not.
    found.push({ key, label, now, read, unsure, use: !now || (flagged.includes(key) && !unsure) });
  });
  FLAGS.forEach(([key, label]) => {
    if (scan[key] && !card[key]) found.push({ key, label, now: "No", read: "Yes", unsure: false, use: true });
  });
  const settled = flagged.filter((k) => scan[k] && alike(card[k], scan[k]) && !doubted.includes(k));
  return { found, settled };
}

export function applyScan(card, scan, { found, settled }, chosen) {
  const used = found.filter((f) => chosen.has(f.key));
  const values = Object.fromEntries(used.map((f) => [f.key, scan[f.key]]));
  if (values.grade && (card.grading_status || "raw") === "raw") values.grading_status = "graded";
  const done = new Set([...settled, ...used.map((f) => f.key)]);
  values.needs_check = [...new Set([
    ...(card.needs_check ?? []).filter((k) => !done.has(k)),
    ...used.filter((f) => f.unsure).map((f) => f.key),
  ])];
  return values;
}

// Player A to Z, then oldest year first. Cards with no year come last for that player.
export const byPlayerThenYear = (a, b) =>
  a.player.localeCompare(b.player, "en", { sensitivity: "base" }) ||
  (a.release_year || "9999").localeCompare(b.release_year || "9999") ||
  (a.set_name || "").localeCompare(b.set_name || "") ||
  (a.card_name || "").localeCompare(b.card_name || "") ||
  a.id.localeCompare(b.id);
