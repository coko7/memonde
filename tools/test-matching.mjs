// run with: node tools/test-matching.mjs  (after tools/build-data.mjs)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// The game files are plain scripts sharing globals, so load them the same way
globalThis.window = globalThis;
for (const file of ["../data/countries.js", "../data/us-states.js", "../data/france.js", "../data/france-map.js",
  "../data/japan.js", "../data/japan-map.js", "../src/utils.js"]) {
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
  let box = "";
  for (const letter of text) {
    box += letter;
    const iso2s = matchTyped(box, indexes, iso2 => !guessed.has(iso2) && inMode(iso2));
    if (!iso2s.length) continue;
    box = "";
    iso2s.forEach(iso2 => guessed.add(iso2));
  }
  const left = normalize(box);
  return [...guessed].join() + (left && `+${left}`);
}

// Every displayed name is accepted on Enter
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const countries of [COUNTRIES, US_STATES, FR_DEPARTMENTS, FR_REGIONS, JP_PREFECTURES]) {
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
assert.equal(credited("Democratic Republic of Congo"), "CD");
for (const [name, iso2] of [["Maurice", "MU"], ["Bélarus", "BY"], ["Timor-Leste", "TL"], ["Cabo Verde", "CV"], ["Palau", "PW"]]) {
  assert.equal(credited(name, "fr"), iso2);
}
// "St" and "Saint" are the same word
for (const name of ["Saint John's", "St. John's", "St Johns"]) assert.equal(credited(name, "en", "capital"), "AG");
assert.equal(type("Saint George's", "en", () => true, "capital"), "GD");
assert.equal(type("St Georges", "fr", () => true, "capital"), "GD");
assert.equal(type("St Domingue", "fr", () => true, "capital"), "DO");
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
for (const place of vm.runInThisContext("NOT_TYPOS")) {
  for (const lang of ["en", "fr"]) {
    for (const field of ["name", "capital"]) {
      for (const countries of [COUNTRIES, US_STATES, FR_DEPARTMENTS, FR_REGIONS, JP_PREFECTURES]) {
        if (buildIndexes(countries, lang, field).exactIndex.has(place)) continue; // Maine is a state
        assert.equal(credited(place, lang, field, new Set(), countries), "nomatch", place);
      }
    }
  }
}
// Nor is the capital of one place a typo of another place, or the reverse, in either language
for (const lang of ["en", "fr"]) {
  for (const [field, otherField] of [["name", "capital"], ["capital", "name"]]) {
    for (const countries of [COUNTRIES, US_STATES, FR_DEPARTMENTS, FR_REGIONS, JP_PREFECTURES]) {
      const { exactIndex } = buildIndexes(countries, lang, field);
      for (const country of countries) {
        for (const name of Object.values(country[otherField])) {
          if (exactIndex.has(normalize(name))) continue; // Luxembourg is both
          const result = enter(name, lang, field, new Set(), countries);
          assert(result.type === "nomatch" || result.iso2s.includes(country.iso2),
            `${lang} ${field}: "${name}" of ${country.iso2} scores ${result.iso2s}`);
        }
      }
    }
  }
}
assert.equal(credited("Mali", "en", "capital"), "nomatch"); // not Malé
assert.equal(credited("Colombie", "en", "capital"), "nomatch"); // not Colombo
assert.equal(credited("Singapour"), "SG");
assert.equal(credited("Maine", "en", "name", new Set(), US_STATES), "US-ME");
assert.equal(type("-Bissau"), "GW"); // what is left of "Guinea-Bissau" once Guinea has scored
assert.equal(credited("Guyanna", "fr"), "GY");
assert.equal(credited("Saint-Marrin", "fr"), "SM");
assert.equal(credited("Dominican"), "DO");
for (const junk of ["d", "k", "cat", "??"]) assert.equal(credited(junk), "nomatch", junk);

// As you type: a complete name scores at once, even if it starts a longer one,
// and what is typed after it stays in the box
assert.equal(type("France"), "FR");
assert.equal(type("NigerFrance"), "NE,FR");
assert.equal(type("Nigeria"), "NE+ia");
assert.equal(type("Nigeria", "en", iso2 => iso2 !== "NE"), "NG"); // Niger is already found
assert.equal(type("Bosnia and Herzegovina"), "BA+andherzegovina");
assert.equal(type("Soudan du Sud", "fr"), "SD+dusud");
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const countries of [COUNTRIES, US_STATES, FR_DEPARTMENTS, FR_REGIONS, JP_PREFECTURES]) {
      for (const country of countries) {
        const only = iso2 => iso2 === country.iso2;
        assert.equal(type(country[field][lang], lang, only, field, countries).split("+")[0], country.iso2,
          `typing the ${lang} ${field} of ${country.iso2} does not score`);
      }
    }
  }
}

// No name, capital or alias belongs to two countries, except Jerusalem.
// Reads fuzzyList: exactIndex silently skips an alias that is already taken
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const countries of [COUNTRIES, US_STATES, FR_DEPARTMENTS, FR_REGIONS, JP_PREFECTURES]) {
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
assert.equal(state("Washington State"), "US-WA+state");
assert.equal(state("France"), "+france");
assert.equal(state("Virginie", "fr"), "US-VA");
assert.equal(state("Virginie-Occidentale", "fr"), "US-VA+occidentale");
assert.equal(state("St Paul", "en", "capital"), "US-MN");
assert.equal(type("Texas"), "+texas");

// French departments and regions, Japanese prefectures
const { objects } = FRANCE_MAP;
for (const [records, count, shapes, idPrefix] of [
  [FR_DEPARTMENTS, 101, objects.departments, "FR-D"],
  [FR_REGIONS, 18, objects.regions, "FR-R"],
  [JP_PREFECTURES, 47, JAPAN_MAP.objects.prefectures, "JP-"],
]) {
  const drawn = shapes.geometries.filter(g => g.arcs?.length).map(g => idPrefix + g.id);
  assert.equal(records.length, count);
  assert.deepEqual(records.map(r => r.iso2).sort(), drawn.sort(), "records and shapes differ");
}
const department = (text, lang, field) => type(text, lang, () => true, field, FR_DEPARTMENTS);
const region = (text, lang, field) => type(text, lang, () => true, field, FR_REGIONS);
assert.equal(department("cote d'or", "fr"), "FR-D21");
assert.equal(department("Seine-St-Denis", "fr"), "FR-D93");
assert.equal(department("Loiret", "fr"), "FR-D42+t"); // Loire scores first
assert.equal(department("St Étienne", "fr", "capital"), "FR-D42");
assert.equal(region("Bretagne", "en"), "FR-R53");
assert.equal(region("PACA", "fr"), "FR-R93");

const prefecture = (text, field) => type(text, "en", () => true, field, JP_PREFECTURES);
assert.equal(prefecture("Hokkaidō"), "JP-01");
assert.equal(prefecture("Kyoto-fu"), "JP-26+fu");
assert.equal(prefecture("Shinjuku", "capital"), "JP-13");
assert.equal(credited("Gumma", "en", "name", new Set(), JP_PREFECTURES), "JP-10");
assert.equal(credited("Naha", "en", "name", new Set(), JP_PREFECTURES), "nomatch"); // a city, not Nara

console.log("Answer matching OK");
