// The catalogs (src/i18n/en.json, ja.json) against the code: every t() key is translated with the same placeholders, and no visitor
// file shows Korean outside t() (scripts/i18n-keys.mjs; `npm run i18n:keys` adds the missing keys as null for a translator to fill).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { I18N_PENDING, collectKeys, findUnwrapped, holes, readCatalog, sourceFiles, valueOf, visitorFiles } from "../scripts/i18n-keys.mjs";

// a line's values by number; a modifier ({0:subject}, {0:ordinal}, {0:omit}) still uses its value
const numbers = text => [...new Set(holes(text).map(h => h.split(":")[0]))];

test("every t() key has an English and a Japanese entry with the same placeholders", () => {
  const keys = collectKeys(sourceFiles());
  for (const lang of ["en", "ja"]) {
    const catalog = readCatalog(lang);
    const missing = [...keys.keys()].filter(k => typeof valueOf(catalog[k]) !== "string");
    assert.deepEqual(missing, [], `${lang}.json is missing`);
    for (const k of keys.keys()) assert.deepEqual(numbers(valueOf(catalog[k])), numbers(k), `${lang}: ${k}`);
  }
});

test("no visitor file shows Korean outside t()", () => {
  assert.deepEqual(findUnwrapped(visitorFiles()), []);
});

test("the files still waiting for t() are there", () => {
  assert.deepEqual(I18N_PENDING.filter(f => !existsSync(new URL(`../${f}`, import.meta.url))), []);
});
