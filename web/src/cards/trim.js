import { findCards } from "./cardService";
import { cutCard } from "./image";

const MARGIN = 0.02;

// A little room on each side, so a slightly tight outline does not cut off an edge.
export const loosen = (box) => {
  const x = (box.x2 - box.x1) * MARGIN;
  const y = (box.y2 - box.y1) * MARGIN;
  return {
    ...box,
    id: crypto.randomUUID(),
    x1: Math.max(0, box.x1 - x), y1: Math.max(0, box.y1 - y),
    x2: Math.min(1, box.x2 + x), y2: Math.min(1, box.y2 + y),
  };
};

const area = (b) => (b.x2 - b.x1) * (b.y2 - b.y1);
const WHOLE = { x1: 0, y1: 0, x2: 1, y2: 1, top: "up" };

export const startOutline = () => ({ id: crypto.randomUUID(), x1: 0.15, y1: 0.15, x2: 0.85, y2: 0.85, top: "up" });
export const wholePhoto = (source) => cutCard(source, WHOLE);

// Finds the main card in a photo and cuts it out the same way the group scanner does.
export async function trimToCard(source) {
  const boxes = await findCards(source);
  if (boxes.length === 0) return null;
  const box = loosen(boxes.reduce((a, b) => (area(b) > area(a) ? b : a)));
  return { box, photo: await cutCard(source, box) };
}
