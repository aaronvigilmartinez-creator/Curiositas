import { byPlayerThenYear } from "./fields";

const plain = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "");
const cache = new WeakMap();

// Everything written on a card, plus everyday words for its special features.
function indexOf(card) {
  if (cache.has(card)) return cache.get(card);
  const all = plain([
    card.player, card.team, card.category, card.release_year, card.set_name, card.card_name, card.card_type,
    card.parallel, card.card_number, card.version, card.serial_number, card.grading_company, card.grade,
    card.cert_number, card.storage_location, card.notes, card.value_source,
    card.category === "Garbage Pail Kids" && "gpk",
    card.is_rookie && "rookie rc", card.is_autograph && "autograph auto signed", card.is_relic && "relic patch jersey",
    card.serial_number && "numbered", card.grading_status === "graded" && "graded slab",
  ].filter(Boolean).join(" "));
  const entry = { all, parts: new Set(all.split(/[^a-z0-9]+/)), name: plain(`${card.player} ${card.card_name ?? ""}`) };
  cache.set(card, entry);
  return entry;
}

// Every word has to appear somewhere. Short numbers must match exactly, so 13 does not find 130.
function has(entry, term) {
  if (/^\d{1,3}$/.test(term)) return entry.parts.has(term);
  return entry.all.includes(term) || (term.length > 3 && term.endsWith("s") && entry.all.includes(term.slice(0, -1)));
}

// Matches on the player or card name come first, then player A to Z.
export function searchCards(cards, query) {
  const terms = plain(query).split(/[\s,#]+/).filter(Boolean);
  if (terms.length === 0) return [...cards].sort(byPlayerThenYear);
  const inName = (card) => terms.filter((t) => indexOf(card).name.includes(t)).length;
  return cards
    .filter((card) => terms.every((t) => has(indexOf(card), t)))
    .sort((a, b) => inName(b) - inName(a) || byPlayerThenYear(a, b));
}
