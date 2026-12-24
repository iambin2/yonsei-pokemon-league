import { t } from "../i18n/t.js";
import { typeName } from "./teamBuilderCore.js";
import { TYPE_OPTIONS } from "../data/teamBuilderCupRules.js";

/* ============================== 칭호의 소인 (DESIGN.md "Titles and hall of fame") ==============================
   모든 칭호는 잉크 하나로 찍은 소인이다. 타입 엑스퍼트는 게임의 그 타입 문양과 타입의 결, 지방 엘리트는 제 명소에 선 그 지방의 전설,
   파트너는 그 포켓몬, 챔피언은 월계관 안의 왕관과 방패의 로마 숫자, 그 밖의 칭호는 제 장면이나 운영자가 고른 색과 장식(없으면 이름과 설명에서 자동 추천).
   문장은 칭호 항목의 look 에 산다 { bands: [타입 id], device?: 장식 id, pokemon?: 포켓몬 이름, text?: 짧은 글자, mark?: "mega", en?: 테두리의 영문 }.
   잉크는 첫 색이다. 여기서는 표현만 정하고 기록은 건드리지 않는다. 그림은 titleArt.js, 찍는 일은 titleMedal.js. */

export const TITLE_TYPES = TYPE_OPTIONS.map(({ id, korean }) => ({ id, korean }));
const TYPE_IDS = new Set(TITLE_TYPES.map(type => type.id));
const VIVID_TYPES = TITLE_TYPES.map(t => t.id).filter(id => id !== "normal");

/* 지방, 세대 순서대로 (titleArt.js 의 REGION 이 같은 이름으로 새긴다) */
export const REGIONS = ["관동", "성도", "호연", "신오", "하나", "칼로스", "알로라", "가라르", "히스이", "팔데아"]; // i18n-keep: 저장된 칭호와 소인의 열쇠(화면은 regionName)

export const MAX_BANDS = 3;
export const MAX_TEXT = 4;
export const MAX_EN = 22;
export const TITLE_MARKS = ["mega"];

/* 운영자가 고를 수 있는 장식 (그린 것만). 없으면 색의 타입 문양이 선다. */
export const TITLE_DEVICES = [
  // 범용 장식 (새 칭호 제작과 자동 추천용)
  ["trophy", "트로피"], ["laurel", "월계관"], ["sword", "검"], ["shield", "방패"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  ["sun", "태양"], ["moon", "초승달"], ["snowflake", "눈꽃"], ["blossom", "벚꽃"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  ["bolt", "번개"], ["wing", "날개"], ["gem", "보석"], ["dice", "주사위"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  ["hourglass", "모래시계"], ["heart", "하트"], ["note", "음표"], ["flag", "깃발"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  ["target", "과녁"], ["compass", "나침반"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  // 기존 고유 칭호 장식
  ["hangul", "끝말잇기 글자판"], ["nova", "별 속의 코스모그"], ["rookie", "폭포의 잉어킹"], ["n151", "리자몽과 151"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  ["torch", "우라오스"], ["sprout", "치고마"], ["bus", "버스를 든 괴력몬"], ["indigo", "푸른 갸라도스"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
  ["paw", "발자국"], ["engineering", "톱니 속의 플라스크와 칩"], ["monkey", "세 원숭이"], ["tower", "탑 위의 피카츄"], // i18n-keep: 관리자만 봄(칭호 편집기의 장식 이름)
];
const DEVICE_IDS = new Set(TITLE_DEVICES.map(([id]) => id));
const FALLBACK_DEVICES = [
  "trophy", "laurel", "sword", "shield", "sun", "moon", "snowflake", "blossom",
  "bolt", "wing", "gem", "dice", "hourglass", "heart", "note", "flag", "target", "compass",
];

/* 운영자가 문장을 고르기 전의 기본 문장. 뜻은 운영진에게 들은 대로(2026-11-12, 11-13):
   끝말잇기는 한글날의 대회(기라티나, 나무지기의 이음), 몽키매직은 세 원숭이(풀, 불꽃, 물), 전화기는 전자공학, 화학공학, 기계공학의 준말(전화를 거는 기계가
   아니다)로 그 세 모노타입 팀, 초신성은 뉴비 대회의 우승, RED 는 1세대 151마리만 쓴 대회, 스승과 제자는 팀전 멘토와 멘티(우라오스와 치고마).
   슈퍼루키는 폭포를 오르는 잉어킹이고 청출어람은 그가 된 푸른 갸라도스(쪽에서 나온 푸른색이 쪽보다 푸르다), 버스 드라이버는 팀을 태운 버스를 드는 괴력몬. */
const PRESETS = {
  끝말잇기: { bands: ["psychic"], device: "hangul", en: "WORD CHAIN" },
  몽키매직: { bands: ["grass"], device: "monkey", en: "MONKEY MAGIC" },
  전화기: { bands: ["electric"], device: "engineering", en: "ENGINEERS" },
  초신성: { bands: ["dragon"], device: "nova", en: "SUPERNOVA" },
  메가진화의계승자: { bands: [], mark: "mega", en: "HEIR TO MEGA EVOLUTION" },
  RED: { bands: ["fire"], device: "n151", en: "RED" },
  슈퍼루키: { bands: ["ice"], device: "rookie", en: "SUPER ROOKIE" },
  버스드라이버: { bands: ["steel"], device: "bus", en: "BUS DRIVER" },
  청출어람: { bands: ["water"], device: "indigo", en: "BEYOND THE MASTER" },
  스승: { bands: ["fighting"], device: "torch", en: "MENTOR" },
  제자: { bands: ["grass"], device: "sprout", en: "PUPIL" },
  // 도전의 탑의 달 1위(tower_history.sql streak_month_tops), 운영 화면에서 달마다 준다
  탑의정상: { bands: ["dragon"], device: "tower", en: "TOWER SUMMIT" },
};
const nameKey = name => String(name || "").replace(/\s+/g, "");
/* the ring is set in Latin capitals (Albert Sans): anything else is left out */
export const latinName = value => String(value || "").toUpperCase().replace(/[^A-Z0-9 &'.-]/g, "").replace(/\s+/g, " ").trimStart().slice(0, MAX_EN);
const trimText = value => [...String(value || "").trim()].slice(0, MAX_TEXT).join("");

/* 저장할 수 있는 문장만 남긴다: 알려진 타입 1~3개, 그린 장식/포켓몬 실루엣/짧은 글자 하나, 또는 메가 문양. */
export function normalizeTitleLook(look) {
  if (!look || typeof look !== "object") return null;
  const mark = TITLE_MARKS.includes(look.mark) ? look.mark : null;
  const bands = (Array.isArray(look.bands) ? look.bands : []).filter(id => TYPE_IDS.has(id)).slice(0, MAX_BANDS);
  if (!bands.length && mark !== "mega") return null;
  const said = latinName(look.en).trim(), en = said ? { en: said } : {};
  if (mark) return { bands: [], mark, ...en };
  const pokemon = typeof look.pokemon === "string" ? look.pokemon.trim() : "";
  if (pokemon) return { bands, pokemon, ...en };
  const text = typeof look.text === "string" ? trimText(look.text) : "";
  if (text) return { bands, text, ...en };
  return { bands, ...(DEVICE_IDS.has(look.device) ? { device: look.device } : {}), ...en };
}

export function titleLook(item) {
  return normalizeTitleLook(item?.look) || normalizeTitleLook(PRESETS[nameKey(item?.name)]) || { bands: ["normal"] };
}

/* ---------- 자동 추천: 이름과 설명만으로 어울리고 기존 칭호와 겹치지 않는 문장을 고른다 ---------- */
const LOOK_SIG = look => {
  const norm = normalizeTitleLook(look);
  if (!norm) return "";
  // the ink is the first colour; only a seal of type symbols shows the others
  return JSON.stringify([norm.device || norm.pokemon || norm.text ? norm.bands.slice(0, 1) : norm.bands, norm.device || "", norm.pokemon || "", norm.text || "", norm.mark || ""]);
};

const hashText = text => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/* 컨셉 키워드 사전: 이름이나 설명에서 어울리는 장식과 기본 타입 색을 찾는다 */
const SUGGEST_RULES = [
  { pattern: /벚꽃|봄맞이|봄철|개화|꽃잎|봄날|스프링|spring|blossom/i, device: "blossom", bands: ["fairy", "grass"] },
  { pattern: /겨울|눈꽃|눈사람|크리스마스|성탄|빙결|서리|한파|윈터|winter|snow/i, device: "snowflake", bands: ["ice"] },
  { pattern: /여름|태양|한여름|바캉스|해변|바다|해수욕|서머|summer|solar|sun/i, device: "sun", bands: ["water", "fire"] },
  { pattern: /가을|단풍|추석|수확|어텀|autumn|fall/i, device: "laurel", bands: ["fire", "ground"] },
  { pattern: /랜덤|무작위|주사위|운빨|뽑기|가챠|드래프트|random|dice|luck/i, device: "dice", bands: ["psychic", "fairy"] },
  { pattern: /번개|스피드|속전|쾌속|질주|블리츠|초고속|speed|blitz|flash/i, device: "bolt", bands: ["electric"] },
  { pattern: /할로윈|halloween/i, device: "moon", bands: ["ghost", "dark"] },
  { pattern: /밤|초승달|보름달|월식|야간|달빛|황혼|미드나잇|moon|lunar|night/i, device: "moon", bands: ["dark", "ghost"] },
  { pattern: /우주|은하|성운|유성|신성|별빛|스타|nova|star|galaxy/i, device: "nova", bands: ["psychic", "dragon"] },
  { pattern: /하늘|날개|비상|창공|바람|자유|wing|sky|wind/i, device: "wing", bands: ["flying"] },
  { pattern: /보석|다이아|루비|사파이어|에메랄드|크리스탈|보물|이로치|반짝|gem|crystal|shiny/i, device: "gem", bands: ["fairy", "rock"] },
  { pattern: /검객|결투|검|전사|격돌|승부|대결|토너먼트|배틀|duel|sword|clash/i, device: "sword", bands: ["fighting", "steel"] },
  { pattern: /방패|수비|방어|철벽|수호|가드|막이|shield|guard|wall/i, device: "shield", bands: ["steel", "rock"] },
  { pattern: /시간|마라톤|연승|기념|역사|연대기|모래시계|타임|time|streak|marathon/i, device: "hourglass", bands: ["steel", "psychic"] },
  { pattern: /팀전|우정|커플|듀오|페어(?!리)|유대|동료|협력|하트|사랑|발렌타인|heart|bond|duo|pair/i, device: "heart", bands: ["fairy", "fire"] },
  { pattern: /축제|페스티벌|파티|음악|노래|콘서트|음표|festival|music|party/i, device: "note", bands: ["electric", "fairy"] },
  { pattern: /깃발|정복|원정|점령|레이드|개척|선봉|flag|raid|conquest/i, device: "flag", bands: ["fire", "fighting"] },
  { pattern: /과녁|저격|명중|정밀|스나이퍼|원샷|target|sniper|ace/i, device: "target", bands: ["steel", "fire"] },
  { pattern: /모험|탐험|항해|나침반|입문|신입|뉴비|루키|rookie|adventure|compass/i, device: "compass", bands: ["water", "grass"] },
  { pattern: /한글|국어|퀴즈|끝말|독서|도감|지식|quiz|book/i, device: "hangul", bands: ["psychic"] },
  { pattern: /탑|등반|정상|tower/i, device: "tower", bands: ["dragon"] },
  { pattern: /전설|명예|마스터|그랜드|위업|영웅|달인|월계관|legend|master|grand/i, device: "laurel", bands: ["dragon", "steel"] },
  { pattern: /우승|트로피|챔프|최강|왕중왕|제패|올스타|컵|trophy|champ|cup/i, device: "trophy", bands: ["dragon", "fire"] },
];

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matchPokemonInText(text, pokemonList) {
  if (!text || !Array.isArray(pokemonList) || !pokemonList.length) return null;
  const sorted = [...pokemonList]
    .filter(p => p && p.displayName)
    .sort((a, b) => b.displayName.length - a.displayName.length);
  for (const p of sorted) {
    const name = String(p.displayName).trim();
    if (!name) continue;
    if (name.length === 1) {
      if (new RegExp(`(?:^|\\s)${escapeRegExp(name)}(?:$|\\s|컵|배|전|의)`).test(text)) return p; // i18n-keep: 운영자가 쓴 칭호 이름을 읽는다
    } else if (text.includes(name)) {
      return p;
    }
  }
  return null;
}

function matchTypesInText(text) {
  const found = [];
  for (const t of TITLE_TYPES) {
    if (t.korean.length === 1) {
      // 1-char Korean types (물, 풀, 독, 땅, 악): require clear boundary or common compound
      if (new RegExp(`(?:^|[\\s/·,+])${t.korean}(?:타입|모노|컵|배|전|속성|[\\s/·,+]|$)`).test(text)) found.push(t.id); // i18n-keep: 운영자가 쓴 칭호 이름을 읽는다
    } else if (text.includes(t.korean)) {
      found.push(t.id);
    }
    if (found.length >= MAX_BANDS) break;
  }
  return found;
}

function extractShortToken(name) {
  const clean = String(name || "").trim();
  const season = clean.match(/\b(S\d{1,2}|[1-9]\d?v[1-9]\d?|MVP|ACE|PRO|TOP\d)\b/i);
  if (season) return season[1].toUpperCase().slice(0, MAX_TEXT);
  const numbered = clean.match(/(\d{1,4})(?:\s*(?:회|승|연승|주년|기|세대|강|인))/);
  if (numbered) return numbered[1].slice(0, MAX_TEXT);
  const bareNum = clean.match(/(?:^|\s)(\d{2,4})(?:\s|$)/);
  if (bareNum) return bareNum[1].slice(0, MAX_TEXT);
  return "";
}

function avoidCollision(candidate, seedText, existingLooks) {
  const used = new Set((existingLooks || []).map(LOOK_SIG).filter(Boolean));
  if (!used.size || !used.has(LOOK_SIG(candidate))) return candidate;
  const h = hashText(seedText || "title");
  // First try rotating bands while preserving the chosen device / pokemon / text
  for (let i = 0; i < VIVID_TYPES.length; i++) {
    const band = VIVID_TYPES[(h + i) % VIVID_TYPES.length];
    const next = normalizeTitleLook({ ...candidate, bands: [band] });
    if (next && !used.has(LOOK_SIG(next))) return next;
  }
  // Then try rotating both device and color
  for (let d = 0; d < FALLBACK_DEVICES.length; d++) {
    for (let i = 0; i < VIVID_TYPES.length; i++) {
      const next = normalizeTitleLook({
        bands: [VIVID_TYPES[(h + i) % VIVID_TYPES.length]],
        device: FALLBACK_DEVICES[(h + d) % FALLBACK_DEVICES.length],
      });
      if (next && !used.has(LOOK_SIG(next))) return next;
    }
  }
  return candidate;
}

export function suggestTitleLook({ name = "", desc = "", pokemonList = [], existingLooks = [] } = {}) {
  const cleanName = String(name || "").trim();
  const cleanDesc = String(desc || "").trim();
  const fullText = `${cleanName} ${cleanDesc}`.trim();
  if (!fullText) return { bands: ["normal"] };

  // 1. Known preset
  const preset = normalizeTitleLook(PRESETS[nameKey(cleanName)]);
  if (preset) return preset;

  // 2. Pokémon name in title or description -> Pokémon silhouette on its type color
  const matchedMon = matchPokemonInText(cleanName, pokemonList) || matchPokemonInText(cleanDesc, pokemonList);
  if (matchedMon) {
    const monType = TYPE_IDS.has(matchedMon.type) ? matchedMon.type : "normal";
    return avoidCollision({ bands: [monType], pokemon: matchedMon.displayName }, cleanName, existingLooks);
  }

  // 3. Explicit types + concept keywords
  const explicitTypes = matchTypesInText(fullText);
  const concept = SUGGEST_RULES.find(rule => rule.pattern.test(cleanName))
    || SUGGEST_RULES.find(rule => rule.pattern.test(cleanDesc));

  if (explicitTypes.length && concept) {
    return avoidCollision({ bands: explicitTypes, device: concept.device }, cleanName, existingLooks);
  }
  if (explicitTypes.length) {
    return avoidCollision({ bands: explicitTypes }, cleanName, existingLooks);
  }
  if (concept) {
    return avoidCollision({ bands: concept.bands, device: concept.device }, cleanName, existingLooks);
  }

  // 4. Short numeral or code monogram (e.g. 100승, S6, 2v2, MVP)
  const token = extractShortToken(cleanName);
  const h = hashText(cleanName || fullText);
  if (token) {
    const band = VIVID_TYPES[h % VIVID_TYPES.length];
    return avoidCollision({ bands: [band], text: token }, cleanName, existingLooks);
  }

  // 5. Deterministic fallback: vivid type color + general device (never bland normal monochrome)
  const band = VIVID_TYPES[h % VIVID_TYPES.length];
  const device = FALLBACK_DEVICES[(h >>> 5) % FALLBACK_DEVICES.length];
  return avoidCollision({ bands: [band], device }, cleanName, existingLooks);
}

/* the site's own title words in the reader's language (2026-12-01). A title is stored and matched by its Korean name, so the names stay
   as they are and these say them on the seals and sheets: a type or region title by its type or region, and the seed's group names,
   rules and the titles the code names; a name an operator wrote stays as written. */
const REGION_WORD = {
  관동: () => t("관동"), 성도: () => t("성도"), 호연: () => t("호연"), 신오: () => t("신오"), 하나: () => t("하나"),
  칼로스: () => t("칼로스"), 알로라: () => t("알로라"), 가라르: () => t("가라르"), 히스이: () => t("히스이"), 팔데아: () => t("팔데아"),
};
export const regionName = region => REGION_WORD[region]?.() ?? region;
export const typeWord = id => typeName(TYPE_OPTIONS.find(type => type.id === id)) || id;
const OWN_WORDS = {
  "역대 챔피언": () => t("역대 챔피언"),
  "타입 엑스퍼트": () => t("타입 엑스퍼트"),
  "지방 엘리트": () => t("지방 엘리트"),
  "파트너": () => t("파트너"),
  "기타 칭호": () => t("기타 칭호"),
  "이벤트 칭호": () => t("이벤트 칭호"),
  "챔피언스 시리즈 우승": () => t("챔피언스 시리즈 우승"),
  "같은 타입만 사용해서 개인전 4강 이상 진출": () => t("같은 타입만 사용해서 개인전 4강 이상 진출"),
  "같은 세대의 포켓몬만 사용해서 개인전 4강 이상 진출": () => t("같은 세대의 포켓몬만 사용해서 개인전 4강 이상 진출"),
  "같은 포켓몬으로 2회 이상 우승": () => t("같은 포켓몬으로 2회 이상 우승"),
  "특수 조건을 달성한 트레이너에게 주어지는 칭호": () => t("특수 조건을 달성한 트레이너에게 주어지는 칭호"),
  "파이컵 라이트 등 이벤트 대회 우승": () => t("파이컵 라이트 등 이벤트 대회 우승"),
  "루키 리그 우승": () => t("루키 리그 우승"),
  "전승으로 팀전 우승": () => t("전승으로 팀전 우승"),
  "팀전 멘티로 참여하여 전승우승": () => t("팀전 멘티로 참여하여 전승우승"),
  "팀전 멘토로 참여": () => t("팀전 멘토로 참여"),
  "팀전 멘티로 참여": () => t("팀전 멘티로 참여"),
  "도전의 탑 달 1위": () => t("도전의 탑 달 1위"),
  "슈퍼루키": () => t("슈퍼루키"),
  "버스 드라이버": () => t("버스 드라이버"),
  "버스드라이버": () => t("버스 드라이버"),
  "탑의 정상": () => t("탑의 정상"),
  "끝말잇기": () => t("끝말잇기"),
  "몽키매직": () => t("몽키매직"),
  "전화기": () => t("전화기"),
  "초신성": () => t("초신성"),
  "메가진화의 계승자": () => t("메가진화의 계승자"),
  "청출어람": () => t("청출어람"),
  "스승": () => t("스승"),
  "제자": () => t("제자"),
};
const EXPERT = /엑스퍼트$/, ELITE = /엘리트$/;
export function titleWord(text) {
  const said = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!said) return text;
  if (OWN_WORDS[said]) return OWN_WORDS[said]();
  const type = EXPERT.test(said) && typeOfTitle(said);
  if (type) return t("{0} 엑스퍼트", [typeWord(type)]);
  const region = ELITE.test(said) && regionOfTitle(said);
  if (region) return t("{0} 엘리트", [regionName(region)]);
  return text;
}

/* 이름에서 분류의 꼬리를 덜어낸 열쇠: "물 엑스퍼트" → "물", "성도 엘리트" → "성도", "3대 챔피언"/"초대 챔피언" → 3/1 */
export const typeOfTitle = name => TITLE_TYPES.find(type => String(name || "").replace(/\s*엑스퍼트$/, "").trim() === type.korean)?.id || null;
export const regionOfTitle = name => REGIONS.find(region => String(name || "").replace(/\s*엘리트$/, "").trim() === region) || null;
export function generationOfTitle(name) {
  const text = String(name || "").trim();
  if (/^초대/.test(text)) return 1;
  const n = parseInt(text, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/* ---------- 소인 한 개의 설계도 (titleArt.js 가 새긴다). 색은 타입 id 로만 적고, 실제 색은 그릴 때 토큰에서 읽는다. ---------- */
export const typeMedal = id => ({ glyphs: [id], enamel: [id] });
export const regionMedal = region => ({ scene: region });
/* 파트너는 제 타입의 잉크로 새긴 그 포켓몬(picture: 그 그림의 주소). 그림을 모르면 발자국 */
export const partnerMedal = (type, picture) => {
  const t = TYPE_IDS.has(type) ? type : "normal";
  return picture ? { partner: picture, enamel: [t] } : { device: "paw", enamel: [t] };
};
/* 챔피언은 시즌과 상관없이 모두 같은 왕관과 방패에 그 대의 로마 숫자 */
export const championMedal = generation => ({ champ: { gen: generation } });

export function ownMedal(item, { pokemonPicture, pokemonList, existingLooks } = {}) {
  const explicit = normalizeTitleLook(item?.look) || normalizeTitleLook(PRESETS[nameKey(item?.name)]);
  const look = explicit || (item?.name ? suggestTitleLook({ name: item.name, desc: item.desc, pokemonList, existingLooks }) : { bands: ["normal"] });
  // the ring says the title's English name: the operators', the preset's, or the name itself when it is Latin
  const own = String(item?.name || "").trim(), said = look.en || normalizeTitleLook(PRESETS[nameKey(own)])?.en || (/^[\x20-\x7E]+$/.test(own) ? latinName(own).trim() : ""), en = said ? { en: said } : {};
  if (look.mark === "mega") return { mark: "mega", ...en };
  if (look.pokemon) {
    const picture = typeof pokemonPicture === "function" ? pokemonPicture(look.pokemon) : "";
    return picture ? { partner: picture, enamel: look.bands, ...en } : { device: "paw", enamel: look.bands, ...en };
  }
  if (look.text) return { text: look.text, enamel: look.bands, ...en };
  return look.device ? { device: look.device, enamel: look.bands, ...en } : { glyphs: look.bands, enamel: look.bands, ...en };
}
