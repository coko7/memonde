// run with: node tools/test-matching.mjs  (after tools/build-data.mjs)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// The game files are plain scripts sharing globals, so load them the same way
globalThis.window = globalThis;
for (const file of ["../data/countries.js", "../data/us-states.js", "../src/utils.js"]) {
  vm.runInThisContext(fs.readFileSync(new URL(file, import.meta.url), "utf8"));
}

const enter = (text, lang = "en", field = "name", guessed = new Set(), countries = COUNTRIES) =>
  matchInput(text, buildIndexes(countries, lang, field), guessed);
const credited = (...args) => {
  const result = enter(...args);
  return result.type === "correct" ? result.iso2s.join() : result.type;
};

// Types letter by letter, like handleInput() in src/game.js.
// Returns the credited countries, then "+" and any letters left in the box
// (leftover punctuation is harmless: the next answer ignores it)
function type(text, lang = "en", inMode = () => true, field = "name", countries = COUNTRIES) {
  const indexes = buildIndexes(countries, lang, field);
  const guessed = new Set();
  let box = "", endings = [];
  for (const letter of text) {
    box += letter;
    if (isNameEnding(box, endings)) { box = ""; endings = []; continue; }
    const iso2s = matchTyped(box, indexes, iso2 => !guessed.has(iso2) && inMode(iso2));
    if (!iso2s.length) continue;
    endings = nameEndings(box, indexes, iso2s);
    box = "";
    iso2s.forEach(iso2 => guessed.add(iso2));
  }
  const left = normalize(box);
  return [...guessed].join() + (left && `+${left}`);
}

// Every displayed name is accepted on Enter
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const countries of [COUNTRIES, US_STATES]) {
      for (const country of countries) {
        assert(enter(country[field][lang], lang, field, new Set(), countries).iso2s?.includes(country.iso2),
          `${lang} ${field} of ${country.iso2} is not accepted`);
      }
    }
  }
}

// Exact names and aliases
assert.equal(credited("cote d'ivoire"), "CI");
assert.equal(credited("US"), "US");
assert.equal(credited("Bosnia-Herzegovina"), "BA");
assert.equal(credited("Trinité & Tobago", "fr"), "TT");
assert.equal(credited("Germany", "fr"), "nomatch");
assert.equal(credited("Jerusalem", "en", "capital"), "IL,PS");
assert.equal(credited("Jerusalm", "en", "capital"), "IL,PS");
assert.equal(credited("Jerusalem", "en", "capital", new Set(["IL"])), "PS");
assert.equal(credited("France", "en", "name", new Set(["FR"])), "duplicate");

// Typos: the nearest country wins, ties and very short input are rejected
assert.equal(credited("austalia"), "AU");
assert.equal(credited("noth korea"), "KP");
assert.equal(credited("nigera"), "nomatch");
assert.equal(credited("irak"), "nomatch");
assert.equal(credited("Bermuda"), "nomatch");
assert.equal(credited("Guyane", "fr"), "nomatch"); // French Guiana
assert.equal(credited("Saint-Martin", "fr"), "nomatch");
assert.equal(credited("Saint-Martin", "fr", "capital"), "nomatch");
assert.equal(credited("Guyanna", "fr"), "GY");
assert.equal(credited("Saint-Marrin", "fr"), "SM");
assert.equal(credited("Dominican"), "DO");
for (const junk of ["d", "k", "cat", "??"]) assert.equal(credited(junk), "nomatch", junk);

// As you type: no credit for a country whose name only starts the one being typed
assert.equal(type("France"), "FR");
assert.equal(type("Niger"), "+niger");
assert.equal(type("Nigeria"), "NG");
assert.equal(type("Dominican Republic"), "DO");
assert.equal(type("Guinea-Bissau"), "GW");
assert.equal(type("Soudan du Sud", "fr"), "SS");
assert.equal(type("Dominica", "en", iso2 => iso2 !== "DO"), "DM");

// After a pause in the typing, the held name counts, but still only exact names
const paused = (text, lang = "en") => matchTyped(text, buildIndexes(COUNTRIES, lang), () => true, true).join();
assert.equal(paused("Niger"), "NE");
assert.equal(paused("Soudan", "fr"), "SD");
assert.equal(paused("Nige"), "");

// A short alias scores early, and the rest of the name is not left in the box
assert.equal(type("Bosnia and Herzegovina"), "BA");
assert.equal(type("BosniaFrance"), "BA,FR");
assert.equal(type("Bosnia-HerzegovinaFrance"), "BA,FR");
assert.equal(type("Trinidad & TobagoFrance"), "TT,FR");
assert.equal(type("St Vincent & the GrenadinesFrance"), "VC,FR");
assert.equal(type("Trinité & TobagoFrance", "fr"), "TT,FR");
assert.equal(type("Macédoine du NordNiger", "fr", iso2 => iso2 !== "NG"), "MK,NE");
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const countries of [COUNTRIES, US_STATES]) {
      for (const country of countries) {
        const only = iso2 => iso2 === country.iso2;
        assert.equal(type(country[field][lang], lang, only, field, countries), country.iso2,
          `typing the ${lang} ${field} of ${country.iso2} leaves text in the box`);
      }
    }
  }
}

// No name, capital or alias belongs to two countries, except Jerusalem.
// Reads fuzzyList: exactIndex silently skips an alias that is already taken
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const countries of [COUNTRIES, US_STATES]) {
      const owners = new Map(); // name → iso2
      for (const { iso2, name } of buildIndexes(countries, lang, field).fuzzyList) {
        const owner = owners.get(name) ?? iso2;
        assert(owner === iso2 || (field === "capital" && name === "jerusalem"),
          `${lang} ${field} "${name}" is shared by ${owner} and ${iso2}`);
        owners.set(name, owner);
      }
    }
  }
}

// US states
assert.equal(new Set(US_STATES.map(s => s.iso2)).size, 50);
const state = (text, lang, field) => type(text, lang, () => true, field, US_STATES);
assert.equal(state("Georgia"), "US-GA");
assert.equal(state("Washington State"), "US-WA");
assert.equal(state("France"), "+france");
assert.equal(state("Virginie", "fr"), "+virginie"); // may become Virginie-Occidentale
assert.equal(state("Virginie-Occidentale", "fr"), "US-WV");
assert.equal(state("St Paul", "en", "capital"), "US-MN");
assert.equal(type("Texas"), "+texas");

console.log("Answer matching OK");
