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

const cache = new Map();
let fetchResult; // what the network answers: a function, so that it can fail
const [saved, networkFirst] = vm.runInNewContext(`${read("sw.js")}; [FILES, networkFirst]`, {
  URL, Response, self: { location: base, addEventListener() {} },
  fetch: async () => fetchResult(),
  caches: { open: async () => ({ match: async url => cache.get(url), put: async (url, res) => cache.set(url, res) }) },
});

assert.deepEqual([...saved].sort(), loaded.sort(), "FILES in sw.js must list exactly what the page loads");

// The network answer wins, and the saved copy replaces a server error or a failed request
const load = async (url, answer) => {
  fetchResult = answer;
  return networkFirst({ waitUntil() {} }, url);
};
const down = () => new Response("down", { status: 503 });
const offline = () => { throw new TypeError("offline"); };
assert.equal(await (await load("a", () => new Response("new"))).text(), "new");
assert.equal(await cache.get("a").clone().text(), "new", "a good answer is saved");
cache.set("a", new Response("saved"));
assert.equal(await (await load("a", down)).text(), "saved", "503 with a saved copy");
cache.set("a", new Response("saved"));
assert.equal(await (await load("a", offline)).text(), "saved", "offline with a saved copy");
assert.equal((await load("b", down)).status, 503, "503 without a saved copy");
assert.equal((await load("b", offline)).type, "error", "offline without a saved copy");
assert(!cache.has("b"), "an error is never saved");

console.log("Offline play OK");
