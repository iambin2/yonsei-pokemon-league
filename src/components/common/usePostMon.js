import { useEffect, useRef, useState } from "react";
import { loadRecordsPokemonDirectory } from "../../services/recordsPokemon.js";
import { mentionedPokemon } from "../../services/mentionedPokemon.js";
import { spriteUrl } from "../../services/teamBuilderCore.js";

/* the Pokémon a post first names, read against the site's own names once the list stands: a function from a post to its picture, "" while the
   names are read or when it names none */
let namesSeen = null;
export function usePostMon() {
  const [names, setNames] = useState(namesSeen);
  useEffect(() => {
    if (names) return undefined;
    let on = true;
    loadRecordsPokemonDirectory().then(d => { namesSeen = [...d.values()].map(r => [r.displayName, r.canonicalName]).filter(([ko]) => ko); if (on) setNames(namesSeen); }, () => {});
    return () => { on = false; };
  }, []);
  const kept = useRef(new Map());
  return p => {
    if (!names || !p) return "";
    const key = `${p.id}${p.editedAt || ""}`;
    if (!kept.current.has(key)) { const m = mentionedPokemon([p.title, p.body], names); kept.current.set(key, m ? spriteUrl(m.sprite) : ""); }
    return kept.current.get(key);
  };
}
