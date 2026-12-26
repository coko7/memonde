# 🌍 MéMonde

<img width="1280" height="640" alt="MéMonde: a world map with the guessed countries in green" src="preview.png" />

A single-page browser game where you try to name all 197 countries of the world as fast as you can.
Type a country name and watch it light up on the map. The clock counts up: there is no time limit.

## ✨ Features

- **197 countries** — all 193 UN members plus Vatican City, Palestine, Taiwan, and Kosovo
- **Game modes** — pick where to play, then what to guess: the whole world, or a single continent (Africa, Asia, Europe, North America, South America, Oceania); the target scales down to match
- **US states** — a separate mode with the 50 states, or their capitals, on their own map
- **French departments and regions** — two separate modes with the 101 departments or the 18 regions, or their prefectures
- **Japanese prefectures** — a separate mode with the 47 prefectures, or their capitals
- **Fuzzy matching** — minor typos are forgiven; confusable pairs (Iran/Iraq, Niger/Nigeria, etc.) require the correct name
- **Alternate names** — common aliases accepted (USA, Burma, Ivory Coast, DRC…)
- **EN / FR** — switch between English and French; only the selected language's names count
- **Interactive map** — guessed countries highlight green, missed ones reveal in red at the end; scroll to zoom, drag to pan; click a revealed name in the table to see where it is
- **Personal bests** — your best score and time for each mode and game type, kept in your browser
- **System / light / dark theme** — follows your browser setting by default; switch in the top bar

## 🌐 Play online

A live version of the game is available at: [coko7.github.io/memonde](https://coko7.github.io/memonde/)

There is no backend, and your browser saves the game on your first visit: after that you can open, refresh and play it offline.

## 🏠 Running locally

Generate the country data once (needs Node), then serve the folder with any static file server:

```bash
node tools/build-data.mjs
python3 -m http.server
```

Then open `http://localhost:8000`.

## 📂 Data

Country data comes from [`dr5hn/countries-states-cities-database`](https://github.com/dr5hn/countries-states-cities-database). The raw JSON is processed by `tools/build-data.mjs` into `data/countries.js`, which the game loads at runtime.
The shapes of the small island states come from [Natural Earth](https://www.naturalearthdata.com/), enlarged by `tools/build-islands.mjs` so they can be seen.
The US states are listed by hand in `data/us-states.js`, and their map comes from [`us-atlas`](https://github.com/topojson/us-atlas).
The French departments and regions are listed by hand in `data/france.js`. Their map is built by `tools/build-france.mjs` from [`france-geojson`](https://github.com/gregoiredavid/france-geojson), based on IGN Admin Express ([Licence Ouverte](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)).
The Japanese prefectures are listed by hand in `data/japan.js`, and `tools/build-japan.mjs` builds their map from Natural Earth.

Run it again after changing a name, alias or capital, then check the answer matching:

```bash
node tools/build-data.mjs
node tools/test-matching.mjs
```

## 🤖 AI Usage Disclaimer

> [!WARNING]
> This project is "vibe-coded" with [lazytrek](https://github.com/lazytrek).
