// Läser in nyheterna i content/nyheter/ (en JSON-fil per nyhet, skapas av Pages CMS),
// sanerar texten och räknar fram adress, ingress och bildmått.
import fs from "node:fs";
import path from "node:path";
import { saneraHtml, tillText } from "./sanera.js";
import { bildMatt } from "./bilder.js";

export const NYHETSMAPP = path.resolve("content/nyheter");

export function slugify(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[åä]/g, "a")
    .replace(/ö/g, "o")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function kortaText(text, max = 160) {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

const TILLATEN_BILD = /^\/bilder\/[^"'<>]+\.(?:jpe?g|png|webp|avif|gif)$/i;

/** Gör om en rå nyhet (JSON från Pages CMS) till det format mallarna använder. */
export function forberedNyhet(raw, filnamn = "") {
  if (!raw || typeof raw !== "object") return null;
  const title = String(raw.title ?? "").trim();
  const date = String(raw.date ?? "").slice(0, 10);
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const body = saneraHtml(raw.body);
  const excerpt = kortaText(String(raw.excerpt ?? "").trim() || tillText(body));
  const bildUrl = String(raw.image ?? "").trim().replace(/^(?!\/)/, "/");
  const image = TILLATEN_BILD.test(bildUrl) ? { src: bildUrl, alt: String(raw.imageAlt ?? "").trim(), ...bildMatt(bildUrl) } : null;
  const basnamn = filnamn.replace(/\.json$/i, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");

  return {
    title,
    date,
    excerpt,
    body,
    image,
    author: String(raw.author ?? "").trim() || "Styrelsen",
    slug: slugify(basnamn) || slugify(title) || date,
  };
}

/** Alla nyheter, nyast först, med unika adresser. */
export function lasNyheter(mapp = NYHETSMAPP) {
  if (!fs.existsSync(mapp)) return [];
  const nyheter = fs
    .readdirSync(mapp)
    .filter((f) => f.toLowerCase().endsWith(".json"))
    .map((f) => {
      try {
        return forberedNyhet(JSON.parse(fs.readFileSync(path.join(mapp, f), "utf8")), f);
      } catch (err) {
        console.warn(`[nyheter] Hoppar över ${f}: ${err.message}`);
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title, "sv")));

  const anvanda = new Map();
  for (const n of nyheter) {
    const antal = anvanda.get(n.slug) ?? 0;
    anvanda.set(n.slug, antal + 1);
    if (antal) n.slug = `${n.slug}-${antal + 1}`;
  }
  return nyheter;
}
