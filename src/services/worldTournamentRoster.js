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
    signatureGimmick: "dynamax",
    lines: {
      intro: { ko: "카메라 돌아가는 거 보이나. 제대로 된 무대를 보여주지.", en: "Cameras rolling? Let's put on a show.", ja: "カメラは回ってるか。最高の舞台を見せてやるぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "하늘을 뚫는 거대한 일격이 나간다.", en: "Witness a blow that pierces the sky.", ja: "空を貫く巨大な一撃が飛ぶぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "이제 한 마리 남았나. 여기서부터가 진짜 승부다.", en: "Down to the last one. Now the real match begins.", ja: "残り一匹か。ここからが本当の勝負だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "완패군. 사진 한 장 같이 찍고 싶을 정도야.", en: "Total defeat. Almost makes me want a selfie.", ja: "完敗だな。記念に一枚撮りたくなるくらいだ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "실력을 증명해 봐라. 전력으로 상대해 주지.", en: "Prove your strength. I will face you at full power.", ja: "実力を証明してみせろ。全力で相手をしてやろう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "억눌린 힘이 메가스톤과 함께 깨어난다.", en: "Boundless power awakens with the Mega Stone.", ja: "抑え込まれていた力がメガストーンと共に目覚める。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "물러설 곳은 없다. 끝까지 몰아붙여 주마.", en: "Nowhere left to retreat. I will press on to the end.", ja: "退路はない。最後まで追い詰めてやる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "훌륭하군. 네 앞길에 경의를 표하지.", en: "Impressive. You have earned my respect.", ja: "見事だ。お前の前に敬意を表そう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "스포트라이트가 켜졌어. 눈을 떼지 말라고.", en: "The spotlight is on. Do not blink.", ja: "スポットライトが点いたわ。目を離さないで。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "전율이 흐르는 화려한 피날레를 받아 봐.", en: "Take this dazzling finale charged with voltage.", ja: "痺れるような華麗なフィナーレを受け止めて。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "마지막 무대까지 빛나야 진짜 스타지.", en: "A true star shines until the final curtain.", ja: "最後のステージまで輝いてこそ本物のスターよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "정말 눈부신 배틀이었어. 다음에도 기대할게.", en: "A truly dazzling battle. I will look forward to the next.", ja: "本当に眩しいバトルだったわ。次も期待してる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "업무 시간 내에 깔끔하게 끝내도록 하죠.", en: "Let's wrap this up cleanly on the clock.", ja: "業務時間内にきっちり終わらせましょうか。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "평범함 속에 숨긴 비장의 한 수입니다.", en: "A trump card hidden inside the ordinary.", ja: "平凡さの中に隠した切り札です。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "아직 퇴근하기엔 이른 것 같군요.", en: "Looks like it is too early to clock out.", ja: "まだ退勤するには早いようですね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "좋은 승부였습니다. 다음 일정을 준비하죠.", en: "Good match. Time to prepare the next schedule.", ja: "良い勝負でした。次の予定を準備しましょう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "지금까지 쌓아온 모든 걸 여기 쏟아부을게.", en: "I'll pour everything I've built into this match.", ja: "これまで積み上げてきたすべてをここに注ぐよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "우리의 유대가 빛나는 순간이야.", en: "This is the moment our bond shines.", ja: "僕たちの絆が輝く瞬間だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "포기하지 않아. 마지막까지 맞설게.", en: "I won't give up. I'll stand till the end.", ja: "諦めない。最後まで立ち向かうよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "역시 대단해. 하지만 다음엔 지지 않을 거야.", en: "You're amazing as always. Next time I won't lose.", ja: "やっぱりすごいね。でも次は負けないよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "기다리던 승부야. 열매 맺을 때까지 붙어 보자.", en: "I've been waiting for this battle. Let's give it all.", ja: "待ちに待った勝負だよ。実を結ぶまで戦おう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "보석처럼 빛나는 일격으로 판을 뒤집겠어.", en: "I'll turn the tide with a gem-bright strike.", ja: "宝石のように輝く一撃で流れを変えるよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "이제 한 마리 남았네. 심장이 두근거려.", en: "Down to the last one. My heart is racing.", ja: "残り一匹だね。胸が高鳴ってきた。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "뜨거운 배틀이었어. 더 강해져서 다시 도전할게.", en: "Best battle ever. I'll come back even stronger.", ja: "最高のバトルだった。もっと強くなって再挑戦するね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
  {
    id: "sabrina",
    tier: 1,
    name: { ko: "초련", en: "Sabrina", ja: "ナツメ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "노랑시티 체육관 관장", en: "Saffron Gym Leader", ja: "ヤマブキジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Alakazam",
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "3년 전부터 오늘의 승부가 내 눈에는 보였어.", en: "I saw this battle in a vision three years ago.", ja: "3年前から今日の勝負は私に見えていたわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "억눌렸던 초능력이 한계를 넘어 펼쳐진다.", en: "Psychic power breaks free beyond every limit.", ja: "抑え込まれていた超能力が限界を超えて広がる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "아직 미래가 바뀐 것은 아니야.", en: "The future has not shifted yet.", ja: "まだ未来が変わったわけではないわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "내 예지마저 뛰어넘었군. 대단한 실력이야.", en: "You surpassed even my foresight. Remarkable.", ja: "私の予知すら超えてみせたのね。見事な実力だわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Tapu Lele", "Choice Scarf", "Psychic Surge", ["Psychic", "Moonblast", "Focus Blast", "Psyshock"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Psychic"),
      mon("Alakazam", "Alakazite", "Magic Guard", ["Psychic", "Focus Blast", "Shadow Ball", "Nasty Plot"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fairy"),
      mon("Slowbro", "Heavy-Duty Boots", "Regenerator", ["Scald", "Future Sight", "Slack Off", "Teleport"], "Relaxed", { hp: 252, def: 252, spd: 4 }, "Fairy"),
      mon("Espeon", "Light Clay", "Magic Bounce", ["Psychic", "Reflect", "Light Screen", "Morning Sun"], "Timid", { hp: 252, def: 4, spe: 252 }, "Fairy"),
      mon("Hatterene", "Leftovers", "Magic Bounce", ["Calm Mind", "Psyshock", "Draining Kiss", "Mystical Fire"], "Bold", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Gallade", "Life Orb", "Sharpness", ["Sacred Sword", "Psycho Cut", "Knock Off", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
    ],
    gimmickItems: {
      alakazam: { mega: "Alakazite", zmove: "Psychium Z", fallback: "Focus Sash" },
      tapulele: { zmove: "Psychium Z", fallback: "Choice Scarf" },
    },
  },
  {
    id: "clair",
    tier: 1,
    name: { ko: "이향", en: "Clair", ja: "イブキ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "검은먹시티 체육관 관장", en: "Blackthorn Gym Leader", ja: "フスベジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Kingdra",
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "드래곤을 다루는 자의 긍지를 보여주겠어.", en: "Let me show you the pride of a dragon tamer.", ja: "ドラゴン使いの誇りを見せてあげるわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "거친 소용돌이처럼 모든 것을 집어삼켜라.", en: "Swallow everything like a raging whirlpool.", ja: "荒れ狂う渦潮のようにすべてを飲み込みなさい。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "여기까지 몰리다니. 하지만 끝이 아니야.", en: "Pushed this far, yet it is far from over.", ja: "ここまで追い詰められるとは。でもまだ終わらない。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "분하지만 인정할 수밖에 없겠네. 강해.", en: "Frustrating, yet I must acknowledge your strength.", ja: "悔しいけれど認めるしかないわね。強いわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Pelipper", "Damp Rock", "Drizzle", ["Surf", "Hurricane", "U-turn", "Roost"], "Bold", { hp: 248, def: 252, spd: 8 }, "Ground"),
      mon("Kingdra", "Waterium Z", "Swift Swim", ["Hydro Pump", "Draco Meteor", "Ice Beam", "Flip Turn"], "Modest", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Dragonite", "Heavy-Duty Boots", "Multiscale", ["Dragon Dance", "Extreme Speed", "Outrage", "Earthquake"], "Adamant", { atk: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Altaria", "Altarianite", "Natural Cure", ["Hyper Voice", "Earthquake", "Roost", "Fire Blast"], "Modest", { hp: 248, spa: 252, spe: 8 }, "Fairy"),
      mon("Archaludon", "Assault Vest", "Stamina", ["Electro Shot", "Draco Meteor", "Flash Cannon", "Body Press"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Fairy"),
      mon("Dragapult", "Choice Specs", "Infiltrator", ["Shadow Ball", "Draco Meteor", "Hydro Pump", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
    ],
    gimmickItems: {
      altaria: { mega: "Altarianite", zmove: "Fairium Z", fallback: "Heavy-Duty Boots" },
      kingdra: { zmove: "Waterium Z", fallback: "Choice Specs" },
    },
  },
  {
    id: "bea",
    tier: 1,
    name: { ko: "채두", en: "Bea", ja: "サイトウ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "래터럴마을 체육관 관장", en: "Stow-on-Side Gym Leader", ja: "ラテラルジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Machamp",
    signatureGimmick: "dynamax",
    lines: {
      intro: { ko: "마음을 비우고 정면 승부로 가겠습니다.", en: "I will clear my mind and meet you head-on.", ja: "心を無にして正面から勝負します。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "거대한 투지로 상대를 압도합니다.", en: "Overwhelming force through sheer fighting spirit.", ja: "巨大な闘志で相手を圧倒します。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "마지막 한 수까지 흔들리지 않습니다.", en: "Not wavering until the very last strike.", ja: "最後の一手まで揺るぎません。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "훌륭한 일격이었습니다. 더 수련하겠습니다.", en: "A splendid strike. I will train harder.", ja: "見事な一撃でした。さらに精進します。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Hawlucha", "Electric Seed", "Unburden", ["Acrobatics", "Close Combat", "Swords Dance", "Roost"], "Adamant", { atk: 252, spe: 252, hp: 4 }, "Flying"),
      mon("Machamp", "Flame Orb", "Guts", ["Close Combat", "Facade", "Knock Off", "Bullet Punch"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Normal"),
      mon("Medicham", "Medichamite", "Pure Power", ["Fake Out", "Close Combat", "Zen Headbutt", "Ice Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
      mon("Conkeldurr", "Assault Vest", "Guts", ["Drain Punch", "Mach Punch", "Knock Off", "Ice Punch"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Steel"),
      mon("Urshifu-Rapid-Strike", "Choice Scarf", "Unseen Fist", ["Surging Strikes", "Close Combat", "U-turn", "Ice Spinner"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Water"),
      mon("Falinks", "Life Orb", "Defiant", ["No Retreat", "Close Combat", "Knock Off", "Poison Jab"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Fighting"),
    ],
    gimmickItems: {
      medicham: { mega: "Medichamite", zmove: "Fightinium Z", fallback: "Choice Band" },
      machamp: { zmove: "Fightinium Z", fallback: "Flame Orb" },
    },
  },
  {
    id: "iono",
    tier: 1,
    name: { ko: "모야모", en: "Iono", ja: "ナンジャモ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "누룩스시티 체육관 관장", en: "Levincia Gym Leader", ja: "ハッコウジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Bellibolt",
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "지금부터 생방송 시작이야. 눈 크게 뜨고 봐.", en: "Stream is live right now. Keep your eyes wide open.", ja: "今から生配信スタートだよ。しっかり見ててね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "시청률 최고 찍는 반짝반짝 변신 타임이야.", en: "Time for a dazzling transformation to spike the ratings.", ja: "視聴率マックスのキラキラ変身タイムだよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "아슬아슬해야 진짜 방송이 재밌는 거지.", en: "Close matches make the best streams.", ja: "ギリギリの方が配信は盛り上がるんだよね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "완전 대패했네. 그래도 명장면은 건졌어.", en: "Total wipeout, yet we still got a highlight clip.", ja: "完全に負けちゃった。でもいいシーンは撮れたよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Kilowattrel", "Heavy-Duty Boots", "Volt Absorb", ["Thunderbolt", "Hurricane", "Volt Switch", "Roost"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Bellibolt", "Assault Vest", "Electromorphosis", ["Parabolic Charge", "Muddy Water", "Volt Switch", "Acid Spray"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Water"),
      mon("Luxray", "Flame Orb", "Guts", ["Wild Charge", "Facade", "Volt Switch", "Crunch"], "Adamant", { atk: 252, spe: 252, hp: 4 }, "Normal"),
      mon("Mismagius", "Focus Sash", "Levitate", ["Shadow Ball", "Mystical Fire", "Thunderbolt", "Nasty Plot"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
      mon("Manectric", "Manectite", "Lightning Rod", ["Thunderbolt", "Volt Switch", "Overheat", "Hidden Power Ice"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ice"),
      mon("Magnezone", "Choice Specs", "Analytic", ["Thunderbolt", "Flash Cannon", "Volt Switch", "Body Press"], "Modest", { hp: 168, spa: 252, spe: 88 }, "Water"),
    ],
    gimmickItems: {
      manectric: { mega: "Manectite", zmove: "Electrium Z", fallback: "Choice Scarf" },
      bellibolt: { zmove: "Electrium Z", fallback: "Assault Vest" },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "어디까지 올라왔나 시험해 주마. 각오해.", en: "Let's test how far you've come. Brace yourself.", ja: "どこまで来たか試してやる。覚悟しな。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "한계를 뛰어넘는 진화를 똑똑히 봐 두라고.", en: "Watch closely as we break past the limit.", ja: "限界を超えた進化をしかと見ておけ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "겨우 이 정도로 끝날 내가 아니지.", en: "I'm not going down that easily.", ja: "たかがこの程度で終わる俺じゃない。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "흥, 제법이잖아. 우승까지 똑바로 가라고.", en: "Hmph, not bad. Go all the way to the title.", ja: "ふん、やるじゃないか。優勝まで突き進めよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "네 포켓몬들의 목소리가 들려. 진심을 보여 줘.", en: "I hear your Pokémon's voices. Show me your truth.", ja: "キミのポケモンの声が聞こえる。本気を見せて。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "모든 마음이 하나로 모인 일격이야.", en: "A strike where every heart aligns as one.", ja: "すべての心がひとつになった一撃だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "마지막 한 마리까지 서로를 믿고 있어.", en: "Even down to one, we trust each other.", ja: "最後の一匹まで互いに信じ合っている。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "훌륭한 조화였어. 네가 옳았다는 걸 인정할게.", en: "Wonderful harmony. I acknowledge your strength.", ja: "見事な調和だった。キミの強さを認めるよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "이번엔 절대 물러서지 않아. 전력을 다할게.", en: "I won't back down this time. Everything I've got.", ja: "今回は絶対に引かない。全力を出し切るよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "이 한 방에 모든 걸 걸겠어.", en: "I'm betting everything on this move.", ja: "この一撃にすべてを懸ける。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "아직 안 끝났어. 끝까지 물어뜯을 거야.", en: "It's not over yet. I'll fight to the bitter end.", ja: "まだ終わってない。最後まで食らいつく。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "또 졌네. 그래도 이번엔 후회 없는 승부였어.", en: "Lost again. Still, I have no regrets this time.", ja: "また負けたか。でも今回は悔いのない勝負だった。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "신화의 조각을 찾는 여행, 그 정점을 겨뤄 봅시다.", en: "Let us clash at the peak of our journey.", ja: "神話の欠片を探す旅、その頂点を競いましょう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "고대부터 이어진 압도적인 힘을 보시지요.", en: "Behold overwhelming power passed down from antiquity.", ja: "古代から受け継がれし圧倒的な力をご覧あれ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "이 정도로 쓰러진다면 신화라 부를 수 없지요.", en: "Falling here would be unworthy of myth.", ja: "この程度で倒れては神話とは呼べませんね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "대단한 전술입니다. 역사의 한 페이지를 보았군요.", en: "Astounding tactics. I witnessed a page of history.", ja: "見事な戦術です。歴史の1ページを見ましたよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "뜨겁게 타오르는 승부를 해 보자고.", en: "Let's ignite a blazing battle.", ja: "熱く燃え上がる勝負をしようぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "불꽃처럼 폭발하는 전력을 받아 내 봐.", en: "Withstand this explosive burst of flame.", ja: "炎のように爆発する全力を受け止めてみろ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "불씨는 아직 꺼지지 않았어.", en: "The ember hasn't gone out yet.", ja: "火種はまだ消えていないぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "화끈한 승부였어. 땀이 식질 않는군.", en: "What a fiery match. My blood is still pumping.", ja: "熱い勝負だったぜ。汗が引かないな。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "좋아하는 포켓몬으로 이기는 맛, 보여 줄게.", en: "Let me show you winning with the Pokémon I love.", ja: "好きなポケモンで勝つ醍醐味、見せてあげる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "어둠 속에서 빛나는 반전을 준비했어.", en: "I've prepared a reversal shining out of the dark.", ja: "闇の中で輝く逆転を用意したわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "진짜 강함은 마지막 순간에 드러나는 법이야.", en: "True strength reveals itself in the final moment.", ja: "本当の強さは最後の瞬間に現れるものよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "멋진 싸움이었어. 포켓몬을 믿는 마음이 전해졌어.", en: "A wonderful fight. I felt your faith in your team.", ja: "素敵な戦いだったわ。ポケモンを信じる心が伝わった。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
  {
    id: "caitlin",
    tier: 2,
    name: { ko: "카틀레야", en: "Caitlin", ja: "カトレア" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "하나 사천왕", en: "Unova Elite Four", ja: "イッシュ四天王" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Reuniclus",
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "하품이 나오지 않을 만큼 흥미로운 승부를 부탁해요.", en: "Give me a match intriguing enough to keep me awake.", ja: "あくびが出ないくらい興味深い勝負をお願いしますわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "절제된 힘의 진수를 직접 느껴보세요.", en: "Feel the essence of restrained power.", ja: "抑えていた力の真髄を味わってみてください。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "이제야 조금 잠이 깨는 것 같군요.", en: "Now I am finally starting to wake up.", ja: "ようやく少し目が覚めてきましたわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "품격 있는 승리였어요. 다시 겨루고 싶네요.", en: "A graceful victory. I would welcome a rematch.", ja: "品格のある勝利でしたわ。またお手合わせ願います。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Tapu Lele", "Choice Specs", "Psychic Surge", ["Psychic", "Moonblast", "Focus Blast", "Shadow Ball"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Fairy"),
      mon("Reuniclus", "Psychium Z", "Magic Guard", ["Calm Mind", "Psyshock", "Focus Blast", "Recover"], "Bold", { hp: 252, def: 252, spd: 4 }, "Fighting"),
      mon("Metagross", "Metagrossite", "Clear Body", ["Meteor Mash", "Earthquake", "Ice Punch", "Bullet Punch"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Sigilyph", "Life Orb", "Magic Guard", ["Air Slash", "Psychic", "Heat Wave", "Roost"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Fire"),
      mon("Gothitelle", "Leftovers", "Competitive", ["Psychic", "Thunderbolt", "Calm Mind", "Shadow Ball"], "Bold", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Bronzong", "Leftovers", "Levitate", ["Stealth Rock", "Gyro Ball", "Earthquake", "Toxic"], "Relaxed", { hp: 252, def: 252, spd: 4 }, "Water"),
    ],
    gimmickItems: {
      metagross: { mega: "Metagrossite", zmove: "Steelium Z", fallback: "Assault Vest" },
      reuniclus: { zmove: "Psychium Z", fallback: "Life Orb" },
    },
  },
  {
    id: "guzma",
    tier: 2,
    name: { ko: "구즈마", en: "Guzma", ja: "グズマ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "스컬단 보스", en: "Team Skull Boss", ja: "スカル団ボス" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Golisopod",
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "내가 바로 파괴 그 자체다. 각오해라.", en: "It is your boy Guzma, destruction in human form.", ja: "オレ様が破壊そのものだ。覚悟しな。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "빈틈없이 전부 박살 내주지.", en: "Gonna smash everything to pieces right here.", ja: "スキなく全部ぶっ壊してやるぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "제법 버티는데. 하지만 이젠 끝이야.", en: "You held on well, yet this is where it ends.", ja: "なかなか粘るじゃねえか。だがここまでだ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "빌어먹을, 또 깨졌군. 인정한다.", en: "Damn, beat again. I give you that.", ja: "クソッ、またやられたか。認めてやるよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Araquanid", "Focus Sash", "Water Bubble", ["Sticky Web", "Liquidation", "Leech Life", "Mirror Coat"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Water"),
      mon("Golisopod", "Buginium Z", "Emergency Exit", ["First Impression", "Liquidation", "Aqua Jet", "Knock Off"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Water"),
      mon("Pinsir", "Pinsirite", "Hyper Cutter", ["Swords Dance", "Return", "Close Combat", "Quick Attack"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying"),
      mon("Scizor", "Choice Band", "Technician", ["Bullet Punch", "U-turn", "Knock Off", "Close Combat"], "Adamant", { hp: 248, atk: 252, spd: 8 }, "Steel"),
      mon("Vikavolt", "Heavy-Duty Boots", "Levitate", ["Thunderbolt", "Bug Buzz", "Volt Switch", "Roost"], "Modest", { hp: 248, spa: 252, spd: 8 }, "Electric"),
      mon("Volcarona", "Heavy-Duty Boots", "Flame Body", ["Quiver Dance", "Flamethrower", "Bug Buzz", "Giga Drain"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Grass"),
    ],
    gimmickItems: {
      pinsir: { mega: "Pinsirite", zmove: "Flyinium Z", fallback: "Life Orb" },
      golisopod: { zmove: "Buginium Z", fallback: "Heavy-Duty Boots" },
    },
  },
  {
    id: "marnie",
    tier: 2,
    name: { ko: "마리", en: "Marnie", ja: "マリィ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "스파이크마을 체육관 관장", en: "Spikemuth Gym Leader", ja: "スパイクジムリーダー" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Grimmsnarl",
    signatureGimmick: "dynamax",
    lines: {
      intro: { ko: "응원해 주는 사람들 몫까지 제대로 붙어볼게.", en: "I will battle properly for everyone cheering me on.", ja: "応援してくれるみんなの分までしっかり戦うよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "우리만의 승부수를 지금 보여줄게.", en: "Time to show our own trump card.", ja: "あたしたちの切り札を今見せてあげる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "아직 포기 안 했어. 지금부터가 시작이야.", en: "Not giving up yet. It starts right here.", ja: "まだ諦めてないよ。ここからが本番だもん。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "졌지만 시원한 승부였어. 고마워.", en: "Lost, yet it was a clean match. Thanks.", ja: "負けたけどスッキリした勝負だったよ。ありがとう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Grimmsnarl", "Light Clay", "Prankster", ["Reflect", "Light Screen", "Parting Shot", "Spirit Break"], "Careful", { hp: 252, def: 132, spd: 124 }, "Steel"),
      mon("Morpeko", "Focus Sash", "Hunger Switch", ["Aura Wheel", "Rapid Spin", "Parting Shot", "Knock Off"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Electric"),
      mon("Scrafty", "Leftovers", "Intimidate", ["Dragon Dance", "Knock Off", "Drain Punch", "Iron Head"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Poison"),
      mon("Toxicroak", "Life Orb", "Dry Skin", ["Gunk Shot", "Close Combat", "Sucker Punch", "Swords Dance"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Dark"),
      mon("Absol", "Absolite", "Justified", ["Sucker Punch", "Knock Off", "Play Rough", "Close Combat"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Dark"),
      mon("Kingambit", "Black Glasses", "Supreme Overlord", ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Swords Dance"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Dark"),
    ],
    gimmickItems: {
      absol: { mega: "Absolite", zmove: "Darkinium Z", fallback: "Focus Sash" },
      grimmsnarl: { zmove: "Fairium Z", fallback: "Light Clay" },
    },
  },
  {
    id: "rika",
    tier: 2,
    name: { ko: "칠리", en: "Rika", ja: "チリ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "팔데아 사천왕", en: "Paldea Elite Four", ja: "パルデア四天王" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Clodsire",
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "면접은 이미 끝났으니 실전으로 봅시다.", en: "The interview is over, so let us see how you battle.", ja: "面接は終わりや。実戦で見せてもらいまひょか。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "단단한 땅 밑에서 한 방 뒤집어 보실까.", en: "Time to flip the matchup from beneath the ground.", ja: "硬い地面の下からひっくり返したろか。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "마지막 카드까지 쉽게 내주진 않습니다.", en: "Not handing over my last card easily.", ja: "最後の一枚はそう簡単には渡へんで。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "합격입니다. 다음 무대에서도 기대하겠어요.", en: "You pass. Looking forward to your next stage.", ja: "合格や。次の舞台も期待してるで。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Ting-Lu", "Leftovers", "Vessel of Ruin", ["Stealth Rock", "Earthquake", "Ruination", "Whirlwind"], "Careful", { hp: 252, def: 4, spd: 252 }, "Poison"),
      mon("Clodsire", "Heavy-Duty Boots", "Unaware", ["Earthquake", "Toxic", "Recover", "Spikes"], "Careful", { hp: 252, def: 4, spd: 252 }, "Dark"),
      mon("Great Tusk", "Heavy-Duty Boots", "Protosynthesis", ["Headlong Rush", "Close Combat", "Rapid Spin", "Ice Spinner"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Camerupt", "Cameruptite", "Solid Rock", ["Fire Blast", "Earth Power", "Stealth Rock", "Ancient Power"], "Modest", { hp: 248, spa: 252, spd: 8 }, "Grass"),
      mon("Dugtrio", "Focus Sash", "Sand Force", ["Earthquake", "Stone Edge", "Sucker Punch", "Stealth Rock"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Ground"),
      mon("Donphan", "Assault Vest", "Sturdy", ["Earthquake", "Ice Shard", "Knock Off", "Rapid Spin"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Water"),
    ],
    gimmickItems: {
      camerupt: { mega: "Cameruptite", zmove: "Groundium Z", fallback: "Life Orb" },
      greattusk: { zmove: "Groundium Z", fallback: "Heavy-Duty Boots" },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "결국 마지막에 서는 건 단단한 강철과 전략이지.", en: "In the end, unyielding steel and strategy prevail.", ja: "最後に立っているのは硬き鋼と戦略だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "강철의 의지가 새로운 모습으로 완성된다.", en: "The will of steel takes its perfected form.", ja: "鋼の意志が新たな姿として完成する。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "가장 단단한 순간은 벼랑 끝에서 찾아오지.", en: "The hardest edge is forged at the brink.", ja: "最も硬き輝きは崖っぷちで生まれる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "내 강철을 뚫어냈군. 챔피언에 걸맞은 실력이야.", en: "You pierced my steel. Worthy of a champion.", ja: "僕の鋼を貫いたか。チャンピオンに相応しい実力だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "오랜만에 가슴이 뛰는 상대를 만났네요.", en: "It has been a while since an opponent stirred my heart.", ja: "久しぶりに胸が高鳴る相手に出会えましたね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "신화의 정점에 선 일격을 보여 드리죠.", en: "Let me show you a strike from the summit of myth.", ja: "神話の頂点に立つ一撃をお見せしましょう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "여기서 물러나면 챔피언이라 부를 수 없겠죠.", en: "Stepping back here would disgrace the title.", ja: "ここで退いてはチャンピオンの名が泣きますね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "빈틈없는 승리예요. 새로운 전설의 탄생을 축하합니다.", en: "A flawless victory. Congratulations on a new legend.", ja: "完璧な勝利です。新たな伝説の誕生を祝福します。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "dynamax",
    lines: {
      intro: { ko: "경기장이 들썩일 챔피언 타임의 시작이다.", en: "Time to shake the stadium with Champion Time.", ja: "スタジアムが揺れるチャンピオンタイムの始まりだ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "거대한 함성과 함께 다이맥스 전개다.", en: "Unleash Dynamax with the roar of the crowd.", ja: "巨大な歓声と共にダイマックス展開だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "무패의 자존심은 마지막 한 마리에서 빛난다.", en: "Undefeated pride shines brightest on the last mon.", ja: "無敗の誇りは最後の一匹で輝くんだ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "끝내주는 명승부였어. 새로운 무패 챔피언이 탄생했군.", en: "An unforgettable clash. A new champion is crowned.", ja: "最高の名勝負だった。新たな無敗のチャンピオンの誕生だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "...", en: "...", ja: "..." }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "...", en: "...", ja: "..." }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "......", en: "......", ja: "......" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "...잘 싸웠다.", en: "...Well fought.", ja: "…よく戦った。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "드래곤 마스터의 패기를 직접 느껴 보아라.", en: "Feel the might of a Dragon Master firsthand.", ja: "ドラゴン使いの覇気を直接味わうがいい。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "하늘을 가르는 용의 비기가 작렬한다.", en: "The secret art of dragons tears across the sky.", ja: "空を裂く龍の奥義が炸裂する。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "망토를 휘날리며 끝까지 버텨 내마.", en: "My cape flies until the very last breath.", ja: "マントを翻し最後まで耐え抜いてみせる。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "참으로 거센 기세로구나. 네 승리를 인정하마.", en: "What fierce momentum. I acknowledge your victory.", ja: "実に見事な勢いだ。お前の勝利を認めよう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
    signatureGimmick: "mega",
    lines: {
      intro: { ko: "아름답고 강렬한 배틀을 함께 만들어 보아요.", en: "Let us craft a battle of beauty and power.", ja: "美しくも激しいバトルを共に創りましょう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "빛나는 메가진화의 선율을 감상하세요.", en: "Admire the radiant melody of Mega Evolution.", ja: "輝くメガシンカの旋律をご覧ください。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "무대의 클라이맥스는 바로 지금이에요.", en: "The climax of this stage is right now.", ja: "舞台のクライマックスはまさに今ですわ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "정말 멋진 주연이었어요. 박수를 보냅니다.", en: "What a brilliant lead performance. Bravo.", ja: "本当に素敵な主演でしたわ。拍手を送ります。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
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
  {
    id: "alder",
    tier: 3,
    name: { ko: "노간주", en: "Alder", ja: "アデク" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "하나 초대 챔피언", en: "Former Unova Champion", ja: "イッシュ初代チャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Volcarona",
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "포켓몬과 마음이 통하는 뜨거운 승부를 펼쳐 보자.", en: "Let us have a fiery battle where hearts connect with Pokémon.", ja: "ポケモンと心が通い合う熱い勝負をしようじゃないか。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "태양보다 뜨거운 불꽃이 타오른다.", en: "Flames burning hotter than the sun itself.", ja: "太陽よりも熱い炎が燃え上がるぞ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "이 한 마리에 남은 모든 뜻을 걸겠다.", en: "Everything remaining rides on this final Pokémon.", ja: "この一匹に残りの全てを懸けるぞ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "허허, 참으로 눈부신 유대였어. 완패다.", en: "Haha, what a dazzling bond. Total defeat.", ja: "ハハハ、実に眩しい絆だったぞ。完敗だ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Bouffalant", "Assault Vest", "Sap Sipper", ["Head Charge", "Earthquake", "Close Combat", "Megahorn"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Ground"),
      mon("Volcarona", "Firium Z", "Flame Body", ["Quiver Dance", "Fire Blast", "Bug Buzz", "Giga Drain"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Grass"),
      mon("Escavalier", "Leftovers", "Overcoat", ["Megahorn", "Iron Head", "Knock Off", "Drill Run"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Water"),
      mon("Heracross", "Heracronite", "Moxie", ["Close Combat", "Pin Missile", "Rock Blast", "Bullet Seed"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Bug"),
      mon("Druddigon", "Rocky Helmet", "Rough Skin", ["Stealth Rock", "Dragon Tail", "Glare", "Earthquake"], "Impish", { hp: 252, def: 252, spd: 4 }, "Steel"),
      mon("Braviary", "Heavy-Duty Boots", "Defiant", ["Brave Bird", "Close Combat", "U-turn", "Roost"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying"),
    ],
    gimmickItems: {
      heracross: { mega: "Heracronite", zmove: "Fightinium Z", fallback: "Flame Orb" },
      volcarona: { zmove: "Firium Z", fallback: "Heavy-Duty Boots" },
    },
  },
  {
    id: "iris",
    tier: 3,
    name: { ko: "아이리스", en: "Iris", ja: "アイリス" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "하나 챔피언", en: "Unova Champion", ja: "イッシュチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Haxorus",
    signatureGimmick: "dynamax",
    lines: {
      intro: { ko: "전력으로 부딪혀 와. 나도 지지 않을 거니까.", en: "Come at me with everything. I will not lose either.", ja: "全力でぶつかってきて。あたしも負けないから。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "용의 기백으로 하늘을 가른다.", en: "Cleaving the sky with a dragon's spirit.", ja: "ドラゴンの気迫で空を切り裂くよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "지금부터가 진짜 하이라이트야.", en: "Now comes the real highlight.", ja: "ここからが本当のクライマックスだよ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "우와, 진짜 강하네. 다음엔 꼭 이길 거야.", en: "Whoa, you are seriously strong. Next time I win.", ja: "うわあ、本当に強いね。次は絶対勝つからね。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Hydreigon", "Choice Scarf", "Levitate", ["Draco Meteor", "Dark Pulse", "Flamethrower", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Haxorus", "Focus Sash", "Mold Breaker", ["Dragon Dance", "Outrage", "Earthquake", "Iron Head"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
      mon("Lapras", "Leftovers", "Water Absorb", ["Freeze-Dry", "Hydro Pump", "Thunderbolt", "Ice Shard"], "Modest", { hp: 252, spa: 252, spd: 4 }, "Water"),
      mon("Aggron", "Aggronite", "Sturdy", ["Heavy Slam", "Earthquake", "Stealth Rock", "Body Press"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water"),
      mon("Archeops", "Focus Sash", "Defeatist", ["Head Smash", "Acrobatics", "Earthquake", "Taunt"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Rock"),
      mon("Salamence", "Heavy-Duty Boots", "Intimidate", ["Dragon Dance", "Dual Wingbeat", "Earthquake", "Roost"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Steel"),
    ],
    gimmickItems: {
      aggron: { mega: "Aggronite", zmove: "Steelium Z", fallback: "Rocky Helmet" },
      haxorus: { zmove: "Dragonium Z", fallback: "Focus Sash" },
    },
  },
  {
    id: "kukui",
    tier: 3,
    name: { ko: "쿠쿠이박사", en: "Professor Kukui", ja: "ククイ博士" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "알로라 초대 챔피언", en: "Alola First Champion", ja: "アローラ初代チャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Incineroar",
    signatureGimmick: "zmove",
    lines: {
      intro: { ko: "전력 포즈로 마음을 맞춘 알로라의 열기를 보여주지.", en: "Feel the heat of Alola with all-out Z-Power.", ja: "ゼンリョクの熱さをアローラ流で見せてやるぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "온 힘을 다한 전력의 일격이 작렬한다.", en: "An all-out strike erupts at maximum power.", ja: "全力を込めた一撃が炸裂するぜ。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "챔피언의 무대는 마지막까지 뜨거워야 제맛이지.", en: "A champion's stage burns bright until the end.", ja: "チャンピオンの舞台は最後まで熱くないとな。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "이거 정말 최고였어. 다음 연구에 큰 영감이 되겠군.", en: "That was incredible. Great inspiration for my research.", ja: "これは最高だったぜ。研究のいい刺激になった。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Lycanroc", "Focus Sash", "Steadfast", ["Stealth Rock", "Accelerock", "Stone Edge", "Endeavor"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Rock"),
      mon("Incineroar", "Incinium Z", "Intimidate", ["Darkest Lariat", "Flare Blitz", "Knock Off", "Parting Shot"], "Adamant", { hp: 252, atk: 252, spd: 4 }, "Ghost"),
      mon("Ninetales-Alola", "Light Clay", "Snow Warning", ["Aurora Veil", "Blizzard", "Moonblast", "Freeze-Dry"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Water"),
      mon("Braviary", "Choice Scarf", "Defiant", ["Brave Bird", "Close Combat", "U-turn", "Rock Slide"], "Jolly", { atk: 252, spe: 252, hp: 4 }, "Flying"),
      mon("Magnezone", "Assault Vest", "Sturdy", ["Thunderbolt", "Flash Cannon", "Volt Switch", "Body Press"], "Modest", { hp: 168, spa: 252, spe: 88 }, "Water"),
      mon("Venusaur", "Venusaurite", "Chlorophyll", ["Giga Drain", "Sludge Bomb", "Earth Power", "Synthesis"], "Modest", { hp: 248, spa: 252, spd: 8 }, "Steel"),
    ],
    gimmickItems: {
      venusaur: { mega: "Venusaurite", zmove: "Grassium Z", fallback: "Black Sludge" },
      incineroar: { zmove: "Incinium Z", fallback: "Heavy-Duty Boots" },
    },
  },
  {
    id: "geeta",
    tier: 3,
    name: { ko: "테사", en: "Geeta", ja: "オモダカ" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    title: { ko: "팔데아 톱 챔피언", en: "Paldea Top Champion", ja: "パルデアトップチャンピオン" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    ace: "Glimmora",
    signatureGimmick: "terastallize",
    lines: {
      intro: { ko: "톱 챔피언의 품격으로 당신의 실력을 시험하겠습니다.", en: "As Top Champion, I shall test your true caliber.", ja: "トップチャンピオンの威厳をもって実力を試しましょう。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      gimmick: { ko: "찬란한 결정의 빛 아래 빈틈을 허용하지 않습니다.", en: "Under crystal radiance, no opening goes unpunished.", ja: "煌めく結晶の輝きの前では隙は許しません。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      clutch: { ko: "아직 승부는 끝나지 않았습니다. 집중하십시오.", en: "The match is not decided yet. Stay focused.", ja: "まだ勝負は決していません。集中なさい。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
      defeat: { ko: "탁월합니다. 팔데아의 새로운 별을 보았군요.", en: "Exemplary. I have witnessed a rising star.", ja: "見事です。新たな才能を目の当たりにしました。" }, // i18n-keep: 다국어 트레이너와 렌탈 데이터
    },
    team: [
      mon("Glimmora", "Focus Sash", "Toxic Debris", ["Stealth Rock", "Mortal Spin", "Power Gem", "Earth Power"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Rock"),
      mon("Espathra", "Leftovers", "Speed Boost", ["Calm Mind", "Lumina Crash", "Dazzling Gleam", "Protect"], "Bold", { hp: 252, def: 252, spe: 4 }, "Fairy"),
      mon("Kingambit", "Black Glasses", "Supreme Overlord", ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Swords Dance"], "Adamant", { hp: 252, atk: 252, spe: 4 }, "Dark"),
      mon("Dragapult", "Choice Specs", "Infiltrator", ["Shadow Ball", "Draco Meteor", "Flamethrower", "U-turn"], "Timid", { spa: 252, spe: 252, hp: 4 }, "Ghost"),
      mon("Gardevoir", "Gardevoirite", "Trace", ["Hyper Voice", "Psyshock", "Focus Blast", "Calm Mind"], "Timid", { spa: 252, spe: 252, def: 4 }, "Fairy"),
      mon("Chesnaught", "Rocky Helmet", "Bulletproof", ["Spikes", "Body Press", "Wood Hammer", "Synthesis"], "Impish", { hp: 252, def: 252, spd: 4 }, "Water"),
    ],
    gimmickItems: {
      gardevoir: { mega: "Gardevoirite", zmove: "Fairium Z", fallback: "Choice Specs" },
      glimmora: { zmove: "Rockium Z", fallback: "Focus Sash" },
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

export function trainerLine(trainer, kind = "intro", lang = "ko") {
  const entry = trainer?.lines?.[kind];
  return entry?.[lang] || entry?.ko || "";
}
