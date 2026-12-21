// Läser in annonserna i content/annonser/ (en JSON-fil per annons, skapas av Pages CMS).
// Nyast först (fältet "date", sedan filnamnet). Sålda annonser sorteras sist i mallarna.
import fs from "node:fs";
import path from "node:path";
import { rensa } from "../../lib/rensa.js";

const MAPP = path.resolve("content/annonser");

export default function () {
  if (!fs.existsSync(MAPP)) return [];
  return fs
    .readdirSync(MAPP)
    .filter((f) => f.toLowerCase().endsWith(".json"))
    .map((f) => {
      try {
        return { ...rensa(JSON.parse(fs.readFileSync(path.join(MAPP, f), "utf8"))), fil: f };
      } catch (e) {
        console.warn(`[annonser] Hoppar över ${f}: ${e.message}`);
        return null;
      }
    })
    .filter((a) => a && a.title)
    .sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")) || b.fil.localeCompare(a.fil));
}
