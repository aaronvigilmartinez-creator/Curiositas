// Looks up recent prices for one card from CardSight AI. For signed-in, allowed users only.
//   { mode: "match", card_id, search? }   finds catalog entries that may be this card
//   { mode: "prices", ref }               returns recent sales and asking prices for one entry
// Secrets: CARDSIGHT_API_KEY (required), ALLOWED_EMAILS (required, comma separated).
// Nothing from CardSight is stored here: their terms allow only short-term caching.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

class Problem extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const COVERED = ["Basketball", "Baseball", "Football", "Soccer", "Hockey"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function cardsight(key: string, path: string, query: Record<string, string>) {
  const res = await fetch(`https://api.cardsight.ai${path}?${new URLSearchParams(query)}`, {
    headers: { "X-API-Key": key, Accept: "application/json" },
    signal: AbortSignal.timeout(25_000),
  });
  if (res.ok) return await res.json();
  console.error("CardSight error", res.status, path, (await res.text()).slice(0, 500));
  if (res.status === 401 || res.status === 403) throw new Problem(502, "CardSight did not accept the API key. Check CARDSIGHT_API_KEY in Supabase.");
  if (res.status === 429) throw new Problem(429, "You have reached your CardSight lookup limit. Try again later.");
  if (res.status === 404) return null;
  throw new Problem(502, "CardSight could not answer just now. Try again in a minute.");
}

const words = (s: unknown) => new Set(
  String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(Boolean),
);
const share = (want: Set<string>, have: Set<string>) =>
  want.size ? [...want].filter((w) => have.has(w)).length / want.size : 0;
const plainNumber = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

type Row = Record<string, string | null>;
type Found = {
  id: string; name: string; year?: string; setName?: string; releaseName?: string;
  cardNumber?: string; segmentName?: string;
};

async function match(key: string, card: Row, search: string) {
  // "Groovy, orange wave" is the owner's own wording. Only the part before the comma is a card name.
  const special = String(card.card_name ?? "").split(/[,(:]/)[0].trim();
  const named = /^(base|rated rookie)?$/i.test(special) ? "" : special;
  const years = String(card.release_year ?? "").match(/\d{4}/g) ?? [];
  const range = years.length ? { min_year: years[0], max_year: String(Number(years[0]) + (/-/.test(String(card.release_year)) ? 1 : 0)) } : {};
  const tries: [string, Record<string, string>][] = search
    ? [[search, {}]]
    : [
      [[card.player, card.set_name, named].filter(Boolean).join(" "), range],
      [[card.player, card.set_name].filter(Boolean).join(" "), range],
      [String(card.player), range],
    ];
  let found: Found[] = [];
  const asked = new Set<string>();
  for (const [q, extra] of tries) {
    if (asked.has(q) || q.trim().length < 2) continue;
    asked.add(q);
    const result = await cardsight(key, "/v1/catalog/search", { q: q.slice(0, 200), type: "card", take: "50", ...extra });
    found = result?.results ?? [];
    if (found.length > 0) break;
  }

  const player = words(card.player);
  const set = words([card.set_name, named].filter(Boolean).join(" "));
  const number = plainNumber(card.card_number);
  const ranked = found
    .filter((r) => !r.segmentName || r.segmentName.toLowerCase() === String(card.category).toLowerCase())
    .map((r) => {
      const who = share(player, words(r.name));
      const where = share(set, words(`${r.releaseName ?? ""} ${r.setName ?? ""} ${r.name}`));
      const numbered = Boolean(number) && plainNumber(r.cardNumber) === number;
      return { r, who, where, numbered, score: who * 4 + where * 3 + (numbered ? 4 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  const certain = ranked.filter((m) => m.numbered && m.who === 1 && m.where >= 0.6);
  return {
    sure: !search && certain.length === 1 ? certain[0].r.id : null,
    matches: ranked.slice(0, 15).map(({ r }) => ({
      id: r.id, name: r.name, year: r.year ?? "", release: r.releaseName ?? "", set: r.setName ?? "", number: r.cardNumber ?? "",
    })),
  };
}

type Sale = {
  price: number; date?: string; source: string; listing_type?: string;
  title?: string; url?: string; parallel_id?: string; parallel_name?: string;
};
const trim = (list: Sale[] = []) => list.map((s) => ({
  price: s.price, date: s.date ?? null, source: s.source, asking: s.listing_type !== "auction",
  title: s.title ?? "", url: s.url ?? null, finish_id: s.parallel_id ?? "base", finish: s.parallel_name ?? "Base",
}));

async function prices(key: string, ref: string) {
  const data = await cardsight(key, `/v1/pricing/${ref}`, { period: "1y", listing_type: "both", limit: "300" });
  if (!data) throw new Problem(404, "CardSight no longer has this card. Choose the match again.");
  return {
    card: { name: data.card?.name ?? "", number: data.card?.number ?? "" },
    raw: trim(data.raw?.records),
    graded: (data.graded ?? []).flatMap((g: { company_name: string; grades: { grade_value: string; records: Sale[] }[] }) =>
      g.grades.map((x) => ({ company: g.company_name, grade: x.grade_value, records: trim(x.records) }))),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Use POST." });
  try {
    const key = Deno.env.get("CARDSIGHT_API_KEY") ?? Deno.env.get("cardsight_api_key");
    const allowed = (Deno.env.get("ALLOWED_EMAILS") ?? "")
      .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
    if (!key || allowed.length === 0) throw new Problem(500, "Price lookups are not set up yet. Add CARDSIGHT_API_KEY in Supabase.");

    const authorization = req.headers.get("Authorization") ?? "";
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      keys.default ?? Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } },
    );
    const { data: { user } } = await db.auth.getUser(authorization.replace(/^Bearer\s+/i, ""));
    if (!user) throw new Problem(401, "Please sign in again.");
    if (!allowed.includes((user.email ?? "").toLowerCase())) throw new Problem(403, "This account is not allowed to look up prices.");

    const body = await req.json().catch(() => null);
    if (body?.mode === "prices" && UUID.test(String(body.ref))) return reply(200, await prices(key, body.ref));
    if (body?.mode === "match" && UUID.test(String(body.card_id))) {
      const { data: card, error } = await db.from("my_cards")
        .select("player, category, release_year, set_name, card_name, card_number").eq("id", body.card_id).maybeSingle();
      if (error) throw error;
      if (!card) throw new Problem(404, "That card is not in your archive.");
      if (!COVERED.includes(card.category)) throw new Problem(422, `CardSight does not cover ${card.category ?? "this kind of card"} yet. You can enter a value yourself.`);
      return reply(200, await match(key, card, String(body.search ?? "").trim().slice(0, 200)));
    }
    throw new Problem(400, "That lookup was not understood.");
  } catch (e) {
    if (e instanceof Problem) return reply(e.status, { error: e.message });
    console.error(e);
    return reply(500, { error: "The price lookup failed. Try again." });
  }
});
