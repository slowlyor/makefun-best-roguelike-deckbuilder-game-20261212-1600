// Enemy definitions and intent patterns for Emberfall.
// Each enemy cycles through a move list; the current move is telegraphed
// above the enemy so the player can plan block, poison and kills around it.

export const ENEMY_DEFS = {
  ash_imp: {
    name: "Ash Imp", hp: [24, 30], hue: 18, shape: "imp",
    moves: [
      { kind: "attack", dmg: 6, label: "Scratch" },
      { kind: "attack", dmg: 4, hits: 2, label: "Twin Claws" },
      { kind: "buff", strength: 2, label: "Stoke Flames" },
    ],
  },
  soot_hound: {
    name: "Soot Hound", hp: [30, 38], hue: 28, shape: "hound",
    moves: [
      { kind: "attack", dmg: 8, label: "Bite" },
      { kind: "attack", dmg: 11, label: "Lunge" },
      { kind: "debuff", weak: 1, label: "Ash Howl" },
    ],
  },
  cinder_witch: {
    name: "Cinder Witch", hp: [34, 42], hue: 275, shape: "witch",
    moves: [
      { kind: "debuff", vuln: 2, label: "Hex" },
      { kind: "attack", dmg: 9, label: "Ember Bolt" },
      { kind: "attack", dmg: 5, hits: 2, label: "Spark Shower" },
      { kind: "buff", strength: 2, label: "Dark Rite" },
    ],
  },
  rust_golem: {
    name: "Rust Golem", hp: [52, 64], hue: 200, shape: "golem",
    moves: [
      { kind: "attack", dmg: 12, label: "Slam" },
      { kind: "defend", block: 14, label: "Harden" },
      { kind: "attack", dmg: 7, hits: 2, label: "Pummel" },
    ],
  },
  grave_moth: {
    name: "Grave Moth", hp: [26, 32], hue: 150, shape: "moth",
    moves: [
      { kind: "debuff", poison: 3, label: "Spore Dust" },
      { kind: "attack", dmg: 7, label: "Wing Slash" },
      { kind: "defend", block: 10, label: "Cocoon" },
    ],
  },
  ember_knight: {
    name: "Ember Knight", hp: [58, 70], hue: 350, shape: "knight",
    moves: [
      { kind: "attack", dmg: 10, label: "Flamebrand" },
      { kind: "defend", block: 12, label: "Raise Shield" },
      { kind: "attack", dmg: 16, label: "Overhead Chop" },
      { kind: "buff", strength: 3, label: "War Cry" },
    ],
  },
  // --- elites ---
  obsidian_brute: {
    name: "Obsidian Brute", hp: [95, 110], hue: 260, shape: "golem", elite: true,
    moves: [
      { kind: "attack", dmg: 15, label: "Crush" },
      { kind: "buff", strength: 3, label: "Frenzy" },
      { kind: "attack", dmg: 8, hits: 3, label: "Rampage" },
      { kind: "defend", block: 18, label: "Obsidian Skin" },
    ],
  },
  pyre_priestess: {
    name: "Pyre Priestess", hp: [82, 95], hue: 320, shape: "witch", elite: true,
    moves: [
      { kind: "debuff", vuln: 2, weak: 1, label: "Curse of Ash" },
      { kind: "attack", dmg: 13, label: "Pyre Lance" },
      { kind: "attack", dmg: 6, hits: 3, label: "Rain of Cinders" },
      { kind: "buff", strength: 2, label: "Offering" },
    ],
  },
  // --- boss ---
  ashen_sovereign: {
    name: "The Ashen Sovereign", hp: [175, 175], hue: 45, shape: "sovereign", boss: true,
    moves: [
      { kind: "attack", dmg: 14, label: "Sovereign's Edict" },
      { kind: "debuff", vuln: 2, label: "Mark of Ash" },
      { kind: "attack", dmg: 7, hits: 3, label: "Ashen Barrage" },
      { kind: "buff", strength: 3, label: "Crown of Embers" },
      { kind: "attack", dmg: 22, label: "World-Ending Blow" },
      { kind: "defend", block: 20, label: "Throne of Cinders" },
    ],
  },
};

export const NORMAL_ENCOUNTERS = [
  ["ash_imp", "ash_imp"],
  ["soot_hound"],
  ["grave_moth", "ash_imp"],
  ["cinder_witch"],
  ["soot_hound", "grave_moth"],
  ["rust_golem"],
  ["ember_knight"],
  ["cinder_witch", "ash_imp"],
  ["soot_hound", "soot_hound"],
  ["rust_golem", "grave_moth"],
];

export const ELITE_ENCOUNTERS = [["obsidian_brute"], ["pyre_priestess"]];

let enemySerial = 0;

export function makeEnemy(defId, rng, floorScale) {
  const def = ENEMY_DEFS[defId];
  const base = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1));
  const hp = Math.round(base * (1 + floorScale * 0.03));
  enemySerial += 1;
  return {
    uid: "e" + enemySerial,
    defId,
    name: def.name,
    shape: def.shape,
    hue: def.hue,
    elite: !!def.elite,
    boss: !!def.boss,
    maxHp: hp,
    hp,
    block: 0,
    poison: 0,
    vuln: 0,
    weak: 0,
    strength: 0,
    moveIndex: Math.floor(rng() * def.moves.length),
    intent: null,
  };
}

// Pick the telegraphed next move. Avoids repeating a pure buff twice.
export function chooseIntent(enemy, rng) {
  const moves = ENEMY_DEFS[enemy.defId].moves;
  let move = moves[enemy.moveIndex % moves.length];
  enemy.moveIndex += 1;
  if (move.kind === "buff" && rng() < 0.35) {
    move = moves[enemy.moveIndex % moves.length];
    enemy.moveIndex += 1;
  }
  enemy.intent = move;
  return move;
}

export function intentSummary(enemy) {
  const move = enemy.intent;
  if (!move) return { icon: "?", text: "" };
  if (move.kind === "attack") {
    const perHit = Math.max(0, move.dmg + enemy.strength);
    const weakened = enemy.weak > 0 ? Math.floor(perHit * 0.75) : perHit;
    return {
      icon: "⚔",
      text: move.hits > 1 ? weakened + "×" + move.hits : String(weakened),
      title: move.label + ": attack for " + weakened + (move.hits > 1 ? " x" + move.hits : ""),
    };
  }
  if (move.kind === "defend") return { icon: "🛡", text: String(move.block), title: move.label + ": gain " + move.block + " Block" };
  if (move.kind === "buff") return { icon: "⬆", text: "+" + move.strength + " STR", title: move.label + ": gain " + move.strength + " Strength" };
  const bits = [];
  if (move.vuln) bits.push(move.vuln + " Vuln");
  if (move.weak) bits.push(move.weak + " Weak");
  if (move.poison) bits.push(move.poison + " Poison");
  return { icon: "☠", text: bits.join(" "), title: move.label + ": apply " + bits.join(", ") };
}
