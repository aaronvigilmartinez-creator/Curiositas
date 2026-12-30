import { useCallback, useEffect, useState } from "react";
import { healthChecks, signOutOthers, signUpsOpen, siteReport } from "../services/siteService";

const MB = 1024 * 1024;
const LIMITS = { photos: 1024 * MB, database: 500 * MB };
const whole = (n) => Number(n).toLocaleString("en-US");
const size = (n) => (n >= 1024 * MB ? `${(n / 1024 / MB).toFixed(1)} GB` : `${Math.round(n / MB)} MB`);
const when = (t) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const dayName = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const plural = (n, word) => `${whole(n)} ${word}${n === 1 ? "" : "s"}`;

const PAGES = { "/": "Home page", "/cards": "My cards sign-in", "/other": "Other pages" };
const pageName = (path) => PAGES[path] ?? path;
const openedName = (path) => {
  if (path === "/in/gpk-search") return "Searched the GPK catalog";
  const words = path.split("/").at(-1).split("-").map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" ");
  return `Opened ${words}`;
};

function device(agent) {
  const system = [[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Macintosh/, "Mac"], [/Windows/, "Windows"], [/CrOS/, "Chromebook"], [/Linux/, "Linux"]]
    .find(([test]) => test.test(agent))?.[1] ?? "Unknown device";
  const browser = [[/Edg/, "Edge"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]].find(([test]) => test.test(agent))?.[1];
  return [system, browser].filter(Boolean).join(", ");
}

function Check({ state, title, children }) {
  const word = { good: "OK", warn: "Check", bad: "Problem" }[state];
  return (
    <li className="ca-checkrow">
      <span className={`ca-badge ca-badge-${state}`}>{word}</span>
      <span><strong>{title}</strong>{children && <><br />{children}</>}</span>
    </li>
  );
}

function Filled({ label, done, of }) {
  return (
    <div className="ca-progress">
      <p><strong>{label}</strong> <span>{whole(done)} of {whole(of)}</span></p>
      <span className="ca-bar-track" aria-hidden="true">{done > 0 && <span className="ca-bar" style={{ width: `${(done / of) * 100}%` }} />}</span>
    </div>
  );
}

function Observatory({ report }) {
  const { observatory: o, museums, gpk, gpk_series: series } = report;
  const most = Math.max(1, ...series.map((s) => s.count));
  return (
    <>
      <section className="ca-panel">
        <h2>Observatory</h2>
        <dl className="ca-stats">
          {[["Objects", o.objects], ["Museums", o.museums], ["Galleries", o.galleries], ["Exhibits", o.exhibits], ["Universes", o.universes], ["Galaxies", o.galaxies]]
            .map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{whole(n)}</dd></div>)}
        </dl>
      </section>
      <section className="ca-panel">
        <h2>Museums</h2>
        <ul className="ca-special">
          {museums.map((m) => (
            <li key={m.name}>
              <span>
                <strong>{m.name}</strong><br />
                <span className="ca-small">
                  {m.galleries === 1 ? "1 gallery" : `${m.galleries} galleries`}{m.empty_galleries > 0 && ` (${m.empty_galleries} empty)`}, {plural(m.exhibits, "exhibit")}
                </span>
              </span>
              <span className="ca-bar-number">{plural(m.objects, "object")}</span>
            </li>
          ))}
        </ul>
      </section>
      {gpk.total > 0 && (
        <section className="ca-panel">
          <h2>Garbage Pail Kids catalog</h2>
          <dl className="ca-stats">
            <div><dt>Cards cataloged</dt><dd>{whole(gpk.total)}</dd></div>
            <div><dt>Series</dt><dd>{whole(series.length)}</dd></div>
            <div><dt>Marked uncertain</dt><dd>{whole(gpk.uncertain)}</dd></div>
          </dl>
          <div className="ca-split ca-filled">
            <Filled label="Marked as owned" done={gpk.owned} of={gpk.total} />
            <Filled label="Artist filled in" done={gpk.artist} of={gpk.total} />
            <Filled label="Has a picture" done={gpk.images} of={gpk.total} />
          </div>
          <p className="ca-small">Catalog last changed {when(gpk.updated)}.</p>
          <details>
            <summary>See cards in each series</summary>
            <ul className="ca-bars">
              {series.map((s) => (
                <li key={s.name}><div>
                  <span>{s.name} ({s.year})</span><span className="ca-bar-number">{whole(s.count)}</span>
                  <span className="ca-bar-track" aria-hidden="true"><span className="ca-bar" style={{ width: `${(s.count / most) * 100}%` }} /></span>
                </div></li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </>
  );
}

function List({ title, rows, empty }) {
  return (
    <section className="ca-panel">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="ca-muted">{empty}</p> : (
        <ul className="ca-special">{rows.map((r) => <li key={r.name}><span>{r.name}</span><span className="ca-bar-number">{whole(r.count)}</span></li>)}</ul>
      )}
    </section>
  );
}

function Visits({ days }) {
  const [picked, setPicked] = useState(null);
  const most = Math.max(1, ...days.map((d) => d.visitors));
  const shown = days[picked ?? days.length - 1];
  return (
    <>
      <p className="ca-small" aria-live="polite"><strong>{picked === null ? "Today" : dayName(shown.day)}:</strong> {plural(shown.visitors, "visitor")}, {plural(shown.views, "page view")}</p>
      <div className="ca-days" onMouseLeave={() => setPicked(null)}>
        {days.map((d, i) => (
          <button key={d.day} type="button" aria-label={`${dayName(d.day)}: ${plural(d.visitors, "visitor")}`} onMouseEnter={() => setPicked(i)} onFocus={() => setPicked(i)} onClick={() => setPicked(i)}>
            <span style={{ height: `${(d.visitors / most) * 100}%` }} />
          </button>
        ))}
      </div>
      <p className="ca-axis"><span>{dayName(days[0].day)}</span><span>Visitors each day</span><span>Today</span></p>
    </>
  );
}

export default function SiteStatus() {
  const [report, setReport] = useState(null);
  const [checks, setChecks] = useState(null);
  const [open, setOpen] = useState(undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(() => Promise.all([
    siteReport().then((r) => { setReport(r); setError(""); }).catch((e) => setError(e.message)),
    healthChecks().then(setChecks),
    signUpsOpen().then(setOpen).catch(() => setOpen(null)),
  ]), []);
  useEffect(() => { load(); }, [load]);

  async function again() {
    setBusy(true);
    await load();
    setBusy(false);
  }

  async function endOthers() {
    setBusy(true);
    setMessage("");
    try {
      await signOutOthers();
      setMessage("Every other device has been signed out.");
      await load();
    } catch (e) {
      setMessage(e.message);
    }
    setBusy(false);
  }

  if (error) return <div role="alert"><h1>Site</h1><p>This page could not be loaded. {error}</p><button onClick={again} disabled={busy}>Try again</button></div>;
  if (!report || !checks) return <p>Checking your site…</p>;

  const down = checks.filter((c) => !c.ok);
  const week = report.days.slice(-7);
  const sum = (list, key) => list.reduce((t, d) => t + d[key], 0);
  const others = report.sessions.filter((s) => !s.current);
  const exposed = [...report.open_tables, ...report.public_buckets];
  const security = [
    ["cards", report.cards_private ? "good" : "bad", report.cards_private ? "Your cards are private" : "Signed-out visitors may be able to read your cards", null],
    ["tables", exposed.length ? "bad" : "good", exposed.length ? "Some data has no access rules" : "All data has access rules", exposed.length ? exposed.join(", ") : null],
    ["signups", open === undefined || open === null ? "warn" : open ? "warn" : "good", open === false ? "New sign-ups are off" : open ? "Anyone can create an account" : "Sign-up setting could not be checked", open ? "Turn off new sign-ups in Supabase until you are ready for other people." : null],
    ["accounts", report.accounts === 1 ? "good" : "warn", report.accounts === 1 ? "Yours is the only account" : `${plural(report.accounts, "account")} on this site`, null],
    report.two_step && report.code_required
      ? ["codes", "good", "Your cards need your authenticator code", null]
      : ["codes", "warn", report.two_step ? "Authenticator set up, but not required" : "No authenticator app set up", "Your password alone can open your cards."],
  ];
  const worst = down.length || security.some(([, s]) => s === "bad") ? "bad" : report.errors.length || security.some(([, s]) => s === "warn") ? "warn" : "good";
  const usage = [["Photos", report.photo_bytes, LIMITS.photos], ["Database", report.database_bytes, LIMITS.database]];

  return (
    <section className="ca-dash">
      <h1>Site</h1>
      <p className={`ca-overall ca-overall-${worst}`} role="status">
        <strong>{{ good: "Everything looks good.", warn: "Your site is working. A few things to look at.", bad: "Something needs your attention." }[worst]}</strong>
      </p>

      <section className="ca-panel">
        <h2>Health</h2>
        <ul className="ca-checks">
          {checks.map((c) => <Check key={c.name} state={c.ok ? "good" : "bad"} title={c.name}>{c.ok ? `Answered in ${whole(c.ms)} ms` : "Did not answer"}</Check>)}
        </ul>
        <button onClick={again} disabled={busy}>{busy ? "Checking…" : "Check again"}</button>
      </section>

      <section className="ca-panel">
        <h2>Page errors in the last 7 days</h2>
        {report.errors.length === 0 ? <p className="ca-muted">None recorded.</p> : (
          <ul className="ca-special">
            {report.errors.map((e) => <li key={`${e.path}${e.message}`}><span>{e.message}<br /><span className="ca-small">{pageName(e.path)}, last on {when(e.last_at)}</span></span><span className="ca-bar-number">{whole(e.times)}</span></li>)}
          </ul>
        )}
      </section>

      <section className="ca-panel">
        <h2>Visitors</h2>
        <dl className="ca-stats">
          <div><dt>Today</dt><dd>{whole(report.days.at(-1).visitors)}</dd></div>
          <div><dt>Page views, 7 days</dt><dd>{whole(sum(week, "views"))}</dd></div>
          <div><dt>Page views, 30 days</dt><dd>{whole(sum(report.days, "views"))}</dd></div>
        </dl>
        <Visits days={report.days} />
        <p className="ca-small">Your own visits while signed in are not counted. No names or addresses are stored.</p>
      </section>
      <div className="ca-split">
        <List title="Pages viewed" rows={report.pages.map((r) => ({ ...r, name: pageName(r.name) }))} empty="No visits recorded yet." />
        <List title="What visitors opened" rows={report.use.map((r) => ({ ...r, name: openedName(r.name) }))} empty="Nothing recorded yet." />
        <List title="Where visitors came from" rows={report.sources} empty="No visits recorded yet." />
        <List title="Visitor devices" rows={report.devices} empty="No visits recorded yet." />
      </div>

      <Observatory report={report} />

      <section className="ca-panel">
        <h2>Security</h2>
        <ul className="ca-checks">{security.map(([key, state, title, text]) => <Check key={key} state={state} title={title}>{text}</Check>)}</ul>
      </section>

      <section className="ca-panel">
        <h2>Where you are signed in</h2>
        <ul className="ca-special">
          {report.sessions.map((s) => (
            <li key={`${s.signed_in}${s.ip}`}>
              <span><strong>{device(s.agent)}</strong>{s.current && " (this device)"}<br /><span className="ca-small">Signed in {when(s.signed_in)} from {s.ip ?? "an unknown address"}</span></span>
            </li>
          ))}
        </ul>
        {others.length > 0 && <button onClick={endOthers} disabled={busy}>Sign out every other device</button>}
        {message && <p role="status">{message}</p>}
      </section>

      <section className="ca-panel">
        <h2>Space used</h2>
        <div className="ca-split">
          {usage.map(([name, used, limit]) => (
            <div key={name} className="ca-progress">
              <p><strong>{name}</strong> <span>{size(used)} of {size(limit)}</span></p>
              <span className="ca-bar-track" aria-hidden="true"><span className="ca-bar" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></span>
            </div>
          ))}
        </div>
        <p className="ca-small">Limits are for the free Supabase plan. You have used {plural(report.scans_today, "scan")} in the last 24 hours.</p>
      </section>
    </section>
  );
}
