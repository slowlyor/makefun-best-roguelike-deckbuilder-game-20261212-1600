// Combat arithmetic for Emberfall: how damage, block and status effects
// combine. Kept separate from rendering so the rules read in one place.

import { cardDef } from "./cards.js";

// Damage an attack deals before block: strength adds, Weak cuts the
// attacker's output, Vulnerable raises what the target takes.
export function attackDamage(base, attacker, target) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// Apply damage through block. Returns the HP actually lost.
export function dealDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  return through;
}

export function healUp(target, amount) {
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  return target.hp - before;
}

// Does this card need the player to click an enemy?
export function cardNeedsTarget(def) {
  if (def.all) return false;
  return Boolean(def.dmg || def.poison || def.vuln || def.weak || def.dmgFromBlock || def.doublePoison);
}

export function effectiveCost(cardId, combat) {
  const def = cardDef(cardId);
  const discount = combat && combat.discountNext ? combat.discountNext : 0;
  return Math.max(0, def.cost - discount);
}

// Fresh combat state built from the run deck.
export function createCombat(deckIds, enemies, rng, shuffleFn) {
  return {
    enemies,
    drawPile: shuffleFn(deckIds, rng),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: 3,
    turn: 0,
    cardsPlayedThisTurn: 0,
    discountNext: 0,
    log: [],
    over: false,
  };
}

export function drawCards(combat, count, rng, shuffleFn) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = shuffleFn(combat.discardPile, rng);
      combat.discardPile = [];
    }
    const card = combat.drawPile.pop();
    combat.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

// Status durations tick down at the end of the owner's turn.
export function tickDownStatuses(fighter) {
  if (fighter.vuln > 0) fighter.vuln -= 1;
  if (fighter.weak > 0) fighter.weak -= 1;
}

// Poison bites at the start of the poisoned fighter's turn, ignoring block.
export function applyPoisonTick(fighter) {
  if (!fighter.poison || fighter.poison <= 0 || fighter.hp <= 0) return 0;
  const dmg = fighter.poison;
  fighter.hp = Math.max(0, fighter.hp - dmg);
  fighter.poison -= 1;
  return dmg;
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}
