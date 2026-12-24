// Curated Regulation M-D (Season M-9) ranker & archetype overrides for flagship meta Pokemon
// (Japanese ladder top archetypes + Korean ranker archetypes such as 눈파티).
// Singles: the 80 most used species of Season M-9, whole builds set by hand from articles and statistics, and below them 60 whose
// one build had parts that worked against each other (docs/SAMPLE_SETS.md 6장).
// from: the build is one player's, taken whole from an article of Season M-9, and this is the place they took (6장, "Season M-9 articles"); the builds beside it without one are the common ones from the statistics.
// Every override is validated by build-pokedb-sets.mjs through validateTeam(), faults(), and idleMoves().
export const RANKER_OVERRIDES_MD = {
  singles: {
    Primarina: [
      { weight: 0.25, ability: "Torrent", items: ["Assault Vest"], moves: ["Sparkling Aria", "Moonblast", "Energy Ball", "Aqua Jet"], nature: "Modest", evs: { hp: 32, def: 10, spa: 14, spe: 10 }, from: "3" },
      { weight: 0.19, ability: "Torrent", items: ["Choice Specs"], moves: ["Sparkling Aria", "Moonblast", "Flip Turn", "Hydro Cannon"], nature: "Modest", evs: { hp: 30, def: 19, spa: 11, spe: 6 }, from: "94" },
      { weight: 0.31, ability: "Torrent", items: ["Choice Specs"], moves: ["Moonblast", "Sparkling Aria", "Psychic", "Energy Ball"], nature: "Modest", evs: { hp: 32, def: 10, spa: 14, spe: 10 }, from: "99, 801" },
      { weight: 0.25, ability: "Torrent", items: ["Assault Vest"], moves: ["Sparkling Aria", "Moonblast", "Aqua Jet", "Flip Turn"], nature: "Modest", evs: { hp: 32, def: 18, spa: 14, spe: 2 }, from: "493, peak 5" },
    ],
    Garchomp: [
      { weight: 0.22, ability: "Rough Skin", items: ["Chesto Berry"], moves: ["Earthquake", "Dragon Tail", "Stealth Rock", "Rest"], nature: "Careful", evs: { hp: 32, def: 16, spd: 15, spe: 3 }, from: "38" },
      { weight: 0.36, ability: "Rough Skin", items: ["Sitrus Berry"], moves: ["Earthquake", "Dragon Tail", "Spikes", "Stealth Rock"], nature: "Impish", evs: { hp: 32, def: 25, spd: 9 }, from: "54, 644" },
      { weight: 0.14, ability: "Rough Skin", items: ["Choice Scarf"], moves: ["Earthquake", "Rock Slide", "Outrage", "Stealth Rock"], nature: "Jolly", evs: { atk: 32, def: 2, spe: 32 }, from: "493" },
      { weight: 0.14, ability: "Rough Skin", items: ["Garchompite Z"], moves: ["Draco Meteor", "Flamethrower", "Earth Power", "Poison Jab"], nature: "Naive", evs: { atk: 2, spa: 32, spe: 32 }, mega: true, from: "801" },
      { weight: 0.14, ability: "Rough Skin", items: ["Sitrus Berry"], moves: ["Earthquake", "Stealth Rock", "Dragon Tail", "Rock Tomb"], nature: "Impish", evs: { hp: 32, atk: 5, def: 28, spe: 1 }, from: "peak 5" },
    ],
    Golisopod: [
      { weight: 0.37, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Leech Life", "Close Combat", "Aqua Jet", "Swords Dance"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true, from: "40" },
      { weight: 0.38, ability: "Emergency Exit", items: ["Golisopite"], moves: ["First Impression", "Iron Head", "U-turn", "Drill Run"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 }, mega: true, from: "94" },
      { weight: 0.25, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Iron Head", "Leech Life", "Close Combat", "Swords Dance"], nature: "Brave", evs: { hp: 25, atk: 32, spd: 9 }, mega: true, from: "peak 5" },
    ],
    Heatran: [
      { weight: 0.46, ability: "Flash Fire", items: ["Air Balloon"], moves: ["Magma Storm", "Earth Power", "Flash Cannon", "Stealth Rock"], nature: "Modest", evs: { hp: 31, spa: 32, spe: 3 } },
      { weight: 0.25, ability: "Flash Fire", items: ["Air Balloon"], moves: ["Lava Plume", "Earth Power", "Flash Cannon", "Power Gem"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Flash Fire", items: ["Leftovers"], moves: ["Magma Storm", "Earth Power", "Taunt", "Protect"], nature: "Calm", evs: { hp: 32, spd: 32, spe: 2 } },
      { weight: 0.11, ability: "Flash Fire", items: ["Assault Vest"], moves: ["Flamethrower", "Earth Power", "Flash Cannon", "Power Gem"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Salamence: [
      { weight: 1, ability: "Intimidate", items: ["Salamencite"], moves: ["Hyper Voice", "Flamethrower", "Substitute", "Roost"], nature: "Timid", evs: { hp: 11, spa: 29, spd: 1, spe: 25 }, mega: true, from: "1" },
    ],
    Latios: [
      { weight: 0.49, ability: "Levitate", items: ["Choice Scarf"], moves: ["Draco Meteor", "Luster Purge", "Flip Turn", "Trick"], nature: "Timid", evs: { hp: 4, def: 1, spa: 32, spd: 1, spe: 28 }, from: "3" },
      { weight: 0.38, ability: "Levitate", items: ["Choice Specs"], moves: ["Dragon Pulse", "Luster Purge", "Trick", "Thunderbolt"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, from: "40" },
      { weight: 0.13, ability: "Levitate", items: ["Choice Scarf"], moves: ["Draco Meteor", "Luster Purge", "Thunderbolt", "Flip Turn"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, from: "Master" },
    ],
    Meowscarada: [
      { weight: 0.37, ability: "Overgrow", items: ["Focus Sash"], moves: ["Flower Trick", "Knock Off", "Triple Axel", "Sucker Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, from: "3, 33" },
      { weight: 0.34, ability: "Protean", items: ["Choice Scarf"], moves: ["Flower Trick", "Triple Axel", "Knock Off", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.29, ability: "Protean", items: ["Choice Band"], moves: ["Flower Trick", "Triple Axel", "Knock Off", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Dragonite: [
      { weight: 0.22, ability: "Multiscale", items: ["Choice Band"], moves: ["Outrage", "Extreme Speed", "Fire Punch", "Superpower"], nature: "Adamant", evs: { hp: 23, atk: 32, def: 1, spe: 10 }, from: "99" },
      { weight: 0.07, ability: "Multiscale", items: ["Rocky Helmet"], moves: ["Draco Meteor", "Flamethrower", "Thunderbolt", "Roost"], nature: "Modest", evs: { hp: 32, def: 32, spa: 2 }, from: "Master" },
      { weight: 0.27, ability: "Multiscale", items: ["Weakness Policy"], moves: ["Extreme Speed", "Earthquake", "Fire Punch", "Ice Spinner"], nature: "Adamant", evs: { hp: 31, atk: 32, spe: 3 } },
      { weight: 0.17, ability: "Multiscale", items: ["Weakness Policy"], moves: ["Dragon Dance", "Extreme Speed", "Earthquake", "Thunder Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.27, ability: "Multiscale", items: ["Dragoninite"], moves: ["Draco Meteor", "Air Slash", "Flamethrower", "Roost"], nature: "Modest", evs: { hp: 4, spa: 30, spe: 32 }, mega: true },
    ],
    Archaludon: [
      { weight: 0.46, ability: "Sturdy", items: ["Red Card"], moves: ["Draco Meteor", "Steel Beam", "Stealth Rock", "Roar"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, from: "33" },
      { weight: 0.31, ability: "Stamina", items: ["Sitrus Berry"], moves: ["Draco Meteor", "Thunderbolt", "Dragon Tail", "Stealth Rock"], nature: "Bold", evs: { hp: 32, def: 3, spd: 27, spe: 4 }, from: "801" },
      { weight: 0.23, ability: "Stamina", items: ["Choice Specs"], moves: ["Draco Meteor", "Flash Cannon", "Thunderbolt", "Aura Sphere"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Rillaboom: [
      { weight: 0.30, ability: "Grassy Surge", items: ["Choice Band"], moves: ["Grassy Glide", "U-turn", "High Horsepower", "Drum Beating"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.20, ability: "Grassy Surge", items: ["Choice Band"], moves: ["Grassy Glide", "U-turn", "High Horsepower", "Wood Hammer"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.32, ability: "Grassy Surge", items: ["Assault Vest"], moves: ["Grassy Glide", "U-turn", "Drum Beating", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.18, ability: "Grassy Surge", items: ["Life Orb"], moves: ["Grassy Glide", "High Horsepower", "Drum Beating", "Knock Off"], nature: "Adamant", evs: { hp: 20, atk: 32, def: 4, spe: 10 } },
    ],
    Hippowdon: [
      { weight: 0.27, ability: "Sand Stream", items: ["Sitrus Berry"], moves: ["Earthquake", "Stealth Rock", "Yawn", "Whirlwind"], nature: "Impish", evs: { hp: 32, def: 12, spd: 22 }, from: "3" },
      { weight: 0.20, ability: "Sand Stream", items: ["Leftovers"], moves: ["Earthquake", "Yawn", "Stealth Rock", "Slack Off"], nature: "Impish", evs: { hp: 32, def: 12, spd: 22 }, from: "40" },
      { weight: 0.20, ability: "Sand Stream", items: ["Leftovers"], moves: ["Earthquake", "Yawn", "Slack Off", "Whirlwind"], nature: "Impish", evs: { hp: 32, def: 12, spd: 22 }, from: "94" },
      { weight: 0.20, ability: "Sand Stream", items: ["Rocky Helmet"], moves: ["Earthquake", "Fire Fang", "Yawn", "Slack Off"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 }, from: "99" },
      { weight: 0.13, ability: "Sand Stream", items: ["Rocky Helmet"], moves: ["Earthquake", "Ice Fang", "Slack Off", "Yawn"], nature: "Impish", evs: { hp: 30, def: 32, spd: 4 }, from: "493" },
    ],
    Mimikyu: [
      { weight: 0.50, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Sneak", "Swords Dance", "Curse"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, from: "33, 801" },
      { weight: 0.30, ability: "Disguise", items: ["Spell Tag"], moves: ["Shadow Claw", "Shadow Sneak", "Swords Dance", "Curse"], nature: "Adamant", evs: { hp: 29, atk: 32, def: 5 }, from: "40" },
      { weight: 0.20, ability: "Disguise", items: ["Life Orb"], moves: ["Shadow Sneak", "Play Rough", "Drain Punch", "Swords Dance"], nature: "Adamant", evs: { hp: 27, atk: 32, def: 5, spd: 2 }, from: "493" },
    ],
    Corviknight: [
      { weight: 1, ability: "Mirror Armor", items: ["Rocky Helmet"], moves: ["Brave Bird", "U-turn", "Iron Defense", "Roost"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 }, from: "38" },
    ],
    Latias: [
      { weight: 0.44, ability: "Levitate", items: ["Choice Specs"], moves: ["Mist Ball", "Draco Meteor", "Mystical Fire", "Aura Sphere"], nature: "Timid", evs: { hp: 10, def: 4, spa: 20, spe: 32 }, from: "490" },
      { weight: 0.38, ability: "Levitate", items: ["Latiasite"], moves: ["Calm Mind", "Recover", "Mist Ball", "Mystical Fire"], nature: "Timid", evs: { hp: 32, spa: 2, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Levitate", items: ["Latiasite"], moves: ["Calm Mind", "Recover", "Mist Ball", "Aura Sphere"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Lucario: [
      { weight: 0.37, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Steel Beam", "Dark Pulse", "Nasty Plot"], nature: "Timid", evs: { hp: 1, spa: 32, spd: 1, spe: 32 }, mega: true, from: "3" },
      { weight: 0.27, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Flash Cannon", "Dark Pulse", "Vacuum Wave", "Nasty Plot"], nature: "Modest", evs: { hp: 30, def: 11, spa: 16, spd: 1, spe: 8 }, mega: true, from: "33" },
      { weight: 0.27, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Flash Cannon", "Dark Pulse", "Nasty Plot"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true, from: "54" },
      { weight: 0.09, ability: "Inner Focus", items: ["Lucarionite"], moves: ["Drain Punch", "Bullet Punch", "Facade", "Iron Defense"], nature: "Careful", evs: { hp: 32, atk: 4, spd: 30 }, mega: true, from: "Master" },
    ],
    Charizard: [
      { weight: 0.50, ability: "Blaze", items: ["Charizardite X"], moves: ["Flare Blitz", "Dragon Claw", "Thunder Punch", "Dragon Dance"], nature: "Jolly", evs: { hp: 6, atk: 32, spe: 28 }, mega: true, from: "3" },
      { weight: 0.25, ability: "Blaze", items: ["Charizardite Y"], moves: ["Flamethrower", "Solar Beam", "Overheat", "Roost"], nature: "Modest", evs: { hp: 16, def: 26, spa: 14, spe: 10 }, mega: true, from: "493" },
      { weight: 0.25, ability: "Blaze", items: ["Charizardite Y"], moves: ["Solar Beam", "Flamethrower", "Ancient Power", "Roost"], nature: "Modest", evs: { hp: 32, def: 32, spa: 1, spe: 1 }, mega: true, from: "peak 5" },
    ],
    Basculegion: [
      { weight: 0.25, ability: "Adaptability", items: ["Spell Tag"], moves: ["Wave Crash", "Last Respects", "Aqua Jet", "Agility"], nature: "Adamant", evs: { atk: 28, spd: 9, spe: 29 }, from: "33" },
      { weight: 0.25, ability: "Adaptability", items: ["Spell Tag"], moves: ["Last Respects", "Aqua Jet", "Substitute", "Agility"], nature: "Adamant", evs: { hp: 15, atk: 32, spe: 19 }, from: "54" },
      { weight: 0.50, ability: "Adaptability", items: ["Choice Scarf"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Gengar: [
      { weight: 0.50, ability: "Cursed Body", items: ["Gengarite"], moves: ["Hex", "Sludge Wave", "Will-O-Wisp", "Pain Split"], nature: "Timid", evs: { hp: 24, def: 1, spa: 14, spd: 1, spe: 26 }, mega: true, from: "38" },
      { weight: 0.50, ability: "Cursed Body", items: ["Gengarite"], moves: ["Shadow Ball", "Sludge Wave", "Icy Wind", "Protect"], nature: "Timid", evs: { hp: 22, spa: 12, spe: 32 }, mega: true, from: "94" },
    ],
    Gliscor: [
      { weight: 0.67, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Toxic", "Substitute", "Protect"], nature: "Jolly", evs: { hp: 29, spd: 9, spe: 28 }, from: "1" },
      { weight: 0.33, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Substitute", "Toxic", "Protect"], nature: "Careful", evs: { hp: 29, def: 5, spd: 32 }, from: "120" },
    ],
    Regieleki: [
      { weight: 0.18, ability: "Transistor", items: ["Leftovers"], moves: ["Thunderbolt", "Volt Switch", "Protect", "Substitute"], nature: "Bold", evs: { hp: 20, def: 30, spd: 12, spe: 4 }, from: "644" },
      { weight: 0.09, ability: "Transistor", items: ["Choice Band"], moves: ["Extreme Speed", "Supercell Slam", "Volt Switch", "Explosion"], nature: "Naughty", evs: { atk: 32, def: 2, spe: 32 }, from: "Master" },
      { weight: 0.42, ability: "Transistor", items: ["Choice Specs"], moves: ["Thunderbolt", "Volt Switch", "Thunder Cage", "Hyper Beam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.31, ability: "Transistor", items: ["Light Clay"], moves: ["Reflect", "Light Screen", "Volt Switch", "Explosion"], nature: "Timid", evs: { hp: 28, def: 30, spd: 1, spe: 7 } },
    ],
    Gholdengo: [
      { weight: 0.39, ability: "Good as Gold", items: ["Choice Specs"], moves: ["Make It Rain", "Shadow Ball", "Thunderbolt", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.27, ability: "Good as Gold", items: ["Choice Scarf"], moves: ["Make It Rain", "Shadow Ball", "Focus Blast", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.20, ability: "Good as Gold", items: ["Air Balloon"], moves: ["Nasty Plot", "Make It Rain", "Shadow Ball", "Thunderbolt"], nature: "Timid", evs: { hp: 9, spa: 32, spe: 25 } },
      { weight: 0.14, ability: "Good as Gold", items: ["Leftovers"], moves: ["Nasty Plot", "Recover", "Make It Rain", "Shadow Ball"], nature: "Modest", evs: { hp: 31, spa: 13, spd: 12, spe: 10 } },
    ],
    Gyarados: [
      { weight: 0.44, ability: "Intimidate", items: ["Gyaradosite"], moves: ["Ice Fang", "Earthquake", "Power Whip", "Dragon Dance"], nature: "Adamant", evs: { hp: 9, atk: 25, spe: 32 }, mega: true, from: "9" },
      { weight: 0.23, ability: "Intimidate", items: ["Gyaradosite"], moves: ["Crunch", "Earthquake", "Ice Fang", "Dragon Dance"], nature: "Adamant", evs: { hp: 25, atk: 22, spe: 19 }, mega: true, from: "801" },
      { weight: 0.11, ability: "Intimidate", items: ["Assault Vest"], moves: ["Waterfall", "Power Whip", "Earthquake", "Ice Fang"], nature: "Adamant", evs: { hp: 32, atk: 20, spd: 14 }, from: "Master" },
      { weight: 0.22, ability: "Intimidate", items: ["Rocky Helmet"], moves: ["Power Whip", "Temper Flare", "Avalanche", "Taunt"], nature: "Impish", evs: { hp: 32, atk: 2, def: 32 } },
    ],
    Metagross: [
      { weight: 0.50, ability: "Clear Body", items: ["Metagrossite"], moves: ["Thunder Punch", "Ice Punch", "Earthquake", "Bullet Punch"], nature: "Adamant", evs: { hp: 8, atk: 32, def: 1, spe: 25 }, mega: true, from: "99" },
      { weight: 0.33, ability: "Clear Body", items: ["Metagrossite"], moves: ["Body Press", "Ice Punch", "Psychic Fangs", "Iron Defense"], nature: "Jolly", evs: { hp: 18, def: 20, spe: 28 }, mega: true, from: "493" },
      { weight: 0.17, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Bullet Punch", "Thunder Punch", "Ice Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true, from: "Master" },
    ],
    Dondozo: [
      { weight: 0.27, ability: "Unaware", items: ["Rocky Helmet"], moves: ["Wave Crash", "Earthquake", "Avalanche", "Rest"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 }, from: "644" },
      { weight: 0.14, ability: "Unaware", items: ["Assault Vest"], moves: ["Wave Crash", "Body Press", "Heavy Slam", "Order Up"], nature: "Adamant", evs: { hp: 2, atk: 32, def: 32 }, from: "Master" },
      { weight: 0.41, ability: "Unaware", items: ["Leftovers"], moves: ["Curse", "Rest", "Wave Crash", "Avalanche"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.18, ability: "Unaware", items: ["Leftovers"], moves: ["Curse", "Rest", "Wave Crash", "Earthquake"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Baxcalibur: [
      { weight: 0.35, ability: "Thermal Exchange", items: ["Choice Scarf"], moves: ["Glaive Rush", "Icicle Crash", "Earthquake", "Brick Break"], nature: "Jolly", evs: { hp: 5, atk: 31, spe: 30 }, from: "peak 5" },
      { weight: 0.22, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Swords Dance", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.16, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Dragon Dance", "Icicle Crash", "Glaive Rush", "Earthquake"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 }, mega: true },
      { weight: 0.27, ability: "Thermal Exchange", items: ["Focus Sash"], moves: ["Icicle Spear", "Ice Shard", "Glaive Rush", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Cinderace: [
      { weight: 0.32, ability: "Libero", items: ["Wide Lens"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "Sucker Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.23, ability: "Libero", items: ["Life Orb"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "Sucker Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.19, ability: "Libero", items: ["Choice Band"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Libero", items: ["Focus Sash"], moves: ["Pyro Ball", "High Jump Kick", "Sucker Punch", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Libero", items: ["Choice Scarf"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Greninja-Bond": [
      { weight: 1, ability: "Battle Bond", items: ["Greninjite"], moves: ["Surf", "Dark Pulse", "Ice Beam", "Sludge Wave"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true, from: "490" },
    ],
    Aegislash: [
      { weight: 0.54, ability: "Stance Change", items: ["Spell Tag"], moves: ["Poltergeist", "Shadow Sneak", "Close Combat", "Swords Dance"], nature: "Adamant", evs: { hp: 24, atk: 30, spd: 1, spe: 11 }, from: "1" },
      { weight: 0.26, ability: "Stance Change", items: ["Weakness Policy"], moves: ["Poltergeist", "Shadow Sneak", "Sacred Sword", "King's Shield"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 }, from: "801" },
      { weight: 0.20, ability: "Stance Change", items: ["Leftovers"], moves: ["Shadow Sneak", "Poltergeist", "King's Shield", "Swords Dance"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Blaziken: [
      { weight: 1, ability: "Speed Boost", items: ["Blazikenite"], moves: ["Flare Blitz", "Close Combat", "Thunder Punch", "Swords Dance"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true, from: "40" },
    ],
    "Rotom-Wash": [
      { weight: 0.30, ability: "Levitate", items: ["Leftovers"], moves: ["Hydro Pump", "Volt Switch", "Will-O-Wisp", "Pain Split"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.26, ability: "Levitate", items: ["Sitrus Berry"], moves: ["Hydro Pump", "Volt Switch", "Will-O-Wisp", "Thunderbolt"], nature: "Modest", evs: { hp: 32, spa: 15, spd: 19 } },
      { weight: 0.19, ability: "Levitate", items: ["Choice Specs"], moves: ["Hydro Pump", "Volt Switch", "Thunderbolt", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Levitate", items: ["Assault Vest"], moves: ["Hydro Pump", "Volt Switch", "Thunderbolt", "Foul Play"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.11, ability: "Levitate", items: ["Choice Scarf"], moves: ["Hydro Pump", "Volt Switch", "Thunderbolt", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Ninetales-Alola": [
      { weight: 1, ability: "Snow Warning", items: ["Light Clay"], moves: ["Freeze-Dry", "Aurora Veil", "Disable", "Encore"], nature: "Timid", evs: { hp: 31, def: 2, spd: 1, spe: 32 }, from: "54" },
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
      { weight: 1, ability: "Toxic Boost", items: ["Toxic Orb"], moves: ["Fake Out", "Facade", "Quick Attack", "Fire Punch"], nature: "Adamant", evs: { hp: 1, atk: 32, spd: 1, spe: 32 }, from: "94, Master" },
    ],
    Mawile: [
      { weight: 1, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Fire Fang", "Thunder Punch", "Sucker Punch"], nature: "Adamant", evs: { hp: 22, atk: 25, spd: 1, spe: 18 }, mega: true, from: "490" },
    ],
    Meganium: [
      { weight: 0.60, ability: "Overgrow", items: ["Meganiumite"], moves: ["Weather Ball", "Solar Beam", "Dazzling Gleam", "Earth Power"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 }, mega: true },
      { weight: 0.40, ability: "Overgrow", items: ["Meganiumite"], moves: ["Weather Ball", "Solar Beam", "Dazzling Gleam", "Synthesis"], nature: "Modest", evs: { hp: 20, spa: 32, spe: 14 }, mega: true },
    ],
    Umbreon: [
      { weight: 0.78, ability: "Inner Focus", items: ["Leftovers"], moves: ["Foul Play", "Yawn", "Protect", "Moonlight"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 }, from: "1, 38" },
      { weight: 0.22, ability: "Inner Focus", items: ["Leftovers"], moves: ["Foul Play", "Wish", "Protect", "Yawn"], nature: "Bold", evs: { hp: 32, def: 30, spd: 1, spe: 3 }, from: "490" },
    ],
    Kingambit: [
      { weight: 0.33, ability: "Supreme Overlord", items: ["Chesto Berry"], moves: ["Kowtow Cleave", "Guillotine", "Sucker Punch", "Rest"], nature: "Adamant", evs: { hp: 32, atk: 5, spd: 29 }, from: "120" },
      { weight: 0.47, ability: "Supreme Overlord", items: ["Black Glasses"], moves: ["Swords Dance", "Sucker Punch", "Kowtow Cleave", "Iron Head"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.20, ability: "Supreme Overlord", items: ["Assault Vest"], moves: ["Sucker Punch", "Kowtow Cleave", "Iron Head", "Low Kick"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Milotic: [
      { weight: 0.42, ability: "Marvel Scale", items: ["Flame Orb"], moves: ["Scald", "Recover", "Mirror Coat", "Ice Beam"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.32, ability: "Marvel Scale", items: ["Flame Orb"], moves: ["Scald", "Recover", "Mirror Coat", "Haze"], nature: "Bold", evs: { hp: 31, def: 32, spd: 3 } },
      { weight: 0.26, ability: "Competitive", items: ["Leftovers"], moves: ["Scald", "Recover", "Haze", "Ice Beam"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    Swampert: [
      { weight: 0.57, ability: "Torrent", items: ["Sitrus Berry"], moves: ["Earthquake", "Flip Turn", "Stealth Rock", "Yawn"], nature: "Relaxed", evs: { hp: 32, def: 23, spd: 11 }, from: "490" },
      { weight: 0.43, ability: "Torrent", items: ["Swampertite"], moves: ["Earthquake", "Flip Turn", "Wave Crash", "Ice Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    "Goodra-Hisui": [
      { weight: 0.28, ability: "Gooey", items: ["Leftovers"], moves: ["Acid Spray", "Dragon Pulse", "Thunderbolt", "Ice Beam"], nature: "Bold", evs: { hp: 32, def: 30, spa: 4 }, from: "99" },
      { weight: 0.40, ability: "Gooey", items: ["Assault Vest"], moves: ["Flamethrower", "Draco Meteor", "Thunderbolt", "Ice Beam"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.32, ability: "Sap Sipper", items: ["Assault Vest"], moves: ["Heavy Slam", "Earthquake", "Flamethrower", "Ice Beam"], nature: "Sassy", evs: { hp: 32, atk: 14, spa: 13, spd: 7 } },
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
      { weight: 1, ability: "Unaware", items: ["Clefablite"], moves: ["Moonblast", "Flamethrower", "Cosmic Power", "Moonlight"], nature: "Bold", evs: { hp: 29, def: 32, spe: 5 }, mega: true, from: "9, 644" },
    ],
    Ceruledge: [
      { weight: 0.63, ability: "Weak Armor", items: ["Focus Sash"], moves: ["Swords Dance", "Bitter Blade", "Shadow Sneak", "Poltergeist"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.37, ability: "Weak Armor", items: ["Focus Sash"], moves: ["Bitter Blade", "Shadow Sneak", "Poltergeist", "Close Combat"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
    ],
    Indeedee: [
      { weight: 0.46, ability: "Psychic Surge", items: ["Choice Scarf"], moves: ["Expanding Force", "Mystical Fire", "Trick", "Encore"], nature: "Timid", evs: { hp: 4, def: 9, spa: 26, spe: 27 }, from: "38, 644" },
      { weight: 0.09, ability: "Psychic Surge", items: ["Colbur Berry"], moves: ["Expanding Force", "Mystical Fire", "Shadow Ball", "Dazzling Gleam"], nature: "Timid", evs: { hp: 8, spa: 30, spe: 28 }, from: "Master" },
      { weight: 0.23, ability: "Psychic Surge", items: ["Terrain Extender"], moves: ["Expanding Force", "Mystical Fire", "Encore", "Healing Wish"], nature: "Timid", evs: { hp: 4, def: 9, spa: 26, spe: 27 } },
      { weight: 0.22, ability: "Psychic Surge", items: ["Focus Sash"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Encore"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Staraptor: [
      { weight: 0.56, ability: "Intimidate", items: ["Staraptite"], moves: ["Close Combat", "Brave Bird", "Roost", "Blaze Kick"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.32, ability: "Intimidate", items: ["Staraptite"], moves: ["Close Combat", "Brave Bird", "Roost", "Substitute"], nature: "Jolly", evs: { hp: 32, atk: 2, spe: 32 }, mega: true },
      { weight: 0.12, ability: "Intimidate", items: ["Choice Scarf"], moves: ["Close Combat", "Brave Bird", "U-turn", "Final Gambit"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Porygon-Z": [
      { weight: 0.78, ability: "Download", items: ["Choice Scarf"], moves: ["Tri Attack", "Ice Beam", "Dark Pulse", "Volt Switch"], nature: "Timid", evs: { hp: 1, def: 1, spa: 32, spe: 32 }, from: "99" },
      { weight: 0.22, ability: "Adaptability", items: ["Choice Specs"], moves: ["Tri Attack", "Hyper Beam", "Shadow Ball", "Volt Switch"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Slowking-Galar": [
      { weight: 1, ability: "Regenerator", items: ["Assault Vest"], moves: ["Poison Jab", "Flamethrower", "Ice Beam", "Earthquake"], nature: "Sassy", evs: { hp: 31, atk: 3, spd: 32 }, from: "120" },
    ],
    Skeledirge: [
      { weight: 0.42, ability: "Unaware", items: ["Leftovers"], moves: ["Torch Song", "Slack Off", "Will-O-Wisp", "Hex"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.36, ability: "Unaware", items: ["Sitrus Berry"], moves: ["Torch Song", "Slack Off", "Will-O-Wisp", "Shadow Ball"], nature: "Bold", evs: { hp: 32, def: 32, spa: 2 } },
      { weight: 0.22, ability: "Unaware", items: ["Leftovers"], moves: ["Torch Song", "Slack Off", "Yawn", "Shadow Ball"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    "Floette-Eternal": [
      { weight: 1, ability: "Flower Veil", items: ["Floettite"], moves: ["Moonblast", "Chilling Water", "Calm Mind", "Synthesis"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 }, mega: true, from: "1" },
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
      { weight: 0.29, ability: "Protean", items: ["Life Orb"], moves: ["Ice Beam", "Sludge Wave", "Toxic Spikes", "Dark Pulse"], nature: "Timid", evs: { hp: 2, def: 1, spa: 32, spe: 31 }, from: "40" },
      { weight: 0.42, ability: "Protean", items: ["Greninjite"], moves: ["Ice Beam", "Dark Pulse", "Sludge Wave", "Surf"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.29, ability: "Protean", items: ["Focus Sash"], moves: ["Ice Beam", "Dark Pulse", "Sludge Wave", "Water Shuriken"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Lopunny: [
      { weight: 1, ability: "Limber", items: ["Lopunnite"], moves: ["High Jump Kick", "Triple Axel", "Encore", "Swords Dance"], nature: "Jolly", evs: { hp: 3, atk: 31, spe: 32 }, mega: true, from: "9" },
    ],
    Toxapex: [
      { weight: 0.67, ability: "Regenerator", items: ["Focus Sash"], moves: ["Infestation", "Baneful Bunker", "Haze", "Recover"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 }, from: "1" },
      { weight: 0.33, ability: "Regenerator", items: ["Leftovers"], moves: ["Infestation", "Recover", "Toxic", "Haze"], nature: "Calm", evs: { hp: 32, def: 11, spd: 23 }, from: "120" },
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
      { weight: 0.73, ability: "Immunity", items: ["Leftovers"], moves: ["Earthquake", "Ice Beam", "Yawn", "Protect"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 }, from: "54" },
      { weight: 0.27, ability: "Thick Fat", items: ["Assault Vest"], moves: ["Earthquake", "Ice Punch", "Fissure", "Body Slam"], nature: "Adamant", evs: { hp: 2, atk: 32, spd: 32 } },
    ],
    Starmie: [
      { weight: 0.50, ability: "Natural Cure", items: ["Starminite"], moves: ["Liquidation", "Psycho Cut", "Thunderbolt", "Aqua Jet"], nature: "Naughty", evs: { atk: 26, spa: 18, spe: 22 }, mega: true, from: "33" },
      { weight: 0.50, ability: "Natural Cure", items: ["Starminite"], moves: ["Aqua Jet", "Flip Turn", "Liquidation", "Psycho Cut"], nature: "Adamant", evs: { hp: 4, atk: 32, spe: 30 }, mega: true, from: "38" },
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
      { weight: 0.45, ability: "Sharpness", items: ["Rocky Helmet"], moves: ["Sucker Punch", "Aqua Cutter", "Ceaseless Edge", "Taunt"], nature: "Adamant", evs: { hp: 14, atk: 9, spd: 26, spe: 17 }, from: "94" },
      { weight: 0.29, ability: "Sharpness", items: ["Focus Sash"], moves: ["Ceaseless Edge", "Sucker Punch", "Sacred Sword", "Encore"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.26, ability: "Sharpness", items: ["Assault Vest"], moves: ["Ceaseless Edge", "Sucker Punch", "Sacred Sword", "Razor Shell"], nature: "Adamant", evs: { hp: 26, atk: 22, spd: 3, spe: 15 } },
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
      { weight: 0.67, ability: "Sturdy", items: ["Rocky Helmet"], moves: ["Body Press", "Roost", "Iron Defense", "Taunt"], nature: "Impish", evs: { hp: 32, def: 30, spe: 4 }, from: "120" },
      { weight: 0.33, ability: "Sturdy", items: ["Skarmorite"], moves: ["Iron Head", "Brave Bird", "Drill Run", "Taunt"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true, from: "Master" },
    ],
    Regice: [
      { weight: 0.42, ability: "Clear Body", items: ["Assault Vest"], moves: ["Ice Beam", "Thunderbolt", "Focus Blast", "Flash Cannon"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.36, ability: "Clear Body", items: ["Assault Vest"], moves: ["Ice Beam", "Thunderbolt", "Focus Blast", "Mirror Coat"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.22, ability: "Clear Body", items: ["Leftovers"], moves: ["Ice Beam", "Thunderbolt", "Flash Cannon", "Mirror Coat"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Scovillain: [
      { weight: 0.29, ability: "Moody", items: ["Leftovers"], moves: ["Flamethrower", "Leech Seed", "Protect", "Substitute"], nature: "Timid", evs: { hp: 5, def: 32, spd: 14, spe: 15 }, from: "9" },
      { weight: 0.47, ability: "Moody", items: ["Scovillainite"], moves: ["Protect", "Leech Seed", "Flamethrower", "Giga Drain"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 }, mega: true },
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
    // below 80th: one build a species, its most used, with the parts that worked against each other put right
    Dragalge: [
      { weight: 1, ability: "Adaptability", items: ["Dragalgite"], moves: ["Draco Meteor", "Flip Turn", "Toxic", "Sludge Bomb"], nature: "Sassy", evs: { hp: 32, def: 2, spd: 32 }, mega: true },
    ],
    Tatsugiri: [
      { weight: 1, ability: "Storm Drain", items: ["Tatsugirinite"], moves: ["Surf", "Draco Meteor", "Rapid Spin", "Baton Pass"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    "Tatsugiri-Droopy": [
      { weight: 1, ability: "Storm Drain", items: ["Tatsugirinite"], moves: ["Surf", "Draco Meteor", "Rapid Spin", "Baton Pass"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    "Tatsugiri-Stretchy": [
      { weight: 1, ability: "Storm Drain", items: ["Tatsugirinite"], moves: ["Surf", "Draco Meteor", "Rapid Spin", "Baton Pass"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Sableye: [
      { weight: 0.77, ability: "Prankster", items: ["Sablenite"], moves: ["Foul Play", "Recover", "Will-O-Wisp", "Sucker Punch"], nature: "Impish", evs: { hp: 32, def: 16, spd: 18 }, mega: true, from: "120" },
      { weight: 0.23, ability: "Prankster", items: ["Leftovers"], moves: ["Encore", "Foul Play", "Will-O-Wisp", "Recover"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Araquanid: [
      { weight: 1, ability: "Water Bubble", items: ["Sitrus Berry"], moves: ["Mirror Coat", "Liquidation", "Sticky Web", "Leech Life"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Scolipede: [
      { weight: 0.70, ability: "Speed Boost", items: ["Leftovers"], moves: ["Iron Defense", "Protect", "Substitute", "Baton Pass"], nature: "Timid", evs: { hp: 26, def: 17, spe: 23 }, from: "Master" },
      { weight: 0.30, ability: "Speed Boost", items: ["Focus Sash"], moves: ["Baton Pass", "Protect", "Swords Dance", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Incineroar: [
      { weight: 1, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Flare Blitz", "Parting Shot", "Darkest Lariat", "Will-O-Wisp"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Victreebel: [
      { weight: 1, ability: "Chlorophyll", items: ["Victreebelite"], moves: ["Strength Sap", "Giga Drain", "Sucker Punch", "Sludge Bomb"], nature: "Rash", evs: { hp: 32, spa: 32, spe: 2 }, mega: true },
    ],
    Emboar: [
      { weight: 1, ability: "Reckless", items: ["Emboarite"], moves: ["Flare Blitz", "Sucker Punch", "Drain Punch", "Slack Off"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
    ],
    Toucannon: [
      { weight: 1, ability: "Skill Link", items: ["Sitrus Berry"], moves: ["Beak Blast", "Bullet Seed", "Rock Blast", "Encore"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Slowbro: [
      { weight: 1, ability: "Regenerator", items: ["Slowbronite"], moves: ["Slack Off", "Scald", "Iron Defense", "Body Press"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 }, mega: true },
    ],
    Vaporeon: [
      { weight: 0.43, ability: "Water Absorb", items: ["Sitrus Berry"], moves: ["Scald", "Calm Mind", "Acid Armor", "Baton Pass"], nature: "Calm", evs: { hp: 22, def: 2, spd: 32, spe: 10 }, from: "Master" },
      { weight: 0.57, ability: "Water Absorb", items: ["Leftovers"], moves: ["Scald", "Wish", "Protect", "Calm Mind"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    "Basculegion-F": [
      { weight: 1, ability: "Adaptability", items: ["Choice Specs"], moves: ["Shadow Ball", "Ice Beam", "Surf", "Aqua Jet"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Houndstone: [
      { weight: 1, ability: "Fluffy", items: ["Leftovers"], moves: ["Last Respects", "Shadow Sneak", "Will-O-Wisp", "Play Rough"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Arcanine: [
      { weight: 1, ability: "Intimidate", items: ["Rocky Helmet"], moves: ["Morning Sun", "Will-O-Wisp", "Flare Blitz", "Extreme Speed"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Eelektross: [
      { weight: 1, ability: "Levitate", items: ["Eelektrossite"], moves: ["Flamethrower", "Thunderbolt", "Dragon Pulse", "Giga Drain"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 }, mega: true },
    ],
    Talonflame: [
      { weight: 1, ability: "Flame Body", items: ["Rocky Helmet"], moves: ["Roost", "Taunt", "Will-O-Wisp", "Brave Bird"], nature: "Jolly", evs: { hp: 32, def: 2, spe: 32 } },
    ],
    "Sirfetch’d": [
      { weight: 1, ability: "Scrappy", items: ["Leek"], moves: ["Leaf Blade", "First Impression", "Meteor Assault", "Close Combat"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Cofagrigus: [
      { weight: 1, ability: "Mummy", items: ["Leftovers"], moves: ["Will-O-Wisp", "Body Press", "Hex", "Iron Defense"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Regigigas: [
      { weight: 1, ability: "Slow Start", items: ["Leftovers"], moves: ["Protect", "Earthquake", "Crush Grip", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Sharpedo: [
      { weight: 1, ability: "Speed Boost", items: ["Focus Sash"], moves: ["Protect", "Crunch", "Destiny Bond", "Ice Fang"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Glaceon: [
      { weight: 1, ability: "Snow Cloak", items: ["Assault Vest"], moves: ["Freeze-Dry", "Ice Shard", "Mirror Coat", "Mud Shot"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Noivern: [
      { weight: 1, ability: "Frisk", items: ["Choice Specs"], moves: ["Draco Meteor", "Flamethrower", "Air Slash", "U-turn"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Hawlucha: [
      { weight: 1, ability: "Unburden", items: ["Hawluchanite"], moves: ["Swords Dance", "High Jump Kick", "Brave Bird", "Stone Edge"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Roserade: [
      { weight: 1, ability: "Natural Cure", items: ["Focus Sash"], moves: ["Sludge Bomb", "Shadow Ball", "Leaf Storm", "Dazzling Gleam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Steelix: [
      { weight: 1, ability: "Sturdy", items: ["Steelixite"], moves: ["Earthquake", "Body Press", "Heavy Slam", "Stealth Rock"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 }, mega: true },
    ],
    Seviper: [
      { weight: 1, ability: "Infiltrator", items: ["Choice Scarf"], moves: ["Gunk Shot", "Final Gambit", "Switcheroo", "Earthquake"], nature: "Jolly", evs: { hp: 32, atk: 2, spe: 32 } },
    ],
    Forretress: [
      { weight: 1, ability: "Sturdy", items: ["Rocky Helmet"], moves: ["Stealth Rock", "Volt Switch", "Body Press", "Toxic Spikes"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Abomasnow: [
      { weight: 1, ability: "Snow Warning", items: ["Abomasite"], moves: ["Blizzard", "Ice Shard", "Giga Drain", "Earth Power"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 }, mega: true },
    ],
    Malamar: [
      { weight: 1, ability: "Contrary", items: ["Malamarite"], moves: ["Superpower", "Knock Off", "Baton Pass", "Psycho Cut"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Emolga: [
      { weight: 1, ability: "Motor Drive", items: ["Rocky Helmet"], moves: ["Encore", "Nuzzle", "Roost", "Air Slash"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Flareon: [
      { weight: 1, ability: "Guts", items: ["Toxic Orb"], moves: ["Flare Blitz", "Superpower", "Play Rough", "Quick Attack"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Leafeon: [
      { weight: 1, ability: "Chlorophyll", items: ["Life Orb"], moves: ["Swords Dance", "Leaf Blade", "Play Rough", "Knock Off"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Pincurchin: [
      { weight: 1, ability: "Electric Surge", items: ["Terrain Extender"], moves: ["Rising Voltage", "Memento", "Sucker Punch", "Spikes"], nature: "Quiet", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    "Rotom-Fan": [
      { weight: 1, ability: "Levitate", items: ["Rocky Helmet"], moves: ["Air Slash", "Volt Switch", "Will-O-Wisp", "Thunderbolt"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Avalugg: [
      { weight: 1, ability: "Sturdy", items: ["Rocky Helmet"], moves: ["Body Press", "Recover", "Iron Defense", "Mirror Coat"], nature: "Impish", evs: { hp: 32, atk: 2, def: 32 } },
    ],
    "Avalugg-Hisui": [
      { weight: 1, ability: "Sturdy", items: ["Quick Claw"], moves: ["Mountain Gale", "Mirror Coat", "Earthquake", "Stone Edge"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Farigiraf: [
      { weight: 1, ability: "Armor Tail", items: ["Sitrus Berry"], moves: ["Trick Room", "Psychic", "Dazzling Gleam", "Thunderbolt"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Wigglytuff: [
      { weight: 1, ability: "Competitive", items: ["Sitrus Berry"], moves: ["Moonblast", "Stealth Rock", "Flamethrower", "Ice Beam"], nature: "Modest", evs: { hp: 2, def: 32, spa: 32 } },
    ],
    Dedenne: [
      { weight: 1, ability: "Cheek Pouch", items: ["Sitrus Berry"], moves: ["Nuzzle", "Super Fang", "Dazzling Gleam", "Volt Switch"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 } },
    ],
    Squawkabilly: [
      { weight: 1, ability: "Intimidate", items: ["Choice Scarf"], moves: ["Brave Bird", "Final Gambit", "U-turn", "Foul Play"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Squawkabilly-Yellow": [
      { weight: 1, ability: "Intimidate", items: ["Choice Scarf"], moves: ["Brave Bird", "U-turn", "Final Gambit", "Foul Play"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Squawkabilly-Blue": [
      { weight: 1, ability: "Intimidate", items: ["Choice Scarf"], moves: ["Brave Bird", "Final Gambit", "U-turn", "Foul Play"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Squawkabilly-White": [
      { weight: 1, ability: "Intimidate", items: ["Choice Scarf"], moves: ["Brave Bird", "Final Gambit", "U-turn", "Foul Play"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Wyrdeer: [
      { weight: 1, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Psyshield Bash", "Earthquake", "Trick Room", "Lunge"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Appletun: [
      { weight: 1, ability: "Thick Fat", items: ["Sitrus Berry"], moves: ["Apple Acid", "Recover", "Leech Seed", "Draco Meteor"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Garbodor: [
      { weight: 1, ability: "Weak Armor", items: ["Focus Sash"], moves: ["Explosion", "Gunk Shot", "Stomping Tantrum", "Toxic Spikes"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Farfetch’d": [
      { weight: 1, ability: "Defiant", items: ["Leek"], moves: ["Leaf Blade", "First Impression", "Brave Bird", "Slash"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Passimian: [
      { weight: 1, ability: "Defiant", items: ["Choice Scarf"], moves: ["Drain Punch", "Earthquake", "Gunk Shot", "Knock Off"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Simipour: [
      { weight: 1, ability: "Torrent", items: ["Focus Sash"], moves: ["Ice Beam", "Surf", "Fake Out", "Focus Blast"], nature: "Mild", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Aromatisse: [
      { weight: 1, ability: "Aroma Veil", items: ["Sitrus Berry"], moves: ["Moonblast", "Trick Room", "Encore", "Misty Explosion"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Castform: [
      { weight: 1, ability: "Forecast", items: ["Focus Sash"], moves: ["Rain Dance", "Weather Ball", "Thunder", "Ice Beam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Rotom: [
      { weight: 1, ability: "Levitate", items: ["Leftovers"], moves: ["Will-O-Wisp", "Volt Switch", "Pain Split", "Hex"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 } },
    ],
    Gourgeist: [
      { weight: 1, ability: "Insomnia", items: ["Leftovers"], moves: ["Will-O-Wisp", "Poltergeist", "Power Whip", "Leech Seed"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    "Gourgeist-Large": [
      { weight: 1, ability: "Insomnia", items: ["Leftovers"], moves: ["Will-O-Wisp", "Poltergeist", "Leech Seed", "Power Whip"], nature: "Impish", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Simisear: [
      { weight: 1, ability: "Gluttony", items: ["Sitrus Berry"], moves: ["Flamethrower", "Scorching Sands", "Stuff Cheeks", "Belch"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    "Polteageist-Antique": [
      { weight: 1, ability: "Cursed Body", items: ["White Herb"], moves: ["Stored Power", "Shadow Ball", "Shell Smash", "Strength Sap"], nature: "Bold", evs: { hp: 32, def: 8, spd: 4, spe: 22 }, from: "9" },
    ],
    "Vivillon-Fancy": [
      { weight: 1, ability: "Compound Eyes", items: ["Leftovers"], moves: ["Sleep Powder", "Quiver Dance", "Substitute", "Hurricane"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Vivillon-Pokeball": [
      { weight: 1, ability: "Compound Eyes", items: ["Leftovers"], moves: ["Sleep Powder", "Quiver Dance", "Substitute", "Hurricane"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Klefki: [
      { weight: 1, ability: "Prankster", items: ["Light Clay"], moves: ["Thunder Wave", "Spikes", "Reflect", "Light Screen"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 }, from: "9" },
    ],
    Polteageist: [
      { weight: 1, ability: "Cursed Body", items: ["White Herb"], moves: ["Stored Power", "Shadow Ball", "Shell Smash", "Strength Sap"], nature: "Bold", evs: { hp: 32, def: 8, spd: 4, spe: 22 }, from: "9" },
    ],
    Delphox: [
      { weight: 1, ability: "Blaze", items: ["Delphoxite"], moves: ["Overheat", "Psyshock", "Nasty Plot", "Substitute"], nature: "Timid", evs: { hp: 11, spa: 25, spe: 30 }, mega: true, from: "54" },
    ],
    Chandelure: [
      { weight: 0.67, ability: "Flash Fire", items: ["Shuca Berry"], moves: ["Flamethrower", "Shadow Ball", "Trick Room", "Curse"], nature: "Modest", evs: { hp: 32, def: 16, spa: 10, spe: 8 }, from: "490" },
      { weight: 0.33, ability: "Flash Fire", items: ["Chandelurite"], moves: ["Flamethrower", "Shadow Ball", "Clear Smog", "Dark Pulse"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true, from: "Master" },
    ],
    Salazzle: [
      { weight: 1, ability: "Corrosion", items: ["Focus Sash"], moves: ["Flamethrower", "Toxic", "Encore", "Toxic Spikes"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, from: "644" },
    ],
    Hatterene: [
      { weight: 0.44, ability: "Magic Bounce", items: ["Focus Sash"], moves: ["Trick Room", "Mystical Fire", "Dazzling Gleam", "Psychic Noise"], nature: "Modest", evs: { hp: 32, def: 2, spa: 17, spd: 15 }, from: "peak 5" },
      { weight: 0.21, ability: "Magic Bounce", items: ["Babiri Berry"], moves: ["Stored Power", "Draining Kiss", "Calm Mind", "Baton Pass"], nature: "Modest", evs: { hp: 31, def: 3, spe: 32 }, from: "Master" },
      { weight: 0.35, ability: "Magic Bounce", items: ["Sitrus Berry"], moves: ["Draining Kiss", "Trick Room", "Mystical Fire", "Psychic Noise"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Arboliva: [
      { weight: 1, ability: "Seed Sower", items: ["Assault Vest"], moves: ["Giga Drain", "Earth Power", "Alluring Voice", "Hyper Voice"], nature: "Quiet", evs: { hp: 3, spa: 32, spd: 31 }, from: "Master" },
    ],
    Infernape: [
      { weight: 0.45, ability: "Iron Fist", items: ["Life Orb"], moves: ["Flare Blitz", "Close Combat", "Mach Punch", "Thunder Punch"], nature: "Adamant", evs: { atk: 32, def: 2, spe: 32 }, from: "Master" },
      { weight: 0.55, ability: "Blaze", items: ["Focus Sash"], moves: ["Close Combat", "Stealth Rock", "Mach Punch", "Thunder Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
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
