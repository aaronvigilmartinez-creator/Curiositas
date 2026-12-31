import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import GpkCollection from "./GpkCollection";
import { useAuth } from "../auth/AuthContext";
import { recordUse, reportError } from "../services/siteService";
import { supabase } from "../services/supabaseClient";
import FloatingCard from "./FloatingCard";
import Dial from "../sky/Dial";
import WhereAmI from "../sky/WhereAmI";
import { pickSky, skyUrl } from "../sky/skies";
import "../sky/sky.css";
import "./home.css";

const PAGE = 1000;
const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

async function objectGalleries() {
  let rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from("artifact_galleries").select("gallery_id").order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    rows = rows.concat(data ?? []);
    if ((data ?? []).length < PAGE) return rows;
  }
}

async function loadUniverse() {
  const read = async (query) => {
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  };
  const [museums, galleries, exhibits, objects] = await Promise.all([
    read(supabase.from("museums").select("*").order("name")),
    read(supabase.from("galleries").select("*").order("display_order").order("name")),
    read(supabase.from("exhibits").select("*").order("display_order").order("name")),
    objectGalleries(),
  ]);
  const counts = {};
  objects.forEach((o) => { if (o.gallery_id) counts[o.gallery_id] = (counts[o.gallery_id] ?? 0) + 1; });
  return { museums, galleries, exhibits, counts };
}

// Where each destination sits in the sky, as percentages. Wide screens, then phones.
const PLACES = [
  [[17, 47], [27, 33]], [[83, 45], [73, 36]], [[20, 72], [25, 63]], [[80, 71], [75, 65]], [[33, 60], [20, 48]], [[67, 60], [80, 51]],
];
const CENTER = [[50, 82], [50, 87]];

function Lines({ count, view }) {
  const [cx, cy] = CENTER[view];
  return (
    <svg className={view ? "hm-lines hm-phone" : "hm-lines hm-wide"} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {PLACES.slice(0, count).map((p, i) => <path key={i} d={`M${cx} ${cy}L${p[view][0]} ${p[view][1]}`} />)}
    </svg>
  );
}

function Star({ place, name, note, to, href, onClick }) {
  const style = { "--x": `${place[0][0]}%`, "--y": `${place[0][1]}%`, "--px": `${place[1][0]}%`, "--py": `${place[1][1]}%` };
  const inside = <><span className="hm-point" aria-hidden="true" /><span className="hm-name">{name}</span><span className="hm-note">{note}</span></>;
  if (to) return <Link className="hm-star" style={style} to={to}>{inside}</Link>;
  if (href) return <a className="hm-star" style={style} href={href}>{inside}</a>;
  return <button type="button" className="hm-star" style={style} onClick={onClick}>{inside}</button>;
}

function Museum({ museum, galleries, exhibits, counts }) {
  const total = galleries.reduce((t, g) => t + (counts[g.id] ?? 0), 0);
  return (
    <div className="hm-museum">
      <h2>{museum.name}</h2>
      <p className="hm-lead">{museum.description}</p>
      <p className="hm-soft">{plural(total, "object")} in {plural(galleries.length, "gallery").replace("gallerys", "galleries")}</p>
      {galleries.length === 0 && <p>No galleries here yet.</p>}
      <ul className="hm-galleries">
        {galleries.map((g) => {
          const n = counts[g.id] ?? 0;
          return (
            <li key={g.id} className={n ? "hm-lit" : ""}>
              <span className="hm-point" aria-hidden="true" />
              <span><strong>{g.name}</strong><span className="hm-soft">{n ? plural(n, "object") : "Still dark. No objects yet."}</span></span>
            </li>
          );
        })}
      </ul>
      {exhibits.map((e) => (
        <div key={e.id} className="hm-exhibit"><h3>{e.name}</h3><p>{e.description}</p></div>
      ))}
    </div>
  );
}

export default function Curiositas() {
  const { isOwner, user } = useAuth();
  const [sky] = useState(pickSky);
  const [lit, setLit] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState(null);
  const museumRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLit(true);
    img.src = skyUrl(sky);
  }, [sky]);

  useEffect(() => {
    loadUniverse().then(setData).catch((e) => {
      console.error("Curiositas Universe load failed:", e);
      reportError(`Museums did not load: ${e.message}`);
      setError(e.message);
    });
  }, []);

  const museums = useMemo(() => data?.museums ?? [], [data]);
  const museum = museums.find((m) => m.id === chosen) ?? museums.find((m) => m.slug === "family-museum") ?? museums[0];
  const objects = (m) => data.galleries.filter((g) => g.museum_id === m.id).reduce((t, g) => t + (data.counts[g.id] ?? 0), 0);

  function open(m, travel) {
    setChosen(m.id);
    recordUse(`museum/${m.slug}`);
    if (travel) museumRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  const stars = [
    { key: "mona", name: "Mona Loser", note: "A constellation to wander", href: "/exhibits/mona-loser/" },
    { key: "mine", name: "My Universe", note: "Your own collection", to: "/cards" },
    ...museums.slice(0, 4).map((m) => ({ key: m.id, name: m.name, note: objects(m) ? plural(objects(m), "object") : "Waiting for its first object", onClick: () => open(m, true) })),
  ];

  return (
    <div className="hm">
      <header className="hm-sky">
        <div className={lit ? "hm-photo hm-shown" : "hm-photo"} style={{ backgroundImage: `linear-gradient(#02040a${sky.dim > 0.3 ? "8c" : "4d"}, #02040a66 60%, #02040a), url(${skyUrl(sky)})` }} />
        <div className="hm-bar">
          {isOwner && <Link to="/cards/site">Site</Link>}
          <WhereAmI sky={sky} />
        </div>
        <div className="hm-title">
          <h1>Curiositas</h1>
          <p>The star was never a star.<br />It was a story waiting to be discovered.</p>
        </div>
        <Lines count={stars.length} view={0} />
        <Lines count={stars.length} view={1} />
        <div className="hm-dial"><Dial /></div>
        {user && <FloatingCard key={user.id} />}
        <nav aria-label="Places to explore">
          <Link className="hm-equation" to="/meaning">
            <span className="hm-terms">Object + Explorer + Context</span>
            <span className="hm-equals">= Meaning</span>
            <span className="hm-note">What Curiositas is</span>
          </Link>
          {stars.map(({ key, ...star }, i) => <Star key={key} place={PLACES[i]} {...star} />)}
        </nav>
      </header>

      <section className="hm-section" ref={museumRef} aria-label="Museums">
        {error && <p role="alert">The museums could not be reached. {error}</p>}
        {!data && !error && <p role="status" className="hm-soft">Looking for museums…</p>}
        {museums.length > 1 && (
          <div className="hm-tabs" role="group" aria-label="Choose a museum">
            {museums.map((m) => <button key={m.id} type="button" aria-pressed={m.id === museum.id} onClick={() => open(m)}>{m.name}</button>)}
          </div>
        )}
        {museum && (
          <Museum
            museum={museum}
            counts={data.counts}
            galleries={data.galleries.filter((g) => g.museum_id === museum.id)}
            exhibits={data.exhibits.filter((e) => e.museum_id === museum.id)}
          />
        )}
      </section>

      <section className="hm-section" aria-label="Garbage Pail Kids catalog">
        <GpkCollection />
      </section>
    </div>
  );
}

export function HomeFooter() {
  return (
    <footer className="hm-footer">
      <p>Every object has a story.<br />Every connection creates meaning.</p>
      <p className="hm-soft">Curiositas Supra Omnia</p>
    </footer>
  );
}
