import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lasFarger } from "../scripts/grafik.js";

// WCAG-kontrast. Kontrollerar färgerna i :root så att ett färgbyte för en kund
// inte ger text som är svår att läsa (Lighthouse drar av för det).
const lum = (hex) => {
  const h = hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const f = lasFarger(fs.readFileSync(new URL("../src/css/style.css", import.meta.url), "utf8"));

const par = [
  ["ink", ["bg", "bg-2", "surface"]],
  ["ink-soft", ["bg", "bg-2", "surface"]],
  ["accent-deep", ["bg", "bg-2", "surface"]],
  ["primary", ["bg", "surface"]],
];

for (const [text, bakgrunder] of par) {
  for (const bg of bakgrunder) {
    test(`--${text} mot --${bg} har minst 4,5:1 i kontrast`, () => {
      assert.ok(f[text] && f[bg], `--${text} eller --${bg} saknas i :root`);
      const k = kontrast(f[text], f[bg]);
      assert.ok(k >= 4.5, `${f[text]} mot ${f[bg]} ger bara ${k.toFixed(2)}:1`);
    });
  }
}

test("vit text mot --primary-deep har minst 4,5:1", () => {
  assert.ok(kontrast("#ffffff", f["primary-deep"]) >= 4.5);
});
