// Tar fram favicon, ikon för hemskärmen och standardbild för delning utifrån kundens namn och färger.
//
//   npm run grafik
//
// Läser: namn från src/_data/site.json och färger från :root i src/css/style.css.
// Skriver: src/favicon.svg, src/apple-touch-icon.png (180 × 180) och
//          src/bilder/uploads/og-standard.png (1200 × 630).
// Kör skriptet igen när kundens namn eller färger ändras. Vill kunden ha en egen bild:
// ladda upp den i Pages CMS i stället (Föreningens uppgifter → Standardbild vid delning).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import wawoff2 from "wawoff2";

const DENNA = fileURLToPath(import.meta.url);
const ROT = path.resolve(path.dirname(DENNA), "..");
const fil = (...p) => path.join(ROT, ...p);

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

export function lasFarger(css) {
  const root = (css.match(/:root\s*{([^}]*)}/) || [])[1] || "";
  const farger = {};
  for (const [, namn, varde] of root.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)) farger[namn] = varde;
  return farger;
}

export function initialer(namn) {
  return String(namn ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((o) => o[0].toUpperCase())
    .join("") || "?";
}

/** Delar upp text i rader med högst `max` tecken, vid mellanslag. */
export function radbryt(text, max) {
  const rader = [];
  let rad = "";
  for (const ord of String(text ?? "").split(/\s+/).filter(Boolean)) {
    if (rad && (rad + " " + ord).length > max) {
      rader.push(rad);
      rad = ord;
    } else rad = rad ? rad + " " + ord : ord;
  }
  if (rad) rader.push(rad);
  return rader;
}

export function faviconSvg({ text, bakgrund, forgrund }) {
  const storlek = text.length > 1 ? 21 : 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <!-- Skapad av scripts/grafik.js. Kör "npm run grafik" igen efter namn- eller färgbyte. -->
  <rect width="48" height="48" rx="12" fill="${bakgrund}"/>
  <text x="24" y="${text.length > 1 ? 31.5 : 33}" text-anchor="middle" font-family="Fraunces, Georgia, 'Times New Roman', serif" font-size="${storlek}" font-weight="600" fill="${forgrund}">${esc(text)}</text>
</svg>
`;
}

export function delningsbildSvg({ namn, undertext, text, f }) {
  const rader = radbryt(namn, 24).slice(0, 3);
  const storlek = rader.length > 2 ? 64 : 76;
  const startY = 330 - ((rader.length - 1) * storlek * 1.1) / 2;
  const tspans = rader.map((r, i) => `<tspan x="90" y="${startY + i * storlek * 1.1}">${esc(r)}</tspan>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glod" cx="85%" cy="15%" r="60%">
      <stop offset="0" stop-color="${f.accent}" stop-opacity=".35"/>
      <stop offset="1" stop-color="${f.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${f["primary-deep"]}"/>
  <rect width="1200" height="630" fill="url(#glod)"/>
  <rect x="90" y="110" width="84" height="84" rx="20" fill="${f.accent}"/>
  <text x="132" y="${text.length > 1 ? 166 : 170}" text-anchor="middle" font-family="Fraunces" font-size="${text.length > 1 ? 38 : 46}" font-weight="600" fill="${f.ink}">${esc(text)}</text>
  <text font-family="Fraunces" font-size="${storlek}" font-weight="500" fill="#ffffff">${tspans}</text>
  ${undertext ? `<text x="90" y="${startY + rader.length * storlek * 1.1 + 24}" font-family="Fraunces" font-size="34" font-weight="600" fill="${f["accent-light"] || f.accent}">${esc(undertext)}</text>` : ""}
  <rect x="0" y="614" width="1200" height="16" fill="${f.accent}"/>
</svg>`;
}

async function typsnitt() {
  const ut = [];
  for (const namn of ["fraunces-latin-wght-normal.woff2"]) {
    const ttf = await wawoff2.decompress(fs.readFileSync(fil("src", "fonts", namn)));
    const tmp = fil("node_modules", ".cache", "grafik", namn.replace(".woff2", ".ttf"));
    fs.mkdirSync(path.dirname(tmp), { recursive: true });
    fs.writeFileSync(tmp, Buffer.from(ttf));
    ut.push(tmp);
  }
  return ut;
}

function png(svg, bredd, fontFiles) {
  return new Resvg(svg, {
    fitTo: { mode: "width", value: bredd },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Manrope" },
  })
    .render()
    .asPng();
}

async function main() {
  const site = JSON.parse(fs.readFileSync(fil("src", "_data", "site.json"), "utf8"));
  const f = lasFarger(fs.readFileSync(fil("src", "css", "style.css"), "utf8"));
  for (const k of ["accent", "primary-deep", "ink"]) if (!f[k]) throw new Error(`Hittar inte --${k} i :root i style.css`);

  const text = initialer(site.shortName || site.name);
  const fontFiles = await typsnitt();

  const ikon = faviconSvg({ text, bakgrund: f.accent, forgrund: f.ink });
  fs.writeFileSync(fil("src", "favicon.svg"), ikon);
  fs.writeFileSync(fil("src", "apple-touch-icon.png"), png(ikon.replace('rx="12"', 'rx="0"'), 180, fontFiles));

  const bild = delningsbildSvg({ namn: site.name, undertext: site.tagline, text, f });
  fs.mkdirSync(fil("src", "bilder", "uploads"), { recursive: true });
  fs.writeFileSync(fil("src", "bilder", "uploads", "og-standard.png"), png(bild, 1200, fontFiles));

  console.log(`Klart: favicon.svg, apple-touch-icon.png och bilder/uploads/og-standard.png för "${site.name}" (${text}).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === DENNA) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
