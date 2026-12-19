// Curated Regulation M-D (Season M-9) ranker & archetype overrides for flagship meta Pokemon
// (Japanese ladder top archetypes + Korean ranker archetypes such as 눈파티).
// Every override is validated by build-pokedb-sets.mjs through validateTeam(), faults(), and idleMoves().
export const RANKER_OVERRIDES_MD = {
  singles: {
    Garchomp: [
      { weight: 0.42, ability: "Rough Skin", items: ["Garchompite Z"], moves: ["Draco Meteor", "Earth Power", "Flamethrower", "Power Gem"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.26, ability: "Rough Skin", items: ["Focus Sash"], moves: ["Earthquake", "Stealth Rock", "Outrage", "Rock Tomb"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Rough Skin", items: ["Choice Scarf"], moves: ["Earthquake", "Outrage", "Rock Slide", "Dragon Claw"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.14, ability: "Rough Skin", items: ["Garchompite"], moves: ["Swords Dance", "Earthquake", "Scale Shot", "Fire Fang"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Dragonite: [
      { weight: 0.38, ability: "Multiscale", items: ["Weakness Policy"], moves: ["Dragon Dance", "Extreme Speed", "Earthquake", "Fire Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.26, ability: "Multiscale", items: ["Dragoninite"], moves: ["Draco Meteor", "Air Slash", "Flamethrower", "Roost"], nature: "Modest", evs: { hp: 4, spa: 30, spe: 32 }, mega: true },
      { weight: 0.20, ability: "Multiscale", items: ["Choice Band"], moves: ["Extreme Speed", "Outrage", "Earthquake", "Fire Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Multiscale", items: ["Rocky Helmet"], moves: ["Dragon Tail", "Earthquake", "Extreme Speed", "Roost"], nature: "Impish", evs: { hp: 32, def: 26, spe: 8 } },
    ],
    Heatran: [
      { weight: 0.52, ability: "Flash Fire", items: ["Air Balloon"], moves: ["Magma Storm", "Earth Power", "Flash Cannon", "Stealth Rock"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.20, ability: "Flash Fire", items: ["Leftovers"], moves: ["Magma Storm", "Earth Power", "Taunt", "Protect"], nature: "Calm", evs: { hp: 32, spd: 20, spe: 14 } },
      { weight: 0.15, ability: "Flash Fire", items: ["Assault Vest"], moves: ["Magma Storm", "Earth Power", "Flash Cannon", "Power Gem"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.13, ability: "Flash Fire", items: ["Heatranite"], moves: ["Magma Storm", "Earth Power", "Flash Cannon", "Taunt"], nature: "Modest", evs: { hp: 20, spa: 32, spe: 14 }, mega: true },
    ],
    "Ninetales-Alola": [
      { weight: 1.0, ability: "Snow Warning", items: ["Light Clay"], moves: ["Aurora Veil", "Encore", "Freeze-Dry", "Blizzard"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Baxcalibur: [
      { weight: 0.44, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Dragon Dance", "Icicle Crash", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 4, atk: 30, spe: 32 }, mega: true },
      { weight: 0.30, ability: "Thermal Exchange", items: ["Focus Sash"], moves: ["Icicle Spear", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.14, ability: "Thermal Exchange", items: ["Assault Vest"], moves: ["Icicle Crash", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.12, ability: "Thermal Exchange", items: ["Choice Band"], moves: ["Icicle Crash", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Beartic: [
      { weight: 1.0, ability: "Slush Rush", items: ["Life Orb"], moves: ["Swords Dance", "Icicle Crash", "Close Combat", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Lucario: [
      { weight: 0.72, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Nasty Plot", "Aura Sphere", "Flash Cannon", "Dark Pulse"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.28, ability: "Inner Focus", items: ["Lucarionite"], moves: ["Swords Dance", "Close Combat", "Meteor Mash", "Bullet Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Regieleki: [
      { weight: 0.50, ability: "Transistor", items: ["Choice Specs"], moves: ["Thunderbolt", "Volt Switch", "Thunder Cage", "Hyper Beam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.35, ability: "Transistor", items: ["Light Clay"], moves: ["Reflect", "Light Screen", "Volt Switch", "Thunderbolt"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.15, ability: "Transistor", items: ["Focus Sash"], moves: ["Thunderbolt", "Volt Switch", "Thunder Cage", "Explosion"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Scizor: [
      { weight: 0.45, ability: "Technician", items: ["Choice Band"], moves: ["Bullet Punch", "U-turn", "Close Combat", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.30, ability: "Technician", items: ["Scizorite"], moves: ["Swords Dance", "Bullet Punch", "Knock Off", "Close Combat"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 }, mega: true },
      { weight: 0.25, ability: "Technician", items: ["Rocky Helmet"], moves: ["Bullet Punch", "U-turn", "Knock Off", "Roost"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
  },
  doubles: {
    Raichu: [
      { weight: 0.80, ability: "Lightning Rod", items: ["Raichunite Y"], moves: ["Fake Out", "Thunderbolt", "Focus Blast", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.20, ability: "Lightning Rod", items: ["Raichunite X"], moves: ["Fake Out", "Volt Tackle", "Brick Break", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Charizard: [
      { weight: 0.88, ability: "Blaze", items: ["Charizardite Y"], moves: ["Heat Wave", "Weather Ball", "Solar Beam", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.12, ability: "Blaze", items: ["Charizardite X"], moves: ["Flare Blitz", "Dragon Claw", "Dragon Dance", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Dondozo: [
      { weight: 0.72, ability: "Unaware", items: ["Leftovers"], moves: ["Wave Crash", "Order Up", "Earthquake", "Protect"], nature: "Adamant", evs: { hp: 4, atk: 30, spe: 32 } },
      { weight: 0.28, ability: "Unaware", items: ["Sitrus Berry"], moves: ["Wave Crash", "Body Press", "Yawn", "Protect"], nature: "Impish", evs: { hp: 32, def: 20, spd: 14 } },
    ],
    Tatsugiri: [
      { weight: 0.58, ability: "Storm Drain", items: ["Tatsugirinite"], moves: ["Draco Meteor", "Muddy Water", "Icy Wind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.42, ability: "Commander", items: ["Choice Scarf"], moves: ["Draco Meteor", "Muddy Water", "Icy Wind", "Helping Hand"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
  },
};
