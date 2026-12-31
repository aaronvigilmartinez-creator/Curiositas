// The celestial dial from the exhibits, drawn once and shared.
const RINGS = [[96, 40], [180, 75], [270, 113], [342, 143], [352, 147]];
const TICKS = Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * Math.PI * 2;
  const long = i % 8 === 0 ? 0.93 : 0.965;
  return [360 + Math.cos(a) * 342, 150 + Math.sin(a) * 143, 360 + Math.cos(a) * 342 * long, 150 + Math.sin(a) * 143 * long];
});

export default function Dial({ className = "" }) {
  return (
    <svg className={`dial ${className}`} viewBox="0 0 720 300" aria-hidden="true">
      <defs>
        <radialGradient id="dial-glow"><stop offset="0" stopColor="#ffe9b8" stopOpacity="0.95" /><stop offset="0.12" stopColor="#f3d9a0" stopOpacity="0.5" /><stop offset="1" stopColor="#f3d9a0" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="360" cy="150" rx="250" ry="105" fill="url(#dial-glow)" opacity="0.55" />
      <g fill="none" stroke="#f3d9a0" strokeWidth="1">
        {RINGS.map(([rx, ry], i) => <ellipse key={rx} cx="360" cy="150" rx={rx} ry={ry} opacity={0.6 - i * 0.07} />)}
        {TICKS.map(([a, b, c, d], i) => <path key={i} d={`M${a} ${b}L${c} ${d}`} opacity="0.55" />)}
      </g>
      <circle cx="360" cy="150" r="44" fill="url(#dial-glow)" />
    </svg>
  );
}
