// YPL Team Builder & Regulation Registry
// Single source of truth lives in src/data/regulations.json so automated
// regulation rollovers only touch JSON data, never source files.
import MANIFEST from "./regulations.json" with { type: "json" };

export const REGULATION_MANIFEST = MANIFEST;
export const REGULATION_ORDER = MANIFEST.order;
export const DEFAULT_REGULATION_ID = MANIFEST.defaultId;

function buildPokemonLists() {
  const lists = {};
  let prev = [];
  for (const regId of MANIFEST.order) {
    const def = MANIFEST.regulations[regId];
    const added = def.addedPokemon || [];
    const prefix = regId.replace(/-/g, "");
    const flagKey = `isNewIn${def.shortName.replace(/-/g, "")}`;
    const inherited = prev.map(p => ({ ...p, [flagKey]: false }));
    const fresh = added.map((name, index) => ({
      id: `${prefix}-${index + 1}`,
      name,
      isNewInMB: regId === "m-b",
      ...(regId !== "m-a" && regId !== "m-b" ? { [flagKey]: true } : {}),
    }));
    // Historical ordering: m-b kept its 22 additions first; m-c and later append new additions after inherited.
    const roster = regId === "m-b" ? [...fresh, ...inherited] : [...inherited, ...fresh];
    lists[regId] = roster;
    prev = roster;
  }
  return lists;
}

const POKEMON_BY_REG = buildPokemonLists();

// Export newest-first so UI pickers list the current regulation first.
export const REGULATIONS = Object.fromEntries(
  [...MANIFEST.order].reverse().map(regId => {
    const def = MANIFEST.regulations[regId];
    return [
      regId,
      {
        id: def.id,
        name: def.name,
        shortName: def.shortName,
        status: def.status,
        period: def.period,
        description: def.description,
        maxTeamSize: def.maxTeamSize ?? 6,
        mod: def.mod ?? null,
        formats: def.formats ?? null,
        seasons: def.seasons ?? null,
        pokemon: POKEMON_BY_REG[regId],
      },
    ];
  })
);

export const BATTLE_REGULATIONS = Object.fromEntries(
  Object.values(REGULATIONS)
    .filter(r => r.formats?.singles && r.formats?.doubles)
    .map(r => [r.id, r.shortName])
);

export function resolveRegulationId(value) {
  const requestedId = String(value || "").toLowerCase();
  return REGULATIONS[requestedId] ? requestedId : DEFAULT_REGULATION_ID;
}
