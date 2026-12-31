import { supabase } from "../services/supabaseClient";

// Visitors see drawings. A signed-in collector also sees their own scans, which only they can open.
const WANTED = {
  mona: [["Mona Loser", "67"]],
  bill: [["Dollar Bill", "73"]],
  dirty: [["Dirty Harry", "52"]],
  andy: [["Audacious Andy", "100"], ["Hans Picked", "100"]],
  vincent: [["Vincent Van Gone", "263"]],
  piet: [["Primary Piet", "9"]],
  harry: [["Heaving Harry", "6"]],
  tor: [["Illustrate Tor", "4"]],
  bonds: [["Barry Bonds", "21"], ["Barry Bonds", "21"]],
};

const loads = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });

export function choose(cards) {
  const picked = {};
  for (const [stop, wanted] of Object.entries(WANTED)) {
    const used = new Set();
    const found = wanted.map(([player, number]) => {
      const card = cards.find((c) =>
        !used.has(c.id) && c.front_path && c.player === player &&
        String(c.card_number ?? "").replace(/^#|[ab]$/gi, "") === number &&
        (stop === "bonds" ? /topps kids/i.test(c.set_name ?? "") : !/chrome|collectors club/i.test(c.set_name ?? "")));
      if (card) used.add(card.id);
      return card;
    });
    // A pair is shown only when both cards have been scanned.
    if (found.every(Boolean)) picked[stop] = found;
  }
  return picked;
}

async function start() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const names = [...new Set(Object.values(WANTED).flat().map(([player]) => player))];
  const { data: cards, error } = await supabase
    .from("my_cards")
    .select("id,player,card_number,set_name,parallel,front_path,back_path")
    .in("player", names)
    .not("front_path", "is", null)
    .order("parallel");
  if (error) throw error;
  const picked = choose(cards);
  const paths = [...new Set(Object.values(picked).flat().flatMap((c) => [c.front_path, c.back_path]).filter(Boolean))];
  if (paths.length === 0) return;
  const { data: signed, error: signError } = await supabase.storage.from("card-photos").createSignedUrls(paths, 3600);
  if (signError) throw signError;
  const urls = {};
  await Promise.all(signed.map(async (s) => { if (s.signedUrl && await loads(s.signedUrl)) urls[s.path] = s.signedUrl; }));
  for (const [stop, list] of Object.entries(picked)) {
    const fronts = list.map((c) => urls[c.front_path]);
    if (fronts.every(Boolean)) window.showOwnPhotos(stop, fronts, list.length === 1 ? urls[list[0].back_path] : undefined);
  }
}

start().catch((e) => console.error("Your own photos did not load", e));
