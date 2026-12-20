/* ── State ── */
let state = {
  status: "idle",   // idle | running | ended
  language: "en",
  mode: "world",          // "world" | one of CONTINENTS
  gameType: "countries",  // "countries" | "capitals"
  guessed: new Set(),
  startTime: null,
  score: 0,
  total: 197,
  elapsedMs: 0,     // frozen when the game ends
  newBest: false,   // set when the game ends
};
let indexes = null;
let pendingEndings = []; // see nameEndings()
let timerInterval = null;

// Per-continent country lists (derived from COUNTRIES)
const continentCountries = {}; // continent → [country]
for (const continent of CONTINENTS) continentCountries[continent] = [];
for (const country of window.COUNTRIES) continentCountries[country.continent].push(country);

// Sort alphabetically for stable display
for (const continent of CONTINENTS) {
  continentCountries[continent].sort((a, b) => a.name.en.localeCompare(b.name.en));
}

const CONTINENT_EMOJIS = {
  "Africa": "🌍",
  "Europe": "🌍",
  "Asia": "🌏",
  "Oceania": "🌏",
  "North America": "🌎",
  "South America": "🌎",
};

const continentTotals = {}; // continent → total
for (const continent of CONTINENTS) {
  continentTotals[continent] = continentCountries[continent].length;
}

function getTargetCountries() {
  return state.mode === "world" ? window.COUNTRIES : continentCountries[state.mode];
}

function getPlayedContinents() {
  return state.mode === "world" ? CONTINENTS : [state.mode];
}

function isInMode(iso2) {
  if (state.mode === "world") return true;
  return window.COUNTRIES.find(c => c.iso2 === iso2)?.continent === state.mode;
}

function countGuessed(continent, guessed) {
  return continentCountries[continent].filter(c => guessed.has(c.iso2)).length;
}

function updateIdlePreview() {
  const total = getTargetCountries().length;
  state.total = total;
  scoreTargetEl.textContent = total;
  timerEl.textContent = formatTime(0);
  updateBestDisplay();
}

/* ── Personal bests ── */
// One per mode and game type, in either language: "Africa/capitals" → { score, ms }
const bestKey = () => `${state.mode}/${state.gameType}`;

function loadBests() {
  try {
    const bests = JSON.parse(loadPref("bests"));
    return bests && typeof bests === "object" ? bests : {};
  } catch { return {}; }
}

function getBest() {
  const best = loadBests()[bestKey()];
  return Number.isFinite(best?.score) && Number.isFinite(best?.ms) ? best : null;
}

// Saves the finished round if it is better: a higher score, or the same score faster
function recordBest() {
  const best = getBest();
  if (!state.score) return false;
  if (best && (state.score < best.score || (state.score === best.score && state.elapsedMs >= best.ms))) return false;
  const bests = loadBests();
  bests[bestKey()] = { score: state.score, ms: state.elapsedMs };
  savePref("bests", JSON.stringify(bests));
  return true;
}

function updateBestDisplay() {
  const best = getBest();
  bestEl.textContent = best
    ? `🏆 ${STRINGS[state.language].best} ${best.score}/${getTargetCountries().length} · ${formatTime(best.ms)}`
    : "";
}

function updatePlaceholder() {
  const str = STRINGS[state.language];
  const text = state.gameType === "capitals" ? str.inputPlaceholderCapital : str.inputPlaceholder;
  inputEl.placeholder = text;
  inputEl.setAttribute("aria-label", text);
}

function setMode(mode) {
  if (state.status !== "idle") return;
  state.mode = mode;
  savePref("mode", mode);
  updateIdlePreview();
  updateMapModeDimming(mode);
  buildTable(state.language, state.guessed, state.mode, state.gameType);
}

/* ── Timer ── */
function tickTimer() {
  timerEl.textContent = formatTime(Date.now() - state.startTime);
}

/* ── Game actions ── */
function startGame() {
  state.status = "running";
  state.guessed = new Set();
  state.score = 0;
  state.total = getTargetCountries().length;
  state.startTime = Date.now();
  pendingEndings = [];

  indexes = buildIndexes(state.language, state.gameType === "capitals" ? "capital" : "name");

  // Reset map
  document.querySelectorAll("#world-map path, #world-map circle.dot-marker").forEach(el => {
    el.classList.remove("guessed", "missed");
  });

  buildTable(state.language, state.guessed, state.mode, state.gameType);

  // UI
  scoreEl.textContent = "0";
  scoreTargetEl.textContent = state.total;
  timerEl.textContent = formatTime(0);
  inputEl.parentElement.hidden = false;
  inputEl.disabled = false;
  inputEl.value = "";
  inputEl.focus();
  btnAction.textContent = STRINGS[state.language].giveUp;
  btnAction.classList.add("danger");
  btnEn.disabled = true;
  btnFr.disabled = true;
  btnTypeCountry.disabled = true;
  btnTypeCapital.disabled = true;
  modeSelectEl.disabled = true;

  focusMapOnContinent(state.mode);
  updateMapModeDimming(state.mode);

  timerInterval = setInterval(tickTimer, 500);
}

function endGame() {
  clearInterval(timerInterval);
  state.status = "ended";
  state.elapsedMs = Date.now() - state.startTime;
  timerEl.textContent = formatTime(state.elapsedMs);

  inputEl.parentElement.hidden = true;
  inputEl.disabled = true;
  inputEl.value = "";
  btnAction.textContent = STRINGS[state.language].playAgain;
  btnAction.classList.remove("danger");
  // Mode and game type stay locked until Play Again: the result and share text depend on them
  btnEn.disabled = false;
  btnFr.disabled = false;

  state.newBest = recordBest();
  updateBestDisplay();
  if (state.newBest) showToast(`🏆 ${STRINGS[state.language].newBest}`);

  const targets = getTargetCountries();
  revealMissed(state.guessed, targets);
  revealMissedInTable(state.guessed, targets);
  btnShare.hidden = false;
  btnCopySummary.hidden = false;
}

// Start and Give Up are the same button: a stray click asks first, and the second click of a double click on Start is ignored
function giveUp() {
  if (Date.now() - state.startTime < 500) return;
  showConfirm(state.language);
}

function resetToIdle() {
  state.status = "idle";
  state.guessed = new Set();
  state.score = 0;
  state.startTime = null;

  scoreEl.textContent = "0";
  inputEl.parentElement.hidden = true;
  inputEl.disabled = true;
  inputEl.value = "";
  btnAction.textContent = STRINGS[state.language].start;
  btnAction.classList.remove("danger");
  btnEn.disabled = false;
  btnFr.disabled = false;
  btnTypeCountry.disabled = false;
  btnTypeCapital.disabled = false;
  modeSelectEl.disabled = false;
  btnShare.hidden = true;
  btnCopySummary.hidden = true;

  // Reset map
  document.querySelectorAll("#world-map path, #world-map circle.dot-marker").forEach(el => {
    el.classList.remove("guessed", "missed");
  });
  focusMapOnContinent("world");
  updateMapModeDimming(state.mode);

  buildTable(state.language, state.guessed, state.mode, state.gameType);
  updateIdlePreview();
}

/* ── Submit handler ── */
function acceptGuess(iso2) {
  state.guessed.add(iso2);
  state.score++;

  scoreEl.textContent = state.score;
  inputEl.value = "";
  pendingEndings = [];

  const country = window.COUNTRIES.find(c => c.iso2 === iso2);
  showFeedback("✓", "correct", (state.gameType === "capitals" ? country.capital : country.name)[state.language]);
  highlightCountry(iso2, "guessed");
  revealInTable(iso2);
  updateTableHeader(state.language, state.guessed);

  if (countGuessed(country.continent, state.guessed) === continentTotals[country.continent]) {
    flashContinentHeader(country.continent);
  }

  if (state.score === state.total) endGame();
}

function handleSubmit() {
  if (state.status !== "running") return;

  const raw = inputEl.value;
  if (!raw.trim()) return;

  const result = matchInput(raw, indexes, state.guessed);
  const iso2s = (result.iso2s || []).filter(isInMode);

  if (result.type === "nomatch" || (result.type === "correct" && !iso2s.length)) {
    showFeedback("?", "wrong", STRINGS[state.language].notFound);
    return;
  }
  if (result.type === "duplicate") {
    inputEl.value = "";
    showFeedback(STRINGS[state.language].alreadyGot, "duplicate");
    return;
  }

  for (const iso2 of iso2s) acceptGuess(iso2);
}

function handleInput() {
  if (state.status !== "running") return;

  const raw = inputEl.value;
  if (isNameEnding(raw, pendingEndings)) {
    inputEl.value = "";
    pendingEndings = [];
    return;
  }

  const isOpen = iso2 => !state.guessed.has(iso2) && isInMode(iso2);
  const iso2s = matchTyped(raw, indexes, isOpen);
  if (!iso2s.length) return;

  for (const iso2 of iso2s) acceptGuess(iso2);
  pendingEndings = nameEndings(raw, indexes, iso2s);
}

/* ── Language toggle ── */
function setLanguage(lang) {
  if (state.status === "running") return;

  state.language = lang;
  savePref("language", lang);
  document.documentElement.lang = lang;
  btnEn.classList.toggle("active", lang === "en");
  btnFr.classList.toggle("active", lang === "fr");

  scoreLabelEl.textContent = STRINGS[lang].score;
  updatePlaceholder();
  btnTypeCountry.textContent = STRINGS[lang].typeCountries;
  btnTypeCapital.textContent = STRINGS[lang].typeCapitals;
  btnShare.textContent = STRINGS[lang].share;
  btnCopySummary.textContent = STRINGS[lang].copySummary;
  updateBestDisplay();
  applyTheme();
  buildModeOptions(lang, state.mode);

  buildTable(state.language, state.guessed, state.mode, state.gameType);
  if (state.status === "ended") {
    btnAction.textContent = STRINGS[lang].playAgain;
    revealMissedInTable(state.guessed, getTargetCountries());
  } else {
    btnAction.textContent = STRINGS[lang].start;
  }
}

/* ── Game type toggle ── */
function setGameType(type) {
  if (state.status !== "idle") return;

  state.gameType = type;
  savePref("gameType", type);
  btnTypeCountry.classList.toggle("active", type === "countries");
  btnTypeCapital.classList.toggle("active", type === "capitals");

  updatePlaceholder();
  updateBestDisplay();
}

/* ── Share ── */
// First lines of both the share text and the summary
function resultHeader() {
  const str = STRINGS[state.language];
  const modeLabel = state.mode === "world" ? str.world : str.continents[state.mode];
  const typeLine = state.gameType === "capitals"
    ? `🏛️ ${str.gameTypeLabel} ${str.typeCapitals}`
    : `🚩 ${str.gameTypeLabel} ${str.typeCountries}`;

  return [
    "🌍 MéMonde",
    "",
    `🎯 ${str.scoreLabelShare} ${state.score}/${state.total}`,
    `🧭 ${str.mode} ${modeLabel}`,
    typeLine,
    `⏱️ ${str.timeElapsed} ${formatTime(state.elapsedMs)}`,
    ...(state.newBest ? [`🏆 ${str.newBest}`] : []),
    "",
  ];
}

async function shareScore() {
  const str = STRINGS[state.language];
  const lines = resultHeader();

  for (const continent of getPlayedContinents()) {
    const count = countGuessed(continent, state.guessed);
    lines.push(`${CONTINENT_EMOJIS[continent]} ${str.continents[continent]}: ${count} / ${continentTotals[continent]}`);
  }

  const text = lines.join("\n");
  const url = window.location.href;

  const fullText = `${text}\n${url}`;

  showTextPopup(fullText, btnShare);

  try {
    if (navigator.share) {
      await navigator.share({ text: fullText });
    } else {
      await navigator.clipboard.writeText(fullText);
      showToast(str.copied);
    }
  } catch {
    // user cancelled or clipboard unavailable — silently ignore
  }
}

/* ── Copy summary ── */
async function copySummary() {
  const lang = state.language;
  const str = STRINGS[lang];
  const labelOf = state.gameType === "capitals"
    ? c => `${c.capital[lang]} (${c.name[lang]})`
    : c => c.name[lang];

  const lines = resultHeader();

  for (const continent of getPlayedContinents()) {
    // Same order as the table: by displayed label, in the current language
    const countries = [...continentCountries[continent]]
      .sort((a, b) => labelOf(a).localeCompare(labelOf(b), lang));
    const guessed = countries.filter(c => state.guessed.has(c.iso2));
    const missed = countries.filter(c => !state.guessed.has(c.iso2));

    lines.push(`${CONTINENT_EMOJIS[continent]} ${str.continents[continent]} (${guessed.length}/${countries.length})`);
    if (guessed.length) lines.push(`  ✅ ${guessed.map(labelOf).join(", ")}`);
    if (missed.length) lines.push(`  ❌ ${missed.map(labelOf).join(", ")}`);
    lines.push("");
  }

  const fullText = lines.join("\n").trimEnd();
  showTextPopup(fullText, btnCopySummary);

  try {
    await navigator.clipboard.writeText(fullText);
    showToast(str.copied);
  } catch {
    // clipboard unavailable — silently ignore
  }
}

/* ── Event wiring ── */
btnAction.addEventListener("click", () => {
  if (state.status === "idle") startGame();
  else if (state.status === "running") giveUp();
  else if (state.status === "ended") resetToIdle();
});

inputEl.addEventListener("keydown", e => {
  if (e.key === "Enter") handleSubmit();
});
inputEl.addEventListener("input", handleInput);

btnEn.addEventListener("click", () => setLanguage("en"));
btnFr.addEventListener("click", () => setLanguage("fr"));
btnTypeCountry.addEventListener("click", () => setGameType("countries"));
btnTypeCapital.addEventListener("click", () => setGameType("capitals"));
modeSelectEl.addEventListener("change", () => setMode(modeSelectEl.value));

document.getElementById("btn-theme").addEventListener("click", cycleTheme);
btnConfirmOk.addEventListener("click", () => {
  endGame();
  hideConfirm(btnAction);
});
btnShare.addEventListener("click", shareScore);
window.addEventListener("beforeunload", e => {
  if (state.status === "running") e.preventDefault(); // asks before a reload or back loses the round
});
btnCopySummary.addEventListener("click", copySummary);

/* ── Init ── */
(async function init() {
  // Language: saved preference → browser locale → default 'en'
  const savedLang = loadPref("language");
  const lang = STRINGS[savedLang] ? savedLang : (navigator.language.startsWith("fr") ? "fr" : "en");
  state.language = lang;
  document.documentElement.lang = lang;
  btnEn.classList.toggle("active", lang === "en");
  btnFr.classList.toggle("active", lang === "fr");

  // Mode: saved preference → default 'world'
  const savedMode = loadPref("mode");
  state.mode = CONTINENTS.includes(savedMode) ? savedMode : "world";
  buildModeOptions(lang, state.mode);

  // Game type: saved preference → default 'countries'
  const savedGameType = loadPref("gameType");
  state.gameType = savedGameType === "capitals" ? "capitals" : "countries";
  btnTypeCountry.classList.toggle("active", state.gameType === "countries");
  btnTypeCapital.classList.toggle("active", state.gameType === "capitals");

  applyTheme();

  updatePlaceholder();
  btnTypeCountry.textContent = STRINGS[lang].typeCountries;
  btnTypeCapital.textContent = STRINGS[lang].typeCapitals;
  scoreLabelEl.textContent = STRINGS[lang].score;
  btnAction.textContent = STRINGS[lang].start;
  btnShare.textContent = STRINGS[lang].share;
  btnCopySummary.textContent = STRINGS[lang].copySummary;
  updateIdlePreview();
  buildTable(state.language, state.guessed, state.mode, state.gameType);

  // Last: Start needs the map, but a failed download must not block the game
  btnAction.disabled = true;
  try {
    await initMap();
    updateMapModeDimming(state.mode);
  } catch (err) {
    console.error("Playing without the map:", err);
  }
  btnAction.disabled = false;

  // After the map, so saving the files for offline play does not slow the first load
  navigator.serviceWorker?.register("sw.js").catch(err => console.warn("No offline play:", err));
})();
