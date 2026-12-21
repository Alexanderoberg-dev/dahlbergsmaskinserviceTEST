// Dokumentlistan (src/_data/dokument.json, redigeras i Pages CMS under "Dokument").
// Grupperar dokumenten per kategori och räknar fram filtyp och filstorlek vid bygget.
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve("src");
const TILLATEN_FIL = /^\/dokument\/[^"'<>]+\.(pdf|docx?|xlsx?|pptx?|odt|ods)$/i;

/** "/dokument/stadgar.pdf" → 245760 (byte), eller null om filen saknas. */
export function filStorlek(url) {
  const fil = path.resolve(SRC, "." + decodeURIComponent(url));
  if (!fil.startsWith(SRC + path.sep)) return null;
  try {
    return fs.statSync(fil).size;
  } catch {
    return null;
  }
}

/** 245760 → "240 kB", 3500000 → "3,3 MB" */
export function formatStorlek(byte) {
  if (!byte && byte !== 0) return "";
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} kB`;
  return `${(byte / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

/**
 * Gör om dokumentlistan till grupper i kategoriordning.
 * Dokument utan giltig fil hoppas över (och loggas), dokument med okänd kategori hamnar sist.
 */
export function dokumentGrupper(data = {}, { storlek = filStorlek } = {}) {
  const ordning = Array.isArray(data.kategorier) ? data.kategorier : [];
  const grupper = new Map(ordning.map((k) => [k, []]));

  for (const d of Array.isArray(data.dokument) ? data.dokument : []) {
    const titel = String(d?.title ?? "").trim();
    const fil = String(d?.file ?? "").trim().replace(/^(?!\/)/, "/");
    if (!titel || !TILLATEN_FIL.test(fil)) {
      if (titel || d?.file) console.warn(`[dokument] Hoppar över "${titel || d?.file}": saknar titel eller giltig fil under /dokument/`);
      continue;
    }
    const kategori = String(d.category ?? "").trim() || "Övrigt";
    if (!grupper.has(kategori)) grupper.set(kategori, []);
    grupper.get(kategori).push({
      titel,
      beskrivning: String(d.description ?? "").trim(),
      fil,
      typ: fil.split(".").pop().toUpperCase(),
      storlek: formatStorlek(storlek(fil)),
    });
  }

  return [...grupper]
    .filter(([, lista]) => lista.length)
    .map(([namn, lista]) => ({ namn, dokument: lista }));
}
