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
export function findMatches(scan, cards) {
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
    .filter((m) => m.set >= 0.5 && m.name >= 0.5)
    .sort((a, b) => b.score - a.score || Boolean(a.card.front_path) - Boolean(b.card.front_path))
    .slice(0, 5)
    .map((m) => m.card);
}
