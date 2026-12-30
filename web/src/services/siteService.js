import { supabase, supabasePublishableKey, supabaseUrl } from "./supabaseClient";

const LIVE = ["curiositas.app", "www.curiositas.app"];
const live = () => LIVE.includes(window.location.hostname);
const send = (name, values) => supabase.rpc(name, values).then(() => {}, () => {});

let last = "";
export function recordVisit(path) {
  if (!live() || path === last || navigator.globalPrivacyControl) return;
  let source = "";
  try {
    const from = document.referrer && new URL(document.referrer).hostname;
    if (!last && from && !LIVE.includes(from)) source = from.replace(/^www\./, "");
  } catch { /* An unreadable address just means the source is unknown. */ }
  last = path;
  send("record_visit", { p_path: path, p_source: source });
}

// Notes that something on a page was opened, once per page load. No search words are sent.
const used = new Set();
export function recordUse(name) {
  if (!live() || used.has(name) || navigator.globalPrivacyControl) return;
  used.add(name);
  send("record_visit", { p_path: `/in/${name}`, p_source: "" });
}

let sent = 0;
export function reportError(message) {
  if (!live() || sent >= 5 || !message) return;
  sent += 1;
  send("record_site_error", { p_path: window.location.pathname, p_message: String(message).slice(0, 300) });
}
export function watchForErrors() {
  window.addEventListener("error", (e) => reportError(e.message));
  window.addEventListener("unhandledrejection", (e) => reportError(e.reason?.message ?? e.reason));
}

export async function siteReport() {
  const { data, error } = await supabase.rpc("site_report");
  if (error) throw error;
  return data;
}

async function timed(name, work) {
  const start = performance.now();
  try {
    await work();
    return { name, ok: true, ms: Math.round(performance.now() - start) };
  } catch {
    return { name, ok: false };
  }
}
const ok = (response) => { if (!response.ok) throw new Error(response.status); };
const must = ({ error }) => { if (error) throw error; };
const reach = (name) => () => fetch(`${supabaseUrl}/functions/v1/${name}`, { method: "OPTIONS" }).then(ok);

// Asks for one row the way a signed-out visitor would. An empty answer counts as a problem.
const publicRow = (query) => async () => {
  const response = await fetch(`${supabaseUrl}/rest/v1/${query}&limit=1`, { headers: { apikey: supabasePublishableKey }, cache: "no-store" });
  ok(response);
  if ((await response.json()).length === 0) throw new Error("Nothing came back");
};

export const healthChecks = () => Promise.all([
  timed("Website", () => fetch(`/?check=${Date.now()}`, { cache: "no-store" }).then(ok)),
  timed("Museums and galleries", async () => { await publicRow("museums?select=id")(); await publicRow("galleries?select=id")(); }),
  timed("GPK catalog", publicRow("artifacts?select=id&brand=eq.Garbage%20Pail%20Kids")),
  timed("Card database", async () => must(await supabase.from("my_cards").select("id", { count: "exact", head: true }))),
  timed("Photo storage", async () => must(await supabase.storage.from("card-photos").list("", { limit: 1 }))),
  timed("Card scanner", reach("identify-card")),
  timed("Price lookups", reach("card-value")),
]);

// Whether strangers can create an account, as Supabase itself reports it.
export async function signUpsOpen() {
  const response = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabasePublishableKey } });
  ok(response);
  return !(await response.json()).disable_signup;
}

export async function signOutOthers() {
  must(await supabase.auth.signOut({ scope: "others" }));
}
