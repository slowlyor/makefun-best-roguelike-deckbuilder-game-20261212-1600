// Card, relic and potion definitions for Emberfall.
// A card definition is plain data; combat.js interprets the effect fields.
// Upgraded cards carry a "+" in their id and stronger numbers.

export const CARD_DEFS = {
  // --- starter cards ---
  ember_strike:   { name: "Ember Strike", cost: 1, type: "attack", rarity: "starter", glyph: "🗡", dmg: 6,
                    text: "Deal 6 damage." },
  "ember_strike+":{ name: "Ember Strike+", cost: 1, type: "attack", rarity: "starter", glyph: "🗡", dmg: 9,
                    text: "Deal 9 damage." },
  ash_guard:      { name: "Ash Guard", cost: 1, type: "skill", rarity: "starter", glyph: "🛡", block: 5,
                    text: "Gain 5 Block." },
  "ash_guard+":   { name: "Ash Guard+", cost: 1, type: "skill", rarity: "starter", glyph: "🛡", block: 8,
                    text: "Gain 8 Block." },
  cinder_toss:    { name: "Cinder Toss", cost: 0, type: "attack", rarity: "starter", glyph: "✦", dmg: 3, draw: 1, exhaust: true,
                    text: "Deal 3 damage. Draw 1. Exhaust." },
  "cinder_toss+": { name: "Cinder Toss+", cost: 0, type: "attack", rarity: "starter", glyph: "✦", dmg: 5, draw: 1, exhaust: true,
                    text: "Deal 5 damage. Draw 1. Exhaust." },

  // --- common attacks ---
  twin_fangs:     { name: "Twin Fangs", cost: 1, type: "attack", rarity: "common", glyph: "⚔", dmg: 4, hits: 2,
                    text: "Deal 4 damage twice." },
  "twin_fangs+":  { name: "Twin Fangs+", cost: 1, type: "attack", rarity: "common", glyph: "⚔", dmg: 5, hits: 2,
                    text: "Deal 5 damage twice." },
  heavy_swing:    { name: "Heavy Swing", cost: 2, type: "attack", rarity: "common", glyph: "🪓", dmg: 14,
                    text: "Deal 14 damage." },
  "heavy_swing+": { name: "Heavy Swing+", cost: 2, type: "attack", rarity: "common", glyph: "🪓", dmg: 19,
                    text: "Deal 19 damage." },
  venom_dart:     { name: "Venom Dart", cost: 1, type: "attack", rarity: "common", glyph: "☠", dmg: 3, poison: 4,
                    text: "Deal 3 damage. Apply 4 Poison." },
  "venom_dart+":  { name: "Venom Dart+", cost: 1, type: "attack", rarity: "common", glyph: "☠", dmg: 4, poison: 6,
                    text: "Deal 4 damage. Apply 6 Poison." },
  crack_armor:    { name: "Crack Armor", cost: 1, type: "attack", rarity: "common", glyph: "💥", dmg: 7, vuln: 2,
                    text: "Deal 7 damage. Apply 2 Vulnerable." },
  "crack_armor+": { name: "Crack Armor+", cost: 1, type: "attack", rarity: "common", glyph: "💥", dmg: 9, vuln: 3,
                    text: "Deal 9 damage. Apply 3 Vulnerable." },
  ember_chain:    { name: "Ember Chain", cost: 1, type: "attack", rarity: "common", glyph: "⛓", dmg: 4, perCardPlayed: 2,
                    text: "Deal 4 damage, +2 for each card played this turn." },
  "ember_chain+": { name: "Ember Chain+", cost: 1, type: "attack", rarity: "common", glyph: "⛓", dmg: 6, perCardPlayed: 3,
                    text: "Deal 6 damage, +3 for each card played this turn." },
  sweeping_arc:   { name: "Sweeping Arc", cost: 1, type: "attack", rarity: "common", glyph: "🌙", dmg: 5, all: true,
                    text: "Deal 5 damage to ALL enemies." },
  "sweeping_arc+":{ name: "Sweeping Arc+", cost: 1, type: "attack", rarity: "common", glyph: "🌙", dmg: 8, all: true,
                    text: "Deal 8 damage to ALL enemies." },

  // --- common skills ---
  stone_skin:     { name: "Stone Skin", cost: 1, type: "skill", rarity: "common", glyph: "🪨", block: 7, retain: true,
                    text: "Gain 7 Block. Retain." },
  "stone_skin+":  { name: "Stone Skin+", cost: 1, type: "skill", rarity: "common", glyph: "🪨", block: 10, retain: true,
                    text: "Gain 10 Block. Retain." },
  deep_breath:    { name: "Deep Breath", cost: 0, type: "skill", rarity: "common", glyph: "🌬", draw: 2, exhaust: true,
                    text: "Draw 2 cards. Exhaust." },
  "deep_breath+": { name: "Deep Breath+", cost: 0, type: "skill", rarity: "common", glyph: "🌬", draw: 3, exhaust: true,
                    text: "Draw 3 cards. Exhaust." },
  kindling:       { name: "Kindling", cost: 0, type: "skill", rarity: "common", glyph: "🔥", discount: 2,
                    text: "Your next card this turn costs 2 less." },
  "kindling+":    { name: "Kindling+", cost: 0, type: "skill", rarity: "common", glyph: "🔥", discount: 3, draw: 1,
                    text: "Draw 1. Your next card this turn costs 3 less." },
  shroud:         { name: "Shroud of Ash", cost: 1, type: "skill", rarity: "common", glyph: "🌫", block: 6, weak: 2,
                    text: "Gain 6 Block. Apply 2 Weak to an enemy." },
  "shroud+":      { name: "Shroud of Ash+", cost: 1, type: "skill", rarity: "common", glyph: "🌫", block: 8, weak: 3,
                    text: "Gain 8 Block. Apply 3 Weak to an enemy." },
  second_wind:    { name: "Second Wind", cost: 1, type: "skill", rarity: "common", glyph: "💨", block: 5, energy: 1,
                    text: "Gain 5 Block and 1 Energy." },
  "second_wind+": { name: "Second Wind+", cost: 1, type: "skill", rarity: "common", glyph: "💨", block: 7, energy: 1, draw: 1,
                    text: "Gain 7 Block and 1 Energy. Draw 1." },

  // --- uncommon ---
  aegis_slam:     { name: "Aegis Slam", cost: 1, type: "attack", rarity: "uncommon", glyph: "🔰", dmgFromBlock: true,
                    text: "Deal damage equal to your Block." },
  "aegis_slam+":  { name: "Aegis Slam+", cost: 1, type: "attack", rarity: "uncommon", glyph: "🔰", dmgFromBlock: true, bonus: 4,
                    text: "Deal damage equal to your Block +4." },
  fumes:          { name: "Noxious Fumes", cost: 1, type: "skill", rarity: "uncommon", glyph: "🧪", poison: 3, all: true,
                    text: "Apply 3 Poison to ALL enemies." },
  "fumes+":       { name: "Noxious Fumes+", cost: 1, type: "skill", rarity: "uncommon", glyph: "🧪", poison: 5, all: true,
                    text: "Apply 5 Poison to ALL enemies." },
  catalyst:       { name: "Catalyst", cost: 1, type: "skill", rarity: "uncommon", glyph: "⚗", doublePoison: true, exhaust: true,
                    text: "Double an enemy's Poison. Exhaust." },
  "catalyst+":    { name: "Catalyst+", cost: 0, type: "skill", rarity: "uncommon", glyph: "⚗", doublePoison: true, exhaust: true,
                    text: "Double an enemy's Poison. Exhaust." },
  battle_rhythm:  { name: "Battle Rhythm", cost: 1, type: "power", rarity: "uncommon", glyph: "🥁", strength: 2,
                    text: "Gain 2 Strength." },
  "battle_rhythm+":{ name: "Battle Rhythm+", cost: 1, type: "power", rarity: "uncommon", glyph: "🥁", strength: 3,
                    text: "Gain 3 Strength." },
  blood_pact:     { name: "Blood Pact", cost: 0, type: "skill", rarity: "uncommon", glyph: "🩸", selfDmg: 3, draw: 3, exhaust: true,
                    text: "Lose 3 HP. Draw 3 cards. Exhaust." },
  "blood_pact+":  { name: "Blood Pact+", cost: 0, type: "skill", rarity: "uncommon", glyph: "🩸", selfDmg: 2, draw: 4, exhaust: true,
                    text: "Lose 2 HP. Draw 4 cards. Exhaust." },
  iron_wall:      { name: "Iron Wall", cost: 2, type: "skill", rarity: "uncommon", glyph: "🧱", block: 16,
                    text: "Gain 16 Block." },
  "iron_wall+":   { name: "Iron Wall+", cost: 2, type: "skill", rarity: "uncommon", glyph: "🧱", block: 22,
                    text: "Gain 22 Block." },
  rally:          { name: "Rally", cost: 1, type: "skill", rarity: "uncommon", glyph: "📯", draw: 2, energy: 1, exhaust: true,
                    text: "Draw 2 cards. Gain 1 Energy. Exhaust." },
  "rally+":       { name: "Rally+", cost: 1, type: "skill", rarity: "uncommon", glyph: "📯", draw: 3, energy: 1, exhaust: true,
                    text: "Draw 3 cards. Gain 1 Energy. Exhaust." },

  // --- rare ---
  inferno:        { name: "Inferno", cost: 2, type: "attack", rarity: "rare", glyph: "🌋", dmg: 11, all: true, vuln: 1,
                    text: "Deal 11 damage and 1 Vulnerable to ALL enemies." },
  "inferno+":     { name: "Inferno+", cost: 2, type: "attack", rarity: "rare", glyph: "🌋", dmg: 15, all: true, vuln: 2,
                    text: "Deal 15 damage and 2 Vulnerable to ALL enemies." },
  phoenix_heart:  { name: "Phoenix Heart", cost: 1, type: "power", rarity: "rare", glyph: "❤", heal: 8, strength: 1, exhaust: true,
                    text: "Heal 8 HP. Gain 1 Strength. Exhaust." },
  "phoenix_heart+":{ name: "Phoenix Heart+", cost: 1, type: "power", rarity: "rare", glyph: "❤", heal: 12, strength: 2, exhaust: true,
                    text: "Heal 12 HP. Gain 2 Strength. Exhaust." },
  executioner:    { name: "Executioner", cost: 2, type: "attack", rarity: "rare", glyph: "☄", dmg: 10, execute: 2,
                    text: "Deal 10 damage. Double if the enemy is below half HP." },
  "executioner+": { name: "Executioner+", cost: 2, type: "attack", rarity: "rare", glyph: "☄", dmg: 14, execute: 2,
                    text: "Deal 14 damage. Double if the enemy is below half HP." },
  time_ember:     { name: "Time Ember", cost: 0, type: "skill", rarity: "rare", glyph: "⏳", energy: 2, draw: 1, exhaust: true,
                    text: "Gain 2 Energy. Draw 1 card. Exhaust." },
  "time_ember+":  { name: "Time Ember+", cost: 0, type: "skill", rarity: "rare", glyph: "⏳", energy: 2, draw: 2, exhaust: true,
                    text: "Gain 2 Energy. Draw 2 cards. Exhaust." },
};

export function cardDef(id) {
  return CARD_DEFS[id];
}

export function upgradedId(id) {
  return id.endsWith("+") ? id : id + "+";
}

export function starterDeck() {
  return [
    "ember_strike", "ember_strike", "ember_strike", "ember_strike",
    "ash_guard", "ash_guard", "ash_guard", "ash_guard",
    "cinder_toss", "shroud",
  ];
}

// Reward pool: every non-starter, non-upgraded card, weighted by rarity.
export function rewardPool() {
  const pool = [];
  for (const [id, def] of Object.entries(CARD_DEFS)) {
    if (def.rarity === "starter" || id.endsWith("+")) continue;
    const copies = def.rarity === "rare" ? 1 : def.rarity === "uncommon" ? 2 : 3;
    for (let i = 0; i < copies; i++) pool.push(id);
  }
  return pool;
}

export const RELIC_DEFS = {
  ember_idol:    { name: "Ember Idol", glyph: "🗿", text: "Start each combat with 6 Block." },
  swift_boots:   { name: "Swift Boots", glyph: "🥾", text: "Draw 1 extra card on your first turn." },
  war_drum:      { name: "War Drum", glyph: "🥁", text: "Start each combat with 1 Strength." },
  blood_vial:    { name: "Blood Vial", glyph: "🧪", text: "Heal 4 HP after each combat." },
  golden_tooth:  { name: "Golden Tooth", glyph: "🦷", text: "Gain 50% more gold from combat." },
  thorn_cloak:   { name: "Thorn Cloak", glyph: "🌵", text: "Attackers take 3 damage." },
  sun_medallion: { name: "Sun Medallion", glyph: "☀", text: "Gain 1 extra Energy on your first turn." },
  iron_heart:    { name: "Iron Heart", glyph: "🫀", text: "Gain +12 Max HP. Heal 12." },
};

export const POTION_DEFS = {
  fire_flask:   { name: "Fire Flask", glyph: "🍾", text: "Deal 12 damage to an enemy.", needsTarget: true },
  guard_tonic:  { name: "Guard Tonic", glyph: "🧴", text: "Gain 12 Block." },
  swift_elixir: { name: "Swift Elixir", glyph: "⚡", text: "Gain 2 Energy. Draw 1 card." },
  venom_vial:   { name: "Venom Vial", glyph: "☠", text: "Apply 8 Poison to an enemy.", needsTarget: true },
};

export const KEYWORD_GLOSSARY = [
  ["Block", "Prevents damage. Removed at the start of your turn."],
  ["Vulnerable", "Takes 50% more damage from attacks."],
  ["Weak", "Deals 25% less damage with attacks."],
  ["Poison", "Loses that much HP at the start of its turn, then Poison drops by 1."],
  ["Strength", "Attacks deal that much extra damage."],
  ["Exhaust", "Removed for the rest of this combat after playing."],
  ["Retain", "Stays in your hand at the end of your turn."],
  ["Intent", "The icon above an enemy shows what it will do next turn."],
];
