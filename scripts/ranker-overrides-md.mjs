// Curated Regulation M-D (Season M-9) ranker & archetype overrides for flagship meta Pokemon
// (Japanese ladder top archetypes + Korean ranker archetypes such as 눈파티).
// Singles: the 80 most used species of Season M-9, whole builds set by hand from articles and statistics (docs/SAMPLE_SETS.md 6장).
// Every override is validated by build-pokedb-sets.mjs through validateTeam(), faults(), and idleMoves().
export const RANKER_OVERRIDES_MD = {
  singles: {
    Primarina: [
      { weight: 0.72, ability: "Torrent", items: ["Assault Vest"], moves: ["Moonblast", "Sparkling Aria", "Flip Turn", "Aqua Jet"], nature: "Modest", evs: { hp: 32, def: 20, spa: 14 } },
      { weight: 0.17, ability: "Torrent", items: ["Sitrus Berry"], moves: ["Moonblast", "Sparkling Aria", "Aqua Jet", "Calm Mind"], nature: "Modest", evs: { hp: 32, def: 18, spa: 16 } },
      { weight: 0.11, ability: "Torrent", items: ["Leftovers"], moves: ["Moonblast", "Sparkling Aria", "Encore", "Calm Mind"], nature: "Bold", evs: { hp: 32, def: 18, spa: 16 } },
    ],
    Garchomp: [
      { weight: 0.37, ability: "Rough Skin", items: ["Garchompite Z"], moves: ["Draco Meteor", "Earth Power", "Flamethrower", "Power Gem"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.19, ability: "Rough Skin", items: ["Focus Sash"], moves: ["Earthquake", "Stealth Rock", "Scale Shot", "Poison Jab"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.13, ability: "Rough Skin", items: ["Choice Scarf"], moves: ["Outrage", "Earthquake", "Poison Jab", "Rock Slide"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.12, ability: "Rough Skin", items: ["Sitrus Berry"], moves: ["Earthquake", "Dragon Tail", "Stealth Rock", "Spikes"], nature: "Impish", evs: { hp: 32, def: 18, spd: 11, spe: 5 } },
      { weight: 0.10, ability: "Rough Skin", items: ["Rocky Helmet"], moves: ["Earthquake", "Dragon Tail", "Stealth Rock", "Fire Fang"], nature: "Impish", evs: { hp: 32, def: 32, spe: 2 } },
      { weight: 0.09, ability: "Rough Skin", items: ["Choice Band"], moves: ["Outrage", "Earthquake", "Poison Jab", "Fire Fang"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Golisopod: [
      { weight: 0.38, ability: "Emergency Exit", items: ["Golisopite"], moves: ["First Impression", "Sucker Punch", "Iron Head", "Leech Life"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.37, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Swords Dance", "Leech Life", "Close Combat", "Aqua Jet"], nature: "Adamant", evs: { hp: 16, atk: 20, spe: 30 }, mega: true },
      { weight: 0.25, ability: "Emergency Exit", items: ["Golisopite"], moves: ["U-turn", "Iron Head", "Drill Run", "Sucker Punch"], nature: "Brave", evs: { hp: 31, atk: 32, spd: 3 }, mega: true },
    ],
    Heatran: [
      { weight: 0.46, ability: "Flash Fire", items: ["Air Balloon"], moves: ["Magma Storm", "Earth Power", "Flash Cannon", "Stealth Rock"], nature: "Modest", evs: { hp: 31, spa: 32, spe: 3 } },
      { weight: 0.25, ability: "Flash Fire", items: ["Air Balloon"], moves: ["Lava Plume", "Earth Power", "Flash Cannon", "Power Gem"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Flash Fire", items: ["Leftovers"], moves: ["Magma Storm", "Earth Power", "Taunt", "Protect"], nature: "Calm", evs: { hp: 32, spd: 32, spe: 2 } },
      { weight: 0.11, ability: "Flash Fire", items: ["Assault Vest"], moves: ["Flamethrower", "Earth Power", "Flash Cannon", "Power Gem"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Salamence: [
      { weight: 0.44, ability: "Intimidate", items: ["Salamencite"], moves: ["Dragon Dance", "Double-Edge", "Earthquake", "Roost"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.33, ability: "Intimidate", items: ["Salamencite"], moves: ["Dragon Dance", "Double-Edge", "Earthquake", "Fire Blast"], nature: "Naive", evs: { hp: 1, atk: 19, spa: 14, spe: 32 }, mega: true },
      { weight: 0.23, ability: "Intimidate", items: ["Salamencite"], moves: ["Double-Edge", "Draco Meteor", "Fire Blast", "Earthquake"], nature: "Naive", evs: { atk: 21, spa: 13, spe: 32 }, mega: true },
    ],
    Latios: [
      { weight: 0.38, ability: "Levitate", items: ["Choice Specs"], moves: ["Luster Purge", "Draco Meteor", "Mystical Fire", "Thunderbolt"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.25, ability: "Levitate", items: ["Choice Specs"], moves: ["Luster Purge", "Draco Meteor", "Aura Sphere", "Flip Turn"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.30, ability: "Levitate", items: ["Choice Scarf"], moves: ["Luster Purge", "Draco Meteor", "Ice Beam", "Flip Turn"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.07, ability: "Levitate", items: ["Latiosite"], moves: ["Luster Purge", "Draco Meteor", "Aura Sphere", "Ice Beam"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Meowscarada: [
      { weight: 0.36, ability: "Protean", items: ["Choice Scarf"], moves: ["Flower Trick", "Triple Axel", "Thunder Punch", "U-turn"], nature: "Adamant", evs: { atk: 27, def: 7, spe: 32 } },
      { weight: 0.31, ability: "Protean", items: ["Choice Band"], moves: ["Flower Trick", "Triple Axel", "Knock Off", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.17, ability: "Protean", items: ["Focus Sash"], moves: ["Flower Trick", "Triple Axel", "Sucker Punch", "Low Kick"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Protean", items: ["Life Orb"], moves: ["Flower Trick", "Triple Axel", "Knock Off", "Sucker Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Dragonite: [
      { weight: 0.28, ability: "Multiscale", items: ["Weakness Policy"], moves: ["Extreme Speed", "Earthquake", "Fire Punch", "Ice Spinner"], nature: "Adamant", evs: { hp: 31, atk: 32, spe: 3 } },
      { weight: 0.18, ability: "Multiscale", items: ["Weakness Policy"], moves: ["Dragon Dance", "Extreme Speed", "Earthquake", "Thunder Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.29, ability: "Multiscale", items: ["Dragoninite"], moves: ["Draco Meteor", "Flamethrower", "Thunderbolt", "Extreme Speed"], nature: "Modest", evs: { hp: 9, spa: 25, spe: 32 }, mega: true },
      { weight: 0.15, ability: "Multiscale", items: ["Choice Band"], moves: ["Extreme Speed", "Outrage", "Earthquake", "Fire Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Multiscale", items: ["Rocky Helmet"], moves: ["Extreme Speed", "Earthquake", "Ice Spinner", "Roost"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Archaludon: [
      { weight: 0.28, ability: "Stamina", items: ["Choice Specs"], moves: ["Draco Meteor", "Flash Cannon", "Thunderbolt", "Aura Sphere"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.24, ability: "Stamina", items: ["Sitrus Berry"], moves: ["Draco Meteor", "Flash Cannon", "Thunderbolt", "Stealth Rock"], nature: "Modest", evs: { hp: 32, def: 14, spa: 20 } },
      { weight: 0.19, ability: "Stamina", items: ["Assault Vest"], moves: ["Draco Meteor", "Flash Cannon", "Thunderbolt", "Dark Pulse"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.15, ability: "Stamina", items: ["Leftovers"], moves: ["Flash Cannon", "Thunderbolt", "Stealth Rock", "Roar"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
      { weight: 0.14, ability: "Sturdy", items: ["Red Card"], moves: ["Draco Meteor", "Steel Beam", "Stealth Rock", "Roar"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Rillaboom: [
      { weight: 0.30, ability: "Grassy Surge", items: ["Choice Band"], moves: ["Grassy Glide", "U-turn", "High Horsepower", "Drum Beating"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.20, ability: "Grassy Surge", items: ["Choice Band"], moves: ["Grassy Glide", "U-turn", "High Horsepower", "Wood Hammer"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.32, ability: "Grassy Surge", items: ["Assault Vest"], moves: ["Grassy Glide", "U-turn", "Drum Beating", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.18, ability: "Grassy Surge", items: ["Life Orb"], moves: ["Grassy Glide", "High Horsepower", "Drum Beating", "Knock Off"], nature: "Adamant", evs: { hp: 20, atk: 32, def: 4, spe: 10 } },
    ],
    Hippowdon: [
      { weight: 0.58, ability: "Sand Stream", items: ["Sitrus Berry"], moves: ["Earthquake", "Yawn", "Stealth Rock", "Whirlwind"], nature: "Impish", evs: { hp: 32, def: 3, spd: 31 } },
      { weight: 0.23, ability: "Sand Stream", items: ["Leftovers"], moves: ["Earthquake", "Yawn", "Stealth Rock", "Slack Off"], nature: "Impish", evs: { hp: 32, def: 17, spd: 17 } },
      { weight: 0.19, ability: "Sand Stream", items: ["Rocky Helmet"], moves: ["Earthquake", "Yawn", "Stealth Rock", "Slack Off"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Mimikyu: [
      { weight: 0.50, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Sneak", "Swords Dance", "Shadow Claw"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
      { weight: 0.26, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Sneak", "Swords Dance", "Curse"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
      { weight: 0.24, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Sneak", "Shadow Claw", "Wood Hammer"], nature: "Adamant", evs: { hp: 29, atk: 32, def: 5 } },
    ],
    Corviknight: [
      { weight: 0.62, ability: "Pressure", items: ["Rocky Helmet"], moves: ["Roost", "U-turn", "Iron Defense", "Body Press"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.25, ability: "Pressure", items: ["Rocky Helmet"], moves: ["Roost", "U-turn", "Brave Bird", "Taunt"], nature: "Impish", evs: { hp: 32, def: 6, spd: 25, spe: 3 } },
      { weight: 0.13, ability: "Mirror Armor", items: ["Leftovers"], moves: ["Roost", "Iron Defense", "Body Press", "Iron Head"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Latias: [
      { weight: 0.42, ability: "Levitate", items: ["Latiasite"], moves: ["Calm Mind", "Recover", "Mist Ball", "Mystical Fire"], nature: "Timid", evs: { hp: 32, spa: 2, spe: 32 }, mega: true },
      { weight: 0.20, ability: "Levitate", items: ["Latiasite"], moves: ["Calm Mind", "Recover", "Mist Ball", "Aura Sphere"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Levitate", items: ["Choice Specs"], moves: ["Mist Ball", "Draco Meteor", "Mystical Fire", "Aura Sphere"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.10, ability: "Levitate", items: ["Rocky Helmet"], moves: ["Calm Mind", "Recover", "Mist Ball", "Mystical Fire"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.10, ability: "Levitate", items: ["Leftovers"], moves: ["Calm Mind", "Recover", "Mystical Fire", "Dragon Pulse"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 } },
    ],
    Lucario: [
      { weight: 0.34, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Steel Beam", "Dark Pulse", "Flash Cannon"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.30, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Nasty Plot", "Vacuum Wave", "Dark Pulse", "Flash Cannon"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.36, ability: "Inner Focus", items: ["Lucarionite"], moves: ["Swords Dance", "Close Combat", "Meteor Mash", "Bullet Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Charizard: [
      { weight: 0.34, ability: "Blaze", items: ["Charizardite Y"], moves: ["Flamethrower", "Air Slash", "Solar Beam", "Roost"], nature: "Modest", evs: { hp: 28, def: 7, spa: 11, spe: 20 }, mega: true },
      { weight: 0.29, ability: "Blaze", items: ["Charizardite Y"], moves: ["Flamethrower", "Scorching Sands", "Solar Beam", "Dragon Pulse"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Blaze", items: ["Charizardite X"], moves: ["Dragon Dance", "Flare Blitz", "Dragon Claw", "Thunder Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.13, ability: "Blaze", items: ["Charizardite X"], moves: ["Dragon Dance", "Flare Blitz", "Dragon Claw", "Roost"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Basculegion: [
      { weight: 0.52, ability: "Adaptability", items: ["Choice Scarf"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Adaptability", items: ["Focus Sash"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Agility"], nature: "Adamant", evs: { atk: 28, spd: 9, spe: 29 } },
      { weight: 0.13, ability: "Adaptability", items: ["Choice Band"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Adaptability", items: ["Spell Tag"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Agility"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.09, ability: "Adaptability", items: ["Mystic Water"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Adamant", evs: { hp: 9, atk: 31, def: 7, spd: 19 } },
    ],
    Gengar: [
      { weight: 0.45, ability: "Cursed Body", items: ["Gengarite"], moves: ["Sludge Wave", "Hex", "Will-O-Wisp", "Pain Split"], nature: "Modest", evs: { hp: 16, spa: 20, spd: 1, spe: 29 }, mega: true },
      { weight: 0.40, ability: "Cursed Body", items: ["Gengarite"], moves: ["Sludge Wave", "Shadow Ball", "Icy Wind", "Destiny Bond"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.15, ability: "Cursed Body", items: ["Focus Sash"], moves: ["Sludge Wave", "Shadow Ball", "Will-O-Wisp", "Destiny Bond"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Gliscor: [
      { weight: 0.50, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Protect", "Toxic", "Substitute"], nature: "Careful", evs: { hp: 29, def: 5, spd: 32 } },
      { weight: 0.28, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Protect", "Toxic", "U-turn"], nature: "Impish", evs: { hp: 29, def: 15, spd: 22 } },
      { weight: 0.22, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Protect", "Toxic", "Stealth Rock"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Regieleki: [
      { weight: 0.52, ability: "Transistor", items: ["Choice Specs"], moves: ["Thunderbolt", "Volt Switch", "Thunder Cage", "Hyper Beam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.36, ability: "Transistor", items: ["Light Clay"], moves: ["Reflect", "Light Screen", "Volt Switch", "Explosion"], nature: "Timid", evs: { hp: 28, def: 30, spd: 1, spe: 7 } },
      { weight: 0.12, ability: "Transistor", items: ["Life Orb"], moves: ["Thunderbolt", "Volt Switch", "Thunder Cage", "Ancient Power"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Gholdengo: [
      { weight: 0.39, ability: "Good as Gold", items: ["Choice Specs"], moves: ["Make It Rain", "Shadow Ball", "Thunderbolt", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.27, ability: "Good as Gold", items: ["Choice Scarf"], moves: ["Make It Rain", "Shadow Ball", "Focus Blast", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.20, ability: "Good as Gold", items: ["Air Balloon"], moves: ["Nasty Plot", "Make It Rain", "Shadow Ball", "Thunderbolt"], nature: "Timid", evs: { hp: 9, spa: 32, spe: 25 } },
      { weight: 0.14, ability: "Good as Gold", items: ["Leftovers"], moves: ["Nasty Plot", "Recover", "Make It Rain", "Shadow Ball"], nature: "Modest", evs: { hp: 31, spa: 13, spd: 12, spe: 10 } },
    ],
    Gyarados: [
      { weight: 0.28, ability: "Intimidate", items: ["Gyaradosite"], moves: ["Dragon Dance", "Waterfall", "Earthquake", "Power Whip"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Intimidate", items: ["Gyaradosite"], moves: ["Dragon Dance", "Waterfall", "Earthquake", "Ice Fang"], nature: "Jolly", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.26, ability: "Intimidate", items: ["Rocky Helmet"], moves: ["Power Whip", "Temper Flare", "Avalanche", "Taunt"], nature: "Impish", evs: { hp: 32, atk: 2, def: 32 } },
      { weight: 0.14, ability: "Intimidate", items: ["Assault Vest"], moves: ["Power Whip", "Temper Flare", "Avalanche", "Earthquake"], nature: "Adamant", evs: { hp: 31, atk: 32, def: 3 } },
      { weight: 0.14, ability: "Intimidate", items: ["Expert Belt"], moves: ["Power Whip", "Temper Flare", "Ice Fang", "Earthquake"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
    ],
    Metagross: [
      { weight: 0.50, ability: "Clear Body", items: ["Metagrossite"], moves: ["Bullet Punch", "Psychic Fangs", "Ice Punch", "Earthquake"], nature: "Adamant", evs: { hp: 8, atk: 32, spe: 26 }, mega: true },
      { weight: 0.23, ability: "Clear Body", items: ["Metagrossite"], moves: ["Bullet Punch", "Psychic Fangs", "Ice Punch", "Thunder Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.27, ability: "Clear Body", items: ["Metagrossite"], moves: ["Bullet Punch", "Psychic Fangs", "Iron Defense", "Body Press"], nature: "Impish", evs: { hp: 10, def: 30, spe: 26 }, mega: true },
    ],
    Dondozo: [
      { weight: 0.45, ability: "Unaware", items: ["Leftovers"], moves: ["Curse", "Rest", "Wave Crash", "Avalanche"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.20, ability: "Unaware", items: ["Leftovers"], moves: ["Curse", "Rest", "Wave Crash", "Earthquake"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
      { weight: 0.15, ability: "Unaware", items: ["Rocky Helmet"], moves: ["Rest", "Sleep Talk", "Wave Crash", "Earthquake"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.11, ability: "Unaware", items: ["Chesto Berry"], moves: ["Curse", "Rest", "Avalanche", "Earthquake"], nature: "Impish", evs: { hp: 32, def: 5, spd: 29 } },
      { weight: 0.09, ability: "Unaware", items: ["Assault Vest"], moves: ["Wave Crash", "Avalanche", "Earthquake", "Heavy Slam"], nature: "Adamant", evs: { hp: 2, atk: 32, spd: 32 } },
    ],
    Baxcalibur: [
      { weight: 0.22, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Swords Dance", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.16, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Dragon Dance", "Icicle Crash", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.29, ability: "Thermal Exchange", items: ["Focus Sash"], moves: ["Icicle Spear", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.12, ability: "Thermal Exchange", items: ["Assault Vest"], moves: ["Icicle Crash", "Ice Shard", "Thunder Fang", "Earthquake"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.12, ability: "Thermal Exchange", items: ["Choice Band"], moves: ["Icicle Crash", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 17, atk: 32, spe: 17 } },
      { weight: 0.09, ability: "Thermal Exchange", items: ["Life Orb"], moves: ["Swords Dance", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Cinderace: [
      { weight: 0.32, ability: "Libero", items: ["Wide Lens"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "Sucker Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.23, ability: "Libero", items: ["Life Orb"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "Sucker Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.19, ability: "Libero", items: ["Choice Band"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Libero", items: ["Focus Sash"], moves: ["Pyro Ball", "High Jump Kick", "Sucker Punch", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Libero", items: ["Choice Scarf"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Greninja-Bond": [
      { weight: 0.42, ability: "Battle Bond", items: ["Greninjite"], moves: ["Dark Pulse", "Ice Beam", "Sludge Wave", "Surf"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Battle Bond", items: ["Greninjite"], moves: ["Dark Pulse", "Ice Beam", "Sludge Wave", "Water Shuriken"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.21, ability: "Battle Bond", items: ["Focus Sash"], moves: ["Dark Pulse", "Ice Beam", "Sludge Wave", "Water Shuriken"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.13, ability: "Battle Bond", items: ["Life Orb"], moves: ["Dark Pulse", "Ice Beam", "Hydro Pump", "Water Shuriken"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Aegislash: [
      { weight: 0.26, ability: "Stance Change", items: ["Weakness Policy"], moves: ["Shadow Sneak", "Poltergeist", "King's Shield", "Sacred Sword"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 1, spd: 1 } },
      { weight: 0.17, ability: "Stance Change", items: ["Weakness Policy"], moves: ["Shadow Sneak", "Poltergeist", "King's Shield", "Close Combat"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.10, ability: "Stance Change", items: ["Weakness Policy"], moves: ["Shadow Ball", "Flash Cannon", "King's Shield", "Shadow Sneak"], nature: "Quiet", evs: { hp: 32, atk: 2, spa: 32 } },
      { weight: 0.23, ability: "Stance Change", items: ["Leftovers"], moves: ["Shadow Sneak", "Poltergeist", "King's Shield", "Swords Dance"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.12, ability: "Stance Change", items: ["Focus Sash"], moves: ["Shadow Sneak", "Poltergeist", "Swords Dance", "Sacred Sword"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.12, ability: "Stance Change", items: ["Spell Tag"], moves: ["Shadow Sneak", "Poltergeist", "King's Shield", "Iron Head"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Blaziken: [
      { weight: 0.44, ability: "Speed Boost", items: ["Blazikenite"], moves: ["Flare Blitz", "Close Combat", "Thunder Punch", "Detect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.27, ability: "Speed Boost", items: ["Blazikenite"], moves: ["Swords Dance", "Flare Blitz", "Close Combat", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.16, ability: "Speed Boost", items: ["Life Orb"], moves: ["Flare Blitz", "Close Combat", "Thunder Punch", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.13, ability: "Speed Boost", items: ["Focus Sash"], moves: ["Swords Dance", "Flare Blitz", "Close Combat", "Detect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Rotom-Wash": [
      { weight: 0.30, ability: "Levitate", items: ["Leftovers"], moves: ["Hydro Pump", "Volt Switch", "Will-O-Wisp", "Pain Split"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.26, ability: "Levitate", items: ["Sitrus Berry"], moves: ["Hydro Pump", "Volt Switch", "Will-O-Wisp", "Thunderbolt"], nature: "Modest", evs: { hp: 32, spa: 15, spd: 19 } },
      { weight: 0.19, ability: "Levitate", items: ["Choice Specs"], moves: ["Hydro Pump", "Volt Switch", "Thunderbolt", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Levitate", items: ["Assault Vest"], moves: ["Hydro Pump", "Volt Switch", "Thunderbolt", "Foul Play"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.11, ability: "Levitate", items: ["Choice Scarf"], moves: ["Hydro Pump", "Volt Switch", "Thunderbolt", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Ninetales-Alola": [
      { weight: 0.55, ability: "Snow Warning", items: ["Light Clay"], moves: ["Aurora Veil", "Encore", "Freeze-Dry", "Blizzard"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.45, ability: "Snow Warning", items: ["Light Clay"], moves: ["Aurora Veil", "Encore", "Freeze-Dry", "Moonblast"], nature: "Timid", evs: { hp: 11, def: 22, spd: 1, spe: 32 } },
    ],
    Beartic: [
      { weight: 1.00, ability: "Slush Rush", items: ["Life Orb"], moves: ["Swords Dance", "Icicle Crash", "Close Combat", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Scizor: [
      { weight: 0.48, ability: "Technician", items: ["Choice Band"], moves: ["Bullet Punch", "U-turn", "Close Combat", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.28, ability: "Technician", items: ["Scizorite"], moves: ["Swords Dance", "Bullet Punch", "Close Combat", "Roost"], nature: "Adamant", evs: { hp: 30, atk: 32, spe: 4 }, mega: true },
      { weight: 0.24, ability: "Technician", items: ["Rocky Helmet"], moves: ["Bullet Punch", "U-turn", "Knock Off", "Roost"], nature: "Impish", evs: { hp: 32, atk: 2, def: 32 } },
    ],
    "Rotom-Heat": [
      { weight: 0.40, ability: "Levitate", items: ["Rocky Helmet"], moves: ["Overheat", "Volt Switch", "Will-O-Wisp", "Pain Split"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.38, ability: "Levitate", items: ["Leftovers"], moves: ["Overheat", "Volt Switch", "Will-O-Wisp", "Pain Split"], nature: "Calm", evs: { hp: 32, def: 13, spd: 21 } },
      { weight: 0.22, ability: "Levitate", items: ["Choice Specs"], moves: ["Overheat", "Volt Switch", "Thunderbolt", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Tyranitar: [
      { weight: 0.42, ability: "Sand Stream", items: ["Assault Vest"], moves: ["Knock Off", "Earthquake", "Ice Punch", "Stone Edge"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.25, ability: "Sand Stream", items: ["Assault Vest"], moves: ["Knock Off", "Earthquake", "Ice Punch", "Rock Tomb"], nature: "Careful", evs: { hp: 32, atk: 16, spd: 18 } },
      { weight: 0.33, ability: "Sand Stream", items: ["Tyranitarite"], moves: ["Dragon Dance", "Knock Off", "Earthquake", "Stone Edge"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Zangoose: [
      { weight: 0.62, ability: "Toxic Boost", items: ["Toxic Orb"], moves: ["Facade", "Fake Out", "Quick Attack", "Fire Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.38, ability: "Toxic Boost", items: ["Toxic Orb"], moves: ["Facade", "Fake Out", "Knock Off", "Close Combat"], nature: "Jolly", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
    ],
    Mawile: [
      { weight: 0.34, ability: "Intimidate", items: ["Mawilite"], moves: ["Swords Dance", "Play Rough", "Sucker Punch", "Fire Fang"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.38, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Sucker Punch", "Fire Fang", "Thunder Punch"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 }, mega: true },
      { weight: 0.28, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Sucker Punch", "Fire Fang", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 }, mega: true },
    ],
    Meganium: [
      { weight: 0.60, ability: "Overgrow", items: ["Meganiumite"], moves: ["Weather Ball", "Solar Beam", "Dazzling Gleam", "Earth Power"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 }, mega: true },
      { weight: 0.40, ability: "Overgrow", items: ["Meganiumite"], moves: ["Weather Ball", "Solar Beam", "Dazzling Gleam", "Synthesis"], nature: "Modest", evs: { hp: 20, spa: 32, spe: 14 }, mega: true },
    ],
    Umbreon: [
      { weight: 0.66, ability: "Inner Focus", items: ["Leftovers"], moves: ["Wish", "Protect", "Foul Play", "Yawn"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.34, ability: "Inner Focus", items: ["Leftovers"], moves: ["Toxic", "Protect", "Foul Play", "Moonlight"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Kingambit: [
      { weight: 0.58, ability: "Supreme Overlord", items: ["Black Glasses"], moves: ["Swords Dance", "Sucker Punch", "Kowtow Cleave", "Iron Head"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.30, ability: "Supreme Overlord", items: ["Assault Vest"], moves: ["Sucker Punch", "Kowtow Cleave", "Iron Head", "Low Kick"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.12, ability: "Supreme Overlord", items: ["Focus Sash"], moves: ["Swords Dance", "Sucker Punch", "Kowtow Cleave", "Iron Head"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Milotic: [
      { weight: 0.42, ability: "Marvel Scale", items: ["Flame Orb"], moves: ["Scald", "Recover", "Mirror Coat", "Ice Beam"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.32, ability: "Marvel Scale", items: ["Flame Orb"], moves: ["Scald", "Recover", "Mirror Coat", "Haze"], nature: "Bold", evs: { hp: 31, def: 32, spd: 3 } },
      { weight: 0.26, ability: "Competitive", items: ["Leftovers"], moves: ["Scald", "Recover", "Haze", "Ice Beam"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Swampert: [
      { weight: 0.48, ability: "Torrent", items: ["Swampertite"], moves: ["Earthquake", "Flip Turn", "Wave Crash", "Ice Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.34, ability: "Torrent", items: ["Sitrus Berry"], moves: ["Earthquake", "Flip Turn", "Stealth Rock", "Yawn"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.18, ability: "Torrent", items: ["Assault Vest"], moves: ["Earthquake", "Flip Turn", "Wave Crash", "Avalanche"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    "Goodra-Hisui": [
      { weight: 0.42, ability: "Gooey", items: ["Assault Vest"], moves: ["Flamethrower", "Draco Meteor", "Thunderbolt", "Ice Beam"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.33, ability: "Sap Sipper", items: ["Assault Vest"], moves: ["Heavy Slam", "Earthquake", "Flamethrower", "Ice Beam"], nature: "Sassy", evs: { hp: 32, atk: 14, spa: 13, spd: 7 } },
      { weight: 0.25, ability: "Gooey", items: ["Shuca Berry"], moves: ["Draco Meteor", "Flash Cannon", "Fire Blast", "Thunderbolt"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Glimmora: [
      { weight: 0.46, ability: "Toxic Debris", items: ["Focus Sash"], moves: ["Stealth Rock", "Power Gem", "Earth Power", "Sludge Wave"], nature: "Timid", evs: { hp: 1, def: 1, spa: 32, spe: 32 } },
      { weight: 0.34, ability: "Toxic Debris", items: ["Focus Sash"], moves: ["Stealth Rock", "Power Gem", "Mortal Spin", "Mud Shot"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.20, ability: "Toxic Debris", items: ["Glimmoranite"], moves: ["Power Gem", "Earth Power", "Sludge Wave", "Energy Ball"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Sneasler: [
      { weight: 0.52, ability: "Unburden", items: ["Normal Gem"], moves: ["Close Combat", "Dire Claw", "Fake Out", "Throat Chop"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.23, ability: "Poison Touch", items: ["Focus Sash"], moves: ["Close Combat", "Dire Claw", "Fake Out", "Fire Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.25, ability: "Unburden", items: ["White Herb"], moves: ["Swords Dance", "Close Combat", "Dire Claw", "Acrobatics"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Clefable: [
      { weight: 0.42, ability: "Unaware", items: ["Clefablite"], moves: ["Cosmic Power", "Moonlight", "Moonblast", "Flamethrower"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 }, mega: true },
      { weight: 0.34, ability: "Unaware", items: ["Clefablite"], moves: ["Calm Mind", "Moonlight", "Moonblast", "Flamethrower"], nature: "Bold", evs: { hp: 32, def: 5, spd: 1, spe: 28 }, mega: true },
      { weight: 0.24, ability: "Unaware", items: ["Clefablite"], moves: ["Cosmic Power", "Moonlight", "Moonblast", "Stored Power"], nature: "Calm", evs: { hp: 32, def: 8, spd: 23, spe: 3 }, mega: true },
    ],
    Ceruledge: [
      { weight: 0.63, ability: "Weak Armor", items: ["Focus Sash"], moves: ["Swords Dance", "Bitter Blade", "Shadow Sneak", "Poltergeist"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.37, ability: "Weak Armor", items: ["Focus Sash"], moves: ["Bitter Blade", "Shadow Sneak", "Poltergeist", "Close Combat"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
    ],
    Indeedee: [
      { weight: 0.42, ability: "Psychic Surge", items: ["Choice Scarf"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.30, ability: "Psychic Surge", items: ["Terrain Extender"], moves: ["Expanding Force", "Mystical Fire", "Encore", "Healing Wish"], nature: "Timid", evs: { hp: 4, def: 9, spa: 26, spe: 27 } },
      { weight: 0.28, ability: "Psychic Surge", items: ["Focus Sash"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Encore"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Staraptor: [
      { weight: 0.56, ability: "Intimidate", items: ["Staraptite"], moves: ["Close Combat", "Brave Bird", "Roost", "Blaze Kick"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.32, ability: "Intimidate", items: ["Staraptite"], moves: ["Close Combat", "Brave Bird", "Roost", "Substitute"], nature: "Jolly", evs: { hp: 32, atk: 2, spe: 32 }, mega: true },
      { weight: 0.12, ability: "Intimidate", items: ["Choice Scarf"], moves: ["Close Combat", "Brave Bird", "U-turn", "Final Gambit"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Porygon-Z": [
      { weight: 0.74, ability: "Download", items: ["Choice Scarf"], moves: ["Ice Beam", "Volt Switch", "Tri Attack", "Dark Pulse"], nature: "Timid", evs: { hp: 1, def: 1, spa: 32, spe: 32 } },
      { weight: 0.26, ability: "Adaptability", items: ["Choice Specs"], moves: ["Tri Attack", "Hyper Beam", "Shadow Ball", "Volt Switch"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Slowking-Galar": [
      { weight: 0.66, ability: "Regenerator", items: ["Assault Vest"], moves: ["Flamethrower", "Sludge Bomb", "Ice Beam", "Psychic Noise"], nature: "Modest", evs: { hp: 32, spa: 20, spd: 14 } },
      { weight: 0.20, ability: "Regenerator", items: ["Shuca Berry"], moves: ["Flamethrower", "Sludge Bomb", "Ice Beam", "Chilly Reception"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.14, ability: "Regenerator", items: ["Leftovers"], moves: ["Flamethrower", "Sludge Bomb", "Psyshock", "Chilly Reception"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Skeledirge: [
      { weight: 0.42, ability: "Unaware", items: ["Leftovers"], moves: ["Torch Song", "Slack Off", "Will-O-Wisp", "Hex"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.36, ability: "Unaware", items: ["Sitrus Berry"], moves: ["Torch Song", "Slack Off", "Will-O-Wisp", "Shadow Ball"], nature: "Bold", evs: { hp: 32, def: 32, spa: 2 } },
      { weight: 0.22, ability: "Unaware", items: ["Leftovers"], moves: ["Torch Song", "Slack Off", "Yawn", "Shadow Ball"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    "Floette-Eternal": [
      { weight: 0.55, ability: "Flower Veil", items: ["Floettite"], moves: ["Calm Mind", "Moonblast", "Synthesis", "Draining Kiss"], nature: "Modest", evs: { hp: 32, def: 29, spa: 5 }, mega: true },
      { weight: 0.22, ability: "Flower Veil", items: ["Floettite"], moves: ["Calm Mind", "Moonblast", "Draining Kiss", "Substitute"], nature: "Timid", evs: { hp: 22, def: 11, spa: 1, spe: 32 }, mega: true },
      { weight: 0.23, ability: "Flower Veil", items: ["Floettite"], moves: ["Calm Mind", "Light of Ruin", "Synthesis", "Psychic"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Grimmsnarl: [
      { weight: 0.52, ability: "Prankster", items: ["Light Clay"], moves: ["Reflect", "Light Screen", "Parting Shot", "Spirit Break"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.28, ability: "Prankster", items: ["Light Clay"], moves: ["Reflect", "Light Screen", "Parting Shot", "Foul Play"], nature: "Careful", evs: { hp: 32, def: 25, spd: 9 } },
      { weight: 0.20, ability: "Prankster", items: ["Leftovers"], moves: ["Taunt", "Parting Shot", "Spirit Break", "Foul Play"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Raichu: [
      { weight: 0.55, ability: "Lightning Rod", items: ["Raichunite Y"], moves: ["Zap Cannon", "Focus Blast", "Grass Knot", "Volt Switch"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.45, ability: "Lightning Rod", items: ["Raichunite Y"], moves: ["Zap Cannon", "Focus Blast", "Fake Out", "Substitute"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Volcarona: [
      { weight: 0.50, ability: "Flame Body", items: ["Sitrus Berry"], moves: ["Quiver Dance", "Fiery Dance", "Giga Drain", "Morning Sun"], nature: "Bold", evs: { hp: 32, def: 32, spe: 2 } },
      { weight: 0.24, ability: "Flame Body", items: ["Leftovers"], moves: ["Quiver Dance", "Fiery Dance", "Bug Buzz", "Morning Sun"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.26, ability: "Flame Body", items: ["Sitrus Berry"], moves: ["Quiver Dance", "Fiery Dance", "Giga Drain", "Bug Buzz"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Dragapult: [
      { weight: 0.36, ability: "Infiltrator", items: ["Choice Band"], moves: ["Dragon Darts", "Phantom Force", "U-turn", "Sucker Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.30, ability: "Infiltrator", items: ["Life Orb"], moves: ["Dragon Darts", "Phantom Force", "Sucker Punch", "Will-O-Wisp"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.34, ability: "Infiltrator", items: ["Choice Specs"], moves: ["Shadow Ball", "Draco Meteor", "Flamethrower", "U-turn"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Venusaur: [
      { weight: 0.46, ability: "Overgrow", items: ["Venusaurite"], moves: ["Earth Power", "Sludge Bomb", "Synthesis", "Leech Seed"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 }, mega: true },
      { weight: 0.42, ability: "Overgrow", items: ["Venusaurite"], moves: ["Earth Power", "Sludge Bomb", "Synthesis", "Giga Drain"], nature: "Modest", evs: { hp: 32, spa: 30, spd: 1, spe: 3 }, mega: true },
      { weight: 0.12, ability: "Overgrow", items: ["Life Orb"], moves: ["Earth Power", "Sludge Bomb", "Giga Drain", "Sleep Powder"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Greninja: [
      { weight: 0.50, ability: "Protean", items: ["Greninjite"], moves: ["Ice Beam", "Dark Pulse", "Sludge Wave", "Surf"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.33, ability: "Protean", items: ["Focus Sash"], moves: ["Ice Beam", "Dark Pulse", "Sludge Wave", "Water Shuriken"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.17, ability: "Protean", items: ["Choice Specs"], moves: ["Ice Beam", "Dark Pulse", "Hydro Pump", "Grass Knot"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Lopunny: [
      { weight: 0.48, ability: "Limber", items: ["Lopunnite"], moves: ["Fake Out", "Triple Axel", "Close Combat", "U-turn"], nature: "Jolly", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.33, ability: "Limber", items: ["Lopunnite"], moves: ["Fake Out", "Triple Axel", "High Jump Kick", "Thunder Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.19, ability: "Limber", items: ["Lopunnite"], moves: ["Swords Dance", "Close Combat", "Mach Punch", "Ice Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Toxapex: [
      { weight: 0.42, ability: "Regenerator", items: ["Leftovers"], moves: ["Recover", "Toxic", "Infestation", "Baneful Bunker"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
      { weight: 0.30, ability: "Regenerator", items: ["Leftovers"], moves: ["Recover", "Toxic", "Infestation", "Haze"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.28, ability: "Regenerator", items: ["Sitrus Berry"], moves: ["Recover", "Toxic", "Toxic Spikes", "Haze"], nature: "Bold", evs: { hp: 32, def: 14, spd: 20 } },
    ],
    Hydreigon: [
      { weight: 0.72, ability: "Levitate", items: ["Choice Scarf"], moves: ["Dark Pulse", "Draco Meteor", "Flamethrower", "U-turn"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.28, ability: "Levitate", items: ["Choice Specs"], moves: ["Dark Pulse", "Draco Meteor", "Fire Blast", "Earth Power"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Mamoswine: [
      { weight: 0.45, ability: "Oblivious", items: ["Focus Sash"], moves: ["Earthquake", "Ice Shard", "Icicle Crash", "Stealth Rock"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.41, ability: "Oblivious", items: ["Focus Sash"], moves: ["Earthquake", "Ice Shard", "Icicle Spear", "Endeavor"], nature: "Adamant", evs: { atk: 32, def: 2, spe: 32 } },
      { weight: 0.14, ability: "Thick Fat", items: ["Assault Vest"], moves: ["Earthquake", "Ice Shard", "Icicle Spear", "Rock Tomb"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Snorlax: [
      { weight: 0.50, ability: "Thick Fat", items: ["Leftovers"], moves: ["Earthquake", "Ice Beam", "Yawn", "Protect"], nature: "Relaxed", evs: { hp: 28, def: 32, spd: 6 } },
      { weight: 0.35, ability: "Thick Fat", items: ["Assault Vest"], moves: ["Earthquake", "Ice Punch", "Fissure", "Body Slam"], nature: "Adamant", evs: { hp: 2, atk: 32, spd: 32 } },
      { weight: 0.15, ability: "Thick Fat", items: ["Chesto Berry"], moves: ["Earthquake", "Rest", "Yawn", "Smack Down"], nature: "Careful", evs: { hp: 32, def: 4, spd: 30 } },
    ],
    Starmie: [
      { weight: 0.55, ability: "Natural Cure", items: ["Starminite"], moves: ["Aqua Jet", "Ice Spinner", "Liquidation", "Flip Turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.45, ability: "Natural Cure", items: ["Starminite"], moves: ["Aqua Jet", "Ice Spinner", "Liquidation", "Psycho Cut"], nature: "Adamant", evs: { hp: 4, atk: 32, spe: 30 }, mega: true },
    ],
    Pawmot: [
      { weight: 0.50, ability: "Iron Fist", items: ["Focus Sash"], moves: ["Double Shock", "Revival Blessing", "Close Combat", "Ice Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.32, ability: "Iron Fist", items: ["Focus Sash"], moves: ["Double Shock", "Revival Blessing", "Close Combat", "Mach Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Iron Fist", items: ["Life Orb"], moves: ["Double Shock", "Close Combat", "Ice Punch", "Mach Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Registeel: [
      { weight: 0.50, ability: "Clear Body", items: ["Leftovers"], moves: ["Iron Defense", "Body Press", "Amnesia", "Heavy Slam"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.32, ability: "Clear Body", items: ["Leftovers"], moves: ["Iron Defense", "Body Press", "Stealth Rock", "Heavy Slam"], nature: "Impish", evs: { hp: 32, def: 20, spd: 14 } },
      { weight: 0.18, ability: "Clear Body", items: ["Chesto Berry"], moves: ["Iron Defense", "Body Press", "Amnesia", "Rest"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Empoleon: [
      { weight: 0.44, ability: "Competitive", items: ["Leftovers"], moves: ["Yawn", "Flip Turn", "Ice Beam", "Roost"], nature: "Sassy", evs: { hp: 32, def: 2, spd: 32 } },
      { weight: 0.32, ability: "Competitive", items: ["Shuca Berry"], moves: ["Stealth Rock", "Surf", "Ice Beam", "Flash Cannon"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.24, ability: "Competitive", items: ["Air Balloon"], moves: ["Stealth Rock", "Yawn", "Flip Turn", "Surf"], nature: "Calm", evs: { hp: 32, def: 22, spd: 12 } },
    ],
    "Samurott-Hisui": [
      { weight: 0.42, ability: "Sharpness", items: ["Focus Sash"], moves: ["Ceaseless Edge", "Sucker Punch", "Sacred Sword", "Encore"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.37, ability: "Sharpness", items: ["Assault Vest"], moves: ["Ceaseless Edge", "Sucker Punch", "Sacred Sword", "Razor Shell"], nature: "Adamant", evs: { hp: 26, atk: 22, spd: 3, spe: 15 } },
      { weight: 0.21, ability: "Sharpness", items: ["Choice Scarf"], moves: ["Ceaseless Edge", "Sacred Sword", "Razor Shell", "Flip Turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Pelipper: [
      { weight: 0.52, ability: "Drizzle", items: ["Damp Rock"], moves: ["Hurricane", "U-turn", "Ice Beam", "Surf"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.30, ability: "Drizzle", items: ["Damp Rock"], moves: ["Hurricane", "U-turn", "Weather Ball", "Roost"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.18, ability: "Drizzle", items: ["Focus Sash"], moves: ["Hurricane", "U-turn", "Weather Ball", "Ice Beam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Sylveon: [
      { weight: 0.48, ability: "Pixilate", items: ["Leftovers"], moves: ["Hyper Voice", "Yawn", "Wish", "Protect"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.28, ability: "Pixilate", items: ["Assault Vest"], moves: ["Hyper Voice", "Mystical Fire", "Quick Attack", "Shadow Ball"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.24, ability: "Pixilate", items: ["Fairy Feather"], moves: ["Hyper Voice", "Mystical Fire", "Quick Attack", "Yawn"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Skarmory: [
      { weight: 0.34, ability: "Sturdy", items: ["Rocky Helmet"], moves: ["Stealth Rock", "Whirlwind", "Brave Bird", "Roost"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.26, ability: "Sturdy", items: ["Rocky Helmet"], moves: ["Iron Defense", "Body Press", "Stealth Rock", "Roost"], nature: "Impish", evs: { hp: 32, def: 32, spe: 2 } },
      { weight: 0.40, ability: "Sturdy", items: ["Skarmorite"], moves: ["Swords Dance", "Iron Head", "Drill Run", "Brave Bird"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Regice: [
      { weight: 0.42, ability: "Clear Body", items: ["Assault Vest"], moves: ["Ice Beam", "Thunderbolt", "Focus Blast", "Flash Cannon"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.36, ability: "Clear Body", items: ["Assault Vest"], moves: ["Ice Beam", "Thunderbolt", "Focus Blast", "Mirror Coat"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.22, ability: "Clear Body", items: ["Leftovers"], moves: ["Ice Beam", "Thunderbolt", "Flash Cannon", "Mirror Coat"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Scovillain: [
      { weight: 0.46, ability: "Moody", items: ["Scovillainite"], moves: ["Protect", "Leech Seed", "Flamethrower", "Giga Drain"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 }, mega: true },
      { weight: 0.30, ability: "Moody", items: ["Leftovers"], moves: ["Protect", "Leech Seed", "Flamethrower", "Substitute"], nature: "Timid", evs: { hp: 21, def: 28, spd: 2, spe: 15 } },
      { weight: 0.24, ability: "Insomnia", items: ["Scovillainite"], moves: ["Protect", "Leech Seed", "Burning Jealousy", "Leaf Storm"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Terrakion: [
      { weight: 0.66, ability: "Justified", items: ["Choice Band"], moves: ["Earthquake", "Head Smash", "Close Combat", "Iron Head"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Justified", items: ["Choice Scarf"], moves: ["Earthquake", "Rock Slide", "Sacred Sword", "Poison Jab"], nature: "Jolly", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
      { weight: 0.14, ability: "Justified", items: ["Focus Sash"], moves: ["Stealth Rock", "Earthquake", "Sacred Sword", "Head Smash"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Zoroark-Hisui": [
      { weight: 0.45, ability: "Illusion", items: ["Focus Sash"], moves: ["Flamethrower", "Bitter Malice", "Icy Wind", "Shadow Ball"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.33, ability: "Illusion", items: ["Focus Sash"], moves: ["Bitter Malice", "Icy Wind", "Focus Blast", "Sludge Bomb"], nature: "Timid", evs: { hp: 1, def: 1, spa: 32, spe: 32 } },
      { weight: 0.22, ability: "Illusion", items: ["Choice Specs"], moves: ["Flamethrower", "Shadow Ball", "Hyper Voice", "Sludge Bomb"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Ditto: [
      { weight: 0.69, ability: "Imposter", items: ["Choice Scarf"], moves: ["Transform"], nature: "Sassy", evs: { hp: 32, def: 2, spd: 32 } },
      { weight: 0.31, ability: "Imposter", items: ["Red Card"], moves: ["Transform"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Annihilape: [
      { weight: 0.44, ability: "Defiant", items: ["Leftovers"], moves: ["Rage Fist", "Drain Punch", "Bulk Up", "Taunt"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.38, ability: "Defiant", items: ["Sitrus Berry"], moves: ["Rage Fist", "Drain Punch", "Bulk Up", "Ice Punch"], nature: "Jolly", evs: { hp: 24, spd: 10, spe: 32 } },
      { weight: 0.18, ability: "Defiant", items: ["Assault Vest"], moves: ["Rage Fist", "Drain Punch", "Ice Punch", "Fire Punch"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Azumarill: [
      { weight: 0.54, ability: "Huge Power", items: ["Assault Vest"], moves: ["Play Rough", "Aqua Jet", "Liquidation", "Superpower"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.26, ability: "Huge Power", items: ["Sitrus Berry"], moves: ["Belly Drum", "Play Rough", "Aqua Jet", "Liquidation"], nature: "Adamant", evs: { hp: 31, atk: 32, spe: 3 } },
      { weight: 0.20, ability: "Huge Power", items: ["Choice Band"], moves: ["Play Rough", "Aqua Jet", "Liquidation", "Knock Off"], nature: "Adamant", evs: { hp: 16, atk: 32, spe: 18 } },
    ],
    Vanilluxe: [
      { weight: 0.50, ability: "Snow Warning", items: ["Light Clay"], moves: ["Aurora Veil", "Freeze-Dry", "Blizzard", "Taunt"], nature: "Modest", evs: { hp: 32, spa: 20, spd: 14 } },
      { weight: 0.28, ability: "Snow Warning", items: ["Never-Melt Ice"], moves: ["Aurora Veil", "Freeze-Dry", "Blizzard", "Ice Shard"], nature: "Modest", evs: { hp: 25, def: 1, spa: 25, spe: 15 } },
      { weight: 0.22, ability: "Snow Warning", items: ["Assault Vest"], moves: ["Freeze-Dry", "Blizzard", "Ice Shard", "Sheer Cold"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Regidrago: [
      { weight: 0.52, ability: "Dragon's Maw", items: ["Choice Scarf"], moves: ["Dragon Energy", "Draco Meteor", "Earth Power", "Dragon Pulse"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.30, ability: "Dragon's Maw", items: ["Choice Scarf"], moves: ["Dragon Energy", "Earth Power", "Hyper Beam", "Ancient Power"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Dragon's Maw", items: ["Choice Specs"], moves: ["Dragon Energy", "Draco Meteor", "Earth Power", "Dragon Pulse"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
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
