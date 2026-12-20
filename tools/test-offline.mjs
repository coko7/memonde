// run with: node tools/test-offline.mjs
// A file the page loads but sw.js does not save would break the game offline
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const base = "https://example.test/";

const loaded = [
  "./",
  ...[...read("index.html").matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]),
  ...[...read("src/ui.js").matchAll(/d3\.json\(\s*"([^"]+)"/g)].map(m => m[1]),
].map(file => new URL(file, base).href);

const saved = vm.runInNewContext(`${read("sw.js")}; FILES`, {
  URL, self: { location: base, addEventListener() {} },
});

assert.deepEqual([...saved].sort(), loaded.sort(), "FILES in sw.js must list exactly what the page loads");
console.log("Offline file list OK");
