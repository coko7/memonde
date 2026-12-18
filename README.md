# 🌍 MéMonde

<img width="1714" height="1037" alt="banner" src="https://github.com/user-attachments/assets/a025b188-4be3-4ae3-8302-1fdf8f0d6405" />

A single-page browser game where you try to name all 197 countries of the world as fast as you can.
Type a country name, hit Enter, and watch it light up on the map. The clock counts up: there is no time limit.

## ✨ Features

- **197 countries** — all 193 UN members plus Vatican City, Palestine, Taiwan, and Kosovo
- **Game modes** — play the whole world, or pick a single continent (Africa, Asia, Europe, North America, South America, Oceania); the target scales down to match
- **Fuzzy matching** — minor typos are forgiven; confusable pairs (Iran/Iraq, Niger/Nigeria, etc.) require the correct name
- **Alternate names** — common aliases accepted (USA, Burma, Ivory Coast, DRC…)
- **EN / FR** — switch between English and French; only the selected language's names count
- **Interactive map** — guessed countries highlight green, missed ones reveal in red at the end; scroll to zoom, drag to pan
- **Light / dark theme** — toggle in the top bar

## 🌐 Play online

A live version of the game is available at: [coko7.github.io/memonde](https://coko7.github.io/memonde)

There is no backend, so you can play while offline provided your browser has downloaded the files.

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

Run it again after changing a name, alias or capital, then check the answer matching:

```bash
node tools/build-data.mjs
node tools/test-matching.mjs
```

## 🤖 AI Usage Disclaimer

> [!WARNING]
> This project is "vibe-coded" with [lazytrek](https://github.com/lazytrek).

What I mean by "vibe-coding" is that I describe features and bugs to the AI and let it write the code, instead of writing it myself.

The project started out "vibe-scaffolded": I fed the AI a technical specification, asked it to implement it, and planned to take it from there on my own.
I have since dropped that plan, and the AI now writes the code for new changes too.
