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

// "2024-25" covers both years, so it fits a card listed as 2024.
const years = (s) => {
  const found = String(s ?? "").match(/\d{4}/g) ?? [];
  const range = String(s ?? "").match(/(\d{2})(\d{2})\s*[-/]\s*(\d{2})(?!\d)/);
  return range ? [...found, range[1] + range[3]] : found;
};
const yearsFit = (a, b) => {
  const x = years(a);
  const y = years(b);
  return !x.length || !y.length || x.some((v) => y.includes(v));
};
const sameWords = (a, b) => {
  const x = words(a);
  const y = words(b);
  return x.size === y.size && [...x].every((w) => y.has(w));
};
// First names that stand for the same person. Each scan still has to match on set and number too.
const NICKNAMES = [
  "len lenny leonard", "ben benny benito benjamin", "doc dwight", "rock tim timothy", "mike michael",
  "bob bobby rob robby robert", "bill billy will willie william", "jim jimmy james", "joe joey joseph",
  "tom tommy thomas", "dave david", "dan danny daniel", "ken kenny kenneth", "ron ronnie ronald",
  "rick ricky rickey richard richie", "steve steven stephen", "chris christopher", "greg gregory",
  "ed eddie edward", "andy andrew", "tony anthony", "matt matthew", "nick nicholas", "sam sammy samuel",
  "fred freddie frederick", "pete peter", "jeff jeffrey", "larry lawrence", "ray raymond", "charlie chuck charles",
  "alex alexander", "pat patrick", "don donnie donald", "gary garry", "johnny john jon jonathan",
].map((g) => g.split(" "));
const SUFFIX = /^(jr|sr|ii|iii|iv)$/;
function nameParts(s) {
  // "B. J. Surhoff" and "BJ Surhoff" are the same name.
  const all = [...String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "").replace(/[.\s]+/g, " ").replace(/\b([a-z]) (?=[a-z]\b)/g, "$1").split(/[^a-z0-9]+/).filter(Boolean)];
  const suffix = all.length > 1 && SUFFIX.test(all.at(-1)) ? all.pop() : "";
  return { first: all.slice(0, -1).join(" "), last: all.at(-1) ?? "", suffix };
}
function samePlayer(a, b) {
  if (same(a, b)) return true;
  const x = nameParts(a);
  const y = nameParts(b);
  if (!x.first || !y.first || x.last !== y.last || (x.suffix && y.suffix && x.suffix !== y.suffix)) return false;
  return x.first === y.first || NICKNAMES.some((g) => g.includes(x.first) && g.includes(y.first));
}
// A 1992 Topps Kids back shows one star or two. When both are known and differ, it is the other version.
const stars = (s) => /^(one|two) stars?$/i.exec(String(s ?? "").trim())?.[1].toLowerCase();
const starsDiffer = (card, scan) => Boolean(stars(card.parallel) && stars(scan.parallel))
  && !scan.needs_check?.includes("parallel") && stars(card.parallel) !== stars(scan.parallel);
// "Base" says nothing about which card it is, so it is treated as an unknown name.
const plainName = (s) => !words(s).size || same(s, "Base");
const SPECIAL = ["Insert", "Relic", "Autograph"];
const GPK = "Garbage Pail Kids";
// "Garbage Pail Kids" in a series name fits every series, so only the rest of the name counts.
const setWords = (card, category) =>
  category === GPK ? [...words(card.set_name)].filter((w) => !words(GPK).has(w)).join(" ") : card.set_name;
const numbersDiffer = (a, b) => Boolean(a.card_number && b.card_number && !same(a.card_number, b.card_number));

// Cards already in the archive that may be the one just scanned, best first.
export function findMatches(scan, cards, limit = 5, photo = "front_path") {
  if (!scan.player) return [];
  return cards
    .filter((c) => samePlayer(c.player, scan.player))
    .filter((c) => !starsDiffer(c, scan))
    .filter((c) => !c.category || !scan.category || same(c.category, scan.category))
    .filter((c) => !c.version || !scan.version || same(c.version, scan.version))
    // A year that still needs checking, on either side, does not rule a card out.
    .filter((c) => c.needs_check?.includes("release_year") || scan.needs_check?.includes("release_year")
      || yearsFit(c.release_year, scan.release_year))
    .filter((c) => !c.card_number || !scan.card_number || c.needs_check?.includes("card_number")
      || scan.needs_check?.includes("card_number") || same(c.card_number, scan.card_number))
    .filter((c) => !c.serial_number || !scan.serial_number || same(c.serial_number, scan.serial_number))
    .map((card) => {
      const category = card.category || scan.category;
      const cardSet = setWords(card, category);
      const scanSet = setWords(scan, category);
      const set = overlap(cardSet, scanSet);
      const name = overlap(card.card_name, scan.card_name);
      const parallel = same(card.parallel, scan.parallel) ? 1 : overlap(card.parallel, scan.parallel);
      const exactNumber = card.card_number && scan.card_number && same(card.card_number, scan.card_number) ? 3 : 0;
      const exactYear = card.release_year && same(card.release_year, scan.release_year) ? 1 : 0;
      const exactSet = sameWords(card.set_name, scan.set_name) ? 1 : 0;
      // Cards added from a purchase may only say who is on them until they are photographed.
      const onlyPlayer = !card.set_name && !card.card_name && !card[photo];
      const sameCharacter = category === GPK && (exactNumber > 0 || set >= 0.5 || !cardSet || !scanSet);
      return { card, set, name, enough: onlyPlayer || sameCharacter, score: set * 2 + exactSet + name * 2 + parallel + exactNumber + exactYear };
    })
    .filter(({ card, set, name, enough }) => {
      if (enough) return true;
      // A detail that is blank on either side is unknown, not different. One real match is still needed.
      const setFits = set >= 0.5 || !card.set_name || !scan.set_name;
      const unnamed = plainName(card.card_name) || plainName(scan.card_name);
      const kindFits = !card.card_type || !scan.card_type
        || SPECIAL.includes(card.card_type) === SPECIAL.includes(scan.card_type);
      // With no name to go on, the set has to be the same one, not just a similar one.
      const setClear = sameWords(card.set_name, scan.set_name) || !card.set_name || !scan.set_name;
      const nameFits = name >= 0.5 || (unnamed && kindFits && setClear);
      return setFits && nameFits && (set >= 0.5 || name >= 0.5);
    })
    .sort((a, b) => b.score - a.score || Boolean(a.card[photo]) - Boolean(b.card[photo]))
    .slice(0, limit)
    .map((m) => m.card);
}

// Decides what each card in a group photo should do: "new", "skip", or the id of a listed card.
// A choice you made always wins. Each listed card is used once, so three copies fill three rows.
export function planGroup(items, cards, photo = "front_path") {
  const taken = new Set(items.map((i) => i.choice).filter(Boolean));
  return items.map((item) => {
    if (!item.draft) return { choice: "skip", options: [], suggested: null, note: "" };
    const matches = findMatches(item.draft, cards, 20, photo);
    const open = matches.filter((c) => !c[photo] || c.id === item.choice);
    const likely = open.filter((c) => c.id === item.choice || !taken.has(c.id));
    // Every other listed card of this player without a photo can still be picked by hand.
    const others = cards.filter((c) => samePlayer(c.player, item.draft.player)
      && !likely.includes(c)
      && (c.id === item.choice || (!c[photo] && !taken.has(c.id))));
    const options = [...likely, ...others];
    const suggested = options.find((c) => c.id === item.choice) ?? likely[0] ?? null;
    if (item.choice) return { choice: item.choice, options, suggested, note: "" };
    if (likely.length > 0) {
      const [best] = likely;
      taken.add(best.id);
      const exact = same(best.player, item.draft.player) && same(best.parallel, item.draft.parallel) && same(best.card_name, item.draft.card_name)
        && overlap(best.set_name, item.draft.set_name) >= 0.5 && !numbersDiffer(best, item.draft)
        && (best.category !== GPK || sameWords(best.set_name, item.draft.set_name));
      return { choice: best.id, options, suggested, note: exact ? "" : "Please check. Some details are missing or a little different." };
    }
    if (matches.length > 0) {
      return { choice: "skip", options, suggested, note: "Your matching cards already have photos. If this is an extra copy, choose the new card option." };
    }
    if (!item.draft.player) return { choice: "skip", options, suggested, note: "The player could not be read. Edit the details to save this card." };
    if (photo === "back_path" && others.some((c) => starsDiffer(c, item.draft))) {
      return { choice: "skip", options, suggested, note: `This back shows ${item.draft.parallel.toLowerCase()}, but your listed card is the other version. Check the stars, then choose where it goes.` };
    }
    if (photo === "back_path") {
      return { choice: "skip", options, suggested, note: "No match was found for this back. Choose the card it belongs to." };
    }
    const sameSet = others.some((c) => overlap(c.set_name, item.draft.set_name) >= 0.5);
    return {
      choice: "new",
      options,
      suggested,
      note: sameSet ? "You have other cards from this set on your list without photos. This may be one of them." : "",
    };
  });
}
