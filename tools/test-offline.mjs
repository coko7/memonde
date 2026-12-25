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
let fetched; // the last request: [url, cache option]
let fetchResult; // what the network answers: a function, so that it can fail
const [saved, networkFirst] = vm.runInNewContext(`${read("sw.js")}; [FILES, networkFirst]`, {
  URL, Response, setTimeout: resolve => setTimeout(resolve, 20), self: { location: new URL(base), addEventListener() {} },
  fetch: async (request, options) => { fetched = [request, options?.cache]; return fetchResult(); },
  caches: { open: async () => ({ match: async url => cache.get(url), put: async (url, res) => cache.set(url, res) }) },
});

assert.deepEqual([...saved].sort(), loaded.sort(), "FILES in sw.js must list exactly what the page loads");

// The network answer wins, and the saved copy replaces a server error or a failed request
const load = async (url, answer) => {
  fetchResult = answer;
  return networkFirst({ request: url, waitUntil() {} }, url);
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

// A stalled network does not block a saved file, and a late answer is still used and saved
const late = () => new Promise(resolve => setTimeout(resolve, 60, new Response("late")));
cache.set("a", new Response("saved"));
assert.equal(await (await load("a", () => new Promise(() => {}))).text(), "saved", "stalled with a saved copy");
assert.equal(await (await load("c", late)).text(), "late", "slow without a saved copy");
assert.equal(await cache.get("c").text(), "late", "a slow answer is saved");

// Our own files skip the browser cache, the CDN ones do not
await load(`${base}src/ui.js`, () => new Response("new"));
assert.deepEqual(fetched, [`${base}src/ui.js`, "no-cache"]);
await load("https://cdn.test/d3.js", () => new Response("new"));
assert.deepEqual(fetched, ["https://cdn.test/d3.js", undefined]);

console.log("Offline play OK");
