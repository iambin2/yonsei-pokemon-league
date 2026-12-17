/* Zero-dependency pure text, ID, array, and random helpers shared across browser and battle engine bundles. */

export const toID = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");

export const speciesNameKey = (name) => String(name || "").trim().replace(/\u2019/g, "'").toLowerCase();

export const compactKo = (value) => String(value || "").replace(/\s+/g, "").toLowerCase();

export const cleanName = (value) => String(value || "").trim();

export const asArray = (value) => (Array.isArray(value) ? value : []);

export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const uid = () => Math.random().toString(36).slice(2, 9);
