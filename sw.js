// Service worker: saves the files of the game, so it still loads without a connection

const CACHE = "memonde";

// Every file the page loads, checked by tools/test-offline.mjs
const FILES = [
  "./",
  "styles.css",
  "data/countries.js",
  "data/islands.js",
  "data/us-states.js",
  "data/france.js",
  "data/france-map.json",
  "https://cdn.jsdelivr.net/npm/d3@7.9.2/dist/d3.min.js",
  "https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js",
  "https://cdn.jsdelivr.net/npm/visionscarto-world-atlas@1.0.1/world/110m.json",
  "https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json",
  "src/utils.js",
  "src/ui.js",
  "src/game.js",
].map(file => new URL(file, self.location).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});

self.addEventListener("fetch", event => {
  const url = event.request.url.split(/[?#]/)[0];
  if (event.request.method === "GET" && FILES.includes(url)) {
    event.respondWith(networkFirst(event, url));
  }
});

// The network comes first, so a new version shows as soon as it is deployed.
// The saved copy replaces a failed request, but also an error page from the server
async function networkFirst(event, url) {
  const response = await fetch(event.request).catch(() => Response.error());
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then(cache => cache.put(url, copy)));
    return response;
  }
  return (await (await caches.open(CACHE)).match(url)) || response;
}
