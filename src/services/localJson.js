/* Safe localStorage JSON read/write helpers catching parse, quota, and privacy-mode errors. */

export function readStorageJson(key, fallback = null, storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorageJson(key, value, storage = globalThis.localStorage) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota or private-mode errors
  }
}

export function removeStorageKey(key, storage = globalThis.localStorage) {
  try {
    storage?.removeItem(key);
  } catch {
    // ignore storage errors
  }
}
