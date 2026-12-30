import { supabase } from "../services/supabaseClient";
import { makeThumb, photoForAi } from "./image";

const BUCKET = "card-photos";
const PAGE = 1000;

export async function listCards() {
  let all = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("my_cards")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    all = all.concat(data);
    if (data.length < PAGE) return all;
  }
}

export async function photoUrls(paths) {
  const wanted = [...new Set(paths.filter(Boolean))];
  const urls = {};
  for (let i = 0; i < wanted.length; i += 100) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(wanted.slice(i, i + 100), 3600);
    if (error) throw error;
    data.forEach((d) => {
      if (d.signedUrl) urls[d.path] = d.signedUrl;
    });
  }
  return urls;
}

export async function loadPhoto(path) {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error) throw new Error("The saved photo could not be opened. Try again.");
  return data;
}

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

async function ask(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(
      detail?.error ||
        `This could not be reached. Check that the ${name} function is set up in Supabase.`
    );
  }
  return data;
}

const askScanner = (body) => ask("identify-card", body);

export const findPriceMatches = (cardId, search) => ask("card-value", { mode: "match", card_id: cardId, search });
export const getPrices = (ref) => ask("card-value", { mode: "prices", ref });

export async function identifyCard({ front, back }) {
  const data = await askScanner({
    front: await toBase64(front),
    ...(back ? { back: await toBase64(back) } : {}),
  });
  return data.card;
}

export async function findCards(groupPhoto) {
  const { photo, width, height } = await photoForAi(groupPhoto);
  const data = await askScanner({ mode: "find", photo: await toBase64(photo), width, height });
  return data.boxes;
}

async function removePhotos(paths) {
  const list = paths.filter(Boolean);
  if (list.length === 0) return;
  // A leftover file is private and harmless, so a failure here is not shown.
  const { error } = await supabase.storage.from(BUCKET).remove(list);
  if (error) console.error("Could not remove old photos", error);
}

async function uploadPhotos(cardId, { front, back }) {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  const base = `${data.user.id}/${cardId}/${Date.now()}`;
  const files = {};
  if (front) {
    files.front_path = [`${base}-front.jpg`, front];
    files.thumb_path = [`${base}-thumb.jpg`, await makeThumb(front)];
  }
  if (back) files.back_path = [`${base}-back.jpg`, back];

  const done = {};
  try {
    for (const [column, [path, blob]] of Object.entries(files)) {
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: "image/jpeg" });
      if (uploadError) throw uploadError;
      done[column] = path;
    }
  } catch (e) {
    await removePhotos(Object.values(done));
    throw e;
  }
  return done;
}

export async function createCard(row, photos = {}) {
  const id = crypto.randomUUID();
  const paths = await uploadPhotos(id, photos);
  const { data, error } = await supabase
    .from("my_cards")
    .insert({ ...row, ...paths, id })
    .select()
    .single();
  if (error) {
    await removePhotos(Object.values(paths));
    throw error;
  }
  return data;
}

export async function updateCard(card, changes, photos = {}) {
  const paths = await uploadPhotos(card.id, photos);
  const { data, error } = await supabase
    .from("my_cards")
    .update({ ...changes, ...paths })
    .eq("id", card.id)
    .select()
    .single();
  if (error) {
    await removePhotos(Object.values(paths));
    throw error;
  }
  await removePhotos(Object.keys(paths).map((column) => card[column]));
  return data;
}

export async function deleteCard(card) {
  const { error } = await supabase.from("my_cards").delete().eq("id", card.id);
  if (error) throw error;
  await removePhotos([card.front_path, card.back_path, card.thumb_path]);
}

// Rows carry an import_key, so running the same file twice adds nothing twice.
export async function importCards(rows) {
  let added = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const { data, error } = await supabase
      .from("my_cards")
      .upsert(rows.slice(i, i + 200), {
        onConflict: "owner_id,import_key",
        ignoreDuplicates: true,
      })
      .select("id");
    if (error) throw error;
    added += data.length;
  }
  return added;
}
