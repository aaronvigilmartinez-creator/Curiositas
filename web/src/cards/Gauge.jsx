import { Link } from "react-router-dom";

const START = -120;
const SWEEP = 240;
const at = (degrees, r) => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
};
const arc = (share, r) => {
  const end = START + SWEEP * share;
  const [x1, y1] = at(START, r);
  const [x2, y2] = at(end, r);
  return `M${x1} ${y1}A${r} ${r} 0 ${SWEEP * share > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};
const whole = (n) => n.toLocaleString("en-US");

// A dial that always shows a real count: how many are done out of how many there are.
export default function Gauge({ label, done, of, to, action }) {
  const share = of ? done / of : 0;
  const percent = done && share < 0.01 ? "<1%" : `${share < 1 ? Math.min(99, Math.round(share * 100)) : 100}%`;
  return (
    <div className="ck-gauge">
      <svg viewBox="0 0 200 178" role="img" aria-label={`${label}: ${whole(done)} of ${whole(of)}`}>
        <circle className="ck-bezel" cx="100" cy="100" r="96" />
        <path className="ck-track" d={arc(1, 80)} />
        {done > 0 && <path className="ck-done" d={arc(share, 80)} />}
        {Array.from({ length: 13 }, (_, i) => {
          const [x1, y1] = at(START + (SWEEP * i) / 12, 72);
          const [x2, y2] = at(START + (SWEEP * i) / 12, i % 3 ? 66 : 61);
          return <path key={i} className="ck-tick" d={`M${x1} ${y1}L${x2} ${y2}`} />;
        })}
        <path className="ck-needle" d="M100 108V48" style={{ "--turn": `${START + SWEEP * share}deg` }} />
        <circle cx="100" cy="100" r="6" fill="#f3d9a0" />
        <text x="100" y="150">{percent}</text>
      </svg>
      <h3>{label}</h3>
      <p className="ca-small">{whole(done)} of {whole(of)}</p>
      {done < of ? <Link to={to}>{action(of - done)}</Link> : <p className="ca-small">All done</p>}
    </div>
  );
}
