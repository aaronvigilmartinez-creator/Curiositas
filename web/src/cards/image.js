async function toJpeg(blob, longEdge, quality) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo format could not be opened. Try a JPEG or take a new photo.");
  }
  const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const out = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!out) throw new Error("The photo could not be prepared. Try again.");
  return out;
}

export const preparePhoto = (file) => toJpeg(file, 1800, 0.88);
export const makeThumb = (blob) => toJpeg(blob, 480, 0.8);
