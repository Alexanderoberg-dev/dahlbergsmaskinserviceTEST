// Eleventy-konfiguration för hemsidemallen.
// Bygg: npx @11ty/eleventy  →  färdig sajt i _site/ (Cloudflare Pages publicerar den mappen).
import { bildMatt } from "./lib/bilder.js";
import { saneraHtml, tillText } from "./lib/sanera.js";
import { rensa, enRad } from "./lib/rensa.js";
import { dokumentGrupper } from "./lib/dokument.js";
import { forminskaAnnonsbilder, smaVersioner, smaMatt, forminskadeOriginal } from "./lib/forminska.js";
import fs from "node:fs";
import path from "node:path";

const MANADER = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

// "2026-03-12" → "12 mars 2026"
const datumSv = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return `${d} ${MANADER[m - 1]} ${y}`;
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default function (eleventyConfig) {
  // JSON i src/_data/ (site.json, startsida.json) rensas från mellanslag i början och slutet av texter
  eleventyConfig.addDataExtension("json", (innehall) => rensa(JSON.parse(innehall)));

  // Filer som kopieras som de är
  // Annonsbilderna förminskas före varje bygge (lib/forminska.js) …
  eleventyConfig.on("eleventy.before", async ({ directories }) => {
    await forminskaAnnonsbilder(directories?.output || "_site");
  });
  // … och originalen (ofta flera MB, med mobilens GPS-position) publiceras inte.
  eleventyConfig.on("eleventy.after", ({ directories }) => {
    const ut = directories?.output || "_site";
    for (const src of forminskadeOriginal()) fs.rmSync(path.join(ut, src), { force: true });
  });

  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/fonts");
  eleventyConfig.addPassthroughCopy("src/bilder");
  eleventyConfig.addPassthroughCopy("src/dokument");
  eleventyConfig.addPassthroughCopy("src/favicon.svg");
  eleventyConfig.addPassthroughCopy("src/apple-touch-icon.png");
  eleventyConfig.addPassthroughCopy("src/_headers");

  // Bygg om när nyheterna eller lib/ ändras under "npm start"
  eleventyConfig.addWatchTarget("content/");
  eleventyConfig.addWatchTarget("lib/");

  // De n första elementen i en lista: {% for n in nyheter | head(3) %}
  eleventyConfig.addFilter("head", (arr, n) => (Array.isArray(arr) ? arr.slice(0, n) : []));

  // Sanerar HTML med DOMPurify (används för sidor skrivna i Pages CMS)
  eleventyConfig.addFilter("sanera", (html) => saneraHtml(html));

  // Dokumentsidan: grupper per kategori med filtyp och filstorlek
  eleventyConfig.addFilter("dokumentGrupper", (data) => dokumentGrupper(data));

  // Text på en rad (radbrytningar från Pages CMS tas bort)
  eleventyConfig.addFilter("enRad", enRad);

  // HTML → ren text (används i sökindexet)
  eleventyConfig.addFilter("tillText", (html) => tillText(html));

  // Poster till sökindexet /sokindex.json: titel, adress, typ, utdrag och sidans text.
  eleventyConfig.addFilter("sokposter", (sidor, site) =>
    (sidor || [])
      .filter((s) => s.url && s.url.endsWith("/") && !s.data.noindex)
      .map((s) => {
        const n = s.data.nyhet;
        return {
          typ: n ? `Nyhet · ${datumSv(n.date)}` : "Sida",
          titel: s.data.title || site.name,
          url: s.url,
          utdrag: (n ? n.excerpt : s.data.description) || "",
          text: tillText(s.content).slice(0, 3000),
        };
      })
  );


  // Annonser (Till salu): bara http(s)-länkar släpps igenom, allt annat blir tomt
  eleventyConfig.addFilter("sakerLank", (url) => {
    try {
      const u = new URL(String(url || "").trim());
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  });

  // Till salu: osålda först, sålda sist (ordningen i CMS behålls i övrigt)
  eleventyConfig.addFilter("tillSaluOrdning", (lista) =>
    (Array.isArray(lista) ? lista : []).filter((a) => a && a.title).sort((a, b) => Number(!!a.sold) - Number(!!b.sold))
  );

  // Till salu: kategorier som har minst en annons, i ordningen från tillsalu.json (okända sist)
  eleventyConfig.addFilter("annonsKategorier", (annonser, ordning = []) => {
    const lista = ordning || [];
    const antal = new Map();
    for (const a of annonser || []) if (a.category) antal.set(a.category, (antal.get(a.category) || 0) + 1);
    const ordnade = [...lista.filter((k) => antal.has(k)), ...[...antal.keys()].filter((k) => !lista.includes(k))];
    return ordnade.map((namn) => ({ namn, antal: antal.get(namn) }));
  });

  // Till salu: annonsens bilder ({ src, width, height, liten, kort }). src är 1600 px-versionen, liten och kort
  // 800 px-versionen (lib/forminska.js); saknas de används originalet. Stöder även det äldre fältet "image".
  const annonsBilder = (a) =>
    [...(Array.isArray(a?.images) ? a.images : []), a?.image]
      .filter((src) => typeof src === "string" && src.trim())
      .map((src) => {
        const v = smaVersioner(src);
        return v ? { ...v.stor, liten: v.liten.src, kort: v.liten.src } : { src, kort: src, ...(bildMatt(src) || {}) };
      });
  eleventyConfig.addFilter("annonsBilder", annonsBilder);

  // Till salu: allt som förstoringsvyn behöver, som JSON (säker att lägga i <script type="application/json">)
  eleventyConfig.addFilter("annonsJson", (annonser) => {
    const lista = (annonser || []).map((a) => {
      const url = (() => {
        try {
          const u = new URL(String(a.url || "").trim());
          return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
        } catch {
          return "";
        }
      })();
      return {
        titel: a.title || "",
        pris: a.price || "",
        text: a.description || "",
        kategori: a.category || "",
        sald: !!a.sold,
        url: a.sold ? "" : url,
        alt: a.imageAlt || a.title || "",
        bilder: annonsBilder(a),
      };
    });
    return JSON.stringify(lista).replace(/</g, "\\u003c");
  });

  eleventyConfig.addFilter("datumSv", datumSv);

  // "/nyheter/" → "https://www.example.se/nyheter/"
  eleventyConfig.addFilter("absolutUrl", (url, bas) => {
    if (!url) return "";
    try {
      return new URL(url, bas).href;
    } catch {
      return url;
    }
  });

  // Säker JSON i <script type="application/ld+json">
  eleventyConfig.addFilter("jsonLd", (obj) => JSON.stringify(obj).replace(/</g, "\\u003c"));

  // "Brf Solgläntan" → "BS" (används i loggan om ingen logga är uppladdad)
  eleventyConfig.addFilter("initialer", (namn) =>
    String(namn ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((o) => o[0].toUpperCase())
      .join("")
  );

  // JSON-LD för organisationen, byggt från src/_data/site.json. Tomma fält utelämnas.
  eleventyConfig.addFilter("organisationLd", (site) => {
    const abs = (u) => (u ? new URL(u, site.url).href : undefined);
    const a = site.address || {};
    const ld = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: site.name,
      url: site.url,
      description: site.description,
      logo: abs(site.logo),
      email: site.email || undefined,
      telephone: site.phone || undefined,
      taxID: site.organizationNumber || undefined,
      address: a.street
        ? { "@type": "PostalAddress", streetAddress: a.street, postalCode: a.postalCode, addressLocality: a.city, addressCountry: a.country }
        : undefined,
      sameAs: (site.social || []).map((s) => s.url).filter(Boolean),
    };
    if (!ld.sameAs.length) delete ld.sameAs;
    return JSON.parse(JSON.stringify(ld)); // tar bort undefined
  });

  // {% bild "/bilder/x.jpg", "Beskrivning", "klass", true %}
  // Ger alltid width/height (om bilden finns) och loading="lazy" om inte eager = true.
  eleventyConfig.addShortcode("bild", (src, alt = "", klass = "", eager = false) => {
    if (!src) return "";
    const dim = bildMatt(src) || smaMatt(src);
    const attr = [
      `src="${esc(src)}"`,
      `alt="${esc(alt)}"`,
      klass ? `class="${esc(klass)}"` : "",
      dim ? `width="${dim.width}" height="${dim.height}"` : "",
      eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"',
    ].filter(Boolean);
    return `<img ${attr.join(" ")}>`;
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: false, // innehåll från CMS körs aldrig som mallkod,
    htmlTemplateEngine: "njk",
  };
}
