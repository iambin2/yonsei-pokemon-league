/* 배틀과 도전 컨텐츠(친선전, 컴퓨터 배틀, 도전의 탑, 등반전, 월드 토너먼트)의 공통 닉네임과 기기 게스트 토큰.
   한곳에 저장하고 변경을 알려(BATTLE_NAME_EVENT), 어느 화면에서 닉네임을 정해도 다른 배틀과 도전 화면이 같은 이름을 쓴다. */
import { readStorageJson, removeStorageKey, writeStorageJson } from "./localJson.js";

export const BATTLE_NAME_MAX = 20;
export const BATTLE_NAME_EVENT = "ypl-battle-name";

const NAME_KEY = "ypl-battle:name";
const LEGACY_NAME_KEYS = ["ypl-battle:tower:name", "ypl-cup-guest-name", "ypl-battle:wt:name"];
const GUEST_TOKEN_KEY = "ypl-cup-guest-token";

const defaultStorage = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};

function readRawName(key, storage) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return "";
    if (raw.startsWith("\"")) {
      const parsed = JSON.parse(raw);
      return typeof parsed === "string" ? parsed : "";
    }
    return raw;
  } catch {
    return "";
  }
}

export const cleanBattleName = name => String(name ?? "").trim().slice(0, BATTLE_NAME_MAX);

export function readBattleName(storage = defaultStorage()) {
  if (!storage) return "";
  const direct = readRawName(NAME_KEY, storage);
  if (direct) return direct.slice(0, BATTLE_NAME_MAX);
  for (const legacy of LEGACY_NAME_KEYS) {
    const found = readRawName(legacy, storage);
    if (found) return found.slice(0, BATTLE_NAME_MAX);
  }
  return "";
}

export function saveBattleName(name, storage = defaultStorage()) {
  if (!storage) return;
  const next = String(name ?? "").slice(0, BATTLE_NAME_MAX);
  try {
    if (next) storage.setItem(NAME_KEY, next);
    else storage.removeItem(NAME_KEY);
  } catch { /* ignore storage quota errors */ }
  if (storage === defaultStorage() && typeof window !== "undefined") {
    window.dispatchEvent(new Event(BATTLE_NAME_EVENT));
  }
}

export function subscribeBattleName(fn) {
  if (typeof window === "undefined") return () => {};
  const onEvent = () => fn();
  const onStorage = e => { if (!e.key || e.key === NAME_KEY) fn(); };
  window.addEventListener(BATTLE_NAME_EVENT, onEvent);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(BATTLE_NAME_EVENT, onEvent);
    window.removeEventListener("storage", onStorage);
  };
}

export function hasGuestToken(storage = defaultStorage()) {
  return Boolean(readStorageJson(GUEST_TOKEN_KEY, null, storage));
}

export function getGuestToken(storage = defaultStorage()) {
  const held = readStorageJson(GUEST_TOKEN_KEY, null, storage);
  if (held && String(held).length >= 16) return held;
  const next = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  if (storage) writeStorageJson(GUEST_TOKEN_KEY, next, storage);
  return next;
}

export function clearGuestToken(storage = defaultStorage()) {
  if (storage) removeStorageKey(GUEST_TOKEN_KEY, storage);
}
