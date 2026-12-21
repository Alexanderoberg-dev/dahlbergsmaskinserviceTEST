import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { forminska, forminskaAnnonsbilder, smaVersioner, smaMatt, forminskadeOriginal } from "../lib/forminska.js";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "forminska-"));

test("stort mobilfoto förminskas, roteras efter EXIF och tappar GPS/metadata", async () => {
  // 4000 × 3000, liggande pixlar men EXIF-orientering 6 (= ska visas stående), med metadata
  const kalla = path.join(tmp, "mobil.jpg");
  await sharp({ create: { width: 4000, height: 3000, channels: 3, background: "#5a7" } })
    .withMetadata({ orientation: 6, exif: { IFD0: { Make: "Telefon" } } })
    .jpeg()
    .toFile(kalla);
  const mal = path.join(tmp, "mobil-1600.jpg");
  const info = await forminska(kalla, mal, 1600);
  assert.deepEqual([info.width, info.height], [1200, 1600]);
  const meta = await sharp(mal).metadata();
  assert.equal(meta.exif, undefined);
  assert.ok(!meta.orientation || meta.orientation === 1);
});

test("små bilder förstoras inte", async () => {
  const kalla = path.join(tmp, "liten.png");
  await sharp({ create: { width: 500, height: 300, channels: 3, background: "#123" } }).png().toFile(kalla);
  const info = await forminska(kalla, path.join(tmp, "liten-1600.jpg"), 1600);
  assert.deepEqual([info.width, info.height], [500, 300]);
});

test("alla annonsbilder får en liten och en stor version med mått", async () => {
  const kallmapp = path.join(tmp, "kalla");
  const ut = path.join(tmp, "site");
  fs.mkdirSync(kallmapp);
  await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#abc" } }).jpeg().toFile(path.join(kallmapp, "Traktor bild.JPG"));
  fs.writeFileSync(path.join(kallmapp, ".gitkeep"), "");
  await forminskaAnnonsbilder(ut, kallmapp);
  const v = smaVersioner("/bilder/uploads/annonser/Traktor bild.JPG");
  assert.equal(v.liten.src, "/bilder/sma/annonser/Traktor-bild-JPG-800.jpg");
  assert.deepEqual([v.stor.width, v.stor.height], [1600, 1067]);
  assert.deepEqual(smaMatt(v.liten.src), { width: 800, height: 533 });
  assert.ok(fs.existsSync(path.join(ut, v.stor.src)));
  assert.deepEqual(forminskadeOriginal(), ["/bilder/uploads/annonser/Traktor bild.JPG"]);
});
