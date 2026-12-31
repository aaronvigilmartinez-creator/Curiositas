import { useState } from "react";
import WhereAmI from "../sky/WhereAmI";
import { pickSky, skyUrl } from "../sky/skies";
import "../sky/sky.css";

// One sky per visit, so the view holds still while you move around the cockpit.
const sky = pickSky();

const TINTS = { Baseball: "#d9624a", Basketball: "#ef9440", "Garbage Pail Kids": "#8ccf5a", Football: "#a8744c", Soccer: "#6fc3d8", Golf: "#4fb58a", Other: "#a99be0" };
// Positions around the center, as percentages of the window, nearest orbit first.
const SPOTS = [[29, 38], [71, 36], [68, 68], [30, 70], [50, 19], [84, 53], [16, 53], [50, 80]];

export default function Cockpit({ cards, value, onChange }) {
  const [lit, setLit] = useState(false);
  const counts = {};
  cards.forEach((c) => { if (c.category) counts[c.category] = (counts[c.category] ?? 0) + 1; });
  const planets = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, SPOTS.length);
  const most = planets[0]?.[1] ?? 1;
  return (
    <>
    <div className="ck-window" style={{ "--lit": 1 - sky.dim }}>
      <img src={skyUrl(sky)} alt="" className={lit ? "ck-shown" : ""} onLoad={() => setLit(true)} />
      <div className="ck-orbits" role="group" aria-label="Your collection by category">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <ellipse cx="50" cy="50" rx="27" ry="27" /><ellipse cx="50" cy="50" rx="39" ry="39" /><ellipse cx="50" cy="50" rx="49" ry="49" />
        </svg>
        <div className="ck-sun"><b>{cards.length.toLocaleString("en-US")}</b>cards</div>
        {planets.map(([name, n], i) => (
          <button
            key={name}
            type="button"
            className="ck-planet"
            aria-pressed={value === name}
            onClick={() => onChange(value === name ? "" : name)}
            style={{ "--x": `${SPOTS[i][0]}%`, "--y": `${SPOTS[i][1]}%`, "--size": `${Math.round(14 + 32 * Math.sqrt(n / most))}px`, "--tint": TINTS[name] ?? "#c9b27a" }}
          >
            <i aria-hidden="true" />{name === "Garbage Pail Kids" ? "GPK" : name}<span>{n}</span>
          </button>
        ))}
      </div>
      <svg className="ck-frame" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <path fillRule="evenodd" d="M0 0H1000V500H0ZM86 24Q60 24 52 48L16 420Q14 472 60 476H940Q986 472 984 420L948 48Q940 24 914 24Z" />
        <path className="ck-strut" d="M300 24L262 0H282L318 24ZM700 24L738 0H718L682 24ZM300 476L262 500H282L318 476ZM700 476L738 500H718L682 476Z" />
      </svg>
    </div>
    <WhereAmI sky={sky} />
    </>
  );
}
