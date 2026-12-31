import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";

const KEY = "curiositas-floating-card";

const loads = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => resolve(null);
    img.src = url;
  });

async function pickCard() {
  const { data, error } = await supabase
    .from("my_cards").select("id,player,front_path,back_path")
    .not("front_path", "is", null).order("id").limit(1000);
  if (error) throw error;
  let last = null;
  try { last = localStorage.getItem(KEY); } catch { /* storage may be off */ }
  const pool = data.length > 1 ? data.filter((c) => c.id !== last) : data;
  const card = pool[Math.floor(Math.random() * pool.length)];
  if (!card) return null;
  const { data: signed, error: signError } = await supabase.storage
    .from("card-photos").createSignedUrls([card.front_path, card.back_path].filter(Boolean), 3600);
  if (signError) throw signError;
  const [front, back] = await Promise.all(signed.map((s) => (s.signedUrl ? loads(s.signedUrl) : null)));
  if (!front) return null;
  try { localStorage.setItem(KEY, card.id); } catch { /* storage may be off */ }
  return { ...card, front, back };
}

// One of the signed-in collector's own cards, a different one each visit. The photos are
// private, so nobody else can load them.
export default function FloatingCard() {
  const [card, setCard] = useState(null);
  useEffect(() => {
    let here = true;
    pickCard().then((c) => { if (here) setCard(c); }).catch((e) => console.error("Your card did not load", e));
    return () => { here = false; };
  }, []);
  if (!card) return null;
  return (
    <Link className={card.back ? "hm-card hm-both" : "hm-card"} to={`/cards/${card.id}`} aria-label={`${card.player}, from your universe`}>
      <span className="hm-space">
        <span className="hm-turn">
          <img src={card.front} alt="" />
          {card.back && <img src={card.back} alt="" />}
        </span>
      </span>
      <span className="hm-card-name">{card.player}</span>
    </Link>
  );
}
