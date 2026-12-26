// Curated Regulation M-D (Season M-9) ranker & archetype overrides for flagship meta Pokemon
// (Japanese ladder top archetypes + Korean ranker archetypes such as 눈파티).
// Singles: the 80 most used species of Season M-9, whole builds set by hand from articles and statistics, and below them 80 whose
// one build had parts that worked against each other, and Politoed (docs/SAMPLE_SETS.md 6장).
// Doubles: the 80 most used species, from the usage statistics and the tournament team sheets of Regulation M-D ("Top 80 doubles rebuilt"), and 41 below them corrected ("Contradictions, second pass").
// from: the build is one player's, taken whole from an article of Season M-9, and this is the place they took (6장, "Season M-9 articles"), or "눈파티" for one of that blogger's Regulation M-D builds (6장, "눈파티's builds"); the builds beside it without one are the common ones from the statistics.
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
      { weight: 0.36, ability: "Rough Skin", items: ["Sitrus Berry"], moves: ["Earthquake", "Dragon Tail", "Spikes", "Stealth Rock"], nature: "Impish", evs: { hp: 32, def: 25, spd: 9 }, from: "54, 644" },
      { weight: 0.22, ability: "Rough Skin", items: ["Chesto Berry"], moves: ["Earthquake", "Dragon Tail", "Stealth Rock", "Rest"], nature: "Careful", evs: { hp: 32, def: 16, spd: 15, spe: 3 }, from: "38" },
      { weight: 0.14, ability: "Rough Skin", items: ["Garchompite Z"], moves: ["Draco Meteor", "Flamethrower", "Surf", "Power Gem"], nature: "Timid", evs: { def: 1, spa: 32, spd: 1, spe: 32 }, mega: true, from: "눈파티" },
      { weight: 0.14, ability: "Rough Skin", items: ["Choice Scarf"], moves: ["Earthquake", "Rock Slide", "Outrage", "Poison Jab"], nature: "Jolly", evs: { atk: 32, def: 2, spe: 32 } },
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
      { weight: 0.44, ability: "Multiscale", items: ["Weakness Policy"], moves: ["Scale Shot", "Earthquake", "Thunder Punch", "Extreme Speed"], nature: "Adamant", evs: { hp: 25, atk: 32, spe: 9 }, from: "눈파티" },
      { weight: 0.22, ability: "Multiscale", items: ["Choice Band"], moves: ["Outrage", "Earthquake", "Thunder Punch", "Extreme Speed"], nature: "Adamant", evs: { hp: 25, atk: 32, spe: 9 }, from: "눈파티" },
      { weight: 0.27, ability: "Multiscale", items: ["Dragoninite"], moves: ["Draco Meteor", "Air Slash", "Flamethrower", "Roost"], nature: "Modest", evs: { hp: 4, spa: 30, spe: 32 }, mega: true },
      { weight: 0.07, ability: "Multiscale", items: ["Rocky Helmet"], moves: ["Draco Meteor", "Flamethrower", "Thunderbolt", "Roost"], nature: "Modest", evs: { hp: 32, def: 32, spa: 2 }, from: "Master" },
    ],
    Archaludon: [
      { weight: 0.37, ability: "Sturdy", items: ["Red Card"], moves: ["Draco Meteor", "Steel Beam", "Stealth Rock", "Roar"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, from: "33" },
      { weight: 0.28, ability: "Stamina", items: ["Sitrus Berry"], moves: ["Draco Meteor", "Thunderbolt", "Dragon Tail", "Stealth Rock"], nature: "Bold", evs: { hp: 32, def: 3, spd: 27, spe: 4 }, from: "801" },
      { weight: 0.35, ability: "Stamina", items: ["Choice Specs"], moves: ["Draco Meteor", "Flash Cannon", "Thunderbolt", "Aura Sphere"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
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
      { weight: 0.4, ability: "Levitate", items: ["Choice Specs"], moves: ["Mist Ball", "Draco Meteor", "Mystical Fire", "Aura Sphere"], nature: "Timid", evs: { hp: 10, def: 4, spa: 20, spe: 32 }, from: "490" },
      { weight: 0.34, ability: "Levitate", items: ["Latiasite"], moves: ["Calm Mind", "Recover", "Mist Ball", "Mystical Fire"], nature: "Timid", evs: { hp: 32, spa: 2, spe: 32 }, mega: true },
      { weight: 0.16, ability: "Levitate", items: ["Latiasite"], moves: ["Calm Mind", "Recover", "Mist Ball", "Aura Sphere"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.1, ability: "Levitate", items: ["Rocky Helmet"], moves: ["Mist Ball", "Ice Beam", "Thunder Wave", "Healing Wish"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 }, from: "눈파티" },
    ],
    Lucario: [
      { weight: 0.41, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Steel Beam", "Dark Pulse", "Nasty Plot"], nature: "Timid", evs: { hp: 1, spa: 32, spd: 1, spe: 32 }, mega: true, from: "3" },
      { weight: 0.29, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Flash Cannon", "Dark Pulse", "Vacuum Wave", "Nasty Plot"], nature: "Modest", evs: { hp: 30, def: 11, spa: 16, spd: 1, spe: 8 }, mega: true, from: "33" },
      { weight: 0.3, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Flash Cannon", "Dark Pulse", "Nasty Plot"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true, from: "54" },
    ],
    Charizard: [
      { weight: 0.5, ability: "Blaze", items: ["Charizardite X"], moves: ["Flare Blitz", "Dragon Claw", "Thunder Punch", "Dragon Dance"], nature: "Jolly", evs: { hp: 6, atk: 32, spe: 28 }, mega: true, from: "3" },
      { weight: 0.25, ability: "Blaze", items: ["Charizardite Y"], moves: ["Flamethrower", "Air Slash", "Solar Beam", "Overheat"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true, from: "눈파티" },
      { weight: 0.25, ability: "Blaze", items: ["Charizardite Y"], moves: ["Flamethrower", "Air Slash", "Solar Beam", "Roost"], nature: "Modest", evs: { hp: 22, def: 13, spa: 11, spe: 20 }, mega: true, from: "눈파티" },
    ],
    Basculegion: [
      { weight: 0.25, ability: "Adaptability", items: ["Spell Tag"], moves: ["Wave Crash", "Last Respects", "Aqua Jet", "Agility"], nature: "Adamant", evs: { atk: 28, spd: 9, spe: 29 }, from: "33" },
      { weight: 0.25, ability: "Adaptability", items: ["Spell Tag"], moves: ["Last Respects", "Aqua Jet", "Substitute", "Agility"], nature: "Adamant", evs: { hp: 15, atk: 32, spe: 19 }, from: "54" },
      { weight: 0.50, ability: "Adaptability", items: ["Choice Scarf"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Gengar: [
      { weight: 1, ability: "Cursed Body", items: ["Gengarite"], moves: ["Hex", "Sludge Wave", "Will-O-Wisp", "Pain Split"], nature: "Timid", evs: { hp: 24, def: 1, spa: 14, spd: 1, spe: 26 }, mega: true, from: "38" },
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
      { weight: 0.27, ability: "Good as Gold", items: ["Choice Scarf"], moves: ["Make It Rain", "Shadow Ball", "Power Gem", "Trick"], nature: "Modest", evs: { hp: 1, def: 1, spa: 32, spe: 32 }, from: "눈파티" },
      { weight: 0.2, ability: "Good as Gold", items: ["Air Balloon"], moves: ["Make It Rain", "Shadow Ball", "Nasty Plot", "Recover"], nature: "Timid", evs: { hp: 29, def: 1, spa: 3, spd: 1, spe: 32 }, from: "눈파티" },
      { weight: 0.14, ability: "Good as Gold", items: ["Leftovers"], moves: ["Make It Rain", "Shadow Ball", "Nasty Plot", "Recover"], nature: "Modest", evs: { hp: 29, spa: 27, spe: 10 }, from: "눈파티" },
    ],
    Gyarados: [
      { weight: 0.44, ability: "Intimidate", items: ["Gyaradosite"], moves: ["Ice Fang", "Earthquake", "Power Whip", "Dragon Dance"], nature: "Adamant", evs: { hp: 9, atk: 25, spe: 32 }, mega: true, from: "9" },
      { weight: 0.23, ability: "Intimidate", items: ["Gyaradosite"], moves: ["Crunch", "Earthquake", "Ice Fang", "Dragon Dance"], nature: "Adamant", evs: { hp: 25, atk: 22, spe: 19 }, mega: true, from: "801" },
      { weight: 0.11, ability: "Intimidate", items: ["Assault Vest"], moves: ["Waterfall", "Power Whip", "Earthquake", "Ice Fang"], nature: "Adamant", evs: { hp: 32, atk: 20, spd: 14 }, from: "Master" },
      { weight: 0.22, ability: "Intimidate", items: ["Rocky Helmet"], moves: ["Power Whip", "Temper Flare", "Avalanche", "Taunt"], nature: "Impish", evs: { hp: 32, atk: 2, def: 32 } },
    ],
    Metagross: [
      { weight: 0.67, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Bullet Punch", "Earthquake", "Ice Punch"], nature: "Adamant", evs: { hp: 14, atk: 25, def: 1, spe: 26 }, mega: true, from: "눈파티" },
      { weight: 0.33, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Iron Defense", "Body Press", "Bullet Punch"], nature: "Impish", evs: { hp: 20, def: 20, spe: 26 }, mega: true, from: "눈파티" },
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
      { weight: 0.37, ability: "Libero", items: ["Wide Lens"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "Sucker Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.26, ability: "Libero", items: ["Life Orb"], moves: ["Pyro Ball", "High Jump Kick", "Sucker Punch", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.22, ability: "Libero", items: ["Focus Sash"], moves: ["Pyro Ball", "High Jump Kick", "Gunk Shot", "Sucker Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, from: "눈파티" },
      { weight: 0.15, ability: "Libero", items: ["Choice Scarf"], moves: ["Pyro Ball", "High Jump Kick", "U-turn", "Gunk Shot"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, from: "눈파티" },
    ],
    "Greninja-Bond": [
      { weight: 1, ability: "Battle Bond", items: ["Greninjite"], moves: ["Surf", "Dark Pulse", "Ice Beam", "Sludge Wave"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true, from: "490" },
    ],
    Aegislash: [
      { weight: 0.54, ability: "Stance Change", items: ["Spell Tag"], moves: ["Poltergeist", "Shadow Sneak", "Close Combat", "Swords Dance"], nature: "Adamant", evs: { hp: 24, atk: 30, spd: 1, spe: 11 }, from: "1" },
      { weight: 0.26, ability: "Stance Change", items: ["Weakness Policy"], moves: ["Shadow Ball", "Iron Head", "King's Shield", "Shadow Sneak"], nature: "Quiet", evs: { hp: 32, atk: 4, spa: 30 }, from: "눈파티" },
      { weight: 0.2, ability: "Stance Change", items: ["Leftovers"], moves: ["Poltergeist", "Iron Head", "King's Shield", "Shadow Sneak"], nature: "Brave", evs: { hp: 32, atk: 10, spd: 24 }, from: "눈파티" },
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
      { weight: 1, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Fire Fang", "Swords Dance", "Sucker Punch"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 }, mega: true, from: "눈파티" },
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
      { weight: 0.23, ability: "Psychic Surge", items: ["Terrain Extender"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Encore"], nature: "Timid", evs: { hp: 32, def: 9, spe: 25 }, from: "눈파티" },
      { weight: 0.22, ability: "Psychic Surge", items: ["Focus Sash"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Encore"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, from: "눈파티" },
      { weight: 0.09, ability: "Psychic Surge", items: ["Colbur Berry"], moves: ["Expanding Force", "Mystical Fire", "Shadow Ball", "Dazzling Gleam"], nature: "Timid", evs: { hp: 8, spa: 30, spe: 28 }, from: "Master" },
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
      { weight: 1, ability: "Regenerator", items: ["Assault Vest"], moves: ["Sludge Bomb", "Flamethrower", "Ice Beam", "Psychic Noise"], nature: "Modest", evs: { hp: 32, spa: 20, spd: 14 } },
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
      { weight: 0.6, ability: "Regenerator", items: ["Leftovers"], moves: ["Infestation", "Recover", "Toxic", "Haze"], nature: "Calm", evs: { hp: 32, def: 11, spd: 23 }, from: "120" },
      { weight: 0.4, ability: "Regenerator", items: ["Sitrus Berry"], moves: ["Infestation", "Baneful Bunker", "Haze", "Recover"], nature: "Calm", evs: { hp: 32, def: 2, spd: 32 } },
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
      { weight: 0.58, ability: "Competitive", items: ["Leftovers"], moves: ["Stealth Rock", "Yawn", "Ice Beam", "Flip Turn"], nature: "Calm", evs: { hp: 32, def: 5, spd: 29 }, from: "눈파티" },
      { weight: 0.42, ability: "Competitive", items: ["Shuca Berry"], moves: ["Surf", "Flash Cannon", "Ice Beam", "Vacuum Wave"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 }, from: "눈파티" },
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
      { weight: 0.45, ability: "Illusion", items: ["Focus Sash"], moves: ["Flamethrower", "Bitter Malice", "Icy Wind", "Nasty Plot"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.33, ability: "Illusion", items: ["Focus Sash"], moves: ["Bitter Malice", "Icy Wind", "Focus Blast", "Sludge Bomb"], nature: "Timid", evs: { hp: 1, def: 1, spa: 32, spe: 32 } },
      { weight: 0.22, ability: "Illusion", items: ["Choice Specs"], moves: ["Flamethrower", "Shadow Ball", "Hyper Voice", "Sludge Bomb"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Ditto: [
      { weight: 1, ability: "Imposter", items: ["Choice Scarf"], moves: ["Transform"], nature: "Sassy", evs: { hp: 32, def: 2, spd: 32 } },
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
      { weight: 0.3, ability: "Dragon's Maw", items: ["Choice Scarf"], moves: ["Dragon Energy", "Earth Power", "Hyper Beam", "Draco Meteor"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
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
      { weight: 1, ability: "Reckless", items: ["Emboarite"], moves: ["Flare Blitz", "Drain Punch", "Bulk Up", "Thunder Punch"], nature: "Adamant", evs: { hp: 6, atk: 22, def: 5, spd: 1, spe: 32 }, mega: true, from: "눈파티" },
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
      { weight: 1, ability: "Adaptability", items: ["Choice Specs"], moves: ["Shadow Ball", "Ice Beam", "Surf", "Flip Turn"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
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
      { weight: 1, ability: "Scrappy", items: ["Leek"], moves: ["Close Combat", "Leaf Blade", "Feint", "Night Slash"], nature: "Adamant", evs: { hp: 22, atk: 32, spe: 12 }, from: "눈파티" },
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
      { weight: 0.6, ability: "Sturdy", items: ["Quick Claw"], moves: ["Mountain Gale", "Mirror Coat", "Earthquake", "Stone Edge"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.4, ability: "Sturdy", items: ["Weakness Policy"], moves: ["Mountain Gale", "Earthquake", "Stone Edge", "Recover"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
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
      { weight: 0.55, ability: "Blaze", items: ["Focus Sash"], moves: ["Close Combat", "Stealth Rock", "Mach Punch", "Flare Blitz"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Politoed: [
      { weight: 1, ability: "Drizzle", items: ["Eject Button"], moves: ["Surf", "Encore", "Perish Song", "Protect"], nature: "Bold", evs: { hp: 32, def: 25, spd: 9 }, from: "눈파티" },
    ],
    Cobalion: [
      { weight: 1, ability: "Justified", items: ["Leftovers"], moves: ["Iron Defense", "Body Press", "Iron Head", "Taunt"], nature: "Jolly", evs: { hp: 2, def: 32, spe: 32 } },
    ],
    Armarouge: [
      { weight: 1, ability: "Weak Armor", items: ["Focus Sash"], moves: ["Armor Cannon", "Destiny Bond", "Psychic", "Endure"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Typhlosion: [
      { weight: 1, ability: "Flash Fire", items: ["Choice Scarf"], moves: ["Scorching Sands", "Eruption", "Flamethrower", "Shadow Ball"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Typhlosion-Hisui": [
      { weight: 1, ability: "Frisk", items: ["Choice Scarf"], moves: ["Eruption", "Infernal Parade", "Focus Blast", "Flamethrower"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Toxicroak: [
      { weight: 1, ability: "Dry Skin", items: ["Focus Sash"], moves: ["Sucker Punch", "Close Combat", "Gunk Shot", "Swords Dance"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Pangoro: [
      { weight: 1, ability: "Iron Fist", items: ["Focus Sash"], moves: ["Bullet Punch", "Drain Punch", "Darkest Lariat", "Ice Punch"], nature: "Adamant", evs: { hp: 1, atk: 32, def: 1, spe: 32 } },
    ],
    Gogoat: [
      { weight: 1, ability: "Sap Sipper", items: ["Choice Band"], moves: ["Horn Leech", "Earthquake", "Play Rough", "Rock Slide"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Mabosstiff: [
      { weight: 1, ability: "Stakeout", items: ["Focus Sash"], moves: ["Jaw Lock", "Psychic Fangs", "Play Rough", "Destiny Bond"], nature: "Adamant", evs: { atk: 32, def: 2, spe: 32 } },
    ],
    Tauros: [
      { weight: 1, ability: "Sheer Force", items: ["Life Orb"], moves: ["Earthquake", "Iron Head", "Throat Chop", "Body Slam"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Watchog: [
      { weight: 1, ability: "Analytic", items: ["Life Orb"], moves: ["Ice Punch", "Gunk Shot", "Thunder Punch", "Double-Edge"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Kangaskhan: [
      { weight: 1, ability: "Scrappy", items: ["Kangaskhanite"], moves: ["Earthquake", "Ice Punch", "Sucker Punch", "Body Slam"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Regirock: [
      { weight: 1, ability: "Sturdy", items: ["Weakness Policy"], moves: ["Body Press", "Ice Punch", "Stone Edge", "Earthquake"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Torterra: [
      { weight: 1, ability: "Shell Armor", items: ["White Herb"], moves: ["Shell Smash", "Headlong Rush", "Rock Slide", "Wood Hammer"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Liepard: [
      { weight: 1, ability: "Prankster", items: ["Focus Sash"], moves: ["Encore", "Foul Play", "Copycat", "Substitute"], nature: "Jolly", evs: { hp: 2, def: 32, spe: 32 } },
    ],
    Excadrill: [
      { weight: 0.6, ability: "Mold Breaker", items: ["Choice Scarf"], moves: ["Earthquake", "Iron Head", "Rock Slide", "Horn Drill"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.4, ability: "Mold Breaker", items: ["Focus Sash"], moves: ["Earthquake", "Iron Head", "Stealth Rock", "Rapid Spin"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Overqwil: [
      { weight: 0.6, ability: "Intimidate", items: ["Leftovers"], moves: ["Minimize", "Throat Chop", "Substitute", "Barb Barrage"], nature: "Jolly", evs: { hp: 17, def: 17, spe: 32 } },
      { weight: 0.4, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Barb Barrage", "Throat Chop", "Swords Dance", "Aqua Jet"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Slowbro-Galar": [
      { weight: 0.7, ability: "Quick Draw", items: ["Quick Claw"], moves: ["Shell Side Arm", "Ice Beam", "Psychic", "Flamethrower"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.3, ability: "Regenerator", items: ["Assault Vest"], moves: ["Shell Side Arm", "Ice Beam", "Psychic", "Flamethrower"], nature: "Modest", evs: { hp: 32, spa: 20, spd: 14 } },
    ],
    Cryogonal: [
      { weight: 0.6, ability: "Levitate", items: ["Leftovers"], moves: ["Freeze-Dry", "Sheer Cold", "Recover", "Acid Armor"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.4, ability: "Levitate", items: ["Sitrus Berry"], moves: ["Freeze-Dry", "Recover", "Acid Armor", "Haze"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 } },
    ],
    Glalie: [
      { weight: 0.6, ability: "Moody", items: ["Leftovers"], moves: ["Protect", "Substitute", "Sheer Cold", "Freeze-Dry"], nature: "Timid", evs: { hp: 22, def: 26, spe: 18 } },
      { weight: 0.4, ability: "Inner Focus", items: ["Glalitite"], moves: ["Explosion", "Earthquake", "Ice Shard", "Spikes"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Bastiodon: [
      { weight: 0.6, ability: "Sturdy", items: ["Leftovers"], moves: ["Metal Burst", "Fissure", "Body Press", "Stealth Rock"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.4, ability: "Sturdy", items: ["Rocky Helmet"], moves: ["Metal Burst", "Foul Play", "Body Press", "Stealth Rock"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    "Mr. Rime": [
      { weight: 0.6, ability: "Screen Cleaner", items: ["Focus Sash"], moves: ["Freeze-Dry", "Psychic", "Sheer Cold", "Mirror Coat"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.4, ability: "Screen Cleaner", items: ["Assault Vest"], moves: ["Freeze-Dry", "Psychic", "Mirror Coat", "Thunderbolt"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
  },
  doubles: {
    Rillaboom: [
      { weight: 0.58, ability: "Grassy Surge", items: ["Assault Vest"], moves: ["Grassy Glide", "Fake Out", "Wood Hammer", "High Horsepower"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.25, ability: "Grassy Surge", items: ["Assault Vest"], moves: ["Grassy Glide", "Fake Out", "Wood Hammer", "U-turn"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.10, ability: "Grassy Surge", items: ["Miracle Seed"], moves: ["Grassy Glide", "Fake Out", "Wood Hammer", "High Horsepower"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.07, ability: "Grassy Surge", items: ["Occa Berry"], moves: ["Grassy Glide", "Fake Out", "U-turn", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Sneasler: [
      { weight: 0.31, ability: "Unburden", items: ["White Herb"], moves: ["Close Combat", "Dire Claw", "Fake Out", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.15, ability: "Unburden", items: ["White Herb"], moves: ["Close Combat", "Gunk Shot", "Fake Out", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.15, ability: "Unburden", items: ["Grassy Seed"], moves: ["Close Combat", "Dire Claw", "Rock Slide", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Unburden", items: ["Grassy Seed"], moves: ["Close Combat", "Acrobatics", "Rock Slide", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Unburden", items: ["Psychic Seed"], moves: ["Close Combat", "Dire Claw", "Rock Tomb", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.13, ability: "Unburden", items: ["Focus Sash"], moves: ["Close Combat", "Dire Claw", "Fake Out", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Heatran: [
      { weight: 0.38, ability: "Flash Fire", items: ["Shuca Berry"], moves: ["Heat Wave", "Earth Power", "Flash Cannon", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.18, ability: "Flash Fire", items: ["Shuca Berry"], moves: ["Magma Storm", "Earth Power", "Substitute", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.21, ability: "Flash Fire", items: ["Heatranite"], moves: ["Heat Wave", "Earth Power", "Flash Cannon", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Flash Fire", items: ["Life Orb"], moves: ["Heat Wave", "Earth Power", "Flash Cannon", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.09, ability: "Flash Fire", items: ["Leftovers"], moves: ["Heat Wave", "Earth Power", "Substitute", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
    ],
    Whimsicott: [
      { weight: 0.78, ability: "Prankster", items: ["Focus Sash"], moves: ["Tailwind", "Moonblast", "Encore", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.08, ability: "Prankster", items: ["Focus Sash"], moves: ["Tailwind", "Moonblast", "Sunny Day", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.06, ability: "Prankster", items: ["Focus Sash"], moves: ["Tailwind", "Moonblast", "Beat Up", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.08, ability: "Prankster", items: ["Fairy Feather"], moves: ["Tailwind", "Moonblast", "Encore", "Charm"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Primarina: [
      { weight: 0.42, ability: "Liquid Voice", items: ["Leftovers"], moves: ["Hyper Voice", "Moonblast", "Calm Mind", "Protect"], nature: "Modest", evs: { hp: 21, def: 24, spa: 5, spe: 16 } },
      { weight: 0.13, ability: "Liquid Voice", items: ["Leftovers"], moves: ["Hyper Voice", "Moonblast", "Haze", "Protect"], nature: "Modest", evs: { hp: 21, def: 24, spa: 5, spe: 16 } },
      { weight: 0.15, ability: "Liquid Voice", items: ["Life Orb"], moves: ["Hyper Voice", "Moonblast", "Dazzling Gleam", "Protect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.15, ability: "Liquid Voice", items: ["Sitrus Berry"], moves: ["Hyper Voice", "Moonblast", "Haze", "Protect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.08, ability: "Liquid Voice", items: ["Assault Vest"], moves: ["Hyper Voice", "Moonblast", "Hydro Cannon", "Aqua Jet"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.07, ability: "Liquid Voice", items: ["Choice Specs"], moves: ["Hyper Voice", "Moonblast", "Sparkling Aria", "Dazzling Gleam"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Regidrago: [
      { weight: 0.37, ability: "Dragon's Maw", items: ["Life Orb"], moves: ["Dragon Energy", "Draco Meteor", "Earth Power", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.37, ability: "Dragon's Maw", items: ["Dragon Fang"], moves: ["Dragon Energy", "Draco Meteor", "Earth Power", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.19, ability: "Dragon's Maw", items: ["Choice Scarf"], moves: ["Dragon Energy", "Draco Meteor", "Dragon Pulse", "Earth Power"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.07, ability: "Dragon's Maw", items: ["Choice Specs"], moves: ["Dragon Energy", "Draco Meteor", "Dragon Pulse", "Earth Power"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Regieleki: [
      { weight: 0.60, ability: "Transistor", items: ["Focus Sash"], moves: ["Electroweb", "Thunderbolt", "Volt Switch", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.15, ability: "Transistor", items: ["Magnet"], moves: ["Electroweb", "Thunderbolt", "Volt Switch", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Transistor", items: ["Choice Specs"], moves: ["Electroweb", "Thunderbolt", "Volt Switch", "Thunder Cage"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.11, ability: "Transistor", items: ["Life Orb"], moves: ["Electroweb", "Thunderbolt", "Thunder Cage", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Garchomp: [
      { weight: 0.30, ability: "Rough Skin", items: ["Life Orb"], moves: ["Dragon Claw", "Rock Slide", "Stomping Tantrum", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Rough Skin", items: ["Garchompite Z"], moves: ["Earth Power", "Power Gem", "Draco Meteor", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.12, ability: "Rough Skin", items: ["Garchompite Z"], moves: ["Earth Power", "Power Gem", "Dragon Pulse", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Rough Skin", items: ["Choice Scarf"], moves: ["Dragon Claw", "Rock Slide", "Stomping Tantrum", "Earthquake"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.08, ability: "Rough Skin", items: ["Assault Vest"], moves: ["Dragon Claw", "Rock Slide", "Stomping Tantrum", "Poison Jab"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.08, ability: "Rough Skin", items: ["Choice Band"], moves: ["Dragon Claw", "Rock Slide", "Stomping Tantrum", "Earthquake"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Incineroar: [
      { weight: 0.32, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Fake Out", "Flare Blitz", "Parting Shot", "Darkest Lariat"], nature: "Careful", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.27, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Fake Out", "Flare Blitz", "Parting Shot", "Throat Chop"], nature: "Careful", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.10, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Fake Out", "Flare Blitz", "Parting Shot", "Helping Hand"], nature: "Careful", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.08, ability: "Intimidate", items: ["Sitrus Berry"], moves: ["Fake Out", "Flare Blitz", "Parting Shot", "Snarl"], nature: "Careful", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.15, ability: "Intimidate", items: ["Chople Berry"], moves: ["Fake Out", "Flare Blitz", "Parting Shot", "Protect"], nature: "Careful", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.08, ability: "Intimidate", items: ["Assault Vest"], moves: ["Fake Out", "Flare Blitz", "Darkest Lariat", "Snarl"], nature: "Adamant", evs: { hp: 32, atk: 14, spd: 20 } },
    ],
    Basculegion: [
      { weight: 0.47, ability: "Adaptability", items: ["Choice Scarf"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Adaptability", items: ["Choice Band"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Flip Turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Adaptability", items: ["Focus Sash"], moves: ["Last Respects", "Liquidation", "Aqua Jet", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.13, ability: "Adaptability", items: ["Life Orb"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.08, ability: "Adaptability", items: ["Mystic Water"], moves: ["Last Respects", "Wave Crash", "Aqua Jet", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Raichu: [
      { weight: 0.77, ability: "Lightning Rod", items: ["Raichunite Y"], moves: ["Fake Out", "Zap Cannon", "Focus Blast", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.07, ability: "Lightning Rod", items: ["Raichunite Y"], moves: ["Encore", "Zap Cannon", "Focus Blast", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.16, ability: "Lightning Rod", items: ["Raichunite X"], moves: ["Fake Out", "Volt Tackle", "Volt Switch", "Feint"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Froslass: [
      { weight: 1, ability: "Cursed Body", items: ["Froslassite"], moves: ["Blizzard", "Shadow Ball", "Aurora Veil", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Farigiraf: [
      { weight: 0.66, ability: "Armor Tail", items: ["Sitrus Berry"], moves: ["Trick Room", "Helping Hand", "Psychic", "Protect"], nature: "Bold", evs: { hp: 29, def: 14, spd: 23 } },
      { weight: 0.22, ability: "Armor Tail", items: ["Sitrus Berry"], moves: ["Trick Room", "Psychic", "Thunderbolt", "Protect"], nature: "Bold", evs: { hp: 29, def: 14, spd: 23 } },
      { weight: 0.12, ability: "Armor Tail", items: ["Colbur Berry"], moves: ["Trick Room", "Helping Hand", "Psychic", "Protect"], nature: "Calm", evs: { hp: 29, def: 14, spd: 23 } },
    ],
    Charizard: [
      { weight: 0.45, ability: "Blaze", items: ["Charizardite Y"], moves: ["Heat Wave", "Weather Ball", "Scorching Sands", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.28, ability: "Blaze", items: ["Charizardite Y"], moves: ["Heat Wave", "Weather Ball", "Solar Beam", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Blaze", items: ["Charizardite Y"], moves: ["Heat Wave", "Weather Ball", "Solar Beam", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.05, ability: "Blaze", items: ["Charizardite X"], moves: ["Flare Blitz", "Dragon Claw", "Dragon Dance", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    "Indeedee-F": [
      { weight: 0.22, ability: "Psychic Surge", items: ["Rocky Helmet"], moves: ["Follow Me", "Helping Hand", "Psychic", "Trick Room"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.22, ability: "Psychic Surge", items: ["Rocky Helmet"], moves: ["Follow Me", "Helping Hand", "Psychic", "Protect"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.12, ability: "Psychic Surge", items: ["Sitrus Berry"], moves: ["Follow Me", "Helping Hand", "Psychic", "Protect"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.14, ability: "Psychic Surge", items: ["Sitrus Berry"], moves: ["Follow Me", "Helping Hand", "Psychic", "Trick Room"], nature: "Sassy", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.20, ability: "Psychic Surge", items: ["Psychic Seed"], moves: ["Follow Me", "Helping Hand", "Psychic", "Trick Room"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.10, ability: "Psychic Surge", items: ["Colbur Berry"], moves: ["Follow Me", "Helping Hand", "Psychic", "Trick Room"], nature: "Relaxed", evs: { hp: 32, def: 14, spd: 20 } },
    ],
    Kingambit: [
      { weight: 0.26, ability: "Defiant", items: ["Life Orb"], moves: ["Kowtow Cleave", "Sucker Punch", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.10, ability: "Defiant", items: ["Life Orb"], moves: ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.22, ability: "Defiant", items: ["Assault Vest"], moves: ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Low Kick"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.20, ability: "Defiant", items: ["Chople Berry"], moves: ["Kowtow Cleave", "Sucker Punch", "Low Kick", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.13, ability: "Defiant", items: ["Black Glasses"], moves: ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.09, ability: "Defiant", items: ["Focus Sash"], moves: ["Kowtow Cleave", "Sucker Punch", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Staraptor: [
      { weight: 0.54, ability: "Intimidate", items: ["Staraptite"], moves: ["Close Combat", "Brave Bird", "Tailwind", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.46, ability: "Intimidate", items: ["Staraptite"], moves: ["Close Combat", "Brave Bird", "Roost", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Salamence: [
      { weight: 0.76, ability: "Intimidate", items: ["Salamencite"], moves: ["Hyper Voice", "Draco Meteor", "Tailwind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.10, ability: "Intimidate", items: ["Salamencite"], moves: ["Hyper Voice", "Draco Meteor", "Flamethrower", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Intimidate", items: ["Salamencite"], moves: ["Double-Edge", "Earthquake", "Tailwind", "Protect"], nature: "Adamant", evs: { hp: 1, atk: 19, spd: 14, spe: 32 }, mega: true },
    ],
    Gholdengo: [
      { weight: 0.38, ability: "Good as Gold", items: ["Life Orb"], moves: ["Make It Rain", "Shadow Ball", "Nasty Plot", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.09, ability: "Good as Gold", items: ["Life Orb"], moves: ["Make It Rain", "Shadow Ball", "Power Gem", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.38, ability: "Good as Gold", items: ["Choice Specs"], moves: ["Make It Rain", "Shadow Ball", "Power Gem", "Trick"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.07, ability: "Good as Gold", items: ["Metal Coat"], moves: ["Make It Rain", "Shadow Ball", "Nasty Plot", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.08, ability: "Good as Gold", items: ["Choice Scarf"], moves: ["Make It Rain", "Shadow Ball", "Thunderbolt", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Ninetales-Alola": [
      { weight: 0.40, ability: "Snow Warning", items: ["Light Clay"], moves: ["Blizzard", "Aurora Veil", "Encore", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Snow Warning", items: ["Light Clay"], moves: ["Blizzard", "Aurora Veil", "Encore", "Disable"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.22, ability: "Snow Warning", items: ["Light Clay"], moves: ["Blizzard", "Aurora Veil", "Freeze-Dry", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.15, ability: "Snow Warning", items: ["Focus Sash"], moves: ["Blizzard", "Aurora Veil", "Moonblast", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.09, ability: "Snow Warning", items: ["Never-Melt Ice"], moves: ["Blizzard", "Freeze-Dry", "Moonblast", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Archaludon: [
      { weight: 0.28, ability: "Stamina", items: ["Assault Vest"], moves: ["Electro Shot", "Dragon Pulse", "Flash Cannon", "Snarl"], nature: "Modest", evs: { hp: 32, spa: 5, spd: 29 } },
      { weight: 0.14, ability: "Stamina", items: ["Assault Vest"], moves: ["Electro Shot", "Draco Meteor", "Flash Cannon", "Snarl"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.10, ability: "Stamina", items: ["Assault Vest"], moves: ["Electro Shot", "Dragon Pulse", "Aura Sphere", "Snarl"], nature: "Modest", evs: { hp: 32, spa: 5, spd: 29 } },
      { weight: 0.20, ability: "Stamina", items: ["Leftovers"], moves: ["Electro Shot", "Dragon Pulse", "Snarl", "Protect"], nature: "Modest", evs: { hp: 32, spa: 5, spd: 29 } },
      { weight: 0.18, ability: "Stamina", items: ["Leftovers"], moves: ["Electro Shot", "Dragon Pulse", "Flash Cannon", "Protect"], nature: "Modest", evs: { hp: 32, spa: 5, spd: 29 } },
      { weight: 0.10, ability: "Stamina", items: ["Leftovers"], moves: ["Electro Shot", "Dragon Pulse", "Aura Sphere", "Protect"], nature: "Modest", evs: { hp: 32, spa: 5, spd: 29 } },
    ],
    Pelipper: [
      { weight: 0.26, ability: "Drizzle", items: ["Focus Sash"], moves: ["Hurricane", "Weather Ball", "Tailwind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.16, ability: "Drizzle", items: ["Focus Sash"], moves: ["Hurricane", "Weather Ball", "Tailwind", "Wide Guard"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.30, ability: "Drizzle", items: ["Sitrus Berry"], moves: ["Hurricane", "Weather Ball", "Tailwind", "Wide Guard"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.18, ability: "Drizzle", items: ["Damp Rock"], moves: ["Hurricane", "Weather Ball", "Tailwind", "Wide Guard"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.10, ability: "Drizzle", items: ["Damp Rock"], moves: ["Hurricane", "Weather Ball", "Helping Hand", "Wide Guard"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Golisopod: [
      { weight: 0.58, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Leech Life", "Iron Head", "Sucker Punch", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.22, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Leech Life", "Iron Head", "Drill Run", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.10, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Leech Life", "Sucker Punch", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.10, ability: "Emergency Exit", items: ["Golisopite"], moves: ["Leech Life", "Iron Head", "First Impression", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
    ],
    Metagross: [
      { weight: 0.42, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Stomping Tantrum", "Iron Head", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Stomping Tantrum", "Steel Roller", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.08, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Stomping Tantrum", "Steel Roller", "Bullet Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.19, ability: "Clear Body", items: ["Metagrossite"], moves: ["Psychic Fangs", "Stomping Tantrum", "Bullet Punch", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.09, ability: "Clear Body", items: ["Assault Vest"], moves: ["Psychic Fangs", "Stomping Tantrum", "Iron Head", "Bullet Punch"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Tyranitar: [
      { weight: 0.46, ability: "Sand Stream", items: ["Tyranitarite"], moves: ["Rock Slide", "Knock Off", "Dragon Dance", "Protect"], nature: "Adamant", evs: { hp: 18, atk: 16, spe: 32 }, mega: true },
      { weight: 0.28, ability: "Sand Stream", items: ["Tyranitarite"], moves: ["Rock Slide", "Knock Off", "Low Kick", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.11, ability: "Sand Stream", items: ["Tyranitarite"], moves: ["Rock Slide", "Knock Off", "High Horsepower", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.15, ability: "Sand Stream", items: ["Assault Vest"], moves: ["Rock Slide", "Knock Off", "Low Kick", "Ice Punch"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Dondozo: [
      { weight: 0.52, ability: "Unaware", items: ["Leftovers"], moves: ["Wave Crash", "Order Up", "Earthquake", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.22, ability: "Unaware", items: ["Leftovers"], moves: ["Wave Crash", "Order Up", "Body Press", "Protect"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.15, ability: "Oblivious", items: ["Leftovers"], moves: ["Wave Crash", "Order Up", "Earthquake", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.11, ability: "Unaware", items: ["Assault Vest"], moves: ["Wave Crash", "Order Up", "Earthquake", "Body Press"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Sylveon: [
      { weight: 0.28, ability: "Pixilate", items: ["Fairy Feather"], moves: ["Hyper Voice", "Hyper Beam", "Quick Attack", "Detect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.14, ability: "Pixilate", items: ["Fairy Feather"], moves: ["Hyper Voice", "Hyper Beam", "Yawn", "Detect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.14, ability: "Pixilate", items: ["Fairy Feather"], moves: ["Hyper Voice", "Moonblast", "Quick Attack", "Detect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.14, ability: "Pixilate", items: ["Fairy Feather"], moves: ["Hyper Voice", "Moonblast", "Calm Mind", "Detect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.21, ability: "Pixilate", items: ["Choice Specs"], moves: ["Hyper Voice", "Hyper Beam", "Moonblast", "Mystical Fire"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.09, ability: "Pixilate", items: ["Life Orb"], moves: ["Hyper Voice", "Hyper Beam", "Quick Attack", "Protect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Sinistcha: [
      { weight: 0.20, ability: "Hospitality", items: ["Sitrus Berry"], moves: ["Matcha Gotcha", "Rage Powder", "Trick Room", "Protect"], nature: "Bold", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.14, ability: "Hospitality", items: ["Sitrus Berry"], moves: ["Matcha Gotcha", "Rage Powder", "Trick Room", "Life Dew"], nature: "Bold", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.26, ability: "Hospitality", items: ["Rocky Helmet"], moves: ["Matcha Gotcha", "Rage Powder", "Strength Sap", "Protect"], nature: "Bold", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.11, ability: "Hospitality", items: ["Occa Berry"], moves: ["Matcha Gotcha", "Rage Powder", "Trick Room", "Life Dew"], nature: "Relaxed", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.09, ability: "Hospitality", items: ["Kasib Berry"], moves: ["Matcha Gotcha", "Rage Powder", "Strength Sap", "Protect"], nature: "Calm", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.11, ability: "Hospitality", items: ["Leftovers"], moves: ["Matcha Gotcha", "Rage Powder", "Life Dew", "Protect"], nature: "Calm", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.09, ability: "Hospitality", items: ["Colbur Berry"], moves: ["Matcha Gotcha", "Rage Powder", "Trick Room", "Protect"], nature: "Relaxed", evs: { hp: 32, def: 14, spd: 20 } },
    ],
    "Floette-Eternal": [
      { weight: 0.41, ability: "Flower Veil", items: ["Floettite"], moves: ["Dazzling Gleam", "Moonblast", "Calm Mind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.37, ability: "Flower Veil", items: ["Floettite"], moves: ["Dazzling Gleam", "Draining Kiss", "Calm Mind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Flower Veil", items: ["Floettite"], moves: ["Dazzling Gleam", "Moonblast", "Light of Ruin", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Latias: [
      { weight: 0.36, ability: "Levitate", items: ["Latiasite"], moves: ["Mist Ball", "Draco Meteor", "Tailwind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.34, ability: "Levitate", items: ["Latiasite"], moves: ["Mist Ball", "Dragon Pulse", "Calm Mind", "Recover"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 }, mega: true },
      { weight: 0.17, ability: "Levitate", items: ["Haban Berry"], moves: ["Mist Ball", "Dragon Pulse", "Tailwind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.13, ability: "Levitate", items: ["Sitrus Berry"], moves: ["Mist Ball", "Tailwind", "Recover", "Protect"], nature: "Timid", evs: { hp: 32, def: 2, spe: 32 } },
    ],
    Armarouge: [
      { weight: 0.28, ability: "Weak Armor", items: ["Weakness Policy"], moves: ["Expanding Force", "Armor Cannon", "Stored Power", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Weak Armor", items: ["Weakness Policy"], moves: ["Expanding Force", "Heat Wave", "Stored Power", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Weak Armor", items: ["Weakness Policy"], moves: ["Expanding Force", "Armor Cannon", "Wide Guard", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Flash Fire", items: ["Life Orb"], moves: ["Expanding Force", "Heat Wave", "Aura Sphere", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Flash Fire", items: ["Focus Sash"], moves: ["Expanding Force", "Armor Cannon", "Wide Guard", "Trick Room"], nature: "Quiet", evs: { hp: 2, def: 16, spa: 32, spd: 16 } },
    ],
    Tatsugiri: [
      { weight: 0.40, ability: "Commander", items: ["Tatsugirinite"], moves: ["Muddy Water", "Draco Meteor", "Icy Wind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Commander", items: ["Tatsugirinite"], moves: ["Muddy Water", "Draco Meteor", "Dragon Pulse", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Storm Drain", items: ["Tatsugirinite"], moves: ["Muddy Water", "Dragon Pulse", "Nasty Plot", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.13, ability: "Commander", items: ["Focus Sash"], moves: ["Muddy Water", "Draco Meteor", "Icy Wind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.09, ability: "Commander", items: ["Choice Scarf"], moves: ["Muddy Water", "Draco Meteor", "Icy Wind", "Dragon Pulse"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Milotic: [
      { weight: 0.32, ability: "Competitive", items: ["Sitrus Berry"], moves: ["Scald", "Ice Beam", "Icy Wind", "Protect"], nature: "Calm", evs: { hp: 32, def: 17, spa: 8, spd: 5, spe: 4 } },
      { weight: 0.22, ability: "Competitive", items: ["Leftovers"], moves: ["Scald", "Ice Beam", "Haze", "Protect"], nature: "Calm", evs: { hp: 32, def: 17, spa: 8, spd: 5, spe: 4 } },
      { weight: 0.22, ability: "Competitive", items: ["Leftovers"], moves: ["Muddy Water", "Coil", "Hypnosis", "Protect"], nature: "Calm", evs: { hp: 32, def: 17, spa: 8, spd: 5, spe: 4 } },
      { weight: 0.14, ability: "Competitive", items: ["Leftovers"], moves: ["Scald", "Icy Wind", "Recover", "Protect"], nature: "Calm", evs: { hp: 32, def: 17, spa: 8, spd: 5, spe: 4 } },
      { weight: 0.10, ability: "Competitive", items: ["Rindo Berry"], moves: ["Scald", "Ice Beam", "Icy Wind", "Protect"], nature: "Bold", evs: { hp: 32, def: 17, spa: 8, spd: 5, spe: 4 } },
    ],
    Latios: [
      { weight: 0.28, ability: "Levitate", items: ["Life Orb"], moves: ["Luster Purge", "Draco Meteor", "Tailwind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Levitate", items: ["Latiosite"], moves: ["Luster Purge", "Draco Meteor", "Tailwind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Levitate", items: ["Latiosite"], moves: ["Luster Purge", "Draco Meteor", "Aura Sphere", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Levitate", items: ["Choice Scarf"], moves: ["Luster Purge", "Draco Meteor", "Aura Sphere", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.12, ability: "Levitate", items: ["Choice Scarf"], moves: ["Luster Purge", "Draco Meteor", "Icy Wind", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.07, ability: "Levitate", items: ["Choice Specs"], moves: ["Luster Purge", "Draco Meteor", "Aura Sphere", "Dragon Pulse"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.07, ability: "Levitate", items: ["Focus Sash"], moves: ["Luster Purge", "Dragon Pulse", "Tailwind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Excadrill: [
      { weight: 0.82, ability: "Sand Rush", items: ["Focus Sash"], moves: ["Iron Head", "High Horsepower", "Rock Slide", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.09, ability: "Sand Rush", items: ["Focus Sash"], moves: ["Iron Head", "High Horsepower", "Earthquake", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.05, ability: "Sand Rush", items: ["Life Orb"], moves: ["Iron Head", "High Horsepower", "Rock Slide", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.04, ability: "Mold Breaker", items: ["Excadrite"], moves: ["Iron Head", "Earthquake", "Rock Slide", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Gardevoir: [
      { weight: 0.24, ability: "Trace", items: ["Gardevoirite"], moves: ["Hyper Voice", "Expanding Force", "Calm Mind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.21, ability: "Trace", items: ["Gardevoirite"], moves: ["Hyper Voice", "Expanding Force", "Mystical Fire", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.26, ability: "Trace", items: ["Gardevoirite"], moves: ["Hyper Voice", "Expanding Force", "Thunderbolt", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Trace", items: ["Gardevoirite"], moves: ["Hyper Voice", "Expanding Force", "Aura Sphere", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.15, ability: "Trace", items: ["Gardevoirite"], moves: ["Hyper Voice", "Expanding Force", "Trick Room", "Protect"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 }, mega: true },
    ],
    Gengar: [
      { weight: 0.58, ability: "Cursed Body", items: ["Gengarite"], moves: ["Shadow Ball", "Sludge Bomb", "Perish Song", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Cursed Body", items: ["Gengarite"], moves: ["Shadow Ball", "Sludge Bomb", "Icy Wind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.20, ability: "Cursed Body", items: ["Gengarite"], moves: ["Shadow Ball", "Sludge Bomb", "Disable", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Grimmsnarl: [
      { weight: 0.85, ability: "Prankster", items: ["Light Clay"], moves: ["Light Screen", "Reflect", "Parting Shot", "Spirit Break"], nature: "Careful", evs: { hp: 32, def: 19, spd: 15 } },
      { weight: 0.15, ability: "Prankster", items: ["Light Clay"], moves: ["Light Screen", "Reflect", "Fake Out", "Spirit Break"], nature: "Careful", evs: { hp: 32, def: 19, spd: 15 } },
    ],
    Glimmora: [
      { weight: 0.48, ability: "Toxic Debris", items: ["Glimmoranite"], moves: ["Power Gem", "Earth Power", "Sludge Bomb", "Spiky Shield"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.19, ability: "Toxic Debris", items: ["Focus Sash"], moves: ["Power Gem", "Earth Power", "Sludge Bomb", "Spiky Shield"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.13, ability: "Toxic Debris", items: ["Focus Sash"], moves: ["Power Gem", "Earth Power", "Mortal Spin", "Spiky Shield"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.20, ability: "Toxic Debris", items: ["Assault Vest"], moves: ["Power Gem", "Earth Power", "Sludge Bomb", "Mortal Spin"], nature: "Modest", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Camerupt: [
      { weight: 0.84, ability: "Solid Rock", items: ["Cameruptite"], moves: ["Earth Power", "Heat Wave", "Ancient Power", "Protect"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 }, mega: true },
      { weight: 0.16, ability: "Solid Rock", items: ["Cameruptite"], moves: ["Earth Power", "Heat Wave", "Eruption", "Protect"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 }, mega: true },
    ],
    Talonflame: [
      { weight: 0.18, ability: "Gale Wings", items: ["Sharp Beak"], moves: ["Tailwind", "Flare Blitz", "Brave Bird", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Gale Wings", items: ["Sharp Beak"], moves: ["Tailwind", "Flare Blitz", "Dual Wingbeat", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Gale Wings", items: ["Focus Sash"], moves: ["Tailwind", "Flare Blitz", "Dual Wingbeat", "Quick Guard"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.14, ability: "Gale Wings", items: ["Focus Sash"], moves: ["Tailwind", "Taunt", "Brave Bird", "Quick Guard"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Gale Wings", items: ["Expert Belt"], moves: ["Tailwind", "Flare Blitz", "Dual Wingbeat", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.14, ability: "Gale Wings", items: ["Life Orb"], moves: ["Tailwind", "Flare Blitz", "Brave Bird", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Terrakion: [
      { weight: 0.34, ability: "Justified", items: ["Life Orb"], moves: ["Rock Slide", "Sacred Sword", "High Horsepower", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Justified", items: ["Life Orb"], moves: ["Rock Slide", "Sacred Sword", "Iron Head", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Justified", items: ["Focus Sash"], moves: ["Rock Slide", "Close Combat", "High Horsepower", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Justified", items: ["Choice Band"], moves: ["Rock Slide", "Close Combat", "High Horsepower", "Poison Jab"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.12, ability: "Justified", items: ["Choice Scarf"], moves: ["Rock Slide", "Sacred Sword", "Close Combat", "High Horsepower"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Regice: [
      { weight: 0.26, ability: "Ice Body", items: ["Weakness Policy"], moves: ["Blizzard", "Thunderbolt", "Ice Beam", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.15, ability: "Ice Body", items: ["Weakness Policy"], moves: ["Blizzard", "Thunderbolt", "Focus Blast", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.18, ability: "Clear Body", items: ["Assault Vest"], moves: ["Ice Beam", "Thunderbolt", "Icy Wind", "Mirror Coat"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.13, ability: "Ice Body", items: ["Assault Vest"], moves: ["Blizzard", "Thunderbolt", "Ice Beam", "Flash Cannon"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.18, ability: "Ice Body", items: ["Choice Specs"], moves: ["Blizzard", "Thunderbolt", "Ice Beam", "Focus Blast"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
      { weight: 0.10, ability: "Ice Body", items: ["Leftovers"], moves: ["Blizzard", "Thunderbolt", "Icy Wind", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } },
    ],
    Venusaur: [
      { weight: 0.28, ability: "Chlorophyll", items: ["Venusaurite"], moves: ["Sludge Bomb", "Giga Drain", "Earth Power", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Chlorophyll", items: ["Venusaurite"], moves: ["Sludge Bomb", "Giga Drain", "Sleep Powder", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Chlorophyll", items: ["Focus Sash"], moves: ["Sludge Bomb", "Leaf Storm", "Sleep Powder", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Chlorophyll", items: ["Focus Sash"], moves: ["Sludge Bomb", "Earth Power", "Sleep Powder", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.20, ability: "Chlorophyll", items: ["Life Orb"], moves: ["Sludge Bomb", "Leaf Storm", "Earth Power", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Sableye: [
      { weight: 0.22, ability: "Prankster", items: ["Light Clay"], moves: ["Light Screen", "Reflect", "Rain Dance", "Will-O-Wisp"], nature: "Careful", evs: { hp: 32, def: 9, spd: 25 } },
      { weight: 0.18, ability: "Prankster", items: ["Light Clay"], moves: ["Light Screen", "Reflect", "Encore", "Foul Play"], nature: "Careful", evs: { hp: 32, def: 9, spd: 25 } },
      { weight: 0.14, ability: "Prankster", items: ["Roseli Berry"], moves: ["Encore", "Fake Out", "Will-O-Wisp", "Foul Play"], nature: "Careful", evs: { hp: 32, def: 9, spd: 25 } },
      { weight: 0.10, ability: "Prankster", items: ["Roseli Berry"], moves: ["Encore", "Disable", "Rain Dance", "Quash"], nature: "Careful", evs: { hp: 32, def: 9, spd: 25 } },
      { weight: 0.20, ability: "Prankster", items: ["Sitrus Berry"], moves: ["Encore", "Fake Out", "Disable", "Protect"], nature: "Careful", evs: { hp: 32, def: 9, spd: 25 } },
      { weight: 0.16, ability: "Prankster", items: ["Focus Sash"], moves: ["Encore", "Fake Out", "Disable", "Detect"], nature: "Careful", evs: { hp: 2, def: 32, spd: 32 } },
    ],
    Dragapult: [
      { weight: 0.28, ability: "Clear Body", items: ["Choice Specs"], moves: ["Shadow Ball", "Draco Meteor", "Dragon Pulse", "U-turn"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.26, ability: "Clear Body", items: ["Choice Band"], moves: ["Dragon Darts", "Phantom Force", "Psychic Fangs", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Clear Body", items: ["Life Orb"], moves: ["Shadow Ball", "Draco Meteor", "Will-O-Wisp", "Light Screen"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Clear Body", items: ["Life Orb"], moves: ["Shadow Ball", "Draco Meteor", "Will-O-Wisp", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.16, ability: "Clear Body", items: ["Focus Sash"], moves: ["Dragon Darts", "Phantom Force", "U-turn", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Annihilape: [
      { weight: 0.34, ability: "Defiant", items: ["Sitrus Berry"], moves: ["Rage Fist", "Drain Punch", "Bulk Up", "Protect"], nature: "Adamant", evs: { hp: 29, atk: 5, spd: 30, spe: 2 } },
      { weight: 0.24, ability: "Defiant", items: ["Leftovers"], moves: ["Rage Fist", "Drain Punch", "Bulk Up", "Protect"], nature: "Careful", evs: { hp: 29, atk: 1, spd: 30, spe: 6 } },
      { weight: 0.18, ability: "Defiant", items: ["Assault Vest"], moves: ["Rage Fist", "Drain Punch", "Rock Slide", "Ice Punch"], nature: "Adamant", evs: { hp: 29, atk: 5, spd: 30, spe: 2 } },
      { weight: 0.15, ability: "Defiant", items: ["Choice Scarf"], moves: ["Rage Fist", "Close Combat", "Rock Slide", "Ice Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.09, ability: "Defiant", items: ["Life Orb"], moves: ["Phantom Force", "Close Combat", "Gunk Shot", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Dragonite: [
      { weight: 0.38, ability: "Multiscale", items: ["Dragoninite"], moves: ["Dragon Pulse", "Heat Wave", "Tailwind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Multiscale", items: ["Dragoninite"], moves: ["Dragon Pulse", "Heat Wave", "Hurricane", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.26, ability: "Inner Focus", items: ["Choice Band"], moves: ["Extreme Speed", "Dragon Claw", "Ice Spinner", "Stomping Tantrum"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Inner Focus", items: ["Life Orb"], moves: ["Extreme Speed", "Dragon Claw", "Stomping Tantrum", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Swampert: [
      { weight: 0.60, ability: "Torrent", items: ["Swampertite"], moves: ["Wave Crash", "Ice Punch", "High Horsepower", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.40, ability: "Torrent", items: ["Swampertite"], moves: ["Wave Crash", "Ice Punch", "Earthquake", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Volcarona: [
      { weight: 0.24, ability: "Flame Body", items: ["Leftovers"], moves: ["Heat Wave", "Struggle Bug", "Quiver Dance", "Protect"], nature: "Modest", evs: { hp: 32, def: 27, spa: 5, spd: 2 } },
      { weight: 0.12, ability: "Flame Body", items: ["Leftovers"], moves: ["Fiery Dance", "Struggle Bug", "Quiver Dance", "Protect"], nature: "Modest", evs: { hp: 32, def: 27, spa: 5, spd: 2 } },
      { weight: 0.20, ability: "Flame Body", items: ["Sitrus Berry"], moves: ["Overheat", "Struggle Bug", "Rage Powder", "Protect"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.18, ability: "Flame Body", items: ["Grassy Seed"], moves: ["Heat Wave", "Giga Drain", "Quiver Dance", "Protect"], nature: "Modest", evs: { hp: 32, def: 27, spa: 5, spd: 2 } },
      { weight: 0.17, ability: "Flame Body", items: ["Rocky Helmet"], moves: ["Heat Wave", "Struggle Bug", "Rage Powder", "Tailwind"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.09, ability: "Flame Body", items: ["Focus Sash"], moves: ["Overheat", "Struggle Bug", "Rage Powder", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Zangoose: [
      { weight: 0.38, ability: "Toxic Boost", items: ["Toxic Orb"], moves: ["Facade", "Fake Out", "Close Combat", "Knock Off"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.32, ability: "Toxic Boost", items: ["Toxic Orb"], moves: ["Facade", "Fake Out", "Close Combat", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.30, ability: "Toxic Boost", items: ["Toxic Orb"], moves: ["Facade", "Fake Out", "Knock Off", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Indeedee: [
      { weight: 0.34, ability: "Psychic Surge", items: ["Choice Scarf"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.16, ability: "Psychic Surge", items: ["Focus Sash"], moves: ["Expanding Force", "Mystical Fire", "Trick Room", "Protect"], nature: "Quiet", evs: { hp: 2, def: 16, spa: 32, spd: 16 } },
      { weight: 0.14, ability: "Psychic Surge", items: ["Focus Sash"], moves: ["Expanding Force", "Mystical Fire", "Helping Hand", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.15, ability: "Psychic Surge", items: ["Choice Specs"], moves: ["Expanding Force", "Mystical Fire", "Dazzling Gleam", "Hyper Voice"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.21, ability: "Psychic Surge", items: ["Psychic Seed"], moves: ["Expanding Force", "Helping Hand", "Trick Room", "Protect"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Torkoal: [
      { weight: 0.36, ability: "Drought", items: ["Charcoal"], moves: ["Eruption", "Weather Ball", "Earth Power", "Protect"], nature: "Quiet", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.22, ability: "Drought", items: ["Charcoal"], moves: ["Eruption", "Heat Wave", "Earth Power", "Protect"], nature: "Quiet", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.16, ability: "Drought", items: ["Charcoal"], moves: ["Eruption", "Heat Wave", "Solar Beam", "Protect"], nature: "Quiet", evs: { hp: 32, spa: 32, spd: 2 } },
      { weight: 0.26, ability: "Drought", items: ["Choice Specs"], moves: ["Eruption", "Weather Ball", "Earth Power", "Solar Beam"], nature: "Quiet", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    Delphox: [
      { weight: 0.52, ability: "Blaze", items: ["Delphoxite"], moves: ["Heat Wave", "Psychic", "Nasty Plot", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Blaze", items: ["Delphoxite"], moves: ["Heat Wave", "Psyshock", "Nasty Plot", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.15, ability: "Blaze", items: ["Delphoxite"], moves: ["Heat Wave", "Psychic", "Encore", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.15, ability: "Blaze", items: ["Delphoxite"], moves: ["Heat Wave", "Psychic", "Scorching Sands", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Flamigo: [
      { weight: 0.30, ability: "Scrappy", items: ["Focus Sash"], moves: ["Close Combat", "Dual Wingbeat", "Wide Guard", "Detect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Scrappy", items: ["Focus Sash"], moves: ["Close Combat", "Dual Wingbeat", "Tailwind", "Detect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Costar", items: ["Sitrus Berry"], moves: ["Close Combat", "Brave Bird", "Wide Guard", "Detect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Scrappy", items: ["Choice Scarf"], moves: ["Close Combat", "Brave Bird", "Throat Chop", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.14, ability: "Costar", items: ["Life Orb"], moves: ["Close Combat", "Brave Bird", "Throat Chop", "Detect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Basculegion-F": [
      { weight: 0.30, ability: "Adaptability", items: ["Life Orb"], moves: ["Shadow Ball", "Muddy Water", "Ice Beam", "Protect"], nature: "Modest", evs: { def: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Adaptability", items: ["Life Orb"], moves: ["Shadow Ball", "Muddy Water", "Hydro Pump", "Protect"], nature: "Modest", evs: { def: 2, spa: 32, spe: 32 } },
      { weight: 0.28, ability: "Swift Swim", items: ["Focus Sash"], moves: ["Shadow Ball", "Muddy Water", "Ice Beam", "Protect"], nature: "Timid", evs: { def: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Adaptability", items: ["Choice Specs"], moves: ["Shadow Ball", "Muddy Water", "Ice Beam", "Hydro Pump"], nature: "Modest", evs: { def: 2, spa: 32, spe: 32 } },
      { weight: 0.14, ability: "Adaptability", items: ["Choice Scarf"], moves: ["Shadow Ball", "Muddy Water", "Ice Beam", "Flip Turn"], nature: "Modest", evs: { def: 2, spa: 32, spe: 32 } },
    ],
    Politoed: [
      { weight: 0.28, ability: "Drizzle", items: ["Sitrus Berry"], moves: ["Weather Ball", "Perish Song", "Encore", "Protect"], nature: "Calm", evs: { hp: 32, def: 14, spd: 20 } },
      { weight: 0.20, ability: "Drizzle", items: ["Sitrus Berry"], moves: ["Weather Ball", "Ice Beam", "Haze", "Protect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.20, ability: "Drizzle", items: ["Mystic Water"], moves: ["Weather Ball", "Ice Beam", "Muddy Water", "Protect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.14, ability: "Drizzle", items: ["Leftovers"], moves: ["Muddy Water", "Icy Wind", "Hypnosis", "Protect"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
      { weight: 0.18, ability: "Drizzle", items: ["Choice Scarf"], moves: ["Weather Ball", "Ice Beam", "Muddy Water", "Icy Wind"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Tatsugiri-Droopy": [
      { weight: 0.38, ability: "Commander", items: ["Tatsugirinite"], moves: ["Muddy Water", "Draco Meteor", "Icy Wind", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Commander", items: ["Tatsugirinite"], moves: ["Muddy Water", "Draco Meteor", "Dragon Pulse", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Commander", items: ["Tatsugirinite"], moves: ["Muddy Water", "Draco Meteor", "Nasty Plot", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.13, ability: "Commander", items: ["Choice Scarf"], moves: ["Muddy Water", "Draco Meteor", "Icy Wind", "Dragon Pulse"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.11, ability: "Commander", items: ["Focus Sash"], moves: ["Muddy Water", "Draco Meteor", "Icy Wind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Registeel: [
      { weight: 0.60, ability: "Clear Body", items: ["Leftovers"], moves: ["Body Press", "Iron Defense", "Heavy Slam", "Protect"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.14, ability: "Clear Body", items: ["Leftovers"], moves: ["Body Press", "Iron Defense", "Iron Head", "Protect"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.26, ability: "Clear Body", items: ["Leftovers"], moves: ["Body Press", "Iron Defense", "Amnesia", "Protect"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Meowscarada: [
      { weight: 0.24, ability: "Protean", items: ["Choice Band"], moves: ["Flower Trick", "Knock Off", "Play Rough", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Protean", items: ["Choice Band"], moves: ["Flower Trick", "Knock Off", "Triple Axel", "Low Kick"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.20, ability: "Protean", items: ["Choice Scarf"], moves: ["Flower Trick", "Knock Off", "Triple Axel", "U-turn"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.21, ability: "Protean", items: ["Focus Sash"], moves: ["Flower Trick", "Knock Off", "Triple Axel", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.15, ability: "Protean", items: ["Life Orb"], moves: ["Flower Trick", "Knock Off", "Triple Axel", "Sucker Punch"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Tsareena: [
      { weight: 0.22, ability: "Queenly Majesty", items: ["Wide Lens"], moves: ["Triple Axel", "Power Whip", "High Jump Kick", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Queenly Majesty", items: ["Wide Lens"], moves: ["Triple Axel", "Power Whip", "Taunt", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Queenly Majesty", items: ["Choice Scarf"], moves: ["Triple Axel", "Power Whip", "Zen Headbutt", "Low Sweep"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Queenly Majesty", items: ["Choice Scarf"], moves: ["Triple Axel", "Trop Kick", "High Jump Kick", "U-turn"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Queenly Majesty", items: ["Assault Vest"], moves: ["Triple Axel", "Power Whip", "Trop Kick", "Low Kick"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.14, ability: "Queenly Majesty", items: ["Focus Sash"], moves: ["Triple Axel", "Trop Kick", "Low Kick", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Regigigas: [
      { weight: 0.30, ability: "Slow Start", items: ["Leftovers"], moves: ["Crush Grip", "Drain Punch", "Knock Off", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.21, ability: "Slow Start", items: ["Assault Vest"], moves: ["Crush Grip", "Drain Punch", "Knock Off", "High Horsepower"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.18, ability: "Slow Start", items: ["Life Orb"], moves: ["Crush Grip", "Drain Punch", "High Horsepower", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.17, ability: "Slow Start", items: ["Sitrus Berry"], moves: ["Crush Grip", "Knock Off", "Wide Guard", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
      { weight: 0.14, ability: "Slow Start", items: ["Chople Berry"], moves: ["Body Slam", "Drain Punch", "High Horsepower", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Aerodactyl: [
      { weight: 0.25, ability: "Unnerve", items: ["Focus Sash"], moves: ["Rock Slide", "Dual Wingbeat", "Tailwind", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.23, ability: "Unnerve", items: ["Focus Sash"], moves: ["Rock Slide", "Dual Wingbeat", "Tailwind", "Wide Guard"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Unnerve", items: ["Focus Sash"], moves: ["Rock Slide", "Tailwind", "Wide Guard", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Unnerve", items: ["Aerodactylite"], moves: ["Rock Slide", "Dual Wingbeat", "Tailwind", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.16, ability: "Unnerve", items: ["Aerodactylite"], moves: ["Rock Slide", "Dual Wingbeat", "Tailwind", "Wide Guard"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Meganium: [
      { weight: 0.66, ability: "Overgrow", items: ["Meganiumite"], moves: ["Solar Beam", "Weather Ball", "Dazzling Gleam", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 }, mega: true },
      { weight: 0.34, ability: "Leaf Guard", items: ["Meganiumite"], moves: ["Solar Beam", "Weather Ball", "Earth Power", "Protect"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 }, mega: true },
    ],
    Blaziken: [
      { weight: 0.54, ability: "Speed Boost", items: ["Blazikenite"], moves: ["Close Combat", "Flare Blitz", "Rock Slide", "Detect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.21, ability: "Speed Boost", items: ["Blazikenite"], moves: ["Close Combat", "Flare Blitz", "Rock Slide", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.15, ability: "Speed Boost", items: ["Focus Sash"], moves: ["Close Combat", "Flare Blitz", "Rock Slide", "Detect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Speed Boost", items: ["Life Orb"], moves: ["Close Combat", "Flare Blitz", "Thunder Punch", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Greninja-Bond": [
      { weight: 0.22, ability: "Battle Bond", items: ["Greninjite"], moves: ["Dark Pulse", "Ice Beam", "Water Shuriken", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.19, ability: "Battle Bond", items: ["Greninjite"], moves: ["Dark Pulse", "Ice Beam", "Hydro Pump", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Battle Bond", items: ["Focus Sash"], moves: ["Dark Pulse", "Icy Wind", "Water Shuriken", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.20, ability: "Battle Bond", items: ["Focus Sash"], moves: ["Dark Pulse", "Ice Beam", "Water Shuriken", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.17, ability: "Battle Bond", items: ["Life Orb"], moves: ["Dark Pulse", "Ice Beam", "Hydro Pump", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Maushold: [
      { weight: 0.30, ability: "Technician", items: ["Wide Lens"], moves: ["Population Bomb", "Follow Me", "Taunt", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Technician", items: ["Wide Lens"], moves: ["Population Bomb", "Follow Me", "Super Fang", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.28, ability: "Friend Guard", items: ["Chople Berry"], moves: ["Follow Me", "Helping Hand", "Encore", "Protect"], nature: "Jolly", evs: { hp: 32, def: 2, spe: 32 } },
      { weight: 0.24, ability: "Friend Guard", items: ["Focus Sash"], moves: ["Super Fang", "Beat Up", "Follow Me", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Regirock: [
      { weight: 0.72, ability: "Clear Body", items: ["Grassy Seed"], moves: ["Body Press", "Rock Slide", "Iron Defense", "Protect"], nature: "Impish", evs: { hp: 25, def: 30, spd: 10, spe: 1 } },
      { weight: 0.17, ability: "Clear Body", items: ["Leftovers"], moves: ["Body Press", "Rock Slide", "Iron Defense", "Protect"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } },
      { weight: 0.11, ability: "Clear Body", items: ["Assault Vest"], moves: ["Body Press", "Rock Slide", "Ice Punch", "Heavy Slam"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Mawile: [
      { weight: 0.50, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Iron Head", "Sucker Punch", "Protect"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.32, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Rock Slide", "Sucker Punch", "Protect"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.18, ability: "Intimidate", items: ["Mawilite"], moves: ["Play Rough", "Swords Dance", "Sucker Punch", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
    ],
    Scizor: [
      { weight: 0.20, ability: "Technician", items: ["Scizorite"], moves: ["Bullet Punch", "Bug Bite", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.16, ability: "Technician", items: ["Scizorite"], moves: ["Bullet Punch", "Bug Bite", "Close Combat", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 }, mega: true },
      { weight: 0.24, ability: "Technician", items: ["Choice Band"], moves: ["Bullet Punch", "Bug Bite", "Close Combat", "U-turn"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.26, ability: "Technician", items: ["Life Orb"], moves: ["Bullet Punch", "Bug Bite", "Dual Wingbeat", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.14, ability: "Technician", items: ["Life Orb"], moves: ["Bullet Punch", "Close Combat", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Lucario: [
      { weight: 0.24, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Flash Cannon", "Calm Mind", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.32, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Flash Cannon", "Dark Pulse", "Detect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Inner Focus", items: ["Lucarionite Z"], moves: ["Aura Sphere", "Flash Cannon", "Nasty Plot", "Detect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.20, ability: "Inner Focus", items: ["Lucarionite"], moves: ["Close Combat", "Meteor Mash", "Bullet Punch", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
    ],
    Baxcalibur: [
      { weight: 0.42, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Glaive Rush", "Ice Shard", "High Horsepower", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.18, ability: "Thermal Exchange", items: ["Baxcalibrite"], moves: ["Glaive Rush", "Ice Shard", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.17, ability: "Thermal Exchange", items: ["Assault Vest"], moves: ["Glaive Rush", "Ice Shard", "High Horsepower", "Icicle Crash"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
      { weight: 0.14, ability: "Thermal Exchange", items: ["Life Orb"], moves: ["Glaive Rush", "Ice Shard", "Icicle Crash", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.09, ability: "Thermal Exchange", items: ["Choice Band"], moves: ["Glaive Rush", "Ice Shard", "High Horsepower", "Icicle Crash"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Scrafty: [
      { weight: 0.42, ability: "Intimidate", items: ["Assault Vest"], moves: ["Fake Out", "Knock Off", "Close Combat", "Poison Jab"], nature: "Adamant", evs: { hp: 3, atk: 32, spe: 31 } },
      { weight: 0.14, ability: "Intimidate", items: ["Assault Vest"], moves: ["Fake Out", "Knock Off", "Drain Punch", "Poison Jab"], nature: "Adamant", evs: { hp: 3, atk: 32, spe: 31 } },
      { weight: 0.18, ability: "Intimidate", items: ["Scraftinite"], moves: ["Fake Out", "Knock Off", "Close Combat", "Detect"], nature: "Adamant", evs: { hp: 3, atk: 32, spe: 31 }, mega: true },
      { weight: 0.14, ability: "Intimidate", items: ["Scraftinite"], moves: ["Fake Out", "Knock Off", "Drain Punch", "Protect"], nature: "Adamant", evs: { hp: 3, atk: 32, spe: 31 }, mega: true },
      { weight: 0.12, ability: "Intimidate", items: ["Chople Berry"], moves: ["Fake Out", "Knock Off", "Close Combat", "Detect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Gliscor: [
      { weight: 0.46, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["High Horsepower", "Dual Wingbeat", "Tailwind", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Dual Wingbeat", "Tailwind", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.10, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Breaking Swipe", "Toxic", "Protect"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
      { weight: 0.15, ability: "Hyper Cutter", items: ["Grassy Seed"], moves: ["High Horsepower", "Acrobatics", "Tailwind", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.13, ability: "Hyper Cutter", items: ["Life Orb"], moves: ["High Horsepower", "Dual Wingbeat", "Swords Dance", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Blastoise: [
      { weight: 0.26, ability: "Rain Dish", items: ["Blastoisinite"], moves: ["Water Spout", "Dark Pulse", "Shell Smash", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Rain Dish", items: ["Blastoisinite"], moves: ["Water Spout", "Terrain Pulse", "Shell Smash", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Rain Dish", items: ["Blastoisinite"], moves: ["Water Spout", "Dark Pulse", "Shell Smash", "Fake Out"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.24, ability: "Rain Dish", items: ["Blastoisinite"], moves: ["Water Spout", "Dark Pulse", "Aura Sphere", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Rain Dish", items: ["Blastoisinite"], moves: ["Water Spout", "Dark Pulse", "Aura Sphere", "Fake Out"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    "Arcanine-Hisui": [
      { weight: 0.64, ability: "Rock Head", items: ["Focus Sash"], moves: ["Flare Blitz", "Head Smash", "Extreme Speed", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.13, ability: "Rock Head", items: ["Focus Sash"], moves: ["Flare Blitz", "Rock Slide", "Extreme Speed", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.15, ability: "Intimidate", items: ["Choice Band"], moves: ["Flare Blitz", "Head Smash", "Extreme Speed", "Rock Slide"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.08, ability: "Rock Head", items: ["Life Orb"], moves: ["Flare Blitz", "Head Smash", "Extreme Speed", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Gallade: [
      { weight: 0.14, ability: "Sharpness", items: ["Galladite"], moves: ["Sacred Sword", "Psycho Cut", "Leaf Blade", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.14, ability: "Sharpness", items: ["Galladite"], moves: ["Sacred Sword", "Psycho Cut", "Wide Guard", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 }, mega: true },
      { weight: 0.22, ability: "Sharpness", items: ["Focus Sash"], moves: ["Sacred Sword", "Psycho Cut", "Leaf Blade", "Wide Guard"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Sharpness", items: ["Life Orb"], moves: ["Sacred Sword", "Psycho Cut", "Leaf Blade", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.16, ability: "Sharpness", items: ["Life Orb"], moves: ["Sacred Sword", "Psycho Cut", "Night Slash", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
      { weight: 0.18, ability: "Sharpness", items: ["Iron Ball"], moves: ["Sacred Sword", "Psycho Cut", "Wide Guard", "Trick Room"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Mimikyu: [
      { weight: 0.34, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Sneak", "Swords Dance", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.22, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Claw", "Shadow Sneak", "Trick Room"], nature: "Brave", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.12, ability: "Disguise", items: ["Life Orb"], moves: ["Play Rough", "Shadow Claw", "Trick Room", "Protect"], nature: "Brave", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.18, ability: "Disguise", items: ["Mental Herb"], moves: ["Play Rough", "Shadow Sneak", "Will-O-Wisp", "Trick Room"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
      { weight: 0.14, ability: "Disguise", items: ["Sitrus Berry"], moves: ["Play Rough", "Shadow Claw", "Swords Dance", "Trick Room"], nature: "Brave", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    "Typhlosion-Hisui": [
      { weight: 0.20, ability: "Blaze", items: ["Choice Specs"], moves: ["Eruption", "Shadow Ball", "Focus Blast", "Fire Blast"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.26, ability: "Blaze", items: ["Choice Specs"], moves: ["Eruption", "Shadow Ball", "Heat Wave", "Overheat"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.26, ability: "Blaze", items: ["Choice Scarf"], moves: ["Eruption", "Shadow Ball", "Heat Wave", "Focus Blast"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.18, ability: "Blaze", items: ["Choice Scarf"], moves: ["Eruption", "Shadow Ball", "Heat Wave", "Extrasensory"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.10, ability: "Blaze", items: ["Charcoal"], moves: ["Eruption", "Shadow Ball", "Heat Wave", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    "Zoroark-Hisui": [
      { weight: 0.24, ability: "Illusion", items: ["Focus Sash"], moves: ["Bitter Malice", "Icy Wind", "Taunt", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.17, ability: "Illusion", items: ["Focus Sash"], moves: ["Bitter Malice", "Hyper Voice", "Nasty Plot", "Protect"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.16, ability: "Illusion", items: ["Life Orb"], moves: ["Bitter Malice", "Hyper Voice", "Nasty Plot", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.21, ability: "Illusion", items: ["Choice Specs"], moves: ["Shadow Ball", "Hyper Voice", "Icy Wind", "Psychic"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
      { weight: 0.22, ability: "Illusion", items: ["Choice Scarf"], moves: ["Shadow Ball", "Hyper Voice", "Icy Wind", "Flamethrower"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Ditto: [
      { weight: 1, ability: "Imposter", items: ["Choice Scarf"], moves: ["Transform"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Perrserker: [
      { weight: 1, ability: "Steely Spirit", items: ["Life Orb"], moves: ["Fake Out", "Iron Head", "Close Combat", "Protect"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Cobalion: [
      { weight: 1, ability: "Justified", items: ["Grassy Seed"], moves: ["Protect", "Iron Head", "Body Press", "Iron Defense"], nature: "Impish", evs: { hp: 32, def: 32, spe: 2 } },
    ],
    "Porygon-Z": [
      { weight: 1, ability: "Adaptability", items: ["Choice Specs"], moves: ["Tri Attack", "Ice Beam", "Volt Switch", "Hyper Beam"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Kangaskhan: [
      { weight: 1, ability: "Scrappy", items: ["Kangaskhanite"], moves: ["Fake Out", "Double-Edge", "Sucker Punch", "Low Kick"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 1, spd: 1 }, mega: true },
    ],
    Weavile: [
      { weight: 1, ability: "Pressure", items: ["Focus Sash"], moves: ["Fake Out", "Knock Off", "Triple Axel", "Protect"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Malamar: [
      { weight: 1, ability: "Contrary", items: ["Malamarite"], moves: ["Superpower", "Protect", "Knock Off", "Topsy-Turvy"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 }, mega: true },
    ],
    Chandelure: [
      { weight: 1, ability: "Flash Fire", items: ["Chandelurite"], moves: ["Shadow Ball", "Heat Wave", "Protect", "Energy Ball"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 }, mega: true },
    ],
    Overqwil: [
      { weight: 1, ability: "Intimidate", items: ["Leftovers"], moves: ["Minimize", "Throat Chop", "Protect", "Stockpile"], nature: "Careful", evs: { hp: 32, def: 2, spd: 32 } },
    ],
    "Goodra-Hisui": [
      { weight: 1, ability: "Shell Armor", items: ["Leftovers"], moves: ["Flash Cannon", "Shelter", "Protect", "Body Press"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Empoleon: [
      { weight: 1, ability: "Competitive", items: ["Assault Vest"], moves: ["Flash Cannon", "Ice Beam", "Hydro Pump", "Icy Wind"], nature: "Modest", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Jolteon: [
      { weight: 1, ability: "Volt Absorb", items: ["Life Orb"], moves: ["Shadow Ball", "Protect", "Thunderbolt", "Volt Switch"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Meowstic: [
      { weight: 1, ability: "Prankster", items: ["Light Clay"], moves: ["Light Screen", "Psychic", "Fake Out", "Reflect"], nature: "Bold", evs: { hp: 32, def: 25, spd: 9 } },
    ],
    "Sirfetch’d": [
      { weight: 1, ability: "Scrappy", items: ["Leek"], moves: ["Meteor Assault", "Leaf Blade", "First Impression", "Detect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    "Farfetch’d": [
      { weight: 1, ability: "Defiant", items: ["Leek"], moves: ["Brave Bird", "Protect", "Slash", "Leaf Blade"], nature: "Brave", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Infernape: [
      { weight: 1, ability: "Blaze", items: ["Focus Sash"], moves: ["Fake Out", "Close Combat", "Protect", "Flare Blitz"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Slowbro: [
      { weight: 1, ability: "Oblivious", items: ["Slowbronite"], moves: ["Trick Room", "Scald", "Slack Off", "Expanding Force"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 }, mega: true },
    ],
    Banette: [
      { weight: 1, ability: "Frisk", items: ["Banettite"], moves: ["Poltergeist", "Destiny Bond", "Encore", "Will-O-Wisp"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 }, mega: true },
    ],
    "Slowbro-Galar": [
      { weight: 1, ability: "Quick Draw", items: ["Quick Claw"], moves: ["Shell Side Arm", "Psychic", "Protect", "Trick Room"], nature: "Quiet", evs: { hp: 32, spa: 32, spd: 2 } },
    ],
    "Mr. Rime": [
      { weight: 1, ability: "Screen Cleaner", items: ["Sitrus Berry"], moves: ["Freeze-Dry", "Trick Room", "Protect", "Psychic"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    "Mr. Mime": [
      { weight: 1, ability: "Filter", items: ["Sitrus Berry"], moves: ["Wide Guard", "Dazzling Gleam", "Ally Switch", "Fake Out"], nature: "Bold", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Espeon: [
      { weight: 1, ability: "Magic Bounce", items: ["Focus Sash"], moves: ["Expanding Force", "Power Gem", "Dazzling Gleam", "Shadow Ball"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Slowking: [
      { weight: 1, ability: "Regenerator", items: ["Leftovers"], moves: ["Trick Room", "Scald", "Chilly Reception", "Protect"], nature: "Relaxed", evs: { hp: 32, def: 32, spd: 2 } },
    ],
    Leafeon: [
      { weight: 1, ability: "Chlorophyll", items: ["Life Orb"], moves: ["Leaf Blade", "Detect", "Play Rough", "Knock Off"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Raichu-Alola": [
      { weight: 1, ability: "Surge Surfer", items: ["Focus Sash"], moves: ["Rising Voltage", "Protect", "Fake Out", "Psychic"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Luxray: [
      { weight: 1, ability: "Guts", items: ["Flame Orb"], moves: ["Protect", "Facade", "Psychic Fangs", "Wild Charge"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    "Gourgeist-Super": [
      { weight: 1, ability: "Frisk", items: ["Normal Gem"], moves: ["Explosion", "Poltergeist", "Trick Room", "Power Whip"], nature: "Brave", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    Pangoro: [
      { weight: 1, ability: "Scrappy", items: ["Life Orb"], moves: ["Knock Off", "Bullet Punch", "Detect", "Storm Throw"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
    Slurpuff: [
      { weight: 1, ability: "Unburden", items: ["Psychic Seed"], moves: ["Draining Kiss", "Cotton Guard", "Calm Mind", "Protect"], nature: "Bold", evs: { hp: 17, def: 13, spd: 25, spe: 11 } },
    ],
    Flareon: [
      { weight: 1, ability: "Guts", items: ["Toxic Orb"], moves: ["Facade", "Flare Blitz", "Protect", "Superpower"], nature: "Adamant", evs: { hp: 32, atk: 32, spe: 2 } },
    ],
    Roserade: [
      { weight: 1, ability: "Poison Point", items: ["Focus Sash"], moves: ["Sludge Bomb", "Protect", "Giga Drain", "Sleep Powder"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Musharna: [
      { weight: 1, ability: "Telepathy", items: ["Sitrus Berry"], moves: ["Trick Room", "Expanding Force", "Moonblast", "Protect"], nature: "Quiet", evs: { hp: 32, def: 2, spa: 32 } },
    ],
    Polteageist: [
      { weight: 1, ability: "Weak Armor", items: ["White Herb"], moves: ["Shadow Ball", "Shell Smash", "Baton Pass", "Stored Power"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Ariados: [
      { weight: 1, ability: "Insomnia", items: ["Sitrus Berry"], moves: ["Rage Powder", "Protect", "Cross Poison", "Toxic Thread"], nature: "Impish", evs: { hp: 32, def: 20, spd: 14 } },
    ],
    Seviper: [
      { weight: 1, ability: "Infiltrator", items: ["Focus Sash"], moves: ["Gunk Shot", "Glare", "Coil", "Protect"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Furfrou: [
      { weight: 1, ability: "Fur Coat", items: ["Leftovers"], moves: ["Double-Edge", "Ice Fang", "Psychic Fangs", "Snarl"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
    Watchog: [
      { weight: 1, ability: "Analytic", items: ["Life Orb"], moves: ["Low Kick", "Gunk Shot", "Double-Edge", "Protect"], nature: "Brave", evs: { hp: 12, atk: 32, def: 11, spd: 11 } },
    ],
    Castform: [
      { weight: 1, ability: "Forecast", items: ["Leftovers"], moves: ["Rain Dance", "Weather Ball", "Thunder", "Protect"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Simipour: [
      { weight: 1, ability: "Torrent", items: ["Focus Sash"], moves: ["Ice Beam", "Scald", "Protect", "Fake Out"], nature: "Modest", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Simisear: [
      { weight: 1, ability: "Blaze", items: ["Charcoal"], moves: ["Fake Out", "Heat Wave", "Protect", "Taunt"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    Tauros: [
      { weight: 1, ability: "Sheer Force", items: ["Life Orb"], moves: ["Rock Slide", "Iron Head", "Throat Chop", "Body Slam"], nature: "Jolly", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
  },
};
