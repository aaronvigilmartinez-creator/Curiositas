import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FLAG, abandon, calm, drift, land, launch, sleep } from "./voyage";
import "./voyage.css";

const OUT = "cubic-bezier(0.55, 0, 0.9, 0.5)";
const IN = "cubic-bezier(0.1, 0.6, 0.25, 1)";
const inCockpit = (path) => /^\/cards(\/|$)/.test(path) && Boolean(document.querySelector(".ck-console"));
const place = (hop) => (hop && document.querySelector(".ca main")) || document.getElementById("root");
const frame = () => new Promise((r) => requestAnimationFrame(r));

// Holds the flight until the next place has something to show.
async function ready() {
  const give = performance.now() + 2500;
  await frame();
  await frame();
  while (document.querySelector("[data-loading]") && performance.now() < give) await sleep(40);
}

function arrive({ dir, hop }) {
  const ms = hop ? 420 : 1300;
  const root = place(hop);
  document.getAnimations().forEach((a) => { if (a.id === FLAG) a.cancel(); });
  drift(root, dir > 0 ? (hop ? 0.94 : 0.55) : hop ? 1.06 : 1.7, 1, { ms, easing: IN, fade: [0, 1] });
  land();
}

export default function Voyage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const flying = useRef(false);
  const last = useRef(null);

  // Back, forward and in-page moves have already happened, so only the arrival plays.
  useLayoutEffect(() => {
    const before = last.current;
    last.current = pathname;
    if (before === pathname || flying.current || calm()) return;
    if (before === null) {
      let sent = null;
      try { sent = sessionStorage.getItem(FLAG); sessionStorage.removeItem(FLAG); } catch { /* storage may be off */ }
      if (!sent) return;
      launch({ dir: -1, already: true });
      arrive({ dir: -1, hop: false });
      return;
    }
    const hop = inCockpit(before) && inCockpit(pathname);
    if (!hop) launch({ dir: pathname === "/" ? -1 : 1, already: true });
    arrive({ dir: pathname === "/" ? -1 : 1, hop });
  }, [pathname]);

  useEffect(() => {
    async function fly(url, x, y) {
      flying.current = true;
      const hop = inCockpit(location.pathname) && inCockpit(url.pathname);
      const dir = url.pathname === "/" ? -1 : 1;
      const outside = url.pathname.startsWith("/exhibits/");
      if (url.pathname.startsWith("/cards")) import("../cards/CardArchive");
      const ms = hop ? 240 : 1150;
      try {
        launch({ x, y, dir, full: !hop });
        drift(place(hop), 1, dir > 0 ? (hop ? 1.08 : 3.2) : hop ? 0.94 : 0.4, { x, y, ms, easing: OUT, fade: [1, 0] });
        await sleep(ms);
        if (outside) {
          location.assign(url.href);
          return;
        }
        navigate(url.pathname + url.search + url.hash);
        scrollTo(0, 0);
        await ready();
        arrive({ dir, hop });
        const title = document.querySelector("#root h1");
        if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
      } catch (e) {
        abandon();
        throw e;
      } finally {
        if (!outside) flying.current = false;
      }
    }

    function onClick(e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href]");
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || calm()) return;
      e.preventDefault();
      e.stopPropagation();
      if (flying.current) return;
      const r = (a.querySelector(".hm-point") ?? a).getBoundingClientRect();
      fly(url, r.left + r.width / 2, r.top + r.height / 2);
    }
    // Returning with the browser's back button can wake the page mid-flight.
    function onShow(e) {
      if (!e.persisted) return;
      flying.current = false;
      abandon();
    }
    document.addEventListener("click", onClick, true);
    addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      removeEventListener("pageshow", onShow);
    };
  }, [navigate]);

  return null;
}
