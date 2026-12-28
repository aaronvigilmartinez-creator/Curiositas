const COLUMNS = [
  "import_key", "player", "team", "category", "release_year", "set_name", "card_name",
  "card_type", "parallel", "card_number", "version", "serial_number", "is_rookie", "is_relic", "needs_check", "notes",
];

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function cardsFromCsv(text) {
  const [head, ...body] = parseCsv(text);
  if (!head || !["import_key", "player"].every((c) => head.includes(c))) {
    throw new Error("This file isn't a card import file. It needs import_key and player columns.");
  }
  return body.map((cells, n) => {
    const raw = Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? "").trim()]));
    if (!raw.import_key || !raw.player) {
      throw new Error(`Row ${n + 2} is missing its import key or player. Nothing was imported.`);
    }
    const row = {};
    COLUMNS.forEach((c) => (row[c] = raw[c] || null));
    row.is_rookie = raw.is_rookie === "true";
    row.is_relic = raw.is_relic === "true";
    row.needs_check = raw.needs_check ? raw.needs_check.split("|") : [];
    return row;
  });
}
