// Läser bredd och höjd på lokala bilder i src/ vid bygget, så att varje <img>
// kan få width/height (förhindrar att sidan hoppar när bilden laddas).
import fs from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";

const SRC = path.resolve("src");
const cache = new Map();

/** Returnerar { width, height } för en lokal bild (t.ex. "/bilder/x.jpg"), annars null. */
export function bildMatt(url) {
  if (typeof url !== "string" || !url.startsWith("/") || url.startsWith("//")) return null;
  const rel = decodeURIComponent(url.split(/[?#]/)[0]);
  const file = path.resolve(SRC, "." + rel);
  if (!file.startsWith(SRC + path.sep)) return null; // aldrig utanför src/
  if (cache.has(file)) return cache.get(file);
  let dim = null;
  try {
    const { width, height } = imageSize(fs.readFileSync(file));
    if (width && height) dim = { width, height };
  } catch {
    dim = null;
  }
  cache.set(file, dim);
  return dim;
}
