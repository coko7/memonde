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


function buildIndexes(lang, field = "name") {
  const exactIndex = new Map(); // normName → [iso2] (several when countries share a capital)
  const fuzzyList = [];         // [{iso2, name}]

  for (const country of window.COUNTRIES) {
    const canonicalName = normalize(country[field][lang]);
    exactIndex.set(canonicalName, [...(exactIndex.get(canonicalName) || []), country.iso2]);
    fuzzyList.push({ iso2: country.iso2, name: canonicalName });

    const aliases = (field === "name" ? country.aliases : country.capitalAliases)[lang] || [];
    for (const alias of aliases) {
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

function matchInput(raw, indexes, guessed) {
  if (!raw.trim()) return null;

  const normalizedInput = normalize(raw);
  const { exactIndex, fuzzyList } = indexes;

  // 1. Test for Exact match
  if (exactIndex.has(normalizedInput)) {
    return matchResult(exactIndex.get(normalizedInput), guessed);
  }

  // 2. Test via Fuzzy match: the nearest name wins.
  // No typo allowed on very short input, or "d" would match the alias "DR"
  const length = normalizedInput.length;
  const threshold = length <= 3 ? 0 : length <= 6 ? 1 : 2;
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
 * country ("Niger" → "Nigeria"); Enter accepts those.
 */
function matchTyped(raw, indexes, isOpen) {
  if (raw.length < 3) return [];

  const key = normalize(raw);
  const iso2s = (indexes.exactIndex.get(key) || []).filter(isOpen);
  const mayContinue = indexes.fuzzyList.some(({ iso2, name }) =>
    name !== key && name.startsWith(key) && !iso2s.includes(iso2) && isOpen(iso2));

  return mayContinue ? [] : iso2s;
}

