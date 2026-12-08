// 월드 토너먼트 66 National Dex 기믹 보장 6슬롯 3지선다 드래프트 풀 및 팀 조립/보상 유틸리티.
// - 슬롯 0: 메가진화 에이스 (메가스톤 보유)
// - 슬롯 1: Z기술 돌파 요원 (기술 타입과 일치하는 Z크리스탈 보유)
// - 슬롯 2~5: 전술 코어 4슬롯 (해저드/피벗/스위퍼/브레이커 균형, 테라스탈/다이맥스 즉시 활용 가능)
import { toID } from "./battleLog.js";

const mon = (species, item, ability, moves, nature, evs, teraType, role, gimmickTag) => ({
  species,
  item,
  ability,
  moves,
  nature,
  evs,
  level: 50,
  dynamaxLevel: 0,
  teraType,
  role,
  gimmickTag,
});

export const MEGA_POOL = [
  mon("Scizor", "Scizorite", "Technician", ["Bullet Punch", "U-turn", "Knock Off", "Swords Dance"], "Adamant", { hp: 248, atk: 252, spd: 8 }, "Steel", "mega", "mega"),
  mon("Lopunny", "Lopunnite", "Limber", ["Fake Out", "Return", "Close Combat", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting", "mega", "mega"),
  mon("Metagross", "Metagrossite", "Clear Body", ["Meteor Mash", "Earthquake", "Ice Punch", "Bullet Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel", "mega", "mega"),
  mon("Charizard", "Charizardite X", "Blaze", ["Dragon Dance", "Flare Blitz", "Dragon Claw", "Roost"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire", "mega", "mega"),
  mon("Gardevoir", "Gardevoirite", "Trace", ["Hyper Voice", "Psyshock", "Focus Blast", "Calm Mind"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fairy", "mega", "mega"),
  mon("Gallade", "Galladite", "Sharpness", ["Close Combat", "Psycho Cut", "Triple Axel", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting", "mega", "mega"),
  mon("Tyranitar", "Tyranitarite", "Sand Stream", ["Dragon Dance", "Stone Edge", "Crunch", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying", "mega", "mega"),
  mon("Garchomp", "Garchompite", "Rough Skin", ["Scale Shot", "Earthquake", "Fire Fang", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire", "mega", "mega"),
  mon("Alakazam", "Alakazite", "Magic Guard", ["Psychic", "Focus Blast", "Shadow Ball", "Nasty Plot"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fairy", "mega", "mega"),
  mon("Lucario", "Lucarionite", "Justified", ["Close Combat", "Meteor Mash", "Bullet Punch", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel", "mega", "mega"),
  mon("Gyarados", "Gyaradosite", "Intimidate", ["Dragon Dance", "Waterfall", "Crunch", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Dark", "mega", "mega"),
  mon("Latias", "Latiasite", "Levitate", ["Calm Mind", "Psyshock", "Draco Meteor", "Recover"], "Timid", { hp: 248, def: 8, spe: 252 }, "Steel", "mega", "mega"),
  mon("Mawile", "Mawilite", "Intimidate", ["Play Rough", "Sucker Punch", "Iron Head", "Swords Dance"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Fairy", "mega", "mega"),
  mon("Pinsir", "Pinsirite", "Hyper Cutter", ["Swords Dance", "Return", "Close Combat", "Quick Attack"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying", "mega", "mega"),
];

export const ZMOVE_POOL = [
  mon("Greninja", "Waterium Z", "Protean", ["Hydro Pump", "Dark Pulse", "Ice Beam", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water", "zmove", "zmove"),
  mon("Tapu Lele", "Psychium Z", "Psychic Surge", ["Psychic", "Moonblast", "Focus Blast", "Calm Mind"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Psychic", "zmove", "zmove"),
  mon("Kommo-o", "Dragonium Z", "Bulletproof", ["Clanging Scales", "Close Combat", "Flamethrower", "Clangorous Soul"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel", "zmove", "zmove"),
  mon("Volcarona", "Firium Z", "Flame Body", ["Quiver Dance", "Fire Blast", "Giga Drain", "Bug Buzz"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Grass", "zmove", "zmove"),
  mon("Kartana", "Grassium Z", "Beast Boost", ["Leaf Blade", "Sacred Sword", "Knock Off", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel", "zmove", "zmove"),
  mon("Zapdos", "Electrium Z", "Static", ["Thunderbolt", "Hurricane", "Heat Wave", "Roost"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel", "zmove", "zmove"),
  mon("Hydreigon", "Darkinium Z", "Levitate", ["Dark Pulse", "Draco Meteor", "Earth Power", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel", "zmove", "zmove"),
  mon("Heatran", "Firium Z", "Flash Fire", ["Magma Storm", "Earth Power", "Flash Cannon", "Taunt"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Grass", "zmove", "zmove"),
  mon("Landorus-Therian", "Flyinium Z", "Intimidate", ["Earthquake", "Fly", "Stone Edge", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying", "zmove", "zmove"),
  mon("Tornadus-Therian", "Flyinium Z", "Regenerator", ["Hurricane", "Focus Blast", "Heat Wave", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel", "zmove", "zmove"),
  mon("Gengar", "Ghostium Z", "Cursed Body", ["Shadow Ball", "Sludge Wave", "Focus Blast", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost", "zmove", "zmove"),
  mon("Mimikyu", "Fairium Z", "Disguise", ["Play Rough", "Shadow Claw", "Shadow Sneak", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fairy", "zmove", "zmove"),
  mon("Primarina", "Waterium Z", "Liquid Voice", ["Hydro Pump", "Moonblast", "Hyper Voice", "Calm Mind"], "Modest", { hp: 168, spa: 252, spe: 88 }, "Water", "zmove", "zmove"),
];

export const CORE_POOL = [
  // Hazard & Lead/Tank
  mon("Ferrothorn", "Rocky Helmet", "Iron Barbs", ["Stealth Rock", "Power Whip", "Gyro Ball", "Leech Seed"], "Relaxed", { hp: 252, def: 252, spd: 4 }, "Water", "hazard", "tera"),
  mon("Ting-Lu", "Leftovers", "Vessel of Ruin", ["Stealth Rock", "Earthquake", "Ruination", "Whirlwind"], "Careful", { hp: 252, def: 4, spd: 252 }, "Poison", "hazard", "tera"),
  mon("Hippowdon", "Leftovers", "Sand Stream", ["Stealth Rock", "Earthquake", "Slack Off", "Whirlwind"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water", "hazard", "tera"),
  mon("Skarmory", "Rocky Helmet", "Sturdy", ["Spikes", "Body Press", "Roost", "Whirlwind"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water", "hazard", "tera"),
  mon("Garganacl", "Leftovers", "Purifying Salt", ["Salt Cure", "Stealth Rock", "Recover", "Protect"], "Careful", { hp: 252, def: 4, spd: 252 }, "Fairy", "hazard", "tera"),
  mon("Great Tusk", "Heavy-Duty Boots", "Protosynthesis", ["Headlong Rush", "Close Combat", "Rapid Spin", "Stealth Rock"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel", "hazard", "tera"),
  mon("Clefable", "Leftovers", "Magic Guard", ["Moonblast", "Stealth Rock", "Soft-Boiled", "Thunder Wave"], "Bold", { hp: 252, def: 252, spd: 4 }, "Water", "hazard", "tera"),
  mon("Excadrill", "Focus Sash", "Mold Breaker", ["Stealth Rock", "Earthquake", "Iron Head", "Rapid Spin"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground", "hazard", "tera"),
  mon("Archaludon", "Assault Vest", "Stamina", ["Draco Meteor", "Flash Cannon", "Body Press", "Thunderbolt"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Fairy", "hazard", "tera"),

  // Pivot & Cycle
  mon("Toxapex", "Black Sludge", "Regenerator", ["Scald", "Toxic", "Haze", "Recover"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fairy", "pivot", "tera"),
  mon("Corviknight", "Rocky Helmet", "Pressure", ["Brave Bird", "Body Press", "U-turn", "Roost"], "Impish", { hp: 252, def: 252, spd: 4 }, "Dragon", "pivot", "tera"),
  mon("Gliscor", "Toxic Orb", "Poison Heal", ["Earthquake", "Protect", "Toxic", "U-turn"], "Impish", { hp: 244, def: 200, spe: 64 }, "Water", "pivot", "tera"),
  mon("Rotom-Wash", "Leftovers", "Levitate", ["Volt Switch", "Hydro Pump", "Will-O-Wisp", "Pain Split"], "Bold", { hp: 252, def: 252, spd: 4 }, "Steel", "pivot", "tera"),
  mon("Incineroar", "Heavy-Duty Boots", "Intimidate", ["Flare Blitz", "Knock Off", "Parting Shot", "Will-O-Wisp"], "Careful", { hp: 252, def: 100, spd: 156 }, "Grass", "pivot", "tera"),
  mon("Slowking-Galar", "Assault Vest", "Regenerator", ["Sludge Bomb", "Psychic", "Flamethrower", "Chilly Reception"], "Calm", { hp: 252, def: 4, spd: 252 }, "Water", "pivot", "tera"),
  mon("Pelipper", "Damp Rock", "Drizzle", ["Surf", "Hurricane", "U-turn", "Roost"], "Bold", { hp: 248, def: 252, spd: 8 }, "Ground", "pivot", "tera"),
  mon("Rillaboom", "Choice Band", "Grassy Surge", ["Grassy Glide", "Wood Hammer", "Knock Off", "U-turn"], "Adamant", { hp: 100, atk: 252, spe: 156 }, "Grass", "pivot", "tera"),
  mon("Tapu Koko", "Heavy-Duty Boots", "Electric Surge", ["Thunderbolt", "Dazzling Gleam", "U-turn", "Roost"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Electric", "pivot", "tera"),

  // Sweeper
  mon("Dragapult", "Choice Specs", "Infiltrator", ["Shadow Ball", "Draco Meteor", "Flamethrower", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost", "sweeper", "tera"),
  mon("Kingambit", "Black Glasses", "Supreme Overlord", ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Swords Dance"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Dark", "sweeper", "tera"),
  mon("Gholdengo", "Choice Scarf", "Good as Gold", ["Make It Rain", "Shadow Ball", "Focus Blast", "Trick"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel", "sweeper", "tera"),
  mon("Dragonite", "Heavy-Duty Boots", "Multiscale", ["Dragon Dance", "Extreme Speed", "Earthquake", "Roost"], "Adamant", { atk: 252, spe: 252, hp: 4 }, "Normal", "sweeper", "tera"),
  mon("Iron Valiant", "Booster Energy", "Quark Drive", ["Moonblast", "Close Combat", "Knock Off", "Calm Mind"], "Naive", { atk: 4, spa: 252, spe: 252 }, "Fairy", "sweeper", "tera"),
  mon("Roaring Moon", "Booster Energy", "Protosynthesis", ["Dragon Dance", "Knock Off", "Acrobatics", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying", "sweeper", "tera"),
  mon("Weavile", "Heavy-Duty Boots", "Pressure", ["Triple Axel", "Knock Off", "Ice Shard", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ice", "sweeper", "tera"),
  mon("Meowscarada", "Focus Sash", "Protean", ["Flower Trick", "Knock Off", "Triple Axel", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Grass", "sweeper", "tera"),
  mon("Cinderace", "Heavy-Duty Boots", "Libero", ["Pyro Ball", "High Jump Kick", "Sucker Punch", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire", "sweeper", "tera"),

  // Wallbreaker
  mon("Urshifu-Rapid-Strike", "Choice Band", "Unseen Fist", ["Surging Strikes", "Close Combat", "Aqua Jet", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Water", "wallbreaker", "tera"),
  mon("Skeledirge", "Heavy-Duty Boots", "Unaware", ["Torch Song", "Shadow Ball", "Will-O-Wisp", "Slack Off"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fairy", "wallbreaker", "tera"),
  mon("Ursaluna-Bloodmoon", "Assault Vest", "Mind's Eye", ["Blood Moon", "Earth Power", "Hyper Voice", "Vacuum Wave"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Normal", "wallbreaker", "tera"),
  mon("Baxcalibur", "Loaded Dice", "Thermal Exchange", ["Icicle Spear", "Glaive Rush", "Earthquake", "Dragon Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground", "wallbreaker", "tera"),
  mon("Ogerpon-Wellspring", "Wellspring Mask", "Water Absorb", ["Ivy Cudgel", "Horn Leech", "Play Rough", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Water", "wallbreaker", "tera"),
  mon("Ceruledge", "Focus Sash", "Weak Armor", ["Bitter Blade", "Poltergeist", "Shadow Sneak", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ghost", "wallbreaker", "tera"),
  mon("Azumarill", "Sitrus Berry", "Huge Power", ["Aqua Jet", "Play Rough", "Liquidation", "Belly Drum"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Water", "wallbreaker", "tera"),
  mon("Aegislash", "Leftovers", "Stance Change", ["King's Shield", "Shadow Ball", "Flash Cannon", "Shadow Sneak"], "Quiet", { hp: 252, spa: 252, atk: 4 }, "Ghost", "wallbreaker", "tera"),
  mon("Hatterene", "Leftovers", "Magic Bounce", ["Calm Mind", "Psyshock", "Draining Kiss", "Mystical Fire"], "Bold", { hp: 252, def: 252, spd: 4 }, "Water", "wallbreaker", "tera"),
  mon("Magnezone", "Choice Specs", "Magnet Pull", ["Volt Switch", "Flash Cannon", "Thunderbolt", "Body Press"], "Modest", { hp: 168, spa: 252, spe: 88 }, "Water", "wallbreaker", "tera"),
];

export const DRAFT_POOL = [...MEGA_POOL, ...ZMOVE_POOL, ...CORE_POOL];

export const DRAFT_SLOT_META = [
  { index: 0, labelKey: "메가진화 후보", hintKey: "메가스톤이 기본 장착됩니다.", gimmick: "mega" }, // i18n-keep: t()에 넘기는 번역 키
  { index: 1, labelKey: "Z기술 후보", hintKey: "주력 기술 타입에 맞는 Z크리스탈이 장착됩니다.", gimmick: "zmove" }, // i18n-keep: t()에 넘기는 번역 키
  { index: 2, labelKey: "3번째 포켓몬 (피벗)", hintKey: "파티 순환과 상성 보완 역할을 고르세요.", gimmick: "terastallize" }, // i18n-keep: t()에 넘기는 번역 키
  { index: 3, labelKey: "4번째 포켓몬 (스위퍼)", hintKey: "고속 스위프나 다이맥스 활용에 좋은 포켓몬입니다.", gimmick: "dynamax" }, // i18n-keep: t()에 넘기는 번역 키
  { index: 4, labelKey: "5번째 포켓몬 (돌파)", hintKey: "막이를 뚫거나 테라스탈 역전을 노릴 수 있습니다.", gimmick: "terastallize" }, // i18n-keep: t()에 넘기는 번역 키
  { index: 5, labelKey: "6번째 포켓몬 (조커)", hintKey: "마지막 빈틈을 채울 포켓몬을 고르세요.", gimmick: "dynamax" }, // i18n-keep: t()에 넘기는 번역 키
];

export const EV_PRESETS = [
  { id: "phys", labelKey: "물리 스위퍼", nature: "Jolly", evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 } }, // i18n-keep: t()에 넘기는 번역 키
  { id: "spec", labelKey: "특수 스위퍼", nature: "Timid", evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 } }, // i18n-keep: t()에 넘기는 번역 키
  { id: "pwall", labelKey: "물리 막이", nature: "Impish", evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 } }, // i18n-keep: t()에 넘기는 번역 키
  { id: "swall", labelKey: "특수 막이", nature: "Calm", evs: { hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 } }, // i18n-keep: t()에 넘기는 번역 키
  { id: "tank", labelKey: "화력 탱커", nature: "Adamant", evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 } }, // i18n-keep: t()에 넘기는 번역 키
];

export function normalizeCustomMember(member) {
  const keys = ["hp", "atk", "def", "spa", "spd", "spe"];
  const evs = {};
  let rem = 508;
  for (const k of keys) {
    const v = Math.max(0, Math.min(252, Math.floor(Number(member?.evs?.[k] || 0))));
    const take = Math.min(v, rem);
    evs[k] = take;
    rem -= take;
  }
  return {
    ...member,
    evs,
    moves: (member?.moves || []).filter(Boolean).slice(0, 4),
    level: 50,
    dynamaxLevel: 0,
  };
}

function shuffle(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickUnique(pool, count, usedSpecies, rng) {
  const out = [];
  for (const cand of shuffle(pool, rng)) {
    const sp = toID(cand.species);
    if (usedSpecies.has(sp)) continue;
    usedSpecies.add(sp);
    out.push({ ...cand, moves: [...cand.moves], evs: { ...cand.evs } });
    if (out.length >= count) break;
  }
  return out;
}

export function buildTournamentDraft(rng = Math.random) {
  const used = new Set();
  const slot0 = pickUnique(MEGA_POOL, 3, used, rng);
  const slot1 = pickUnique(ZMOVE_POOL, 3, used, rng);
  const slotRoles = ["hazard", "pivot", "sweeper", "wallbreaker"];

  const coreSlots = slotRoles.map(role => {
    const rolePool = CORE_POOL.filter(m => m.role === role);
    const picked = pickUnique(rolePool, 3, used, rng);
    if (picked.length < 3) {
      picked.push(...pickUnique(CORE_POOL, 3 - picked.length, used, rng));
    }
    return picked;
  });

  return [slot0, slot1, ...coreSlots];
}

export function assembleDraftTeam(draft = [], picks = []) {
  const team = [];
  const seen = new Set();
  for (let i = 0; i < draft.length; i += 1) {
    const chosenSpecies = picks[i];
    const found = (draft[i] || []).find(c => c.species === chosenSpecies) || draft[i]?.[0];
    if (!found) continue;
    const id = toID(found.species);
    if (seen.has(id)) continue;
    seen.add(id);
    team.push({
      ...found,
      moves: [...found.moves],
      evs: { ...found.evs },
      level: 50,
      dynamaxLevel: 0,
    });
  }
  return team;
}

export function applyScoutSwap(team = [], dropIndex = 0, incomingMon) {
  if (!incomingMon || dropIndex < 0 || dropIndex >= team.length) return team;
  const incomingId = toID(incomingMon.species);
  const duplicate = team.some((m, idx) => idx !== dropIndex && toID(m.species) === incomingId);
  if (duplicate) throw new Error("이미 파티에 있는 포켓몬입니다."); // i18n-keep: 서비스 도메인 검증 오류
  return team.map((m, idx) => (idx === dropIndex
    ? { ...incomingMon, moves: [...(incomingMon.moves || [])], evs: { ...(incomingMon.evs || {}) }, level: 50, dynamaxLevel: 0 }
    : { ...m }));
}

export function applyQuickTune(team = [], memberIndex = 0, { item, teraType } = {}) {
  if (memberIndex < 0 || memberIndex >= team.length) return team;
  return team.map((m, idx) => {
    if (idx !== memberIndex) return { ...m };
    return {
      ...m,
      ...(item ? { item } : {}),
      ...(teraType ? { teraType } : {}),
    };
  });
}
