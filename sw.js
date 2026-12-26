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
  "data/france-map.js",
  "data/japan.js",
  "data/japan-map.js",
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

const SLOW_MS = 4000;

// The network comes first, so a new version shows as soon as it is deployed.
// The saved copy replaces a failed request, an error page from the server, or an answer that takes too long
async function networkFirst(event, url) {
  const cache = await caches.open(CACHE);
  // "no-cache" asks the server if our own files changed: the browser may reuse them for 10 minutes,
  // and mix old and new ones after a deploy. The CDN files have a version in their URL
  const ours = url.startsWith(self.location.origin);
  const network = (ours ? fetch(url, { cache: "no-cache" }) : fetch(event.request)).catch(() => Response.error());
  // Also saves an answer that comes too late for this page
  event.waitUntil(network.then(response => response.ok && cache.put(url, response.clone())));

  const slow = new Promise(resolve => setTimeout(resolve, SLOW_MS));
  const response = await Promise.race([network, slow]);
  if (response?.ok) return response;
  return (await cache.match(url)) || network;
}
