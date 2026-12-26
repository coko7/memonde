/* ── UI strings ── */
const STRINGS = {
  en: {
    score: "Score",
    scoreLabelShare: "Score:",
    world: "World",
    wholeWorld: "Whole world",
    insideCountry: "Inside a country",
    place: "Where to play",
    guessWhat: "What to guess",
    mode: "Mode:",
    start: "Start",
    share: "Share",
    copied: "📋 Copied to clipboard ✓",
    copySummary: "Copy summary",
    giveUp: "Give Up",
    giveUpConfirm: "Are you sure?",
    cancel: "Cancel",
    playAgain: "Play Again",
    inputPlaceholder: "Type a country…",
    inputPlaceholderByMode: {
      "us-states": "Type a state…",
      "fr-departments": "Type a department…",
      "fr-regions": "Type a region…",
      "jp-prefectures": "Type a prefecture…",
    },
    inputPlaceholderCapital: "Type a capital…",
    inputPlaceholderCapitalByMode: {
      "fr-departments": "Type a prefecture…",
      "fr-regions": "Type a regional capital…",
    },
    typeCountries: "Countries",
    typeByMode: {
      "us-states": "States",
      "fr-departments": "Departments",
      "fr-regions": "Regions",
      "jp-prefectures": "Prefectures",
    },
    typeCapitals: "Capitals",
    typeCapitalsByMode: { "fr-departments": "Prefectures", "fr-regions": "Regional capitals" },
    gameTypeLabel: "Type:",
    alreadyGot: "already got it",
    notFound: "not found",
    timeElapsed: "Time:",
    best: "Best",
    newBest: "New personal best!",
    theme: { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" },
    continents: {
      "Africa": "Africa",
      "Asia": "Asia",
      "Europe": "Europe",
      "North America": "N. America",
      "South America": "S. America",
      "Oceania": "Oceania",
      "us-states": "US states",
      "fr-departments": "French departments",
      "fr-regions": "French regions",
      "jp-prefectures": "Japanese prefectures",
    },
  },
  fr: {
    score: "Score",
    scoreLabelShare: "Score :",
    world: "Monde",
    wholeWorld: "Monde entier",
    insideCountry: "Dans un pays",
    place: "Où jouer",
    guessWhat: "Que deviner",
    mode: "Mode :",
    start: "Démarrer",
    share: "Partager",
    copied: "📋 Copié dans le presse-papiers ✓",
    copySummary: "Copier le résumé",
    giveUp: "Abandonner",
    giveUpConfirm: "Êtes-vous sûr ?",
    cancel: "Annuler",
    playAgain: "Rejouer",
    inputPlaceholder: "Tapez un pays…",
    inputPlaceholderByMode: {
      "us-states": "Tapez un État…",
      "fr-departments": "Tapez un département…",
      "fr-regions": "Tapez une région…",
      "jp-prefectures": "Tapez une préfecture…",
    },
    inputPlaceholderCapital: "Tapez une capitale…",
    inputPlaceholderCapitalByMode: {
      "fr-departments": "Tapez une préfecture…",
      "fr-regions": "Tapez une capitale régionale…",
    },
    typeCountries: "Pays",
    typeByMode: {
      "us-states": "États",
      "fr-departments": "Départements",
      "fr-regions": "Régions",
      "jp-prefectures": "Préfectures",
    },
    typeCapitals: "Capitales",
    typeCapitalsByMode: { "fr-departments": "Préfectures", "fr-regions": "Capitales régionales" },
    gameTypeLabel: "Type :",
    alreadyGot: "déjà trouvé",
    notFound: "introuvable",
    timeElapsed: "Temps :",
    best: "Record",
    newBest: "Nouveau record personnel !",
    theme: { system: "Thème : système", light: "Thème : clair", dark: "Thème : sombre" },
    continents: {
      "Africa": "Afrique",
      "Asia": "Asie",
      "Europe": "Europe",
      "North America": "Amér. Nord",
      "South America": "Amér. Sud",
      "Oceania": "Océanie",
      "us-states": "États américains",
      "fr-departments": "Départements français",
      "fr-regions": "Régions françaises",
      "jp-prefectures": "Préfectures japonaises",
    },
  },
};

const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"];
// Modes with their own records and map: World does not include them.
// The modes of one country share its line in the place list, the first one being its default.
// Each one also needs its texts in STRINGS: continents and the "ByMode" ones
const EXTRA_MODES = {
  "us-states": { country: "US", records: window.US_STATES, emoji: "🇺🇸", draw: drawStates },
  "fr-departments": { country: "FR", records: window.FR_DEPARTMENTS, emoji: "🇫🇷", draw: drawDepartments },
  "fr-regions": { country: "FR", records: window.FR_REGIONS, emoji: "🇫🇷", draw: drawRegions },
  "jp-prefectures": { country: "JP", records: window.JP_PREFECTURES, emoji: "🇯🇵", draw: drawPrefectures },
};

/* ── DOM refs ── */
const timerEl = document.getElementById("timer-display");
const bestEl = document.getElementById("best-display");
const scoreEl = document.getElementById("score-value");
const scoreLabelEl = document.getElementById("score-label");
const inputEl = document.getElementById("country-input");
const feedbackEl = document.getElementById("feedback");
const feedbackSpokenEl = document.getElementById("feedback-spoken");
const btnAction = document.getElementById("btn-action");
const btnEn = document.getElementById("btn-en");
const btnFr = document.getElementById("btn-fr");
const typeToggleEl = document.getElementById("type-toggle");
const placeSelectEl = document.getElementById("place-select");
const scoreTargetEl = document.getElementById("score-target");
const tableHeader = document.getElementById("table-header");
const tableBody = document.getElementById("table-body");
const btnShare = document.getElementById("btn-share");
const btnCopySummary = document.getElementById("btn-copy-summary");
const mapTooltipEl = document.getElementById("map-tooltip");
const toastEl = document.getElementById("toast");
const appEl = document.getElementById("app");
const textPopupEl = document.getElementById("text-popup");
const textPopupOverlay = document.getElementById("text-popup-overlay");
const textPopupContent = document.getElementById("text-popup-content");
const textPopupClose = document.getElementById("text-popup-close");
const confirmOverlay = document.getElementById("confirm-overlay");
const btnConfirmCancel = document.getElementById("confirm-cancel");
const btnConfirmOk = document.getElementById("confirm-ok");

/* ── Toast ── */
let toastHideTimeoutId = null;
let toastRemoveTimeoutId = null;

function showToast(message) {
  clearTimeout(toastHideTimeoutId);
  clearTimeout(toastRemoveTimeoutId);

  toastEl.textContent = message;
  toastEl.hidden = false;
  void toastEl.offsetWidth;
  toastEl.classList.add("visible");

  toastHideTimeoutId = setTimeout(() => {
    toastEl.classList.remove("visible");
    toastRemoveTimeoutId = setTimeout(() => { toastEl.hidden = true; }, 200);
  }, 2000);
}

/* ── Text popup (share/summary) ── */
let textPopupOpener = null; // button to give the focus back to

function showTextPopup(text, opener) {
  textPopupOpener = opener;
  textPopupEl.setAttribute("aria-label", opener.textContent);
  textPopupContent.textContent = text;
  textPopupOverlay.hidden = false;
  appEl.inert = true; // keeps keyboard and screen reader inside the popup
  textPopupClose.focus();
}
function hideTextPopup() {
  textPopupOverlay.hidden = true;
  appEl.inert = false;
  textPopupOpener.focus();
}
textPopupClose.addEventListener("click", hideTextPopup);
textPopupOverlay.addEventListener("click", (e) => {
  if (e.target === textPopupOverlay) hideTextPopup();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !textPopupOverlay.hidden) hideTextPopup();
  if (e.key === "Escape" && !confirmOverlay.hidden) hideConfirm(inputEl);
});

/* ── Give Up confirmation ── */
function showConfirm(language) {
  const str = STRINGS[language];
  document.getElementById("confirm-text").textContent = str.giveUpConfirm;
  btnConfirmCancel.textContent = str.cancel;
  btnConfirmOk.textContent = str.giveUp;
  confirmOverlay.hidden = false;
  appEl.inert = true;
  btnConfirmCancel.focus(); // so a reflex Enter does not end the round
}
function hideConfirm(focusEl) {
  confirmOverlay.hidden = true;
  appEl.inert = false;
  focusEl.focus();
}
btnConfirmCancel.addEventListener("click", () => hideConfirm(inputEl));
confirmOverlay.addEventListener("click", (e) => {
  if (e.target === confirmOverlay) hideConfirm(inputEl);
});

/* ── Place and game type ── */
// The list shows places: "world", a continent, or a country, which can have several of EXTRA_MODES
const placeOf = mode => EXTRA_MODES[mode]?.country ?? mode;

function modesOf(place) {
  const modes = Object.keys(EXTRA_MODES).filter(mode => EXTRA_MODES[mode].country === place);
  return modes.length ? modes : [place];
}

function buildPlaceOptions(language, selectedMode) {
  const str = STRINGS[language];
  const group = (label, options) => {
    const el = document.createElement("optgroup");
    el.label = label;
    el.append(...options.map(([value, text]) => new Option(text, value)));
    return el;
  };
  const countries = new Map(Object.values(EXTRA_MODES).map(({ country, emoji }) =>
    [country, { emoji, name: window.COUNTRIES.find(c => c.iso2 === country).name[language] }]));

  placeSelectEl.setAttribute("aria-label", str.place);
  placeSelectEl.replaceChildren(
    group(str.world, [
      ["world", `🗺️ ${str.wholeWorld}`],
      ...CONTINENTS.map(c => [c, `${CONTINENT_EMOJIS[c]} ${str.continents[c]}`]),
    ]),
    group(str.insideCountry, [...countries]
      .sort(([, a], [, b]) => a.name.localeCompare(b.name, language))
      .map(([iso2, { emoji, name }]) => [iso2, `${emoji} ${name}`])),
  );
  placeSelectEl.value = placeOf(selectedMode);
}

// "Countries" or "Capitals", or what the mode has instead ("States", "Prefectures")
function typeLabel(language, mode, gameType) {
  const str = STRINGS[language];
  return gameType === "capitals"
    ? str.typeCapitalsByMode[mode] ?? str.typeCapitals
    : str.typeByMode[mode] ?? str.typeCountries;
}

// Two buttons per mode of the place: France has four
function buildTypeButtons(language, selectedMode) {
  typeToggleEl.setAttribute("aria-label", STRINGS[language].guessWhat);
  typeToggleEl.replaceChildren(...modesOf(placeOf(selectedMode)).flatMap(mode =>
    ["countries", "capitals"].map(gameType => {
      const btn = document.createElement("button");
      btn.className = "lang-btn";
      btn.dataset.mode = mode;
      btn.dataset.gameType = gameType;
      btn.textContent = typeLabel(language, mode, gameType);
      return btn;
    })));
}

/* ── Map ── */
let pathByIso2 = {};
let dotByIso2 = {};
let pathsByParent = {}; // iso2 → [element] drawn besides the main one: dependent territories, the real Paris area
let mapSvg, mapZoom, mapPathGen, mapWidth, mapHeight;
const mapGroups = {}; // "world" | one of EXTRA_MODES → <g> selection, only one is visible
const mapLoads = {};  // "world" | one of EXTRA_MODES → promise, settled once the map is drawn
const featuresByContinent = {}; // continent → [GeoJSON feature], playable countries only
for (const continent of CONTINENTS) featuresByContinent[continent] = [];

// TopoJSON numeric id → parent country iso2
const TERRITORIES = [
  { id: 304, parentIso2: "DK" },  // Greenland → Denmark
  { id: 732, parentIso2: "MA" },  // Western Sahara → Morocco
  { id: -3, parentIso2: "SO" },  // Somaliland → Somalia
];
let feedbackTimeout = null;
let mapTooltipTimeout = null;
let locateTimeout = null;

function showMapTooltip(name, x, y) {
  clearTimeout(mapTooltipTimeout);
  mapTooltipEl.textContent = name;
  mapTooltipEl.style.left = x + "px";
  mapTooltipEl.style.top = y + "px";
  mapTooltipEl.style.opacity = "1";
  mapTooltipTimeout = setTimeout(() => { mapTooltipEl.style.opacity = "0"; }, 1500);
}

function hideMapTooltip() {
  clearTimeout(mapTooltipTimeout);
  mapTooltipEl.style.opacity = "0";
}

// [lon, lat] centroids of the micro-states too small to see at 110m resolution.
// The small islands have enlarged shapes instead (data/islands.js), but these five
// touch their neighbours, so there is no room to enlarge them
// TODO: Avoid hardcoding stuff, it would be better to get this data from the dataset
const MICRO_DOTS = {
  VA: [12.453, 41.903], MC: [7.425, 43.738], SM: [12.458, 43.942],
  LI: [9.555, 47.141], AD: [1.602, 42.547],
};

function setupMap() {
  const svgEl = document.getElementById("world-map");
  const width = mapWidth = svgEl.clientWidth;
  const height = mapHeight = svgEl.clientHeight;

  const svg = d3.select("#world-map")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet");
  mapSvg = svg;

  // Ocean background — stays outside the zoom groups so it always fills
  svg.append("rect")
    .attr("id", "ocean-bg")
    .attr("width", width).attr("height", height);

  // The paths of each map live in a group that receives the zoom transform
  for (const name of ["world", ...Object.keys(EXTRA_MODES)]) mapGroups[name] = svg.append("g");

  // Zoom behaviour
  const zoom = d3.zoom()
    .scaleExtent([1, 10])
    .translateExtent([[0, 0], [width, height]])
    .on("zoom", event => {
      for (const group of Object.values(mapGroups)) group.attr("transform", event.transform);
      hideMapTooltip();
    });
  mapZoom = zoom;

  svg.call(zoom);

  // Double-click resets to initial view instead of zooming in
  svg.on("dblclick.zoom", () => {
    svg.transition().duration(400).call(zoom.transform, d3.zoomIdentity);
  });

  // Show country name on click for guessed/missed countries
  svg.on("click", (event) => {
    const target = event.target;
    const iso2 = target.dataset.iso2;
    if (!iso2) return;
    if (!target.classList.contains("guessed") && !target.classList.contains("missed")) return;

    const cell = tableBody.querySelector(`[data-iso2="${iso2}"]`);
    if (!cell) return;

    const localeName = cell.dataset.localeName;

    const svgRect = event.currentTarget.getBoundingClientRect();
    showMapTooltip(localeName, event.clientX - svgRect.left, event.clientY - svgRect.top);
  });
}

// Shows the map of a mode, and downloads and draws it the first time
function showMap(mode) {
  const name = EXTRA_MODES[mode] ? mode : "world";
  if (!mapSvg) setupMap();
  for (const [key, group] of Object.entries(mapGroups)) {
    group.style("display", key === name ? null : "none");
  }
  mapLoads[name] ??= (EXTRA_MODES[mode]?.draw ?? drawWorld)(mapGroups[name]).catch(err => {
    delete mapLoads[name]; // so the next mode change tries again
    throw err;
  });
  return mapLoads[name];
}

async function drawStates(mapGroup) {
  // Already projected, with Alaska and Hawaii moved below the mainland: it only needs scaling
  const us = await d3.json(
    "https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json",
    { signal: AbortSignal.timeout(15000) }
  );
  const states = topojson.feature(us, us.objects.states);
  const idByName = new Map(window.US_STATES.map(s => [s.name.en, s.iso2]));

  mapGroup.selectAll("path")
    .data(states.features)
    .enter().append("path")
    .attr("d", d3.geoPath(d3.geoIdentity().fitSize([mapWidth, mapHeight], states)))
    .each(function (d) {
      const iso2 = idByName.get(d.properties.name);
      if (!iso2) return; // Washington DC is drawn, but is not a state
      this.dataset.iso2 = iso2;
      this.classList.add("in-set");
      pathByIso2[iso2] = this;
    });
}

// Maps already projected by tools/build-france.mjs or tools/build-japan.mjs, with the far islands moved closer
function drawProjected(mapGroup, map, objectName, idPrefix) {
  const shapes = topojson.feature(map, map.objects[objectName]);
  const path = d3.geoPath(d3.geoIdentity().fitSize([mapWidth, mapHeight], shapes));

  mapGroup.selectAll("path")
    .data(shapes.features)
    .enter().append("path")
    .attr("class", "in-set")
    .attr("d", path)
    .each(function (d) {
      this.dataset.iso2 = idPrefix + d.id;
      pathByIso2[this.dataset.iso2] = this;
    });
  return path;
}

async function drawRegions(mapGroup) {
  drawProjected(mapGroup, window.FRANCE_MAP, "regions", "FR-R");
}

async function drawPrefectures(mapGroup) {
  drawProjected(mapGroup, window.JAPAN_MAP, "prefectures", "JP-");
}

async function drawDepartments(mapGroup) {
  const map = window.FRANCE_MAP;
  const path = drawProjected(mapGroup, map, "departments", "FR-D");

  // Paris and its neighbours are tiny: an enlarged copy becomes their main shape
  const paris = topojson.feature(map, map.objects.paris);
  mapGroup.append("g").selectAll("path")
    .data(paris.features)
    .enter().append("path")
    .attr("class", "in-set")
    .attr("d", path)
    .each(function (d) {
      const iso2 = this.dataset.iso2 = "FR-D" + d.id;
      pathsByParent[iso2] = [pathByIso2[iso2]];
      pathByIso2[iso2] = this;
    });
}

async function drawWorld(mapGroup) {
  // Start is disabled until this settles, so never wait forever
  const world = await d3.json(
    "https://cdn.jsdelivr.net/npm/visionscarto-world-atlas@1.0.1/world/110m.json",
    { signal: AbortSignal.timeout(15000) }
  );
  const countries110m = topojson.feature(world, world.objects.countries);

  // Rotated so the map is cut at 169°W: Samoa and Tonga stay next to the rest of Oceania.
  // Fitted with the islands, or these two would be past the edge of a phone screen
  const features = [...countries110m.features, ...window.ISLANDS];
  const projection = d3.geoNaturalEarth1()
    .rotate([-11, 0])
    .fitSize([mapWidth, mapHeight], { type: "FeatureCollection", features });
  const path = d3.geoPath().projection(projection);
  mapPathGen = path;

  // Build numeric → iso2 lookup
  const numericToIso2 = {};
  for (const country of window.COUNTRIES) {
    numericToIso2[country.numeric] = country.iso2;
  }

  mapGroup.selectAll("path")
    .data(features)
    .enter().append("path")
    .attr("d", path)
    .attr("data-numeric", d => d.id)
    .classed("thin", d => d.properties?.stroke)
    .style("stroke-width", d => d.properties?.stroke)
    .each(function (d) {
      // TODO: ugly fix to include Kosovo which has the wrong numeric ID
      // it should be 926 instead of '-2'
      if (d.id === "-2") {
        d.id = 926;
      }

      const iso2 = numericToIso2[+d.id];
      if (iso2) {
        this.dataset.iso2 = iso2;
        this.classList.add("in-set");
        pathByIso2[iso2] = this;
        const country = window.COUNTRIES.find(c => c.iso2 === iso2);
        if (country) featuresByContinent[country.continent].push(d);
      } else {
        const parentIso2 = TERRITORIES.find(t => t.id === +d.id)?.parentIso2;
        if (parentIso2) {
          this.dataset.iso2 = parentIso2;
          this.classList.add("in-set");
          if (!pathsByParent[parentIso2]) pathsByParent[parentIso2] = [];
          pathsByParent[parentIso2].push(this);
        }
      }
    });

  // Dot markers for countries too small to have a visible path
  for (const [iso2, [lon, lat]] of Object.entries(MICRO_DOTS)) {
    const country = window.COUNTRIES.find(c => c.iso2 === iso2);
    if (!country) continue;

    const [x, y] = projection([lon, lat]);
    const node = mapGroup.append("circle")
      .attr("class", "dot-marker in-set")
      .attr("data-iso2", iso2)
      .attr("cx", x).attr("cy", y)
      .attr("r", 0.5)
      .node();

    dotByIso2[iso2] = node;
    featuresByContinent[country.continent].push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
    });
  }
}

// [[west, south], [east, north]] where the computed bounds are useless:
// France includes French Guiana and Russia reaches the Pacific
const FIXED_BOUNDS = { Europe: [[-25, 34], [45, 72]] };

// A direct transform is not kept inside the map edges, unlike a drag: the next drag would make the map jump
function keepInsideMap(transform) {
  const extent = [[0, 0], [mapWidth, mapHeight]];
  return mapZoom.constrain()(transform, extent, extent);
}

function focusMapOnContinent(mode) {
  if (!mapSvg) return; // map failed to load
  const features = featuresByContinent[mode];
  if (!features) { // World and EXTRA_MODES: the whole map
    mapSvg.transition().duration(400).call(mapZoom.transform, d3.zoomIdentity);
    return;
  }
  if (!features.length) return;

  const projection = mapPathGen.projection();

  // d3.geoBounds is antimeridian-aware (lon0 > lon1 signals the box wraps through ±180°,
  // which real Oceania/Russia geometry does). A naive pixel path.bounds() over such a
  // region falsely spans nearly the whole map width, since ±180° are opposite screen edges.
  let [[lon0, lat0], [lon1, lat1]] = FIXED_BOUNDS[mode]
    || d3.geoBounds({ type: "FeatureCollection", features });
  const wraps = lon0 > lon1;
  const lonSpan = Math.max(wraps ? 360 - lon0 + lon1 : lon1 - lon0, 1);
  const latSpan = Math.max(lat1 - lat0, 1);
  let centLon = wraps ? lon0 + lonSpan / 2 : (lon0 + lon1) / 2;
  if (centLon > 180) centLon -= 360;
  const centLat = (lat0 + lat1) / 2;

  // Measure local pixels-per-degree near the centroid instead of diffing pixel corners —
  // a single centroid projection is well-defined even when the region itself wraps.
  const EPS = 0.25;
  const [xw, yw] = projection([centLon - EPS, centLat]);
  const [xe, ye] = projection([centLon + EPS, centLat]);
  const [xs, ys] = projection([centLon, centLat - EPS]);
  const [xn, yn] = projection([centLon, centLat + EPS]);
  const pxPerDegLon = Math.hypot(xe - xw, ye - yw) / (2 * EPS);
  const pxPerDegLat = Math.hypot(xn - xs, yn - ys) / (2 * EPS);

  const spanXpx = lonSpan * pxPerDegLon;
  const spanYpx = latSpan * pxPerDegLat;
  const scale = Math.max(1, Math.min(10, 0.85 / Math.max(spanXpx / mapWidth, spanYpx / mapHeight)));

  const [cx, cy] = projection([centLon, centLat]);
  const translate = [mapWidth / 2 - scale * cx, mapHeight / 2 - scale * cy];

  mapSvg.transition().duration(500).call(
    mapZoom.transform,
    keepInsideMap(d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale))
  );
}

function updateMapModeDimming(mode) {
  document.querySelectorAll("#world-map path[data-iso2], #world-map circle.dot-marker").forEach(el => {
    const country = dataset.byIso2.get(el.dataset.iso2);
    const dim = mode !== "world" && country && country.continent !== mode;
    el.classList.toggle("out-of-mode", Boolean(dim)); // undefined would flip the class
  });
}

function highlightCountry(iso2, cls) {
  const path = pathByIso2[iso2];
  const dot = dotByIso2[iso2];

  if (path) path.classList.add(cls);
  if (dot) dot.classList.add(cls);
  for (const el of (pathsByParent[iso2] || [])) el.classList.add(cls);
}

// Bounds of the largest polygon only: France includes French Guiana, and Fiji crosses the map edge
function mainlandBox(el) {
  if (el.tagName === "circle") return { cx: +el.getAttribute("cx"), cy: +el.getAttribute("cy"), w: 0, h: 0 };
  let best = null;
  for (const ring of el.getAttribute("d").split("M").slice(1)) {
    const points = ring.split(/[LZ]/).filter(Boolean).map(p => p.split(",").map(Number));
    const [x0, x1] = d3.extent(points, p => p[0]);
    const [y0, y1] = d3.extent(points, p => p[1]);
    const box = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    if (!best || box.w * box.h > best.w * best.h) best = box;
  }
  return best;
}

// Points at a country: its shapes blink and a ring closes in on it
function locateOnMap(iso2, zoomIn) {
  const el = pathByIso2[iso2] || dotByIso2[iso2];
  if (!el) return; // map failed to load
  const { cx, cy, w, h } = mainlandBox(el);

  let scale = d3.zoomTransform(mapSvg.node()).k;
  if (zoomIn) {
    scale = Math.max(1, Math.min(6, 0.3 / Math.max(w / mapWidth, h / mapHeight)));
    const target = d3.zoomIdentity
      .translate(mapWidth / 2 - scale * cx, mapHeight / 2 - scale * cy).scale(scale);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    mapSvg.transition().duration(reducedMotion ? 0 : 500)
      .call(mapZoom.transform, keepInsideMap(target));
    document.getElementById("map-container")
      .scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
  }

  clearLocated();
  for (const shape of [el, ...(pathsByParent[iso2] || [])]) shape.classList.add("located");
  d3.select(el.parentNode).append("circle")
    .attr("class", "locate-ring")
    .attr("cx", cx).attr("cy", cy)
    .attr("r", Math.max(8, Math.min(40, Math.max(w, h) * scale * 0.6)) / scale); // 8 to 40px on screen
  locateTimeout = setTimeout(clearLocated, 1800);
}

function clearLocated() {
  clearTimeout(locateTimeout);
  mapSvg.selectAll(".locate-ring").remove();
  mapSvg.selectAll(".located").classed("located", false);
}

function revealMissed(guessed, targets) {
  for (const country of targets) {
    if (!guessed.has(country.iso2)) {
      highlightCountry(country.iso2, "missed");
    }
  }
}

/* ── Table ── */
// iso2 → [node]. Kept out of the DOM: select, copy or find-in-page would spoil the answer
const hiddenCellContent = {};

function buildTable(language, guessed, mode, gameType) {
  const continents = mode === "world" ? dataset.continents : [mode];
  tableHeader.innerHTML = "";
  tableBody.innerHTML = "";

  // Header: one per continent, or one across the whole table for a single continent
  for (const continent of continents) {
    const th = document.createElement("th");
    th.dataset.continent = continent;
    th.colSpan = CONTINENTS.length / continents.length;
    tableHeader.appendChild(th);
  }
  updateTableHeader(language, guessed);

  // Sort each continent by the label it displays (capital or country name, in the current language)
  const isCapitals = gameType === "capitals";
  const labelOf = country => isCapitals ? country.capital[language] : country.name[language];
  const sorted = continents.map(continent => [...dataset.byContinent[continent]]
    .sort((a, b) => labelOf(a).localeCompare(labelOf(b), language)));

  // World: a column per continent. One continent: its list spread over as many columns,
  // top to bottom then left to right, the longer columns first
  let columns = sorted;
  if (mode !== "world") {
    const list = sorted[0];
    const count = CONTINENTS.length;
    const base = Math.floor(list.length / count);
    const extra = list.length % count;
    let start = 0;
    columns = Array.from({ length: count }, (_, i) => {
      const end = start + base + (i < extra ? 1 : 0);
      const column = list.slice(start, end);
      start = end;
      return column;
    });
  }

  // Pre-fill all cells in alphabetical order; withhold the text of unguessed ones
  const maxRows = Math.max(...columns.map(column => column.length));
  for (let i = 0; i < maxRows; i++) {
    const tr = tableBody.insertRow();

    for (const column of columns) {
      const country = column[i];
      const td = tr.insertCell();

      if (country) {
        const primary = labelOf(country);

        td.dataset.iso2 = country.iso2;
        td.dataset.localeName = primary;
        td.textContent = primary;

        if (isCapitals) {
          const small = document.createElement("small");
          small.className = "cell-aliases";
          small.textContent = country.name[language];
          td.appendChild(small);
        } else {
          const aliases = country.aliases[language] || [];
          if (aliases.length) {
            const small = document.createElement("small");
            small.className = "cell-aliases";
            small.textContent = aliases.filter(a => a !== country.name[language]).join(", ");
            td.appendChild(small);
          }
        }

        if (guessed.has(country.iso2)) {
          td.classList.add("guessed-cell");
        } else {
          hiddenCellContent[country.iso2] = [...td.childNodes];
          td.replaceChildren();
        }
      }
    }
  }
}

function updateTableHeader(language, guessed) {
  const str = STRINGS[language];
  for (const continent of dataset.continents) {
    const th = tableHeader.querySelector(`[data-continent="${continent}"]`);
    if (!th) continue;

    const guessedCount = countGuessed(continent, guessed);
    th.innerHTML = `<span class="th-label">${str.continents[continent]}<span class="count">${guessedCount}/${dataset.byContinent[continent].length}</span></span>`;
    th.classList.toggle("continent-done", guessedCount === dataset.byContinent[continent].length);
  }
}

function flashContinentHeader(continent) {
  const th = tableHeader.querySelector(`[data-continent="${continent}"]`);
  if (!th) return;

  th.classList.add("continent-done");
  th.classList.remove("continent-flash");

  // force CSS animation reflow
  void th.offsetWidth;

  th.classList.add("continent-flash");
  th.addEventListener("animationend", () => th.classList.remove("continent-flash"), {
    once: true
  });
}

function revealInTable(iso2, isMissed = false) {
  const cell = tableBody.querySelector(`[data-iso2="${iso2}"]`);
  if (!cell) return;
  cell.append(...hiddenCellContent[iso2]);
  if (isMissed) cell.classList.add("missed-cell");
  else cell.classList.add("guessed-cell");
}

function revealMissedInTable(guessed, targets) {
  for (const country of targets) {
    if (!guessed.has(country.iso2)) revealInTable(country.iso2, true);
  }
  // Keyboard access only once the round is over: up to 197 tab stops
  for (const cell of tableBody.querySelectorAll("td[data-iso2]")) cell.tabIndex = 0;
}

/* ── Timer ── */
function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60).toString().padStart(2, "0");
  const s = (total % 60).toString().padStart(2, "0");
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

/* ── Feedback ── */
// spoken: what screen readers announce, when the visible text is only a symbol
function showFeedback(text, type, spoken = text) {
  clearTimeout(feedbackTimeout);

  feedbackEl.textContent = text;
  feedbackSpokenEl.textContent = spoken;
  feedbackEl.className = `visible ${type}`;
  inputEl.classList.remove("flash-correct", "flash-wrong");
  void inputEl.offsetWidth; // reflow

  if (type === "correct") inputEl.classList.add("flash-correct");
  else if (type === "wrong") inputEl.classList.add("flash-wrong");

  feedbackTimeout = setTimeout(() => {
    feedbackEl.className = "";
    feedbackSpokenEl.textContent = ""; // so the same message is announced again next time
  }, 1500);
}

/* ── Theme ── */
// "system" follows the browser setting, live; data-theme always holds the resolved light/dark.
const THEME_ICONS = { system: "🖥️", light: "☀️", dark: "🌙" };
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const savedTheme = loadPref("theme");
let themeMode = savedTheme === "light" || savedTheme === "dark" ? savedTheme : "system";

function applyTheme() {
  const dark = themeMode === "system" ? darkQuery.matches : themeMode === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const btn = document.getElementById("btn-theme");
  btn.textContent = THEME_ICONS[themeMode];
  btn.title = STRINGS[document.documentElement.lang].theme[themeMode]; // <html lang> holds the current language
  btn.setAttribute("aria-label", btn.title);
}

function cycleTheme() {
  const modes = Object.keys(THEME_ICONS);
  themeMode = modes[(modes.indexOf(themeMode) + 1) % modes.length];
  savePref("theme", themeMode);
  applyTheme();
}

darkQuery.addEventListener("change", applyTheme);
