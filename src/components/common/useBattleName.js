import { useCallback, useEffect, useState } from "react";
import { readBattleName, saveBattleName, subscribeBattleName } from "../../services/battleIdentity.js";

/**
 * 배틀과 도전 공통 닉네임 훅. localStorage와 탭/화면 간 변경 이벤트를 동기화한다.
 */
export function useBattleName(defaultName = "") {
  const [name, setNameState] = useState(() => readBattleName() || String(defaultName || ""));

  useEffect(() => subscribeBattleName(() => {
    setNameState(readBattleName());
  }), []);

  useEffect(() => {
    if (!name && defaultName && !readBattleName()) {
      setNameState(String(defaultName));
    }
  }, [defaultName]);

  const setName = useCallback(next => {
    const value = typeof next === "function" ? next(readBattleName()) : next;
    const text = String(value ?? "");
    setNameState(text);
    saveBattleName(text);
  }, []);

  return [name, setName];
}
