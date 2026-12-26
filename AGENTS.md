# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## What this is

MéMonde — a single-page, no-backend browser game where the player types country names to guess all 197 countries of the world as fast as possible (count-up timer, no time limit). Lives at https://coko7.github.io/memonde/, deployed via GitHub Pages (`.github/workflows/`) on every push to `main`. Only the files copied in the workflow's "Collect the site files" step are published: every `data/*.js` and all of `src/`. A new file the page loads must be added to `FILES` in `sw.js`, and to that step if it is anywhere else.

## Commands

No package.json, no bundler. This is plain HTML/CSS/JS loaded via `<script>` tags (no modules). `data/countries.js` is generated and git-ignored: a fresh clone must build it once or the page fails to start.

- **Generate country data**: `node tools/build-data.mjs` — reads `data/countries.json`, writes `data/countries.js`. Run this once after cloning, and whenever the tables in that script change.
- **Regenerate island shapes**: `node tools/build-islands.mjs` — downloads the 10m Natural Earth map and writes `data/islands.js`, which is committed. Only needed when the tables in that script change.
- **Regenerate the French map**: `node tools/build-france.mjs` — downloads the department outlines and writes `data/france-map.js`, which is committed. Takes about a minute. Only needed when the layout in that script changes.
- **Regenerate the Japanese map**: `node tools/build-japan.mjs` — downloads the 10m Natural Earth provinces (40 MB) and writes `data/japan-map.js`, which is committed. Only needed when the layout in that script changes.
- **Run locally**: `python3 -m http.server` from repo root, then open `http://localhost:8000`.
- **Test answer matching**: `node tools/test-matching.mjs` (needs the generated data). CI runs it on every pull request and before each deploy, then checks in headless Chrome that the page starts.
- **Test a full round**: run locally, then open `http://localhost:8000/tools/test-round.html` — plays rounds in the real page and checks score, table and saved bests. CI runs it in headless Chrome.
- **Test the offline file list**: `node tools/test-offline.mjs` — fails if `FILES` in `sw.js` differs from what the page loads. CI runs it too.

## Architecture

### Load order matters (`index.html`)

```
data/countries.js       → window.COUNTRIES (generated, do not hand-edit)
data/islands.js         → window.ISLANDS (generated, do not hand-edit)
data/us-states.js       → window.US_STATES (hand-maintained)
data/france.js          → window.FR_DEPARTMENTS, window.FR_REGIONS (hand-maintained)
data/france-map.js      → window.FRANCE_MAP (generated, do not hand-edit)
data/japan.js           → window.JP_PREFECTURES (hand-maintained)
data/japan-map.js       → window.JAPAN_MAP (generated, do not hand-edit)
d3 + topojson (CDN)     → world map rendering
src/utils.js            → normalize(), levenshtein(), buildIndexes(), matchInput(), matchTyped(), loadPref()/savePref()
src/ui.js               → STRINGS, DOM refs, map rendering, table rendering, feedback, theme
src/game.js             → game state machine, event wiring, init
```

Everything is globals off `window` — no imports/exports. Load order in `index.html` is load-bearing: `game.js` uses functions/DOM refs defined by `ui.js` and `utils.js`, and reads `window.COUNTRIES` populated by `data/countries.js`.

### Offline play (`sw.js`)

A service worker, registered at the end of `init()`, saves every file in `FILES` (CDN scripts and world map included) on the first visit. It always tries the network first and uses the saved copy only when that fails or takes over 4 seconds, so a deploy shows immediately and there is no cache version to bump.

### Data pipeline (`tools/build-data.mjs`)

Source data is `dr5hn/countries-states-cities-database`'s `countries.json` (250 entries, includes non-sovereign territories). The build script:

1. Filters to a hand-maintained **197-iso2 whitelist** (`INCLUDE`) — the 193 UN members + Vatican (`VA`), Palestine (`PS`), Taiwan (`TW`), Kosovo (`XK`). The source has no "UN member" flag, so this list must stay hand-curated — don't try to auto-derive it.
2. Applies `OVERRIDES` for known-bad source data (e.g. Vatican's French name is corrupted upstream as `"voir Saint"`; Kosovo has no French translation at all).
3. Applies `ALIASES` — accepted alternate spellings per language, keyed by iso2 (e.g. `CD` accepts "DRC"/"Congo-Kinshasa"). The canonical `name` is what's *displayed*; aliases are only *accepted input*.
4. Derives `continent` from the dataset's `region`, except `region === "Americas"` is split by `subregion` (`South America` vs everything else → `North America`).
5. Asserts `out.length === 197` and that every entry has non-empty EN/FR names before writing `data/countries.js`.

Capitals follow the same pattern: `CAPITAL_OVERRIDES` fixes the source's English capital, `CAPITAL_FR` holds the French name for all 197 (the source has no capital translations, so this is hand-maintained and has no fallback), and `CAPITAL_ALIASES` lists accepted alternates (variant spellings, secondary capitals like La Paz or Cape Town). `tools/test-matching.mjs` fails on any name, capital or alias shared by two countries, except Jerusalem (Israel and Palestine).

Each emitted country record: `{ iso2, numeric, continent, name: {en, fr}, capital: {en, fr}, aliases: {en: [], fr: []}, capitalAliases: {en: [], fr: []} }`. `numeric` is the ISO 3166-1 numeric code, used to join against the TopoJSON world map (`feature.id === country.numeric`).

When adding/adjusting a country's accepted names, edit `ALIASES`/`OVERRIDES` in `tools/build-data.mjs` and re-run it — never hand-edit `data/countries.js`.

### Matching engine (`src/utils.js`)

Input matching order on Enter (`matchInput`):

1. **Normalize** both input and candidates: lowercase, strip accents (NFD), spell out "St" as "Saint", drop everything that is not a letter or digit, spaces included.
2. **Exact match** against `exactIndex` (canonical names + aliases, built per-language via `buildIndexes(countries, lang)`). It maps each name to an array of iso2s: a shared capital lists several, and one answer credits every not-yet-guessed country on it (`matchInput` returns them as `iso2s`).
3. **Fuzzy fallback** (only if no exact hit): the nearest name in `fuzzyList` by Levenshtein distance. Allowed distance is 0 (≤3 chars, so "d" does not match the alias "DR"), 1 (≤7 chars) or 2 (longer). A tie between different names is rejected, which is what keeps Niger/Nigeria or Iran/Iraq typos apart. Input that is exactly the capital of another place when guessing names, or the reverse, in either language, is rejected too (`otherNames`: "Mali" is not a typo of "Malé"); `NOT_TYPOS` lists by hand the places outside the data.

While typing (`matchTyped`), only exact names count, and they score as soon as they are complete, even when they start a longer name: typing "Nigeria" scores Niger and leaves "ia" in the input. This is deliberate: do not hold names back or clean up the leftover.

`tools/test-matching.mjs` mirrors the loop in `handleInput`: change both together.

Indexes are rebuilt whenever the language toggles (EN/FR are fully separate accepted-name sets — an English spelling never counts in French mode and vice versa).

### Game state machine (`src/game.js`)

`idle → running → ended → idle`. Language toggle is locked during `running` (a round is played in one language). Mode and game type are locked until the game is back to `idle`, because the result and share text read them. Timer counts up, driven by `Date.now() - startTime` (not an incrementing counter) so tab throttling doesn't cause drift. No time limit — a round ends only on completion or Give Up; `elapsedMs` is frozen at end and used in share text. `dataset` holds the countries being played and their continents: game, table and matching read it, never `window.COUNTRIES` or `window.US_STATES`; only the map drawing does. `applyMode()` swaps it. `EXTRA_MODES` (`src/ui.js`) lists the modes with their own records and map, such as `us-states`: each plays its records as one single "continent", and World never includes them. The place list (`buildPlaceOptions()`) shows countries, not modes: modes with the same `country` share one line, and `buildTypeButtons()` gives each of them two buttons (names, capitals), so France has four. Saved prefs and records still use the mode. Adding one takes an entry there plus its texts in `STRINGS`, and its files in `index.html` and `sw.js`. `state.guessed` is a `Set<iso2>` — the single source of truth for score, map highlighting, and table fill-in.

### Map (`src/ui.js`)

`showMap()` shows the map of a mode, downloaded and drawn on first use: the world (`drawWorld()`), or the `draw` function of an `EXTRA_MODES` entry, such as the US states (`drawStates()`). The states come from `us-atlas`, already projected with Alaska and Hawaii inset, and are joined to `window.US_STATES` by English name. DC is drawn but not playable.

The two French modes share `data/france-map.js` (`drawProjected()`), already projected, with the overseas departments moved next to the mainland. Shapes are joined by INSEE code; ids are `FR-D75` for a department and `FR-R11` for a region, because the codes overlap. Paris and its three neighbours are too small to see, so the departments map also has an enlarged copy of them: the copy is their main shape (`pathByIso2`), the real one is listed in `pathsByParent`.

The Japanese prefectures use `drawProjected()` too, with `data/japan-map.js`. Okinawa is enlarged and moved into the Sea of Japan, and far islands are left out. Ids are `JP-13`, the ISO 3166-2 code.

World map is D3 + TopoJSON (`visionscarto-world-atlas` 110m, loaded from CDN) joined to `window.COUNTRIES` by numeric ISO code. The projection is rotated by 11° so the map is cut at 169°W, which keeps Samoa and Tonga next to the rest of Oceania. Three special-case mechanisms layered on top:

- `TERRITORIES`: maps a dependent territory's TopoJSON numeric id (e.g. Greenland `304`) to its parent's iso2, so clicking/guessing the parent country also highlights the territory's shape.
- `window.ISLANDS`: GeoJSON features for 24 small island states, joined like any other country. Real shapes, but each island is enlarged around its own centre and small ones are dropped, so they are not to scale. Tiny or thin ones carry `stroke`: their outline takes the fill colour (`.thin`), at that width, because the dark outline would hide guessed/missed colours.
- `MICRO_DOTS`: hardcoded `[lon, lat]` centroids for the 5 micro-states that touch their neighbours, so cannot be enlarged (Vatican, Monaco, San Marino, Liechtenstein, Andorra) — rendered as small circles instead of paths.

`locateOnMap()` answers a click on a revealed table cell: the country blinks and a ring closes in on it. It zooms only once the round is over, on the largest polygon (`mainlandBox()`). Empty cells must never react, that would give the answer away.

### Continent table (`src/ui.js`)

Pre-built with all countries per continent (alphabetical) and revealed as guessed. World mode has a column per continent; a single-continent mode shows only that continent, spread over the same 6 columns under one header. The text of unguessed cells is kept out of the DOM (`hiddenCellContent`), because selecting, copying or find-in-page would spoil it; unrevealed cells get `missed-cell` styling at game end. Rebuilt in full on language change or game restart — don't try to patch it incrementally outside of `revealInTable`/`updateTableHeader`.
