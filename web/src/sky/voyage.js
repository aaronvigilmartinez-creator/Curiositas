// Travel between pages the way the constellation moves: the place you leave drifts
// past you, stars go by, and the next place comes up out of the dark.
import { currentSky, skyUrl } from "./skies";

export const FLAG = "curiositas-voyage";
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TINTS = ["#dfe8ff", "#dfe8ff", "#fff6dc", "#f3d9a0"];
let flight = null;

function newStar(z) {
  return { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z, r: 0.5 + Math.random() * 1.1, c: TINTS[(Math.random() * TINTS.length) | 0] };
}

function draw(now) {
  const f = flight;
  if (!f) return;
  const dt = Math.min(50, now - f.last);
  f.last = now;
  const { canvas, ctx } = f;
  const ratio = Math.min(2, devicePixelRatio || 1);
  const W = innerWidth;
  const H = innerHeight;
  if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
  }
  f.speed += ((f.landing ? 0.02 : f.top) - f.speed) * (1 - Math.exp(-dt / (f.landing ? 420 : 380)));
  f.alpha = f.landing ? Math.max(0, f.alpha - dt / f.fadeOut) : Math.min(1, f.alpha + dt / f.fadeIn);
  f.travel += f.speed * dt * 0.001;
  const pull = 1 - Math.exp(-dt / 700);
  f.x += (W / 2 - f.x) * pull;
  f.y += (H / 2 - f.y) * pull;
  canvas.style.opacity = f.alpha;

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (f.full) {
    ctx.fillStyle = "#02040a";
    ctx.fillRect(0, 0, W, H);
    if (f.sky.complete && f.sky.naturalWidth) {
      const grow = f.dir > 0 ? 1.08 + f.travel * 0.22 : 1.08 + 0.5 / (1 + f.travel * 2);
      const s = Math.max(W / f.sky.naturalWidth, H / f.sky.naturalHeight) * grow;
      const w = f.sky.naturalWidth * s;
      const h = f.sky.naturalHeight * s;
      ctx.drawImage(f.sky, (W - w) / 2, (H - h) / 2, w, h);
      ctx.fillStyle = `rgba(2, 4, 10, ${f.dim})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (f.dir > 0) {
      const R = 40 + f.travel * 240;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
      const a = Math.min(0.7, f.travel);
      g.addColorStop(0, `rgba(255, 233, 184, ${a})`);
      g.addColorStop(0.15, `rgba(243, 217, 160, ${a * 0.35})`);
      g.addColorStop(1, "rgba(243, 217, 160, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(f.x - R, f.y - R, R * 2, R * 2);
    }
  }
  const S = Math.max(W, H) * 0.42;
  ctx.lineCap = "round";
  for (const p of f.stars) {
    p.z -= f.speed * dt * 0.001 * f.dir;
    if (p.z < 0.05) Object.assign(p, newStar(1));
    else if (p.z > 1) Object.assign(p, newStar(0.08 + Math.random() * 0.2));
    const back = p.z + f.speed * 0.022 * f.dir;
    const x = f.x + (p.x / p.z) * S;
    const y = f.y + (p.y / p.z) * S;
    if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    ctx.globalAlpha = Math.min(1, (1.02 - p.z) * 1.7);
    ctx.strokeStyle = p.c;
    ctx.lineWidth = Math.min(3, p.r * (0.45 + 0.32 / p.z));
    ctx.beginPath();
    ctx.moveTo(f.x + (p.x / back) * S, f.y + (p.y / back) * S);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (f.landing && f.alpha === 0) {
    canvas.remove();
    flight = null;
    return;
  }
  requestAnimationFrame(draw);
}

export function launch({ x = innerWidth / 2, y = innerHeight / 2, dir = 1, full = true, already = false }) {
  flight?.canvas.remove();
  const canvas = document.createElement("canvas");
  canvas.className = full ? "voyage" : "voyage voyage-hop";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const sky = new Image();
  const place = currentSky();
  if (full) sky.src = skyUrl(place);
  const was = flight;
  flight = {
    canvas, ctx: canvas.getContext("2d"), sky, dim: Math.max(0.42, place.dim), full, dir, x, y,
    stars: Array.from({ length: full ? 420 : 280 }, () => newStar(0.06 + Math.random() * 0.94)),
    alpha: already ? 1 : 0, speed: already ? 0.7 : 0.03, top: full ? 0.85 : 0.6, travel: 0,
    fadeIn: full ? 650 : 120, fadeOut: full ? 1000 : 420, landing: false, last: performance.now(),
  };
  if (!was) requestAnimationFrame(draw);
}

export function land() {
  if (flight) flight.landing = true;
}

export function abandon() {
  flight?.canvas.remove();
  flight = null;
  document.getAnimations().forEach((a) => { if (a.id === FLAG) a.cancel(); });
}

// The parts of the page you can see right now, small enough to move smoothly.
function parts(root) {
  const found = [];
  const look = (el, depth) => {
    const r = el.getBoundingClientRect();
    const fixed = getComputedStyle(el).position === "fixed";
    if (fixed || !r.width || r.bottom < 0 || r.top > innerHeight) return;
    if (depth < 5 && el.children.length && (r.height > innerHeight * 1.8 || el.matches("#root, .ca, .mn"))) {
      [...el.children].forEach((c) => look(c, depth + 1));
    } else found.push([el, r]);
  };
  look(root, 0);
  return found;
}

export function drift(root, from, to, { x = innerWidth / 2, y = innerHeight / 2, ms, easing, fade }) {
  parts(root).forEach(([el, r]) => {
    const origin = `${x - r.left}px ${y - r.top}px`;
    el.animate(
      [{ transform: `scale(${from})`, transformOrigin: origin }, { transform: `scale(${to})`, transformOrigin: origin }],
      { duration: ms, easing, id: FLAG },
    );
  });
  root.animate([{ opacity: fade[0] }, { opacity: fade[1] }], { duration: ms * (fade[1] ? 1 : 0.85), easing: "ease-in-out", id: FLAG, fill: fade[1] ? "none" : "forwards" });
}
