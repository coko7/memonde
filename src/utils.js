/* ── Saved preferences ── */
// Browsers can block storage, and localStorage then throws: play on with the defaults
function loadPref(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function savePref(key, value) {
  try { localStorage.setItem(key, value); } catch { /* not saved, no harm */ }
}

/* ── Matching engine ── */

/**
 * Normalizes a string for case-insensitive and accent-insensitive matching.
 *
 * Transformations:
 * - Converts to lowercase.
 * - Removes diacritical marks (e.g. "é" → "e").
 * - Removes everything that is not a letter or a digit, spaces included.
 *
 * Example:
 *   "Jean-Luc O'Connor, Jr." -> "jeanlucoconnorjr"
 */
function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Computes the Levenshtein edit distance between two strings.
 *
 * The distance is the minimum number of single-character edits
 * (insertions, deletions, or substitutions) required to transform
 * one string into the other.
 *
 * Uses a dynamic programming algorithm with O(m × n) time complexity
 * and O(n) memory usage, where m and n are the lengths of the input
 * strings.
 *
 * Examples:
 *   levenshtein("kitten", "sitting") === 3
 *   levenshtein("book", "back") === 2
 *   levenshtein("foo", "foo") === 0
 */
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);

  for (let i = 1; i <= m; i++) {
    const curr = [i];

    for (let j = 1; j <= n; j++) {
      curr[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1]
        : 1 + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }

    prev = curr;
  }

  return prev[n];
}


function buildIndexes(countries, lang, field = "name") {
  const exactIndex = new Map(); // normName → [iso2] (several when countries share a capital)
  const fuzzyList = [];         // [{iso2, name}]

  for (const country of countries) {
    const canonicalName = normalize(country[field][lang]);
    exactIndex.set(canonicalName, [...(exactIndex.get(canonicalName) || []), country.iso2]);
    fuzzyList.push({ iso2: country.iso2, name: canonicalName });

    const aliases = (field === "name" ? country.aliases : country.capitalAliases)[lang] || [];
    // Also without the "and"/"et", for "Bosnia-Herzegovina" or "Trinidad & Tobago"
    const and = /[ -](and|et)[ -]/i;
    const shortened = [country[field][lang], ...aliases]
      .filter(name => and.test(name))
      .map(name => name.replace(and, " "));
    for (const alias of [...aliases, ...shortened]) {
      const canonicalAlias = normalize(alias);
      if (!exactIndex.has(canonicalAlias)) {
        exactIndex.set(canonicalAlias, [country.iso2]);
      }

      fuzzyList.push({ iso2: country.iso2, name: canonicalAlias });
    }
  }

  return { exactIndex, fuzzyList };
}

// Several iso2s means countries sharing one name: only those not yet guessed are credited.
function matchResult(iso2s, guessed) {
  const fresh = iso2s.filter(iso2 => !guessed.has(iso2));
  return fresh.length
    ? { iso2: fresh[0], iso2s: fresh, type: "correct" }
    : { iso2: iso2s[0], iso2s, type: "duplicate" };
}

// Other places, one or two letters from a country (Guyana, Saint-Marin): not typos
const NOT_TYPOS = ["guyane", "saintmartin"];

function matchInput(raw, indexes, guessed) {
  if (!raw.trim()) return null;

  const normalizedInput = normalize(raw);
  const { exactIndex, fuzzyList } = indexes;

  // 1. Test for Exact match
  if (exactIndex.has(normalizedInput)) {
    return matchResult(exactIndex.get(normalizedInput), guessed);
  }

  if (NOT_TYPOS.includes(normalizedInput)) return { iso2: null, type: "nomatch" };

  // 2. Test via Fuzzy match: the nearest name wins.
  // No typo allowed on very short input, or "d" would match the alias "DR".
  // Only one up to 7 letters, or "Bermuda" would match the alias "Barbuda"
  const length = normalizedInput.length;
  const threshold = length <= 3 ? 0 : length <= 7 ? 1 : 2;
  const candidates = fuzzyList
    .map(item => ({ ...item, distance: levenshtein(normalizedInput, item.name) }))
    .filter(item => item.distance <= threshold);
  const best = Math.min(...candidates.map(item => item.distance));
  const nearest = candidates.filter(item => item.distance === best);
  const iso2s = [...new Set(nearest.map(item => item.iso2))];

  // One country, or several sharing the same name (e.g. Jerusalem) → credit them all
  const sameName = new Set(nearest.map(item => item.name)).size === 1;
  if (iso2s.length === 1 || sameName) return matchResult(iso2s, guessed);

  // Nothing close, or a tie ("nigera": Niger or Nigeria?) → reject
  return { iso2: null, type: "nomatch" };
}

/**
 * As-you-type matching: returns the iso2s to credit without waiting for Enter.
 * Exact names only, and nothing while the text may still become another open
 * country ("Niger" → "Nigeria"); a pause in the typing (`paused`) or Enter accepts those.
 */
function matchTyped(raw, indexes, isOpen, paused = false) {
  if (raw.length < 3) return [];

  const key = normalize(raw);
  const iso2s = (indexes.exactIndex.get(key) || []).filter(isOpen);
  const mayContinue = indexes.fuzzyList.some(({ iso2, name }) =>
    name !== key && name.startsWith(key) && !iso2s.includes(iso2) && isOpen(iso2));

  return mayContinue && !paused ? [] : iso2s;
}

// A short alias scores before the full name is typed: "Bosnia" leaves "and Herzegovina"
// to come. Returns those endings, so that they can be cleared instead of left as junk.
function nameEndings(typed, indexes, iso2s) {
  const key = normalize(typed);
  return indexes.fuzzyList
    .filter(({ iso2, name }) => iso2s.includes(iso2) && name !== key && name.startsWith(key))
    .map(({ name }) => name.slice(key.length));
}

// False while a longer ending is still possible ("Rep" may become "Republic")
function isNameEnding(raw, endings) {
  const key = normalize(raw);
  return endings.includes(key) && !endings.some(ending => ending !== key && ending.startsWith(key));
}
