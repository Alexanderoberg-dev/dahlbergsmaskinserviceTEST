// Förminskar annonsbilderna vid bygget, så att besökarna får lätta bilder även när
// kunden laddar upp stora mobilfoton via Pages CMS.
//
// - Varje bild i src/bilder/uploads/annonser/ blir två JPEG-versioner: 800 px (kort, miniatyrer)
//   och 1600 px (förstoringsvyn), i _site/bilder/sma/annonser/.
// - Bilden roteras efter mobilens EXIF-orientering, och all metadata (bl.a. GPS-position) tas bort.
// - Originalen ligger kvar i repot men publiceras inte (se taBortOriginal i eleventy.config.js).
// - Färdiga versioner sparas i .cache/bilder/ så att "npm start" inte gör om dem varje gång.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

export const KALLMAPP = path.resolve("src/bilder/uploads/annonser");
export const KALL_URL = "/bilder/uploads/annonser/";
export const UT_URL = "/bilder/sma/annonser/";
export const STORLEKAR = { liten: 800, stor: 1600 };
const CACHE = path.resolve(".cache/bilder");
const BILD = /\.(jpe?g|png|webp)$/i;

// "/bilder/uploads/annonser/x.jpg" → { liten: {src,width,height}, stor: {...} }
const versioner = new Map();
// "/bilder/sma/annonser/x-jpg-800.jpg" → { width, height }
const matt = new Map();

/** De förminskade versionerna av en annonsbild, eller null om de saknas. */
export function smaVersioner(src) {
  return versioner.get(String(src ?? "").trim().replace(/^(?!\/)/, "/")) ?? null;
}

/** Bredd och höjd för en förminskad bild (för width/height på <img>), annars null. */
export function smaMatt(src) {
  return matt.get(src) ?? null;
}

/** Originalbilder som har förminskade versioner (de behöver inte publiceras). */
export function forminskadeOriginal() {
  return [...versioner.keys()];
}

/** Gör en förminskad version. Exporteras för testerna. */
export async function forminska(kalla, mal, bredd) {
  return sharp(kalla)
    .rotate()
    .resize({ width: bredd, height: bredd, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(mal);
}

/** Förminskar alla annonsbilder till utmappen (t.ex. "_site"). Körs i eleventy.before. */
export async function forminskaAnnonsbilder(utmapp, kallmapp = KALLMAPP) {
  versioner.clear();
  matt.clear();
  if (!fs.existsSync(kallmapp)) return;
  const ut = path.join(utmapp, UT_URL);
  fs.mkdirSync(ut, { recursive: true });
  fs.mkdirSync(CACHE, { recursive: true });

  for (const fil of fs.readdirSync(kallmapp)) {
    if (!BILD.test(fil)) continue;
    const kalla = path.join(kallmapp, fil);
    const andrad = fs.statSync(kalla).mtimeMs;
    const bas = fil.replace(/[^A-Za-z0-9_-]+/g, "-");
    const v = {};
    try {
      for (const [namn, bredd] of Object.entries(STORLEKAR)) {
        const utfil = `${bas}-${bredd}.jpg`;
        const cachefil = path.join(CACHE, utfil);
        const info =
          fs.existsSync(cachefil) && fs.statSync(cachefil).mtimeMs >= andrad
            ? await sharp(cachefil).metadata()
            : await forminska(kalla, cachefil, bredd);
        fs.copyFileSync(cachefil, path.join(ut, utfil));
        const src = UT_URL + utfil;
        v[namn] = { src, width: info.width, height: info.height };
        matt.set(src, { width: info.width, height: info.height });
      }
      versioner.set(KALL_URL + fil, v);
    } catch (e) {
      // Trasig eller okänd bild: originalet används som det är.
      console.warn(`[bilder] Kunde inte förminska ${fil}: ${e.message}`);
    }
  }
}
