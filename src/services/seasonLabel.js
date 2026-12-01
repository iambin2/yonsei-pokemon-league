/* 영문 시즌 라벨(CLASSIC SEASON 1, YPL SEASON 2)을 한국어 표기로 바꾼다. */
import { lang } from "../i18n/lang.js";
import { t } from "../i18n/t.js";

export function displaySeasonLabel(label) {
  const said = String(label || "").trim().replace(/\bCLASSIC\b/gi, t("클래식")).replace(/\bSEASON\b/gi, t("시즌"));
  // a season stored in Korean ("YPL 시즌 3") keeps its name and says its two fixed words in the reader's language
  if (lang() === "ko") return said;
  const local = said.replace(/클래식/g, t("클래식")).replace(/시즌/g, t("시즌")); // i18n-keep: reads stored words
  // Japanese sets the words close: "YPLシーズン3", "クラシックシーズン4"
  return lang() === "ja" ? local.replace(new RegExp(`\\s*(${t("클래식")}|${t("시즌")})\\s*`, "g"), "$1") : local;
}

/* "초대", "6대", "6대 챔피언" → 세대 번호. 못 읽으면 0. 홈이 이것만 쓰려고 명예의 전당 모듈(팀 빌더 데이터까지)을 끌고 오지 않게 여기 둔다. */
export function generationNumberFromLegacyLabel(label) {
  const stored = String(label || "").trim();
  if (stored === "초대") return 1; // i18n-keep: reads a stored label
  const number = Number(stored.match(/\d+/)?.[0]);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

/* 화면의 세대 표기는 숫자 하나로: "초대", "6대", "6대 챔피언" → "1대", "6대". 못 읽으면 받은 말에서 "챔피언"만 뗀다.
   저장된 값은 그대로 두고 보여 줄 때만 바꾼다. */
export function generationText(label) {
  const bare = String(label || "").replace(/\s*챔피언\s*$/, "").trim();
  const number = generationNumberFromLegacyLabel(bare);
  return number ? `${number}대` : bare; // i18n-keep: compared as data (TitlesPage) and parsed (RecordsPage); screens say it through t()
}
