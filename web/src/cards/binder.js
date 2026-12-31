import NAMES from "../data/topps_kids_1992.json";

// 1992 Topps Kids: 132 cards, each printed with one star or two before the copyright line.
export const SET = "Topps Kids";
export const POCKETS = NAMES.length * 2;
export const PER_PAGE = 9;
export const PAGES = Math.ceil(POCKETS / PER_PAGE);
export const STARS = ["one-star", "two-star"];
const PARALLELS = ["one star", "two stars"];

export const inSet = (card) => (card.set_name ?? "").trim().toLowerCase().includes(SET.toLowerCase());

// Each pocket holds the cards that belong there. A card with no star recorded fills
// whichever pocket of its pair is empty, and is marked unsure until its back is checked.
export function fillBinder(cards) {
  const pockets = NAMES.flatMap((name, i) => STARS.map((star, s) => ({ index: i * 2 + s, name, number: i + 1, star: s, cards: [], unsure: false })));
  const unplaced = [];
  for (const card of cards.filter(inSet)) {
    const number = Number(String(card.card_number ?? "").replace("#", ""));
    if (!Number.isInteger(number) || number < 1 || number > NAMES.length) continue;
    const star = PARALLELS.indexOf((card.parallel ?? "").trim().toLowerCase());
    if (star < 0) unplaced.push([number, card]);
    else pockets[(number - 1) * 2 + star].cards.push(card);
  }
  for (const [number, card] of unplaced) {
    const pair = pockets.slice((number - 1) * 2, number * 2);
    const pocket = pair.find((p) => p.cards.length === 0) ?? pair[0];
    pocket.cards.push(card);
    pocket.unsure = true;
  }
  return pockets;
}
