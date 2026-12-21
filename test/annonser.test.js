import { test } from "node:test";
import assert from "node:assert/strict";
import { datumNyckel, sorteraAnnonser } from "../lib/annonser.js";

test("datumNyckel lägger på T00:00 för datum utan klockslag och normaliserar mellanslag", () => {
  assert.equal(datumNyckel("2026-12-21"), "2026-12-21T00:00");
  assert.equal(datumNyckel("2026-12-21 17:29"), "2026-12-21T17:29");
  assert.equal(datumNyckel("2026-12-21T17:29"), "2026-12-21T17:29");
  assert.equal(datumNyckel(""), "");
});

test("sorteraAnnonser sätter nyaste tidsstämpeln först samma dag oavsett alfabetisk ordning", () => {
  const lista = [
    { title: "Test mobilannons", date: "2026-12-21T17:29", fil: "2026-12-21-test-mobilannons.json" },
    { title: "Anders spruta", date: "2026-12-21T19:05", fil: "2026-12-21-anders-spruta.json" },
    { title: "Gammal utan tid", date: "2026-12-21", fil: "2026-12-21-z-utan-tid.json" },
    { title: "Äldre dag", date: "2026-12-20T23:59", fil: "2026-12-20-aldre.json" },
  ];
  assert.deepEqual(
    sorteraAnnonser(lista).map((a) => a.title),
    ["Anders spruta", "Test mobilannons", "Gammal utan tid", "Äldre dag"]
  );
});
