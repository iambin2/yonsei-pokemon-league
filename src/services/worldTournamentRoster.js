// 월드 토너먼트 네임드 NPC 트레이너 로스터 (체육관 관장 / 사천왕·라이벌 / 역대 챔피언 18인) 및 기본 렌탈 파티.
// 모든 파티는 6v6 내셔널 덱스 실전성과 원작 고증을 동시에 만족하도록 구성되며,
// 세트별 선택 기믹에 맞춰 불필요한 메가스톤·Z크리스탈을 실전 도구로 자동 교체한다.
import { toID } from "./battleLog.js";

const mon = (species, item, ability, moves, nature, evs, teraType) => ({
  species,
  item,
  ability,
  moves,
  nature,
  evs,
  level: 50,
  dynamaxLevel: 0,
  teraType,
});

// 기믹별 AI 사이드보드 조정: 해당 세트에서 쓰지 않는 메가스톤/Z크리스탈을 실전 도구로 교체한다.
export function adaptTeamForGimmick(trainer, allowedGimmicks = ["mega", "zmove", "dynamax", "terastallize"], leadIndex = 0) {
  const allow = new Set(allowedGimmicks);
  const adjusted = trainer.team.map(m => {
    let item = m.item;
    const spId = toID(m.species);
    const swap = trainer.gimmickItems?.[spId];
    if (swap) {
      if (allow.has("mega") && swap.mega) item = swap.mega;
      else if (allow.has("zmove") && swap.zmove) item = swap.zmove;
      else item = swap.fallback || m.item;
    }
    return { ...m, item, level: 50, dynamaxLevel: 0 };
  });

  if (leadIndex > 0 && leadIndex < adjusted.length) {
    const [lead] = adjusted.splice(leadIndex, 1);
    adjusted.unshift(lead);
  }
  return adjusted;
}

export const WORLD_TRAINERS = [
  // =========================================================================
  // Tier 1 (8강): 실력파 체육관 관장 & 챔피언 랭크 라이벌 (6인)
  // =========================================================================
  {
    id: "raihan",
    tier: 1,
    name: { ko: "금랑", en: "Raihan", ja: "キバナ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "너클시티 체육관 관장", en: "Hammerlocke Gym Leader", ja: "ナックルジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Archaludon",
    team: [
      mon("Tyranitar", "Smooth Rock", "Sand Stream", ["Stealth Rock", "Stone Edge", "Crunch", "Earthquake"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Rock"),
      mon("Excadrill", "Life Orb", "Sand Rush", ["Earthquake", "Iron Head", "Rapid Spin", "Swords Dance"], "Jolly", { atk: 252, spe: 252, def: 4 }, "Ground"),
      mon("Archaludon", "Assault Vest", "Stamina", ["Draco Meteor", "Flash Cannon", "Body Press", "Thunderbolt"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Fairy"),
      mon("Flygon", "Choice Scarf", "Levitate", ["Earthquake", "Outrage", "U-turn", "Stone Edge"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Goodra-Hisui", "Leftovers", "Shell Armor", ["Heavy Slam", "Draco Meteor", "Flamethrower", "Protect"], "Quiet", { hp: 252, spa: 252, atk: 4 }, "Water"),
      mon("Garchomp", "Garchompite", "Rough Skin", ["Scale Shot", "Earthquake", "Fire Fang", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire"),
    ],
    gimmickItems: {
      garchomp: { mega: "Garchompite", zmove: "Dragonium Z", fallback: "Focus Sash" },
      archaludon: { zmove: "Dragonium Z", fallback: "Assault Vest" },
    },
  },
  {
    id: "giovanni",
    tier: 1,
    name: { ko: "비주기", en: "Giovanni", ja: "サカキ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "상록시티 체육관 관장", en: "Viridian Gym Leader", ja: "トキワジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Kangaskhan",
    team: [
      mon("Hippowdon", "Leftovers", "Sand Stream", ["Stealth Rock", "Earthquake", "Slack Off", "Whirlwind"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Kangaskhan", "Kangaskhanite", "Scrappy", ["Fake Out", "Return", "Power-Up Punch", "Sucker Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Nidoking", "Life Orb", "Sheer Force", ["Earth Power", "Sludge Wave", "Ice Beam", "Thunderbolt"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Rhyperior", "Assault Vest", "Solid Rock", ["Earthquake", "Rock Blast", "Ice Punch", "Megahorn"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Dragon"),
      mon("Gliscor", "Toxic Orb", "Poison Heal", ["Earthquake", "Defog", "Protect", "Toxic"], "Impish", { hp: 244, def: 200, spe: 64 }, "Water"),
      mon("Landorus-Therian", "Choice Scarf", "Intimidate", ["Earthquake", "U-turn", "Stone Edge", "Knock Off"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying"),
    ],
    gimmickItems: {
      kangaskhan: { mega: "Kangaskhanite", zmove: "Normalium Z", fallback: "Silk Scarf" },
      landorustherian: { zmove: "Flyinium Z", fallback: "Choice Scarf" },
    },
  },
  {
    id: "elesa",
    tier: 1,
    name: { ko: "카밀레", en: "Elesa", ja: "カミツレ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "뇌문시티 체육관 관장", en: "Nimbasa Gym Leader", ja: "ライモンジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Ampharos",
    team: [
      mon("Rotom-Wash", "Leftovers", "Levitate", ["Volt Switch", "Hydro Pump", "Will-O-Wisp", "Pain Split"], "Bold", { hp: 252, def: 252, spd: 4 }, "Steel"),
      mon("Ampharos", "Ampharosite", "Static", ["Volt Switch", "Dragon Pulse", "Focus Blast", "Thunderbolt"], "Modest", { hp: 248, spa: 252, spd: 8 }, "Fairy"),
      mon("Zapdos", "Heavy-Duty Boots", "Static", ["Volt Switch", "Hurricane", "Defog", "Roost"], "Timid", { hp: 248, def: 220, spe: 40 }, "Steel"),
      mon("Magnezone", "Choice Specs", "Magnet Pull", ["Volt Switch", "Flash Cannon", "Thunderbolt", "Body Press"], "Modest", { hp: 168, spa: 252, spe: 88 }, "Water"),
      mon("Raikou", "Life Orb", "Inner Focus", ["Thunderbolt", "Aura Sphere", "Scald", "Calm Mind"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Kilowattrel", "Focus Sash", "Competitive", ["Volt Switch", "Hurricane", "Thunderbolt", "Roost"], "Timid", { spa: 252, spe: 252, spd: 4 }, "Ground"),
    ],
    gimmickItems: {
      ampharos: { mega: "Ampharosite", zmove: "Electrium Z", fallback: "Assault Vest" },
      raikou: { zmove: "Electrium Z", fallback: "Life Orb" },
    },
  },
  {
    id: "larry",
    tier: 1,
    name: { ko: "청목", en: "Larry", ja: "アオキ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "참푸르 관장 겸 팔데아 사천왕", en: "Medali Gym Leader & Elite Four", ja: "チャンプルジムリーダー兼四天王" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Staraptor",
    team: [
      mon("Staraptor", "Choice Scarf", "Reckless", ["Brave Bird", "Double-Edge", "Close Combat", "U-turn"], "Jolly", { atk: 252, spe: 252, def: 4 }, "Flying"),
      mon("Snorlax", "Leftovers", "Thick Fat", ["Body Slam", "Earthquake", "Curse", "Rest"], "Careful", { hp: 252, def: 120, spd: 136 }, "Ghost"),
      mon("Corviknight", "Rocky Helmet", "Pressure", ["Defog", "Body Press", "Roost", "U-turn"], "Impish", { hp: 252, def: 252, spd: 4 }, "Dragon"),
      mon("Porygon2", "Eviolite", "Download", ["Tri Attack", "Ice Beam", "Thunderbolt", "Recover"], "Bold", { hp: 252, def: 176, spd: 80 }, "Ghost"),
      mon("Pidgeot", "Pidgeotite", "Big Pecks", ["Hurricane", "Heat Wave", "U-turn", "Roost"], "Timid", { spa: 252, spe: 252, def: 4 }, "Ground"),
      mon("Ursaluna-Bloodmoon", "Assault Vest", "Mind's Eye", ["Blood Moon", "Earth Power", "Hyper Voice", "Vacuum Wave"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Normal"),
    ],
    gimmickItems: {
      pidgeot: { mega: "Pidgeotite", zmove: "Flyinium Z", fallback: "Heavy-Duty Boots" },
      staraptor: { zmove: "Normalium Z", fallback: "Choice Scarf" },
    },
  },
  {
    id: "wally",
    tier: 1,
    name: { ko: "민진", en: "Wally", ja: "ミツル" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "호연 최강 라이벌", en: "Hoenn Ace Rival", ja: "ホウエン最強ライバル" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Gallade",
    team: [
      mon("Gallade", "Galladite", "Sharpness", ["Close Combat", "Psycho Cut", "Triple Axel", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
      mon("Magnezone", "Choice Scarf", "Magnet Pull", ["Thunderbolt", "Flash Cannon", "Volt Switch", "Hidden Power Fire"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Roserade", "Focus Sash", "Natural Cure", ["Leaf Storm", "Sludge Bomb", "Spikes", "Sleep Powder"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Azumarill", "Sitrus Berry", "Huge Power", ["Aqua Jet", "Play Rough", "Liquidation", "Belly Drum"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Water"),
      mon("Talonflame", "Heavy-Duty Boots", "Flame Body", ["Defog", "Flare Blitz", "Will-O-Wisp", "Roost"], "Jolly", { hp: 248, def: 8, spe: 252 }, "Ghost"),
      mon("Garchomp", "Rocky Helmet", "Rough Skin", ["Stealth Rock", "Earthquake", "Dragon Tail", "Flamethrower"], "Impish", { hp: 252, def: 200, spe: 56 }, "Fairy"),
    ],
    gimmickItems: {
      gallade: { mega: "Galladite", zmove: "Fightinium Z", fallback: "Life Orb" },
    },
  },
  {
    id: "nemona",
    tier: 1,
    name: { ko: "네모", en: "Nemona", ja: "ネモ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "팔데아 챔피언 랭크", en: "Paldea Champion Rank", ja: "パルデアチャンピオンランク" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Pawmot",
    team: [
      mon("Meowscarada", "Focus Sash", "Protean", ["Flower Trick", "Knock Off", "Triple Axel", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Grass"),
      mon("Pawmot", "Life Orb", "Iron Fist", ["Double Shock", "Close Combat", "Ice Punch", "Mach Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Electric"),
      mon("Skeledirge", "Heavy-Duty Boots", "Unaware", ["Torch Song", "Shadow Ball", "Will-O-Wisp", "Slack Off"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fairy"),
      mon("Quaquaval", "Heavy-Duty Boots", "Moxie", ["Aqua Step", "Close Combat", "Rapid Spin", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Water"),
      mon("Goodra", "Assault Vest", "Sap Sipper", ["Draco Meteor", "Flamethrower", "Ice Beam", "Thunderbolt"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Steel"),
      mon("Scizor", "Scizorite", "Technician", ["Bullet Punch", "U-turn", "Knock Off", "Swords Dance"], "Adamant", { hp: 248, atk: 252, spd: 8 }, "Steel"),
    ],
    gimmickItems: {
      scizor: { mega: "Scizorite", zmove: "Steelium Z", fallback: "Choice Band" },
      pawmot: { zmove: "Electrium Z", fallback: "Life Orb" },
    },
  },

  // =========================================================================
  // Tier 2 (4강): 사천왕 & 전설급 라이벌 (6인)
  // =========================================================================
  {
    id: "blue",
    tier: 2,
    name: { ko: "그린", en: "Blue", ja: "グリーン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "관동 초대 챔피언", en: "Kanto Veteran Champion", ja: "カントー初代チャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Alakazam",
    team: [
      mon("Alakazam", "Alakazite", "Magic Guard", ["Psychic", "Focus Blast", "Shadow Ball", "Nasty Plot"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fairy"),
      mon("Arcanine", "Heavy-Duty Boots", "Intimidate", ["Flare Blitz", "Extreme Speed", "Will-O-Wisp", "Morning Sun"], "Impish", { hp: 248, def: 200, spe: 60 }, "Normal"),
      mon("Gyarados", "Leftovers", "Intimidate", ["Waterfall", "Bounce", "Earthquake", "Dragon Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Rhyperior", "Leftovers", "Solid Rock", ["Stealth Rock", "Earthquake", "Stone Edge", "Ice Punch"], "Adamant", { hp: 252, atk: 160, spd: 96 }, "Water"),
      mon("Exeggutor-Alola", "Assault Vest", "Frisk", ["Draco Meteor", "Giga Drain", "Flamethrower", "Earthquake"], "Quiet", { hp: 252, spa: 252, atk: 4 }, "Steel"),
      mon("Machamp", "Flame Orb", "Guts", ["Close Combat", "Facade", "Knock Off", "Bullet Punch"], "Adamant", { hp: 120, atk: 252, spe: 136 }, "Normal"),
    ],
    gimmickItems: {
      alakazam: { mega: "Alakazite", zmove: "Psychium Z", fallback: "Focus Sash" },
      gyarados: { zmove: "Flyinium Z", fallback: "Leftovers" },
    },
  },
  {
    id: "n",
    tier: 2,
    name: { ko: "N", en: "N", ja: "N" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "하나의 영웅", en: "Hero of Unova", ja: "イッシュの英雄" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Zoroark",
    team: [
      mon("Zoroark", "Focus Sash", "Illusion", ["Dark Pulse", "Flamethrower", "Focus Blast", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
      mon("Darmanitan", "Choice Scarf", "Sheer Force", ["Flare Blitz", "U-turn", "Rock Slide", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Ferrothorn", "Rocky Helmet", "Iron Barbs", ["Stealth Rock", "Power Whip", "Gyro Ball", "Leech Seed"], "Relaxed", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Hydreigon", "Life Orb", "Levitate", ["Dark Pulse", "Draco Meteor", "Earth Power", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Carracosta", "White Herb", "Sturdy", ["Shell Smash", "Liquidation", "Stone Edge", "Aqua Jet"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Water"),
      mon("Lopunny", "Lopunnite", "Limber", ["Fake Out", "Return", "Close Combat", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
    ],
    gimmickItems: {
      lopunny: { mega: "Lopunnite", zmove: "Fightinium Z", fallback: "Choice Band" },
      hydreigon: { zmove: "Darkinium Z", fallback: "Life Orb" },
    },
  },
  {
    id: "kieran",
    tier: 2,
    name: { ko: "카지", en: "Kieran", ja: "スグリ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "블루베리 리그 챔피언", en: "Blueberry League Champion", ja: "ブルーベリーリーグチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Hydrapple",
    team: [
      mon("Grimmsnarl", "Light Clay", "Prankster", ["Reflect", "Light Screen", "Parting Shot", "Spirit Break"], "Careful", { hp: 252, def: 120, spd: 136 }, "Steel"),
      mon("Hydrapple", "Assault Vest", "Regenerator", ["Fickle Beam", "Giga Drain", "Earth Power", "Tera Blast"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Steel"),
      mon("Incineroar", "Heavy-Duty Boots", "Intimidate", ["Flare Blitz", "Knock Off", "Parting Shot", "Will-O-Wisp"], "Careful", { hp: 252, def: 100, spd: 156 }, "Grass"),
      mon("Dragonite", "Heavy-Duty Boots", "Multiscale", ["Dragon Dance", "Extreme Speed", "Earthquake", "Roost"], "Adamant", { hp: 120, atk: 252, spe: 136 }, "Normal"),
      mon("Porygon-Z", "Choice Scarf", "Adaptability", ["Tri Attack", "Ice Beam", "Thunderbolt", "Shadow Ball"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Metagross", "Metagrossite", "Clear Body", ["Meteor Mash", "Earthquake", "Ice Punch", "Bullet Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
    ],
    gimmickItems: {
      metagross: { mega: "Metagrossite", zmove: "Steelium Z", fallback: "Weakness Policy" },
      porygonz: { zmove: "Normalium Z", fallback: "Choice Scarf" },
    },
  },
  {
    id: "volo",
    tier: 2,
    name: { ko: "월로", en: "Volo", ja: "ウォロ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "신오의 고대 강자", en: "Hisui's Ancient Seeker", ja: "ヒスイの古の猛者" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Garchomp",
    team: [
      mon("Spiritomb", "Leftovers", "Infiltrator", ["Foul Play", "Will-O-Wisp", "Pain Split", "Sucker Punch"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fairy"),
      mon("Togekiss", "Heavy-Duty Boots", "Serene Grace", ["Air Slash", "Dazzling Gleam", "Defog", "Roost"], "Timid", { hp: 248, spe: 252, def: 8 }, "Steel"),
      mon("Arcanine-Hisui", "Choice Band", "Rock Head", ["Head Smash", "Flare Blitz", "Extreme Speed", "Close Combat"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Roserade", "Black Sludge", "Natural Cure", ["Spikes", "Leaf Storm", "Sludge Bomb", "Synthesis"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Lucario", "Lucarionite", "Justified", ["Close Combat", "Meteor Mash", "Bullet Punch", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Garchomp", "Focus Sash", "Rough Skin", ["Stealth Rock", "Earthquake", "Scale Shot", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
    ],
    gimmickItems: {
      lucario: { mega: "Lucarionite", zmove: "Fightinium Z", fallback: "Life Orb" },
      garchomp: { zmove: "Groundium Z", fallback: "Focus Sash" },
    },
  },
  {
    id: "flint",
    tier: 2,
    name: { ko: "대엽", en: "Flint", ja: "オーバ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "신오 사천왕", en: "Sinnoh Elite Four", ja: "シンオウ四天王" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Infernape",
    team: [
      mon("Torkoal", "Heat Rock", "Drought", ["Stealth Rock", "Lava Plume", "Rapid Spin", "Yawn"], "Bold", { hp: 248, def: 252, spd: 8 }, "Water"),
      mon("Infernape", "Focus Sash", "Iron Fist", ["Close Combat", "Flare Blitz", "Mach Punch", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
      mon("Houndoom", "Houndoominite", "Flash Fire", ["Fire Blast", "Dark Pulse", "Solar Beam", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Grass"),
      mon("Volcarona", "Heavy-Duty Boots", "Flame Body", ["Quiver Dance", "Fiery Dance", "Giga Drain", "Bug Buzz"], "Timid", { spa: 252, spe: 252, def: 4 }, "Grass"),
      mon("Rotom-Heat", "Heavy-Duty Boots", "Levitate", ["Overheat", "Volt Switch", "Will-O-Wisp", "Pain Split"], "Timid", { hp: 248, spd: 8, spe: 252 }, "Water"),
      mon("Cinderace", "Life Orb", "Libero", ["Pyro Ball", "High Jump Kick", "Sucker Punch", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire"),
    ],
    gimmickItems: {
      houndoom: { mega: "Houndoominite", zmove: "Firium Z", fallback: "Life Orb" },
      infernape: { zmove: "Fightinium Z", fallback: "Focus Sash" },
    },
  },
  {
    id: "karen",
    tier: 2,
    name: { ko: "카린", en: "Karen", ja: "カリン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "성도 사천왕", en: "Johto Elite Four", ja: "ジョウト四天王" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Umbreon",
    team: [
      mon("Umbreon", "Leftovers", "Synchronize", ["Foul Play", "Wish", "Protect", "Toxic"], "Calm", { hp: 252, def: 4, spd: 252 }, "Poison"),
      mon("Weavile", "Heavy-Duty Boots", "Pressure", ["Triple Axel", "Knock Off", "Ice Shard", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ice"),
      mon("Tyranitar", "Tyranitarite", "Sand Stream", ["Dragon Dance", "Stone Edge", "Crunch", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying"),
      mon("Gengar", "Focus Sash", "Cursed Body", ["Shadow Ball", "Sludge Wave", "Focus Blast", "Destiny Bond"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
      mon("Mandibuzz", "Rocky Helmet", "Overcoat", ["Foul Play", "U-turn", "Roost", "Defog"], "Impish", { hp: 248, def: 252, spd: 8 }, "Fairy"),
      mon("Kingambit", "Black Glasses", "Supreme Overlord", ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Swords Dance"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Dark"),
    ],
    gimmickItems: {
      tyranitar: { mega: "Tyranitarite", zmove: "Rockium Z", fallback: "Assault Vest" },
      gengar: { zmove: "Ghostium Z", fallback: "Focus Sash" },
    },
  },

  // =========================================================================
  // Tier 3 (결승): 역대 챔피언 & 레전드 (6인)
  // =========================================================================
  {
    id: "steven",
    tier: 3,
    name: { ko: "성호", en: "Steven", ja: "ダイゴ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "호연 챔피언", en: "Hoenn Champion", ja: "ホウエンチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Metagross",
    team: [
      mon("Skarmory", "Rocky Helmet", "Sturdy", ["Stealth Rock", "Body Press", "Roost", "Whirlwind"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Metagross", "Metagrossite", "Clear Body", ["Meteor Mash", "Earthquake", "Ice Punch", "Bullet Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Tyranitar", "Assault Vest", "Sand Stream", ["Stone Edge", "Crunch", "Earthquake", "Pursuit"], "Careful", { hp: 252, atk: 4, spd: 252 }, "Fairy"),
      mon("Excadrill", "Leftovers", "Sand Rush", ["Earthquake", "Iron Head", "Rapid Spin", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Aegislash", "Leftovers", "Stance Change", ["King's Shield", "Shadow Ball", "Flash Cannon", "Shadow Sneak"], "Quiet", { hp: 252, spa: 252, atk: 4 }, "Ghost"),
      mon("Heatran", "Air Balloon", "Flash Fire", ["Magma Storm", "Earth Power", "Flash Cannon", "Taunt"], "Timid", { spa: 252, spe: 252, spd: 4 }, "Grass"),
    ],
    gimmickItems: {
      metagross: { mega: "Metagrossite", zmove: "Steelium Z", fallback: "Choice Band" },
      heatran: { zmove: "Firium Z", fallback: "Air Balloon" },
    },
  },
  {
    id: "cynthia",
    tier: 3,
    name: { ko: "난천", en: "Cynthia", ja: "シロナ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "신오 챔피언", en: "Sinnoh Champion", ja: "シンオウチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Garchomp",
    team: [
      mon("Spiritomb", "Leftovers", "Infiltrator", ["Foul Play", "Will-O-Wisp", "Sucker Punch", "Pain Split"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fairy"),
      mon("Milotic", "Leftovers", "Marvel Scale", ["Scald", "Flip Turn", "Recover", "Haze"], "Bold", { hp: 252, def: 252, spd: 4 }, "Dragon"),
      mon("Togekiss", "Heavy-Duty Boots", "Serene Grace", ["Air Slash", "Dazzling Gleam", "Defog", "Roost"], "Timid", { hp: 248, spa: 8, spe: 252 }, "Steel"),
      mon("Lucario", "Lucarionite", "Justified", ["Close Combat", "Meteor Mash", "Bullet Punch", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Roserade", "Focus Sash", "Natural Cure", ["Spikes", "Leaf Storm", "Sludge Bomb", "Sleep Powder"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Garchomp", "Life Orb", "Rough Skin", ["Earthquake", "Scale Shot", "Fire Fang", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
    ],
    gimmickItems: {
      lucario: { mega: "Lucarionite", zmove: "Fightinium Z", fallback: "Focus Sash" },
      garchomp: { zmove: "Dragonium Z", fallback: "Life Orb" },
    },
  },
  {
    id: "leon",
    tier: 3,
    name: { ko: "단델", en: "Leon", ja: "ダンデ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "가라르 무패 챔피언", en: "Galar Undefeated Champion", ja: "ガラル無敗のチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Charizard",
    team: [
      mon("Dragapult", "Choice Specs", "Infiltrator", ["Shadow Ball", "Draco Meteor", "Flamethrower", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
      mon("Charizard", "Charizardite Y", "Blaze", ["Flamethrower", "Solar Beam", "Air Slash", "Roost"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fire"),
      mon("Aegislash", "Leftovers", "Stance Change", ["King's Shield", "Shadow Ball", "Close Combat", "Shadow Sneak"], "Quiet", { hp: 252, spa: 252, atk: 4 }, "Steel"),
      mon("Cinderace", "Heavy-Duty Boots", "Libero", ["Pyro Ball", "Court Change", "U-turn", "Sucker Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Rillaboom", "Choice Band", "Grassy Surge", ["Grassy Glide", "Wood Hammer", "Knock Off", "U-turn"], "Adamant", { hp: 100, atk: 252, spe: 156 }, "Grass"),
      mon("Seismitoad", "Leftovers", "Water Absorb", ["Stealth Rock", "Scald", "Earth Power", "Toxic"], "Bold", { hp: 252, def: 252, spd: 4 }, "Water"),
    ],
    gimmickItems: {
      charizard: { mega: "Charizardite Y", zmove: "Firium Z", fallback: "Heavy-Duty Boots" },
      dragapult: { zmove: "Ghostium Z", fallback: "Choice Specs" },
    },
  },
  {
    id: "red",
    tier: 3,
    name: { ko: "레드", en: "Red", ja: "レッド" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "관동의 살아있는 전설", en: "Living Legend of Kanto", ja: "カントーの生ける伝説" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Pikachu",
    team: [
      mon("Pikachu", "Light Ball", "Lightning Rod", ["Volt Tackle", "Volt Switch", "Extreme Speed", "Knock Off"], "Naive", { atk: 252, spa: 4, spe: 252 }, "Electric"),
      mon("Charizard", "Charizardite X", "Blaze", ["Dragon Dance", "Flare Blitz", "Dragon Claw", "Roost"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Venusaur", "Black Sludge", "Chlorophyll", ["Giga Drain", "Sludge Bomb", "Earth Power", "Synthesis"], "Modest", { hp: 248, spa: 252, spe: 8 }, "Water"),
      mon("Blastoise", "Leftovers", "Torrent", ["Rapid Spin", "Scald", "Ice Beam", "Toxic"], "Bold", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Snorlax", "Leftovers", "Thick Fat", ["Body Slam", "Earthquake", "Curse", "Rest"], "Careful", { hp: 252, def: 136, spd: 120 }, "Ghost"),
      mon("Lapras", "Assault Vest", "Water Absorb", ["Freeze-Dry", "Hydro Pump", "Ice Shard", "Thunderbolt"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Water"),
    ],
    gimmickItems: {
      charizard: { mega: "Charizardite X", zmove: "Dragonium Z", fallback: "Heavy-Duty Boots" },
    },
  },
  {
    id: "lance",
    tier: 3,
    name: { ko: "목호", en: "Lance", ja: "ワタル" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "성도 드래곤 마스터 챔피언", en: "Johto Dragon Master", ja: "ジョウトドラゴン使いのチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Dragonite",
    team: [
      mon("Aerodactyl", "Focus Sash", "Pressure", ["Stealth Rock", "Taunt", "Stone Edge", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Rock"),
      mon("Dragonite", "Heavy-Duty Boots", "Multiscale", ["Dragon Dance", "Extreme Speed", "Outrage", "Earthquake"], "Adamant", { atk: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Gyarados", "Gyaradosite", "Intimidate", ["Dragon Dance", "Waterfall", "Crunch", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Dark"),
      mon("Hydreigon", "Choice Scarf", "Levitate", ["Draco Meteor", "Dark Pulse", "Flamethrower", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Kingdra", "Scope Lens", "Sniper", ["Focus Energy", "Draco Meteor", "Surf", "Agility"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Charizard", "Heavy-Duty Boots", "Blaze", ["Flamethrower", "Defog", "Scorching Sands", "Roost"], "Timid", { hp: 248, spd: 8, spe: 252 }, "Fire"),
    ],
    gimmickItems: {
      gyarados: { mega: "Gyaradosite", zmove: "Flyinium Z", fallback: "Leftovers" },
      dragonite: { zmove: "Dragonium Z", fallback: "Heavy-Duty Boots" },
    },
  },
  {
    id: "diantha",
    tier: 3,
    name: { ko: "카르네", en: "Diantha", ja: "カルネ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "칼로스 챔피언", en: "Kalos Champion", ja: "カロスチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Gardevoir",
    team: [
      mon("Gardevoir", "Gardevoirite", "Trace", ["Hyper Voice", "Psyshock", "Focus Blast", "Calm Mind"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fairy"),
      mon("Hawlucha", "Electric Seed", "Unburden", ["Acrobatics", "Close Combat", "Swords Dance", "Roost"], "Adamant", { hp: 100, atk: 252, spe: 156 }, "Flying"),
      mon("Tapu Koko", "Heavy-Duty Boots", "Electric Surge", ["Thunderbolt", "Defog", "U-turn", "Roost"], "Timid", { hp: 248, def: 8, spe: 252 }, "Electric"),
      mon("Goodra", "Assault Vest", "Sap Sipper", ["Draco Meteor", "Fire Blast", "Ice Beam", "Sludge Wave"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Steel"),
      mon("Tyrantrum", "Choice Scarf", "Rock Head", ["Head Smash", "Outrage", "Close Combat", "Earthquake"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Rock"),
      mon("Gourgeist-Super", "Leftovers", "Frisk", ["Poltergeist", "Will-O-Wisp", "Synthesis", "Leech Seed"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water"),
    ],
    gimmickItems: {
      gardevoir: { mega: "Gardevoirite", zmove: "Fairium Z", fallback: "Choice Specs" },
    },
  },
];

// 팀 빌더 저장 파티가 없는 플레이어도 바로 도전할 수 있는 기본 4대 기믹 렌탈 파티 3종
export const RENTAL_TEAMS = [
  {
    id: "rental:balance",
    name: { ko: "밸런스 스탠다드", en: "Balanced Standard", ja: "バランススタンダード" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    members: [
      mon("Landorus-Therian", "Rocky Helmet", "Intimidate", ["Stealth Rock", "Earthquake", "U-turn", "Knock Off"], "Impish", { hp: 252, def: 240, spe: 16 }, "Water"),
      mon("Lopunny", "Lopunnite", "Limber", ["Fake Out", "Return", "Close Combat", "U-turn"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
      mon("Heatran", "Leftovers", "Flash Fire", ["Magma Storm", "Earth Power", "Flash Cannon", "Protect"], "Calm", { hp: 252, spd: 232, spe: 24 }, "Grass"),
      mon("Rotom-Wash", "Leftovers", "Levitate", ["Volt Switch", "Hydro Pump", "Will-O-Wisp", "Pain Split"], "Bold", { hp: 252, def: 252, spd: 4 }, "Steel"),
      mon("Dragapult", "Choice Specs", "Infiltrator", ["Shadow Ball", "Draco Meteor", "Flamethrower", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
      mon("Kingambit", "Black Glasses", "Supreme Overlord", ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Swords Dance"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Dark"),
    ],
  },
  {
    id: "rental:offense",
    name: { ko: "하이퍼 오펜스", en: "Hyper Offense", ja: "ハイパーオフェンス" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    members: [
      mon("Garchomp", "Focus Sash", "Rough Skin", ["Stealth Rock", "Earthquake", "Scale Shot", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Scizor", "Scizorite", "Technician", ["Bullet Punch", "Knock Off", "Close Combat", "Swords Dance"], "Adamant", { hp: 248, atk: 252, spd: 8 }, "Steel"),
      mon("Volcarona", "Heavy-Duty Boots", "Flame Body", ["Quiver Dance", "Fiery Dance", "Giga Drain", "Bug Buzz"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Grass"),
      mon("Greninja", "Waterium Z", "Protean", ["Hydro Pump", "Dark Pulse", "Ice Beam", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Dragonite", "Heavy-Duty Boots", "Multiscale", ["Dragon Dance", "Extreme Speed", "Earthquake", "Roost"], "Adamant", { atk: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Gholdengo", "Choice Scarf", "Good as Gold", ["Make It Rain", "Shadow Ball", "Focus Blast", "Trick"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel"),
    ],
  },
  {
    id: "rental:sand",
    name: { ko: "모래바람 사이클", en: "Sandstorm Cycle", ja: "すなあらしサイクル" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    members: [
      mon("Tyranitar", "Smooth Rock", "Sand Stream", ["Stealth Rock", "Stone Edge", "Crunch", "Earthquake"], "Careful", { hp: 252, atk: 4, spd: 252 }, "Fairy"),
      mon("Excadrill", "Life Orb", "Sand Rush", ["Earthquake", "Iron Head", "Rock Slide", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Charizard", "Charizardite X", "Blaze", ["Dragon Dance", "Flare Blitz", "Dragon Claw", "Roost"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Toxapex", "Black Sludge", "Regenerator", ["Scald", "Toxic", "Haze", "Recover"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fairy"),
      mon("Corviknight", "Rocky Helmet", "Pressure", ["Brave Bird", "Body Press", "U-turn", "Roost"], "Impish", { hp: 252, def: 252, spd: 4 }, "Dragon"),
      mon("Tapu Lele", "Psychium Z", "Psychic Surge", ["Psychic", "Moonblast", "Focus Blast", "Calm Mind"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Psychic"),
    ],
  },
];

export function trainerLabel(trainer, lang = "ko") {
  return trainer?.name?.[lang] || trainer?.name?.ko || trainer?.id || "";
}

export function trainerTitle(trainer, lang = "ko") {
  return trainer?.title?.[lang] || trainer?.title?.ko || "";
}
