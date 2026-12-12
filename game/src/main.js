// Emberfall — The Ashen Descent. A roguelike deckbuilder.
// This file owns game state and screen flow: title -> branching map ->
// combat / rest / shop / event -> card rewards -> boss -> run summary.
// Card, enemy, map, combat-math, rendering and audio live in sibling files.

import { CARD_DEFS, cardDef, upgradedId, starterDeck, rewardPool, RELIC_DEFS, POTION_DEFS, KEYWORD_GLOSSARY } from "./cards.js";
import { ENEMY_DEFS, NORMAL_ENCOUNTERS, ELITE_ENCOUNTERS, makeEnemy, chooseIntent } from "./enemies.js";
import { makeRng, shuffle, pick, generateMap, NODE_KINDS } from "./map.js";
import { attackDamage, dealDamage, healUp, cardNeedsTarget, effectiveCost, createCombat, drawCards, tickDownStatuses, applyPoisonTick, livingEnemies } from "./combat.js";
import { cardHtml, enemyHtml, heroPortrait, statusChips, mapHtml, deckListHtml, escapeHtml } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const screenEl = document.getElementById("screen");
const topbarEl = document.getElementById("topbar");
const overlayEl = document.getElementById("overlay");
const floatersEl = document.getElementById("floaters");

// ---------------------------------------------------------------- state
let run = null;      // everything that persists across rooms
let combat = null;   // current fight, or null outside combat
let selectedHandIndex = -1;
let armedPotionIndex = -1;
let bannerText = "";

function newRun(seedText) {
  const rng = makeRng(seedText);
  return {
    seed: seedText,
    rng,
    map: generateMap(rng),
    currentNodeId: null,          // null = before the first column
    player: { name: "The Ember Warden", hp: 72, maxHp: 72, block: 0, strength: 0, vuln: 0, weak: 0, poison: 0 },
    deck: starterDeck(),
    gold: 60,
    relics: [],
    potions: ["fire_flask"],
    floorsCleared: 0,
    combatsWon: 0,
    cardsPlayed: 0,
    damageDealt: 0,
    startedAt: Date.now(),
  };
}

function hasRelic(id) { return run.relics.includes(id); }

function reachableNodeIds() {
  if (!run.currentNodeId) return run.map.columns[0].map((n) => n.id);
  const node = run.map.nodes[run.currentNodeId];
  return node.visited ? node.next : [];
}

function currentFloor() {
  if (!run.currentNodeId) return 0;
  return run.map.nodes[run.currentNodeId].floor + 1;
}

// ---------------------------------------------------------------- top bar
function renderTopbar() {
  if (!run) {
    topbarEl.innerHTML = `<div class="logo">🔥 EMBERFALL<small>THE ASHEN DESCENT</small></div>
      <div class="tb-spacer"></div>
      <span class="tb-stat">A roguelike deckbuilder — build a deck, read enemy intents, slay the Ashen Sovereign</span>`;
    return;
  }
  const p = run.player;
  const relics = run.relics.map((id) =>
    `<span class="relic" title="${escapeHtml(RELIC_DEFS[id].name)}: ${escapeHtml(RELIC_DEFS[id].text)}">${RELIC_DEFS[id].glyph}</span>`).join("");
  const potionSlots = [0, 1, 2].map((i) => {
    const id = run.potions[i];
    if (!id) return `<span class="potion potion-empty" title="Empty potion slot">🧪</span>`;
    const def = POTION_DEFS[id];
    return `<span class="potion ${armedPotionIndex === i ? "armed" : ""}" data-potion="${i}"
      title="${escapeHtml(def.name)}: ${escapeHtml(def.text)} (click to use)">${def.glyph}</span>`;
  }).join("");
  topbarEl.innerHTML = `
    <div class="logo">🔥 EMBERFALL<small>SEED ${escapeHtml(run.seed)}</small></div>
    <span class="tb-stat tb-hp">❤ <b>${p.hp}</b> / ${p.maxHp} HP</span>
    <span class="tb-stat tb-gold">🪙 <b>${run.gold}</b> gold</span>
    <span class="tb-stat">🏔 Floor <b>${currentFloor()}</b> / ${run.map.floors}</span>
    <button class="tb-btn" id="tb-deck">🂠 Deck (${run.deck.length})</button>
    <div class="relic-row">${relics || '<span class="tb-stat">No relics yet</span>'}</div>
    <div class="relic-row">${potionSlots}</div>
    <div class="tb-spacer"></div>
    <button class="tb-btn" id="tb-glossary">? Keywords</button>
    <button class="tb-btn" id="tb-mute">${isMuted() ? "🔇 Sound off" : "🔊 Sound on"}</button>`;
  document.getElementById("tb-deck").onclick = showDeckOverlay;
  document.getElementById("tb-glossary").onclick = showGlossaryOverlay;
  document.getElementById("tb-mute").onclick = () => { setMuted(!isMuted()); renderTopbar(); };
  topbarEl.querySelectorAll("[data-potion]").forEach((el) => {
    el.onclick = () => usePotion(Number(el.dataset.potion));
  });
}

function showOverlay(html) {
  overlayEl.innerHTML = `<div class="panel">${html}</div>`;
  overlayEl.classList.add("open");
  overlayEl.onclick = (e) => { if (e.target === overlayEl) hideOverlay(); };
}
function hideOverlay() { overlayEl.classList.remove("open"); overlayEl.innerHTML = ""; }

function showDeckOverlay() {
  showOverlay(`<h2>Your Deck (${run.deck.length} cards)</h2>
    <p>Relics: ${run.relics.length ? run.relics.map((id) => RELIC_DEFS[id].glyph + " " + RELIC_DEFS[id].name).join(" · ") : "none yet — beat an elite!"}</p>
    <div class="deck-grid">${deckListHtml(run.deck)}</div>
    <div class="row"><button class="big-btn" onclick="document.getElementById('overlay').classList.remove('open')">Close</button></div>`);
}

function showGlossaryOverlay() {
  const rows = KEYWORD_GLOSSARY.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");
  showOverlay(`<h2>Keywords</h2><table class="glossary">${rows}</table>
    <p style="margin-top:12px">Play cards with the mouse or keys <span class="kbd">1</span>–<span class="kbd">9</span>,
    end your turn with <span class="kbd">E</span> or <span class="kbd">Space</span>.</p>
    <div class="row"><button class="big-btn" onclick="document.getElementById('overlay').classList.remove('open')">Close</button></div>`);
}

// ---------------------------------------------------------------- floaters
function spawnFloater(anchorEl, text, cls) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "floater " + (cls || "");
  el.textContent = text;
  el.style.left = (rect.left + rect.width / 2 + (Math.random() * 44 - 22)) + "px";
  el.style.top = (rect.top + rect.height * 0.32) + "px";
  floatersEl.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
function enemyEl(uid) { return screenEl.querySelector(`[data-enemy="${uid}"]`); }
function heroEl() { return screenEl.querySelector(".fighter-hero"); }

// ---------------------------------------------------------------- title
function showTitle() {
  run = null; combat = null;
  renderTopbar();
  const suggested = "EMBER-" + Math.floor(1000 + Math.random() * 9000);
  screenEl.innerHTML = `<div class="center-screen">
    <h1 class="game-title">🔥 EMBERFALL</h1>
    <div class="subtitle">— THE ASHEN DESCENT —</div>
    <div class="panel" style="text-align:center">
      <p>The Ashen Sovereign has buried the road home under cinders. You are the Ember Warden:
      climb a <b>branching map of rooms</b>, draft a <b>deck</b> card by card, spend <b>energy</b> wisely,
      and read every enemy's <b>intent</b> before it strikes. Poison stacks, block slams, embers chain —
      find the combo that carries your run to the boss.</p>
      <p>⚔ Combat &nbsp; 💀 Elite (win a relic) &nbsp; 🔥 Rest &nbsp; 🪙 Merchant &nbsp; ❓ Unknown &nbsp; 👑 Boss</p>
    </div>
    <div class="row">
      <input class="seed-input" id="seed-input" value="${suggested}" aria-label="Run seed">
      <button class="big-btn" id="start-btn">▶ Begin the Descent</button>
    </div>
    <p style="color:var(--dim)">Same seed = same map and draws. Mouse or keys <span class="kbd">1</span>–<span class="kbd">9</span> play cards, <span class="kbd">E</span> ends the turn.</p>
  </div>`;
  document.getElementById("start-btn").onclick = () => {
    const seed = document.getElementById("seed-input").value.trim() || suggested;
    sfx.click();
    startRun(seed);
  };
}

function startRun(seed) {
  run = newRun(seed);
  combat = null;
  renderTopbar();
  showMap();
}

// ---------------------------------------------------------------- map
function showMap() {
  combat = null;
  selectedHandIndex = -1;
  armedPotionIndex = -1;
  renderTopbar();
  const reachable = reachableNodeIds();
  const legend = ["combat", "elite", "rest", "shop", "event", "boss"]
    .map((k) => `<span>${NODE_KINDS[k].icon} ${NODE_KINDS[k].label}</span>`).join("");
  screenEl.innerHTML = `<div class="map-wrap">
    <div class="map-title">🗺 THE ASHEN ROAD</div>
    <div class="map-sub">Choose your next room — glowing rooms are reachable. Every road ends at the 👑 Ashen Sovereign.</div>
    ${mapHtml(run.map, run.currentNodeId, reachable)}
    <div class="map-legend">${legend}</div>
  </div>`;
  screenEl.querySelectorAll(".node-reachable").forEach((el) => {
    el.addEventListener("click", () => enterNode(el.dataset.node));
  });
}

function enterNode(nodeId) {
  const node = run.map.nodes[nodeId];
  run.currentNodeId = nodeId;
  sfx.click();
  if (node.kind === "combat") startCombat(pick(NORMAL_ENCOUNTERS, run.rng), node);
  else if (node.kind === "elite") startCombat(pick(ELITE_ENCOUNTERS, run.rng), node);
  else if (node.kind === "boss") startCombat(["ashen_sovereign"], node);
  else if (node.kind === "rest") showRest(node);
  else if (node.kind === "shop") showShop(node);
  else showEvent(node);
}

function finishNode(node) {
  node.visited = true;
  run.floorsCleared = Math.max(run.floorsCleared, node.floor + 1);
  showMap();
}

// ---------------------------------------------------------------- combat
function startCombat(enemyIds, node) {
  const p = run.player;
  p.block = 0; p.strength = 0; p.vuln = 0; p.weak = 0; p.poison = 0;
  const enemies = enemyIds.map((id) => makeEnemy(id, run.rng, node.kind === "boss" ? 0 : node.floor));
  combat = createCombat(run.deck, enemies, run.rng, shuffle);
  combat.node = node;
  if (hasRelic("ember_idol")) p.block += 6;
  if (hasRelic("war_drum")) p.strength += 1;
  for (const enemy of enemies) chooseIntent(enemy, run.rng);
  bannerText = node.kind === "boss" ? "👑 THE ASHEN SOVEREIGN 👑"
    : node.kind === "elite" ? "💀 ELITE ENCOUNTER 💀" : "⚔ COMBAT ⚔";
  beginPlayerTurn(true);
}

function logCombat(text) {
  combat.log.push(text);
  if (combat.log.length > 3) combat.log.shift();
}

function beginPlayerTurn(firstTurn) {
  const p = run.player;
  combat.turn += 1;
  combat.cardsPlayedThisTurn = 0;
  combat.discountNext = 0;
  if (!firstTurn) p.block = 0; // block from last turn expires (relic block stands on turn 1)
  const poisonDmg = applyPoisonTick(p);
  if (poisonDmg > 0) logCombat("Poison burns you for " + poisonDmg + ".");
  if (p.hp <= 0) { endRun(false); return; }
  combat.energy = combat.maxEnergy + (firstTurn && hasRelic("sun_medallion") ? 1 : 0);
  const drawCount = 5 + (firstTurn && hasRelic("swift_boots") ? 1 : 0);
  drawCards(combat, drawCount, run.rng, shuffle);
  selectedHandIndex = -1;
  renderCombat();
  if (poisonDmg > 0) spawnFloater(heroEl(), "-" + poisonDmg + " ☠", "poison");
}

function renderCombat() {
  renderTopbar();
  const p = run.player;
  const targeting = selectedHandIndex >= 0 || armedPotionIndex >= 0;
  const handHtml = combat.hand.map((cardId, i) => {
    const cost = effectiveCost(cardId, combat);
    const playable = cost <= combat.energy && !combat.over;
    const angle = (i - (combat.hand.length - 1) / 2) * 4.5;
    return `<div style="transform: rotate(${angle}deg) translateY(${Math.abs(angle) * 1.6}px); z-index:${10 + i}">
      ${cardHtml(cardId, { playable, unplayable: !playable, selected: i === selectedHandIndex, costOverride: cost, attrs: `data-hand="${i}"` })}
    </div>`;
  }).join("");
  const hpPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
  screenEl.innerHTML = `
    <div class="combat-banner">${bannerText} &nbsp;·&nbsp; Turn ${combat.turn}${targeting ? " &nbsp;·&nbsp; 🎯 Choose a target!" : ""}</div>
    <div class="arena">
      <div class="fighter fighter-hero">
        <div class="fighter-name">🔥 ${escapeHtml(p.name)}</div>
        <div class="enemy-art">${heroPortrait()}</div>
        <div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div><span class="hptext">${p.hp} / ${p.maxHp} HP</span></div>
        <div class="chips">${statusChips(p) || '<span class="chip">No status</span>'}</div>
      </div>
      <div class="enemies">${combat.enemies.map((e) => enemyHtml(e, { targetable: targeting })).join("")}</div>
    </div>
    <div class="combat-log">${escapeHtml(combat.log[combat.log.length - 1] || "Play cards, then End Turn. Enemy intents show what hits you next.")}</div>
    <div class="handbar">
      <div class="pile-box"><div class="pile">🂠</div><div class="pile-label">DRAW<br>${combat.drawPile.length}</div></div>
      <div class="energy-orb" title="Energy: spend it to play cards"><span class="energy-num">${combat.energy}</span><span class="energy-label">ENERGY</span></div>
      <div class="hand">${handHtml || '<div style="color:var(--dim);font-size:19px;padding-bottom:90px">Hand empty — End Turn.</div>'}</div>
      <button class="end-turn" id="end-turn">End Turn ⏭</button>
      <div class="pile-box"><div class="pile">🗑</div><div class="pile-label">DISCARD<br>${combat.discardPile.length}${combat.exhaustPile.length ? "<br>EXHAUST " + combat.exhaustPile.length : ""}</div></div>
    </div>`;
  screenEl.querySelectorAll("[data-hand]").forEach((el) => {
    el.addEventListener("click", () => clickHandCard(Number(el.dataset.hand)));
  });
  screenEl.querySelectorAll("[data-enemy]").forEach((el) => {
    el.addEventListener("click", () => clickEnemy(el.dataset.enemy));
  });
  document.getElementById("end-turn").onclick = endPlayerTurn;
}

function clickHandCard(index) {
  if (!combat || combat.over) return;
  const cardId = combat.hand[index];
  const def = cardDef(cardId);
  if (effectiveCost(cardId, combat) > combat.energy) { sfx.click(); return; }
  armedPotionIndex = -1;
  if (cardNeedsTarget(def) && livingEnemies(combat).length > 1) {
    selectedHandIndex = selectedHandIndex === index ? -1 : index;
    sfx.click();
    renderCombat();
    return;
  }
  const target = livingEnemies(combat)[0] || null;
  playCard(index, target);
}

function clickEnemy(uid) {
  if (!combat || combat.over) return;
  const target = combat.enemies.find((e) => e.uid === uid);
  if (!target || target.hp <= 0) return;
  if (armedPotionIndex >= 0) { applyPotion(armedPotionIndex, target); return; }
  if (selectedHandIndex >= 0) playCard(selectedHandIndex, target);
}

function hitEnemy(enemy, baseDmg) {
  const dmg = attackDamage(baseDmg, run.player, enemy);
  const lost = dealDamage(enemy, dmg);
  run.damageDealt += lost;
  const el = enemyEl(enemy.uid);
  if (el) { el.classList.remove("shake", "flash"); void el.offsetWidth; el.classList.add("shake", "flash"); }
  spawnFloater(el, lost > 0 ? "-" + lost : "Blocked!", lost > 0 ? "" : "blocked");
  if (enemy.hp <= 0) { sfx.death(); logCombat(enemy.name + " crumbles to ash!"); }
  return lost;
}

function playCard(index, target) {
  const cardId = combat.hand[index];
  const def = cardDef(cardId);
  const cost = effectiveCost(cardId, combat);
  if (cost > combat.energy) return;
  combat.energy -= cost;
  combat.discountNext = 0;
  combat.hand.splice(index, 1);
  selectedHandIndex = -1;
  run.cardsPlayed += 1;
  sfx.cardPlay();
  const p = run.player;
  const targets = def.all ? livingEnemies(combat) : (target ? [target] : []);

  if (def.dmgFromBlock || def.dmg) {
    let base = def.dmgFromBlock ? p.block + (def.bonus || 0) : def.dmg;
    if (def.perCardPlayed) base += def.perCardPlayed * combat.cardsPlayedThisTurn;
    if (def.execute && target && target.hp * 2 < target.maxHp) base *= def.execute;
    const hits = def.hits || 1;
    for (const t of targets) for (let h = 0; h < hits && t.hp > 0; h++) hitEnemy(t, base);
    sfx.hit();
  }
  for (const t of targets) {
    if (def.poison) { t.poison += def.poison; spawnFloater(enemyEl(t.uid), "+" + def.poison + " ☠", "poison"); sfx.poison(); }
    if (def.vuln) { t.vuln += def.vuln; spawnFloater(enemyEl(t.uid), def.vuln + " Vulnerable", "hurt"); }
    if (def.weak) { t.weak += def.weak; spawnFloater(enemyEl(t.uid), def.weak + " Weak", "blocked"); }
    if (def.doublePoison) { t.poison *= 2; spawnFloater(enemyEl(t.uid), "Poison ×2 → " + t.poison, "poison"); sfx.poison(); }
  }
  if (def.block) { p.block += def.block; spawnFloater(heroEl(), "+" + def.block + " 🛡", "blocked"); sfx.block(); }
  if (def.strength) { p.strength += def.strength; spawnFloater(heroEl(), "+" + def.strength + " 💪", "heal"); }
  if (def.heal) { const healed = healUp(p, def.heal); spawnFloater(heroEl(), "+" + healed + " ❤", "heal"); }
  if (def.selfDmg) { p.hp = Math.max(0, p.hp - def.selfDmg); spawnFloater(heroEl(), "-" + def.selfDmg, "hurt"); sfx.hurt(); }
  if (def.energy) combat.energy += def.energy;
  if (def.discount) combat.discountNext = def.discount;
  if (def.draw) { drawCards(combat, def.draw, run.rng, shuffle); sfx.draw(); }
  combat.cardsPlayedThisTurn += 1;
  if (def.exhaust || def.type === "power") combat.exhaustPile.push(cardId);
  else combat.discardPile.push(cardId);
  logCombat("You played " + def.name + ".");
  if (p.hp <= 0) { endRun(false); return; }
  if (livingEnemies(combat).length === 0) { winCombat(); return; }
  renderCombat();
}

function endPlayerTurn() {
  if (!combat || combat.over) return;
  sfx.turn();
  selectedHandIndex = -1;
  armedPotionIndex = -1;
  // Discard hand except Retain cards.
  const kept = [];
  for (const cardId of combat.hand) {
    if (cardDef(cardId).retain) kept.push(cardId);
    else combat.discardPile.push(cardId);
  }
  combat.hand = kept;
  tickDownStatuses(run.player);
  renderCombat();
  // Enemies act one at a time so intents land visibly.
  const actors = livingEnemies(combat);
  let delay = 420;
  for (const enemy of actors) {
    setTimeout(() => enemyAct(enemy), delay);
    delay += 620;
  }
  setTimeout(() => {
    if (run.player.hp <= 0) { endRun(false); return; }
    if (livingEnemies(combat).length === 0) { winCombat(); return; }
    for (const enemy of livingEnemies(combat)) chooseIntent(enemy, run.rng);
    beginPlayerTurn(false);
  }, delay + 150);
}

function enemyAct(enemy) {
  if (enemy.hp <= 0 || run.player.hp <= 0) return;
  const p = run.player;
  const poisonDmg = applyPoisonTick(enemy);
  if (poisonDmg > 0) {
    spawnFloater(enemyEl(enemy.uid), "-" + poisonDmg + " ☠", "poison");
    logCombat(enemy.name + " takes " + poisonDmg + " poison damage.");
    if (enemy.hp <= 0) { sfx.death(); renderCombat(); return; }
  }
  enemy.block = 0;
  const move = enemy.intent;
  if (move.kind === "attack") {
    const hits = move.hits || 1;
    for (let h = 0; h < hits; h++) {
      const dmg = attackDamage(move.dmg, enemy, p);
      const lost = dealDamage(p, dmg);
      spawnFloater(heroEl(), lost > 0 ? "-" + lost : "Blocked!", lost > 0 ? "hurt" : "blocked");
      if (lost > 0) sfx.hurt(); else sfx.block();
      if (hasRelic("thorn_cloak") && enemy.hp > 0) {
        enemy.hp = Math.max(0, enemy.hp - 3);
        spawnFloater(enemyEl(enemy.uid), "-3 🌵", "poison");
      }
    }
    const el = heroEl();
    if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
    logCombat(enemy.name + " uses " + move.label + "!");
  } else if (move.kind === "defend") {
    enemy.block += move.block;
    spawnFloater(enemyEl(enemy.uid), "+" + move.block + " 🛡", "blocked");
    logCombat(enemy.name + " gains " + move.block + " Block.");
  } else if (move.kind === "buff") {
    enemy.strength += move.strength;
    spawnFloater(enemyEl(enemy.uid), "+" + move.strength + " 💪", "heal");
    logCombat(enemy.name + " grows stronger!");
  } else {
    if (move.vuln) p.vuln += move.vuln;
    if (move.weak) p.weak += move.weak;
    if (move.poison) p.poison += move.poison;
    spawnFloater(heroEl(), move.label + "!", "hurt");
    sfx.poison();
    logCombat(enemy.name + " afflicts you: " + move.label + ".");
  }
  tickDownStatuses(enemy);
  renderCombat();
}

function usePotion(index) {
  const id = run.potions[index];
  if (!id) return;
  if (!combat) { showOverlay(`<h2>${POTION_DEFS[id].glyph} ${POTION_DEFS[id].name}</h2><p>${POTION_DEFS[id].text}</p><p>Potions are used during combat — click one there.</p><div class="row"><button class="big-btn" onclick="document.getElementById('overlay').classList.remove('open')">Close</button></div>`); return; }
  if (POTION_DEFS[id].needsTarget && livingEnemies(combat).length > 1) {
    armedPotionIndex = armedPotionIndex === index ? -1 : index;
    selectedHandIndex = -1;
    renderCombat();
    return;
  }
  applyPotion(index, livingEnemies(combat)[0] || null);
}

function applyPotion(index, target) {
  const id = run.potions[index];
  if (!id) return;
  run.potions.splice(index, 1);
  armedPotionIndex = -1;
  const p = run.player;
  if (id === "fire_flask" && target) { hitEnemy(target, 12); sfx.hit(); }
  if (id === "venom_vial" && target) { target.poison += 8; spawnFloater(enemyEl(target.uid), "+8 ☠", "poison"); sfx.poison(); }
  if (id === "guard_tonic") { p.block += 12; spawnFloater(heroEl(), "+12 🛡", "blocked"); sfx.block(); }
  if (id === "swift_elixir") { combat.energy += 2; drawCards(combat, 1, run.rng, shuffle); sfx.draw(); }
  logCombat("You used " + POTION_DEFS[id].name + ".");
  if (livingEnemies(combat).length === 0) { winCombat(); return; }
  renderCombat();
}

// ---------------------------------------------------------------- rewards
function winCombat() {
  combat.over = true;
  run.combatsWon += 1;
  const node = combat.node;
  if (hasRelic("blood_vial")) healUp(run.player, 4);
  if (node.kind === "boss") { endRun(true); return; }
  const baseGold = node.kind === "elite" ? 45 + Math.floor(run.rng() * 25) : 18 + Math.floor(run.rng() * 18);
  const gold = Math.round(baseGold * (hasRelic("golden_tooth") ? 1.5 : 1));
  run.gold += gold;
  sfx.coin(); sfx.reward();
  const choices = [...new Set(shuffle(rewardPool(), run.rng))].slice(0, 3);
  let bonusLine = "";
  if (node.kind === "elite") {
    const unowned = Object.keys(RELIC_DEFS).filter((id) => !hasRelic(id));
    if (unowned.length) {
      const relicId = pick(unowned, run.rng);
      gainRelic(relicId);
      bonusLine = `<p style="font-size:21px">Relic claimed: ${RELIC_DEFS[relicId].glyph} <b>${RELIC_DEFS[relicId].name}</b> — ${RELIC_DEFS[relicId].text}</p>`;
    }
  }
  if (run.rng() < 0.4 && run.potions.length < 3) {
    const potionId = pick(Object.keys(POTION_DEFS), run.rng);
    run.potions.push(potionId);
    bonusLine += `<p>Potion found: ${POTION_DEFS[potionId].glyph} <b>${POTION_DEFS[potionId].name}</b> — ${POTION_DEFS[potionId].text}</p>`;
  }
  renderTopbar();
  screenEl.innerHTML = `<div class="center-screen">
    <h2 style="font-size:44px;color:var(--ember2)">🏆 Victory!</h2>
    <p style="font-size:20px">Spoils: <b style="color:var(--gold)">🪙 +${gold} gold</b> &nbsp;·&nbsp; ❤ ${run.player.hp}/${run.player.maxHp} HP</p>
    ${bonusLine}
    <p style="font-size:19px;color:var(--dim)">Draft one card into your deck (${run.deck.length} cards) — or skip to keep it lean:</p>
    <div class="reward-cards">${choices.map((id) => cardHtml(id, { big: true, attrs: `data-reward="${id}"` })).join("")}</div>
    <button class="ghost-btn" id="skip-reward">Skip — take no card</button>
  </div>`;
  screenEl.querySelectorAll("[data-reward]").forEach((el) => {
    el.addEventListener("click", () => {
      run.deck.push(el.dataset.reward);
      sfx.reward();
      finishNode(node);
    });
  });
  document.getElementById("skip-reward").onclick = () => finishNode(node);
}

function gainRelic(relicId) {
  run.relics.push(relicId);
  if (relicId === "iron_heart") { run.player.maxHp += 12; healUp(run.player, 12); }
}

// ---------------------------------------------------------------- rooms
function showRest(node) {
  renderTopbar();
  const healAmount = Math.round(run.player.maxHp * 0.3);
  screenEl.innerHTML = `<div class="center-screen">
    <h2 style="font-size:42px;color:var(--ember2)">🔥 Rest Site</h2>
    <p style="font-size:19px;color:var(--dim)">A sheltered ember in the ash. ❤ ${run.player.hp}/${run.player.maxHp} HP · Deck of ${run.deck.length}</p>
    <div class="row">
      <button class="big-btn" id="rest-heal">😴 Rest — heal ${healAmount} HP</button>
      <button class="big-btn" id="rest-upgrade">🔨 Smith — upgrade a card</button>
    </div>
  </div>`;
  document.getElementById("rest-heal").onclick = () => {
    healUp(run.player, healAmount);
    sfx.reward();
    finishNode(node);
  };
  document.getElementById("rest-upgrade").onclick = () => {
    const upgradable = [...new Set(run.deck.filter((id) => !id.endsWith("+")))];
    screenEl.innerHTML = `<div class="center-screen">
      <h2 style="font-size:36px;color:var(--ember2)">🔨 Choose a card to upgrade</h2>
      <div class="reward-cards" style="flex-wrap:wrap;max-width:1100px">
        ${upgradable.map((id) => cardHtml(upgradedId(id), { attrs: `data-upgrade="${id}"` })).join("")}
      </div>
      <button class="ghost-btn" id="upgrade-back">← Back</button>
    </div>`;
    screenEl.querySelectorAll("[data-upgrade]").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = run.deck.indexOf(el.dataset.upgrade);
        if (idx >= 0) run.deck[idx] = upgradedId(el.dataset.upgrade);
        sfx.reward();
        finishNode(node);
      });
    });
    document.getElementById("upgrade-back").onclick = () => showRest(node);
  };
}

function showShop(node) {
  const cardChoices = shuffle(rewardPool(), run.rng).slice(0, 3)
    .map((id) => ({ kind: "card", id, price: cardDef(id).rarity === "rare" ? 150 : cardDef(id).rarity === "uncommon" ? 95 : 55 }));
  const unowned = Object.keys(RELIC_DEFS).filter((id) => !hasRelic(id));
  const relicOffer = unowned.length ? { kind: "relic", id: pick(unowned, run.rng), price: 160 } : null;
  const potionOffer = { kind: "potion", id: pick(Object.keys(POTION_DEFS), run.rng), price: 45 };
  const offers = [...cardChoices, ...(relicOffer ? [relicOffer] : []), potionOffer];
  const bought = new Set();

  function drawShop() {
    renderTopbar();
    const items = offers.map((offer, i) => {
      const sold = bought.has(i);
      const afford = run.gold >= offer.price;
      let face = "";
      if (offer.kind === "card") face = cardHtml(offer.id, { big: true });
      else if (offer.kind === "relic") face = `<div class="card card-power card-big"><div class="card-name">${RELIC_DEFS[offer.id].name}</div>
        <div class="card-art"><span class="card-glyph">${RELIC_DEFS[offer.id].glyph}</span></div>
        <div class="card-type">Relic</div><div class="card-text">${RELIC_DEFS[offer.id].text}</div></div>`;
      else face = `<div class="card card-skill card-big"><div class="card-name">${POTION_DEFS[offer.id].name}</div>
        <div class="card-art"><span class="card-glyph">${POTION_DEFS[offer.id].glyph}</span></div>
        <div class="card-type">Potion</div><div class="card-text">${POTION_DEFS[offer.id].text}</div></div>`;
      return `<div class="shop-item ${sold ? "sold" : ""}" data-offer="${i}">${face}
        <div class="price-tag">${sold ? "SOLD" : "🪙 " + offer.price + (afford ? "" : " (need more gold)")}</div></div>`;
    }).join("");
    screenEl.innerHTML = `<div class="center-screen">
      <h2 style="font-size:42px;color:var(--ember2)">🪙 The Ash Merchant</h2>
      <p style="font-size:19px;color:var(--dim)">"Fine wares for a doomed warden." You carry <b style="color:var(--gold)">🪙 ${run.gold} gold</b>.</p>
      <div class="shop-grid">${items}</div>
      <button class="big-btn" id="leave-shop">Leave the shop →</button>
    </div>`;
    screenEl.querySelectorAll("[data-offer]").forEach((el) => {
      el.addEventListener("click", () => {
        const i = Number(el.dataset.offer);
        const offer = offers[i];
        if (bought.has(i) || run.gold < offer.price) return;
        if (offer.kind === "potion" && run.potions.length >= 3) return;
        run.gold -= offer.price;
        bought.add(i);
        if (offer.kind === "card") run.deck.push(offer.id);
        if (offer.kind === "relic") gainRelic(offer.id);
        if (offer.kind === "potion") run.potions.push(offer.id);
        sfx.coin();
        drawShop();
      });
    });
    document.getElementById("leave-shop").onclick = () => finishNode(node);
  }
  drawShop();
}

const EVENTS = [
  {
    title: "❓ The Weeping Statue",
    body: "A stone warden weeps liquid ember. Drinking might mend you — or burn.",
    choices: [
      { label: "Drink deep (heal 14 HP)", apply() { healUp(run.player, 14); return "Warmth floods your limbs. +14 HP."; } },
      { label: "Pry out its ember eye (gain 70 gold, lose 6 HP)", apply() { run.gold += 70; run.player.hp = Math.max(1, run.player.hp - 6); return "The eye is solid gold. The statue does not forgive. +70 gold, -6 HP."; } },
      { label: "Walk away", apply() { return "Some doors stay shut."; } },
    ],
  },
  {
    title: "❓ Shrine of the First Flame",
    body: "An altar hums with old power. Offer a memory of a card, and it may return stronger.",
    choices: [
      { label: "Offer a card (upgrade a random card)", apply() {
          const plain = run.deck.filter((id) => !id.endsWith("+"));
          if (!plain.length) return "Nothing left to offer.";
          const id = pick(plain, run.rng);
          run.deck[run.deck.indexOf(id)] = upgradedId(id);
          return "The flame reforges your " + cardDef(id).name + " into " + cardDef(upgradedId(id)).name + "!";
        } },
      { label: "Offer gold (pay 50, gain a random relic)", apply() {
          if (run.gold < 50) return "The shrine ignores your empty purse.";
          const unowned = Object.keys(RELIC_DEFS).filter((id) => !hasRelic(id));
          if (!unowned.length) return "The shrine has nothing left to give.";
          run.gold -= 50;
          const relicId = pick(unowned, run.rng);
          gainRelic(relicId);
          return "Granted: " + RELIC_DEFS[relicId].glyph + " " + RELIC_DEFS[relicId].name + " — " + RELIC_DEFS[relicId].text;
        } },
      { label: "Walk away", apply() { return "The hum fades behind you."; } },
    ],
  },
  {
    title: "❓ A Gambler's Ghost",
    body: "\"One card, warden. Win and I'll double your purse. Lose... I keep a taste.\"",
    choices: [
      { label: "Gamble (50%: +80 gold, else -8 HP)", apply() {
          if (run.rng() < 0.5) { run.gold += 80; return "The ghost howls with laughter and pays up. +80 gold!"; }
          run.player.hp = Math.max(1, run.player.hp - 8);
          return "Cold fingers close on your heart. -8 HP.";
        } },
      { label: "Refuse and leave", apply() { return "\"Coward,\" the ghost sighs, already forgetting you."; } },
    ],
  },
];

function showEvent(node) {
  renderTopbar();
  const event = pick(EVENTS, run.rng);
  screenEl.innerHTML = `<div class="center-screen">
    <div class="panel" style="width:min(680px,92vw)">
      <h2>${event.title}</h2>
      <p>${event.body}</p>
      <div id="event-choices">${event.choices.map((c, i) => `<button class="choice-btn" data-choice="${i}">${c.label}</button>`).join("")}</div>
    </div>
  </div>`;
  screenEl.querySelectorAll("[data-choice]").forEach((el) => {
    el.addEventListener("click", () => {
      const result = event.choices[Number(el.dataset.choice)].apply();
      sfx.reward();
      renderTopbar();
      document.getElementById("event-choices").innerHTML =
        `<p style="font-size:19px">${escapeHtml(result)}</p>
         <button class="big-btn" id="event-leave">Continue →</button>`;
      document.getElementById("event-leave").onclick = () => finishNode(node);
    });
  });
}

// ---------------------------------------------------------------- run end
function endRun(won) {
  combat = null;
  renderTopbar();
  const minutes = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  if (won) sfx.reward(); else sfx.death();
  screenEl.innerHTML = `<div class="center-screen">
    <h1 class="game-title" style="font-size:58px">${won ? "👑 SOVEREIGN SLAIN!" : "💀 THE ASH CLAIMS YOU"}</h1>
    <div class="subtitle">${won ? "The road home is open. The ember endures." : "Another warden falls on the Ashen Road."}</div>
    <div class="panel"><h2>Run Summary — seed ${escapeHtml(run.seed)}</h2>
      <div class="summary-table">
        <div>Floors cleared <b>${run.floorsCleared} / ${run.map.floors}</b></div>
        <div>Combats won <b>${run.combatsWon}</b></div>
        <div>Final deck <b>${run.deck.length} cards</b></div>
        <div>Relics <b>${run.relics.length ? run.relics.map((id) => RELIC_DEFS[id].glyph).join(" ") : "none"}</b></div>
        <div>Cards played <b>${run.cardsPlayed}</b></div>
        <div>Damage dealt <b>${run.damageDealt}</b></div>
        <div>Gold held <b>🪙 ${run.gold}</b></div>
        <div>Time <b>${minutes} min</b></div>
      </div>
    </div>
    <div class="row">
      <button class="big-btn" id="again-btn">🔁 New Run (new seed)</button>
      <button class="ghost-btn" id="retry-btn">Retry seed ${escapeHtml(run.seed)}</button>
    </div>
  </div>`;
  document.getElementById("again-btn").onclick = () => startRun("EMBER-" + Math.floor(1000 + Math.random() * 9000));
  document.getElementById("retry-btn").onclick = () => startRun(run.seed);
}

// ---------------------------------------------------------------- input
document.addEventListener("keydown", (e) => {
  if (!combat || combat.over) return;
  if (e.key >= "1" && e.key <= "9") {
    const index = Number(e.key) - 1;
    if (index < combat.hand.length) clickHandCard(index);
  } else if (e.key === "e" || e.key === "E" || e.key === " ") {
    e.preventDefault();
    endPlayerTurn();
  } else if (e.key === "Escape") {
    selectedHandIndex = -1;
    armedPotionIndex = -1;
    hideOverlay();
    renderCombat();
  }
});

// ---------------------------------------------------------------- demo staging
// ?demo=combat|map|reward|boss&seed=XXX stages a representative state.
// Harmless in normal play (no parameter = title screen); used for screenshots.
function stageDemo(kind, seed) {
  run = newRun(seed || "EMBER-4213");
  run.gold = 137;
  run.relics = ["ember_idol", "war_drum"];
  run.potions = ["fire_flask", "guard_tonic"];
  run.deck = [...starterDeck(), "venom_dart", "twin_fangs", "fumes", "aegis_slam", "battle_rhythm", "crack_armor"];
  run.player.hp = 58;
  const firstColumn = run.map.columns[0];
  if (kind === "map") {
    run.currentNodeId = firstColumn[1].id;
    firstColumn[1].visited = true;
    const second = run.map.nodes[firstColumn[1].next[0]];
    run.currentNodeId = second.id;
    second.visited = true;
    showMap();
    return;
  }
  if (kind === "reward") {
    const node = firstColumn[0];
    run.currentNodeId = node.id;
    combat = createCombat(run.deck, [], run.rng, shuffle);
    combat.node = node;
    run.combatsWon = 3;
    winCombat();
    return;
  }
  // combat / boss: hand-picked showcase hand against telegraphed enemies
  const node = kind === "boss" ? run.map.nodes["boss"] : firstColumn[0];
  run.currentNodeId = node.id;
  const enemyIds = kind === "boss" ? ["ashen_sovereign"] : ["cinder_witch", "rust_golem"];
  startCombat(enemyIds, node);
  combat.hand = ["ember_chain", "venom_dart", "ash_guard", "aegis_slam", "twin_fangs"];
  combat.energy = 3;
  combat.discardPile = ["ember_strike", "cinder_toss"];
  run.player.block = 9;
  run.player.strength = 2;
  if (kind === "boss") {
    combat.enemies[0].hp = 121;
    combat.enemies[0].poison = 7;
    combat.enemies[0].vuln = 2;
    combat.enemies[0].intent = ENEMY_DEFS.ashen_sovereign.moves[2]; // Ashen Barrage 7x3
    bannerText = "👑 THE ASHEN SOVEREIGN 👑";
  } else {
    combat.enemies[0].poison = 5;
    combat.enemies[0].intent = ENEMY_DEFS.cinder_witch.moves[1]; // Ember Bolt 9
    combat.enemies[1].block = 8;
    combat.enemies[1].intent = ENEMY_DEFS.rust_golem.moves[0]; // Slam 12
    bannerText = "⚔ COMBAT — read the intents, plan the turn ⚔";
  }
  logCombat(kind === "boss"
    ? "The Sovereign telegraphs Ashen Barrage 7×3 — poison is ticking, block is up. Finish it!"
    : "Cinder Witch is poisoned. Rust Golem winds up a Slam — block or kill first?");
  renderCombat();
}

const params = new URLSearchParams(location.search);
if (params.get("demo")) stageDemo(params.get("demo"), params.get("seed"));
else showTitle();
