import { useEffect, useState } from "react";
import { loadChampions, seenChampions } from "../home/homeFacts.js";

/* 역대 챔피언과 그 파티(최신이 앞): 홈과 같은 읽기와 같은 기억을 쓴다. 읽지 못하면 빈 목록이고, 화면은 그 자리 없이 선다. */
export function useChampions(data, admin = false) {
  const [rows, setRows] = useState(() => seenChampions() || []);
  useEffect(() => {
    let on = true;
    loadChampions(data || {}, admin).then(next => { if (on) setRows(next); }, error => console.warn("champions read failed", error));
    return () => { on = false; };
  }, [data]);
  return rows;
}
