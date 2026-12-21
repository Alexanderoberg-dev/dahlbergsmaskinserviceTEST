import { test } from "node:test";
import assert from "node:assert/strict";
import { lasFarger, initialer, radbryt, faviconSvg, delningsbildSvg } from "../scripts/grafik.js";

test("lasFarger läser hexfärger ur :root", () => {
  const f = lasFarger(":root {\n  --accent: #d9a441;\n  --ink: #1a2a33;\n  --font: Manrope;\n}\n.x { --accent: #000; }");
  assert.deepEqual(f, { accent: "#d9a441", ink: "#1a2a33" });
});

test("initialer tar första bokstaven i högst två ord", () => {
  assert.equal(initialer("Brf Solgården"), "BS");
  assert.equal(initialer("öresund"), "Ö");
  assert.equal(initialer("Brf Sjöutsikten i Limhamn"), "BS");
  assert.equal(initialer(""), "?");
});

test("radbryt delar vid mellanslag", () => {
  assert.deepEqual(radbryt("Bostadsrättsföreningen Glasbruksgatan i Limhamn", 24), ["Bostadsrättsföreningen", "Glasbruksgatan i Limhamn"]);
  assert.deepEqual(radbryt("", 10), []);
});

test("SVG:erna escapar text", () => {
  const f = { "primary-deep": "#123", accent: "#abc", "accent-light": "#def", ink: "#000" };
  const svg = delningsbildSvg({ namn: 'A & B <test>', undertext: '"x"', text: "AB", f });
  assert.match(svg, /A &amp; B &lt;test&gt;/);
  assert.doesNotMatch(svg, /<test>/);
  assert.match(faviconSvg({ text: "A&B", bakgrund: "#abc", forgrund: "#000" }), /A&amp;B/);
});
