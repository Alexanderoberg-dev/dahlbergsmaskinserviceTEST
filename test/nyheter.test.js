import { test } from "node:test";
import assert from "node:assert/strict";
import { saneraHtml, tillText } from "../lib/sanera.js";
import { forberedNyhet, slugify, kortaText } from "../lib/nyheter.js";

test("DOMPurify tar bort skript, händelser och javascript-länkar", () => {
  const ut = saneraHtml('<p onclick="x()">Hej<script>alert(1)</script></p><a href="javascript:alert(1)">l</a><img src=x onerror=alert(1)>');
  assert.equal(ut.includes("script"), false);
  assert.equal(ut.includes("onclick"), false);
  assert.equal(ut.includes("onerror"), false);
  assert.equal(ut.includes("javascript:"), false);
  assert.match(ut, /<p>Hej<\/p>/);
});

test("h1 i brödtext blir h2 (en h1 per sida)", () => {
  assert.equal(saneraHtml("<h1>Rubrik</h1>"), "<h2>Rubrik</h2>");
});

test("bilder i texten får loading=lazy och tomt alt om det saknas", () => {
  const ut = saneraHtml('<img src="/bilder/uploads/nyheter/finns-inte.jpg">');
  assert.match(ut, /loading="lazy"/);
  assert.match(ut, /alt=""/);
});

test("target=_blank får rel=noopener", () => {
  assert.match(saneraHtml('<a href="https://example.se" target="_blank">x</a>'), /rel="noopener noreferrer"/);
});

test("slugify hanterar svenska tecken", () => {
  assert.equal(slugify("Våren är här – äntligen!"), "varen-ar-har-antligen");
});

test("kortaText kortar vid ordgräns", () => {
  assert.equal(kortaText("ett två tre fyra", 10), "ett två…");
});

test("nyhet utan rubrik eller med fel datum hoppas över", () => {
  assert.equal(forberedNyhet({ title: "", date: "2026-01-01" }), null);
  assert.equal(forberedNyhet({ title: "X", date: "igår" }), null);
});

test("nyhet får adress från filnamnet och ingress från texten", () => {
  const n = forberedNyhet({ title: "Rubrik", date: "2026-03-12", body: "<p>Första meningen.</p>" }, "2026-03-12-varen-ar-har.json");
  assert.equal(n.slug, "varen-ar-har");
  assert.equal(n.excerpt, "Första meningen.");
  assert.equal(n.author, "Styrelsen");
  assert.equal(tillText(n.body), "Första meningen.");
});

test("bild utanför /bilder/ ignoreras", () => {
  const n = forberedNyhet({ title: "R", date: "2026-01-01", body: "", image: "https://evil.example/x.jpg" }, "a.json");
  assert.equal(n.image, null);
});

test("tillText lägger mellanslag mellan listpunkter", () => {
  assert.equal(tillText("<ul><li>a</li><li>b</li></ul><p>c</p>"), "a b c");
});

import { rensa, enRad } from "../lib/rensa.js";

test("rensa tar bort mellanslag i hela datastrukturen", () => {
  assert.deepEqual(rensa({ email: " a@b.se ", lista: [" x "], n: 1, inre: { t: "y " } }), { email: "a@b.se", lista: ["x"], n: 1, inre: { t: "y" } });
});

test("enRad slår ihop radbrytningar", () => {
  assert.equal(enRad("Rad ett.\n\n  Rad två. "), "Rad ett. Rad två.");
});
