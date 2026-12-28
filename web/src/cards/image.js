async function open(blob) {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo format could not be opened. Try a JPEG or take a new photo.");
  }
}

async function draw(width, height, quality, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  paint(canvas.getContext("2d"), canvas);
  const out = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!out) throw new Error("The photo could not be prepared. Try again.");
  return out;
}

async function toJpeg(blob, longEdge, quality) {
  const bitmap = await open(blob);
  try {
    const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height));
    return await draw(bitmap.width * scale, bitmap.height * scale, quality,
      (ctx, c) => ctx.drawImage(bitmap, 0, 0, c.width, c.height));
  } finally {
    bitmap.close();
  }
}

export const preparePhoto = (file) => toJpeg(file, 1800, 0.88);
export const makeThumb = (blob) => toJpeg(blob, 480, 0.8);
// Kept large so each card cut from it stays sharp.
export const prepareGroupPhoto = (file) => toJpeg(file, 4000, 0.92);

// The AI answers in pixels of the image it sees, and it shrinks anything over these limits.
// Shrinking first keeps its answer lined up with ours. Limits are for high-resolution models:
// platform.claude.com/docs/en/build-with-claude/vision-coordinates
const PATCH = 28;
const MAX_EDGE = 2576;
const MAX_PATCHES = 4784;
export function sizeForAi(width, height) {
  const at = (long) => {
    const scale = long / Math.max(width, height);
    return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
  };
  const fits = ([w, h]) => {
    const across = Math.ceil(w / PATCH);
    const down = Math.ceil(h / PATCH);
    return Math.max(across, down) * PATCH <= MAX_EDGE && across * down <= MAX_PATCHES;
  };
  let long = Math.min(Math.max(width, height), MAX_EDGE);
  while (!fits(at(long))) long -= 1;
  return at(long);
}

export async function photoForAi(blob) {
  const bitmap = await open(blob);
  try {
    const [width, height] = sizeForAi(bitmap.width, bitmap.height);
    const photo = await draw(width, height, 0.88, (ctx) => ctx.drawImage(bitmap, 0, 0, width, height));
    return { photo, width, height };
  } finally {
    bitmap.close();
  }
}

const TURN = { up: 0, right: -90, down: 180, left: 90 };

// Cuts one card out of a group photo and turns it upright. Box edges are fractions of the photo.
export async function cutCard(blob, { x1, y1, x2, y2, top }) {
  const bitmap = await open(blob);
  try {
    const sx = x1 * bitmap.width;
    const sy = y1 * bitmap.height;
    const sw = (x2 - x1) * bitmap.width;
    const sh = (y2 - y1) * bitmap.height;
    const scale = Math.min(1, 1800 / Math.max(sw, sh));
    const w = sw * scale;
    const h = sh * scale;
    const sideways = top === "left" || top === "right";
    return await draw(sideways ? h : w, sideways ? w : h, 0.9, (ctx, c) => {
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((TURN[top] * Math.PI) / 180);
      ctx.drawImage(bitmap, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    });
  } finally {
    bitmap.close();
  }
}
