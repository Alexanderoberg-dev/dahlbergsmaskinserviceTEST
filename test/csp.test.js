import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";

const headers = fs.readFileSync("src/_headers", "utf8");
const csp = (headers.match(/Content-Security-Policy: (.+)/) || [])[1] || "";

test("CSP finns i _headers", () => {
  assert.ok(csp.includes("default-src 'self'"));
});

test("hashen i CSP stämmer med inline-skriptet i base.njk", () => {
  const base = fs.readFileSync("src/_includes/layouts/base.njk", "utf8");
  const skript = [...base.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(skript.length > 0, "inget inline-skript hittades");
  for (const s of skript) {
    const hash = crypto.createHash("sha256").update(s, "utf8").digest("base64");
    assert.ok(csp.includes(`'sha256-${hash}'`), `CSP saknar hash för: ${s}`);
  }
});

test("inga style-attribut i mallarna (blockeras av CSP)", () => {
  const filer = [];
  const gå = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = `${dir}/${f.name}`;
      if (f.isDirectory()) gå(p);
      else if (/\.(njk|md|html)$/.test(f.name)) filer.push(p);
    }
  };
  gå("src");
  const träffar = filer.filter((f) => /\sstyle="/.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(träffar, []);
});
