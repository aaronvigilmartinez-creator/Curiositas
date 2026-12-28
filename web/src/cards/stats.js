// Numbers behind the dashboard. Money totals only count cards that have the figures filled in.
const has = (v) => v !== null && v !== undefined && v !== "";
const total = (cards, key) => cards.reduce((sum, c) => sum + Math.round(Number(c[key]) * 100), 0) / 100;

export function portfolio(cards) {
  const valued = cards.filter((c) => has(c.current_value));
  const costed = cards.filter((c) => has(c.purchase_price));
  const both = valued.filter((c) => has(c.purchase_price));
  const cost = total(both, "purchase_price");
  const gain = Math.round((total(both, "current_value") - cost) * 100) / 100;
  const ranged = valued.filter((c) => has(c.value_low) && has(c.value_high));
  const rest = valued.filter((c) => !ranged.includes(c));
  return {
    low: total(ranged, "value_low") + total(rest, "current_value"),
    high: total(ranged, "value_high") + total(rest, "current_value"),
    ranged: ranged.length,
    value: total(valued, "current_value"), valued: valued.length,
    paid: total(costed, "purchase_price"), costed: costed.length,
    gain, compared: both.length, percent: cost > 0 ? (gain / cost) * 100 : null,
  };
}

export const distinct = (cards, key) => new Set(cards.map((c) => c[key]).filter(Boolean)).size;

// One entry per value of a field, biggest first. Cards with the field blank go last.
export function breakdown(cards, key, measure = "count") {
  const groups = new Map();
  cards.forEach((c) => {
    const name = c[key] || "";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(c);
  });
  return [...groups]
    .map(([name, list]) => ({
      name,
      count: list.length,
      value: total(list.filter((c) => has(c.current_value)), "current_value"),
    }))
    .filter((g) => measure === "count" || g.value > 0)
    .sort((a, b) => !a.name - !b.name || b[measure] - a[measure] || a.name.localeCompare(b.name, "en", { numeric: true }));
}

export const mostValuable = (cards, n = 5) =>
  cards.filter((c) => Number(c.current_value) > 0)
    .sort((a, b) => Number(b.current_value) - Number(a.current_value))
    .slice(0, n);
