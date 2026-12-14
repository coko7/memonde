// run with: node tools/test-matching.mjs  (after tools/build-data.mjs)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// The game files are plain scripts sharing globals, so load them the same way
globalThis.window = globalThis;
for (const file of ["../data/countries.js", "../src/utils.js"]) {
  vm.runInThisContext(fs.readFileSync(new URL(file, import.meta.url), "utf8"));
}

const enter = (text, lang = "en", field = "name", guessed = new Set()) =>
  matchInput(text, buildIndexes(lang, field), guessed);
const credited = (...args) => {
  const result = enter(...args);
  return result.type === "correct" ? result.iso2s.join() : result.type;
};

// Types letter by letter like the input box: a credited country clears the text
function type(text, lang = "en", inMode = () => true) {
  const indexes = buildIndexes(lang);
  const guessed = new Set();
  let box = "";
  for (const letter of text) {
    box += letter;
    const iso2s = matchTyped(box, indexes, iso2 => !guessed.has(iso2) && inMode(iso2));
    if (iso2s.length) box = "";
    iso2s.forEach(iso2 => guessed.add(iso2));
  }
  return [...guessed].join();
}

// Every displayed name is accepted on Enter
for (const lang of ["en", "fr"]) {
  for (const field of ["name", "capital"]) {
    for (const country of COUNTRIES) {
      assert(enter(country[field][lang], lang, field).iso2s?.includes(country.iso2),
        `${lang} ${field} of ${country.iso2} is not accepted`);
    }
  }
}

// Exact names and aliases
assert.equal(credited("cote d'ivoire"), "CI");
assert.equal(credited("US"), "US");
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
for (const junk of ["d", "k", "cat", "??"]) assert.equal(credited(junk), "nomatch", junk);

// As you type: no credit for a country whose name only starts the one being typed
assert.equal(type("France"), "FR");
assert.equal(type("Niger"), "");
assert.equal(type("Nigeria"), "NG");
assert.equal(type("Dominican Republic"), "DO");
assert.equal(type("Guinea-Bissau"), "GW");
assert.equal(type("Soudan du Sud", "fr"), "SS");
assert.equal(type("Dominica", "en", iso2 => iso2 !== "DO"), "DM");

console.log("Answer matching OK");
