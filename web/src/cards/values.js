// Turns recent sales into an estimate. Only completed sales count; asking prices are shown separately.
const DAY = 86_400_000;
const WINDOWS = [90, 180, 365];
const ENOUGH = 5;
const FEWEST = 3;
const LOT = /\b(lot|lots|bundle)\b|\bx\s?\d+\b|\b\d+\s?x\b|\(\d{1,2}\)/i;

function at(sorted, share) {
  const place = (sorted.length - 1) * share;
  const low = Math.floor(place);
  return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (place - low);
}
const cents = (n) => Math.round(n * 100) / 100;

// One very high or low sale should not move the estimate.
function withoutExtremes(prices) {
  if (prices.length < 6) return prices;
  const gap = (at(prices, 0.75) - at(prices, 0.25)) * 1.5;
  return prices.filter((p) => p >= at(prices, 0.25) - gap && p <= at(prices, 0.75) + gap);
}

const usable = (r) => Number(r.price) > 0 && !LOT.test(r.title);

export function finishes(records) {
  const all = new Map();
  records.filter(usable).forEach((r) => {
    const f = all.get(r.finish_id) ?? { id: r.finish_id, name: r.finish, sales: 0, asking: 0 };
    f[r.asking ? "asking" : "sales"] += 1;
    all.set(r.finish_id, f);
  });
  return [...all.values()].sort((a, b) => (b.id === "base") - (a.id === "base") || b.sales - a.sales || a.name.localeCompare(b.name));
}

export function estimate(records, finishId, now = Date.now()) {
  const mine = records.filter((r) => usable(r) && r.finish_id === finishId);
  const sold = mine.filter((r) => !r.asking && r.date).sort((a, b) => b.date.localeCompare(a.date));
  const asking = mine.filter((r) => r.asking).map((r) => Number(r.price)).sort((a, b) => a - b);
  const inside = (days) => sold.filter((r) => now - Date.parse(r.date) <= days * DAY);
  const days = WINDOWS.find((d) => inside(d).length >= ENOUGH) ?? WINDOWS.at(-1);
  const recent = inside(days);
  const prices = withoutExtremes(recent.map((r) => Number(r.price)).sort((a, b) => a - b));
  return {
    days,
    sold: recent,
    sales: prices.length,
    asking: asking.length ? cents(at(asking, 0.5)) : null,
    ...(prices.length >= FEWEST
      ? { low: cents(at(prices, 0.25)), likely: cents(at(prices, 0.5)), high: cents(at(prices, 0.75)) }
      : { low: null, likely: null, high: null }),
  };
}

// Graded cards sell for very different amounts, so a graded card only uses sales of the same grade.
export function recordsFor(card, found) {
  if (card.grading_status !== "graded" || !card.grade) return { records: found.raw, label: "ungraded" };
  const label = [card.grading_company, card.grade].filter(Boolean).join(" ");
  const grade = String(card.grade).match(/\d+(\.\d+)?/)?.[0];
  const group = found.graded.find((g) =>
    g.company.toLowerCase() === String(card.grading_company ?? "").trim().toLowerCase() && Number(g.grade) === Number(grade));
  return { records: group?.records ?? [], label };
}
