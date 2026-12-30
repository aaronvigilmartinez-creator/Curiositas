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

let sent = 0;
export function watchForErrors() {
  const report = (message) => {
    if (!live() || sent >= 5 || !message) return;
    sent += 1;
    send("record_site_error", { p_path: window.location.pathname, p_message: String(message).slice(0, 300) });
  };
  window.addEventListener("error", (e) => report(e.message));
  window.addEventListener("unhandledrejection", (e) => report(e.reason?.message ?? e.reason));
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

export const healthChecks = () => Promise.all([
  timed("Website", () => fetch(`/?check=${Date.now()}`, { cache: "no-store" }).then(ok)),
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
