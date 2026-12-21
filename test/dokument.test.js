import { test } from "node:test";
import assert from "node:assert/strict";
import { dokumentGrupper, formatStorlek } from "../lib/dokument.js";

const utanStorlek = { storlek: () => null };

test("dokument grupperas i kategoriernas ordning", () => {
  const g = dokumentGrupper(
    {
      kategorier: ["Stadgar", "Blanketter"],
      dokument: [
        { title: "Ansökan", category: "Blanketter", file: "/dokument/a.pdf" },
        { title: "Stadgar", category: "Stadgar", file: "/dokument/s.pdf" },
      ],
    },
    utanStorlek
  );
  assert.deepEqual(g.map((x) => x.namn), ["Stadgar", "Blanketter"]);
  assert.equal(g[0].dokument[0].typ, "PDF");
});

test("okänd kategori hamnar sist och tomma kategorier visas inte", () => {
  const g = dokumentGrupper(
    { kategorier: ["A", "B"], dokument: [{ title: "X", category: "Ny", file: "/dokument/x.pdf" }, { title: "Y", category: "A", file: "/dokument/y.docx" }] },
    utanStorlek
  );
  assert.deepEqual(g.map((x) => x.namn), ["A", "Ny"]);
  assert.equal(g[0].dokument[0].typ, "DOCX");
});

test("filer utanför /dokument/ eller med fel filtyp hoppas över", () => {
  const g = dokumentGrupper(
    { dokument: [{ title: "Farlig", file: "javascript:alert(1)" }, { title: "Bild", file: "/bilder/x.jpg" }, { title: "Utanför", file: "/dokument/../x.pdf.exe" }] },
    utanStorlek
  );
  assert.deepEqual(g, []);
});

test("filstorlek formateras på svenska", () => {
  assert.equal(formatStorlek(245760), "240 kB");
  assert.equal(formatStorlek(3500000), "3,3 MB");
  assert.equal(formatStorlek(null), "");
});
