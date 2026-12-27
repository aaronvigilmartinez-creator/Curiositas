const words = (s) =>
  new Set(
    String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .split(/[^a-z0-9]+/).filter(Boolean)
  );
const same = (a, b) => [...words(a)].join(" ") === [...words(b)].join(" ");
const overlap = (a, b) => {
  const x = words(a);
  const y = words(b);
  if (!x.size || !y.size) return 0;
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size);
};

// Cards already in the archive that may be the one just scanned, best first.
export function findMatches(scan, cards, limit = 5) {
  if (!scan.player) return [];
  return cards
    .filter((c) => same(c.player, scan.player))
    .filter((c) => !c.release_year || !scan.release_year || same(c.release_year, scan.release_year))
    .filter((c) => !c.serial_number || !scan.serial_number || same(c.serial_number, scan.serial_number))
    .map((card) => {
      const set = overlap(card.set_name, scan.set_name);
      const name = overlap(card.card_name, scan.card_name);
      const parallel = same(card.parallel, scan.parallel) ? 1 : overlap(card.parallel, scan.parallel);
      return { card, set, name, score: set * 2 + name * 2 + parallel };
    })
    .filter(({ card, set, name }) => {
      // A detail that is blank on either side is unknown, not different. One real match is still needed.
      const setFits = set >= 0.5 || !card.set_name || !scan.set_name;
      const nameFits = name >= 0.5 || !card.card_name || !scan.card_name;
      return setFits && nameFits && (set >= 0.5 || name >= 0.5);
    })
    .sort((a, b) => b.score - a.score || Boolean(a.card.front_path) - Boolean(b.card.front_path))
    .slice(0, limit)
    .map((m) => m.card);
}

// Decides what each card in a group photo should do: "new", "skip", or the id of a listed card.
// A choice you made always wins. Each listed card is used once, so three copies fill three rows.
export function planGroup(items, cards) {
  const taken = new Set(items.map((i) => i.choice).filter(Boolean));
  return items.map((item) => {
    if (!item.draft) return { choice: "skip", options: [], note: "" };
    const matches = findMatches(item.draft, cards, 20);
    const open = matches.filter((c) => !c.front_path || c.id === item.choice);
    const options = open.filter((c) => c.id === item.choice || !taken.has(c.id));
    if (item.choice) return { choice: item.choice, options, note: "" };
    if (options.length > 0) {
      const [best] = options;
      taken.add(best.id);
      const exact = same(best.parallel, item.draft.parallel) && same(best.card_name, item.draft.card_name)
        && overlap(best.set_name, item.draft.set_name) >= 0.5;
      return { choice: best.id, options, note: exact ? "" : "Please check. Some details are missing or a little different." };
    }
    if (matches.length > 0) {
      return { choice: "skip", options, note: "Your matching cards already have photos. If this is another copy, save it as new." };
    }
    if (!item.draft.player) return { choice: "skip", options, note: "The player could not be read. Edit the details to save this card." };
    return { choice: "new", options, note: "" };
  });
}
