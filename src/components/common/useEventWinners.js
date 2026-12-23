import { useEffect, useState } from "react";
import { eventWinners } from "../../services/eventWinners.js";
import { freshRead } from "../../services/readCache.js";
import { spriteUrl } from "../../services/teamBuilderCore.js";

/* 대회마다의 우승자와 파티(Map: 대회 id → {name, team, date, party:[{name,img}]}). 기록 화면과 같은 읽기(캐시 "records")와 같은
   사본을 쓴다. 읽는 동안은 undefined, 읽지 못하면 빈 Map: 화면은 그림 없이 그대로 선다. 돌아온 화면은 지난 답으로 바로 그린다. */
let seen;
export async function readEventWinners(data, admin = false) {
  const [records, { buildNormalizedRecordsProjection }, { loadRecordsPokemonDirectory }] = await Promise.all([
    import("../../services/normalizedRecordsService.js"), import("../../services/normalizedRecordsProjection.js"), import("../../services/recordsPokemon.js"),
  ]);
  if (!records.normalizedRecordsReadEnabled()) return new Map();
  const [raw, directory] = await Promise.all([
    freshRead("records", records.fetchNormalizedRecordsSnapshot, admin ? 0 : 60_000), loadRecordsPokemonDirectory().catch(() => null),
  ]);
  const winners = eventWinners(buildNormalizedRecordsProjection(data, raw, directory).archives);
  const drawn = party => party.map(m => ({ name: m.name, img: spriteUrl(m.sprite) })).filter(m => m.img);
  for (const w of winners.values()) { w.party = drawn(w.party); w.parties = new Map([...w.parties].map(([name, six]) => [name, drawn(six)])); }
  return winners;
}
export function useEventWinners(data, admin = false) {
  const [won, setWon] = useState(seen);
  useEffect(() => {
    let on = true;
    readEventWinners(data, admin).then(next => { seen = next; if (on) setWon(next); }, error => { console.warn("event winners read failed", error); if (on) setWon(prev => prev || new Map()); });
    return () => { on = false; };
  }, [data]);
  return won;
}
