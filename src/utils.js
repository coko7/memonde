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
 * - Spells out "St" as "Saint", so both are accepted.
 * - Removes everything that is not a letter or a digit, spaces included.
 *
 * Example:
 *   "Jean-Luc O'Connor, Jr." -> "jeanlucoconnorjr"
 */
function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/\bst\b/g, "saint")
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
  // The capitals when guessing names, and the reverse, in both languages: normName → [iso2]
  const otherNames = new Map();
  const otherField = field === "name" ? "capital" : "name";

  for (const country of countries) {
    const canonicalName = normalize(country[field][lang]);
    exactIndex.set(canonicalName, [...(exactIndex.get(canonicalName) || []), country.iso2]);
    fuzzyList.push({ iso2: country.iso2, name: canonicalName });

    for (const name of Object.values(country[otherField]).map(normalize)) {
      otherNames.set(name, [...(otherNames.get(name) || []), country.iso2]);
    }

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

  return { exactIndex, fuzzyList, otherNames };
}

// Several iso2s means countries sharing one name: only those not yet guessed are credited.
function matchResult(iso2s, guessed) {
  const fresh = iso2s.filter(iso2 => !guessed.has(iso2));
  return fresh.length
    ? { iso2s: fresh, type: "correct" }
    : { iso2s, type: "duplicate" };
}

// Other places, one or two letters from an answer (Guyana, Saint-Marin, Tanzania, Vannes): not typos
const NOT_TYPOS = [
  "guyane", "saintmartin", "tasmania", "tasmanie", "siberia", "iberia", "bali", "prussia",
  "sandiego", "castres", "cannes", "mantes", "saintmalo", "maine",
  // Japanese cities, close to a prefecture or its capital
  "naha", "kanazawa", "kanagawa", "kawasaki", "takasaki", "amagasaki", "asahikawa", "ichikawa", "ashikaga",
  "oyama", "takayama", "kawaguchi", "kirishima", "tsushima", "hamamatsu",
];

function matchInput(raw, indexes, guessed) {
  if (!raw.trim()) return null;

  const normalizedInput = normalize(raw);
  const { exactIndex, fuzzyList, otherNames } = indexes;

  // 1. Test for Exact match
  if (exactIndex.has(normalizedInput)) {
    return matchResult(exactIndex.get(normalizedInput), guessed);
  }

  if (NOT_TYPOS.includes(normalizedInput)) return { type: "nomatch" };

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

  // The country "Mali" is not a typo of the capital "Malé". But "Singapour" still is one of "Singapore": same place
  const owners = otherNames.get(normalizedInput);
  if (owners && !iso2s.some(iso2 => owners.includes(iso2))) return { type: "nomatch" };

  // One country, or several sharing the same name (e.g. Jerusalem) → credit them all
  const sameName = new Set(nearest.map(item => item.name)).size === 1;
  if (iso2s.length === 1 || sameName) return matchResult(iso2s, guessed);

  // Nothing close, or a tie ("nigera": Niger or Nigeria?) → reject
  return { type: "nomatch" };
}

// As-you-type matching: returns the iso2s to credit without waiting for Enter.
// Exact names only, as soon as they are complete: typing "Nigeria" scores "Niger" first
function matchTyped(raw, indexes, isOpen) {
  if (raw.length < 3) return [];
  return (indexes.exactIndex.get(normalize(raw)) || []).filter(isOpen);
}
