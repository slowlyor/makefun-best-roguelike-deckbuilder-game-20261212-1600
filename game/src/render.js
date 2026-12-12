// Rendering helpers for Emberfall: card faces, enemy portraits drawn as
// inline SVG, status chips and the branching run map. Pure string builders;
// main.js owns state and event wiring.

import { cardDef } from "./cards.js";
import { intentSummary } from "./enemies.js";
import { NODE_KINDS } from "./map.js";

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

const RARITY_LABEL = { starter: "Starter", common: "Common", uncommon: "Uncommon", rare: "Rare" };

// One playable card face. `opts`: playable, selected, costOverride, big.
export function cardHtml(cardId, opts) {
  const def = cardDef(cardId);
  const o = opts || {};
  const cost = o.costOverride != null ? o.costOverride : def.cost;
  const classes = ["card", "card-" + def.type, "rarity-" + def.rarity];
  if (o.playable) classes.push("playable");
  if (o.unplayable) classes.push("unplayable");
  if (o.selected) classes.push("selected");
  if (o.big) classes.push("card-big");
  const keywords = [];
  if (def.exhaust) keywords.push("Exhaust");
  if (def.retain) keywords.push("Retain");
  return `<div class="${classes.join(" ")}" data-card="${escapeHtml(cardId)}" ${o.attrs || ""} title="${escapeHtml(def.name)} — ${escapeHtml(def.text)}">
    <div class="card-cost ${cost < def.cost ? "cost-discounted" : ""}">${cost}</div>
    <div class="card-name">${escapeHtml(def.name)}</div>
    <div class="card-art"><span class="card-glyph">${def.glyph}</span></div>
    <div class="card-type">${def.type} · ${RARITY_LABEL[def.rarity]}</div>
    <div class="card-text">${escapeHtml(def.text)}</div>
    ${keywords.length ? `<div class="card-keywords">${keywords.join(" · ")}</div>` : ""}
  </div>`;
}

// Hand-drawn-ish enemy portraits: layered SVG shapes tinted per enemy.
export function enemyPortrait(enemy) {
  const h = enemy.hue;
  const body = `hsl(${h} 45% 32%)`;
  const dark = `hsl(${h} 50% 18%)`;
  const glow = `hsl(${h} 90% 65%)`;
  const eyes = `<circle cx="42" cy="46" r="5" fill="${glow}"/><circle cx="58" cy="46" r="5" fill="${glow}"/>`;
  const shapes = {
    imp: `<path d="M50 12 L62 34 L78 26 L70 48 Q76 78 50 90 Q24 78 30 48 L22 26 L38 34 Z" fill="${body}"/>
          <path d="M38 62 Q50 70 62 62 L58 72 Q50 66 42 72 Z" fill="${dark}"/>${eyes}`,
    hound: `<path d="M18 58 Q14 34 40 30 L58 16 L66 30 Q88 34 86 56 L74 60 Q78 84 60 90 L40 90 Q24 82 26 64 Z" fill="${body}"/>
            <path d="M58 16 L50 4 L70 8 Z" fill="${dark}"/><circle cx="62" cy="44" r="5" fill="${glow}"/>
            <path d="M74 58 L88 62 L76 70 Z" fill="${dark}"/>`,
    witch: `<path d="M50 6 L78 44 L22 44 Z" fill="${dark}"/><ellipse cx="50" cy="46" rx="34" ry="7" fill="${dark}"/>
            <path d="M34 50 Q50 40 66 50 L74 92 L26 92 Z" fill="${body}"/>${eyes}
            <path d="M42 66 Q50 72 58 66" stroke="${glow}" stroke-width="3" fill="none"/>`,
    golem: `<rect x="26" y="26" width="48" height="52" rx="10" fill="${body}"/>
            <rect x="10" y="40" width="16" height="40" rx="7" fill="${dark}"/>
            <rect x="74" y="40" width="16" height="40" rx="7" fill="${dark}"/>
            <path d="M32 26 L44 10 L58 22 L68 12 L72 26 Z" fill="${dark}"/>${eyes}
            <rect x="40" y="64" width="20" height="5" rx="2" fill="${glow}"/>`,
    moth: `<ellipse cx="26" cy="44" rx="22" ry="30" fill="${body}" transform="rotate(-24 26 44)"/>
           <ellipse cx="74" cy="44" rx="22" ry="30" fill="${body}" transform="rotate(24 74 44)"/>
           <ellipse cx="50" cy="56" rx="13" ry="30" fill="${dark}"/>
           <path d="M44 28 Q34 12 24 10 M56 28 Q66 12 76 10" stroke="${glow}" stroke-width="3" fill="none"/>${eyes}`,
    knight: `<path d="M32 88 L36 44 Q50 34 64 44 L68 88 Z" fill="${body}"/>
             <path d="M36 40 Q36 14 50 12 Q64 14 64 40 L58 46 L42 46 Z" fill="${dark}"/>
             <rect x="47" y="24" width="6" height="18" fill="${glow}"/>
             <path d="M50 12 Q66 2 74 12 Q62 16 54 20 Z" fill="${glow}"/>
             <path d="M70 50 L88 44 L86 78 L70 86 Z" fill="${dark}"/>`,
    sovereign: `<path d="M24 92 L32 40 Q50 28 68 40 L76 92 Z" fill="${body}"/>
                <path d="M30 34 L38 12 L47 28 L50 8 L53 28 L62 12 L70 34 Q50 42 30 34 Z" fill="${glow}"/>
                <circle cx="50" cy="52" r="15" fill="${dark}"/>${eyes.replaceAll('cy="46"', 'cy="50"')}
                <path d="M38 74 Q50 82 62 74" stroke="${glow}" stroke-width="3" fill="none"/>`,
  };
  return `<svg class="enemy-svg" viewBox="0 0 100 100" aria-hidden="true">${shapes[enemy.shape] || shapes.imp}</svg>`;
}

export function heroPortrait() {
  return `<svg class="enemy-svg hero-svg" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M28 92 L36 46 Q50 36 64 46 L72 92 Z" fill="#7a3b1e"/>
    <path d="M34 44 Q34 16 50 14 Q66 16 66 44 Q58 36 50 36 Q42 36 34 44 Z" fill="#3a2a3f"/>
    <circle cx="43" cy="34" r="3.5" fill="#ffd9a0"/><circle cx="57" cy="34" r="3.5" fill="#ffd9a0"/>
    <path d="M72 30 L90 12 L84 34 L76 44 Z" fill="#c8d4e8"/>
    <circle cx="50" cy="62" r="9" fill="#ff8a3c"/><circle cx="50" cy="62" r="4.5" fill="#ffe3b3"/>
    <path d="M22 56 L34 50 L34 78 L22 84 Z" fill="#4a3a5e"/>
  </svg>`;
}

export function statusChips(fighter) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="chip chip-block" title="Block: prevents damage">🛡 ${fighter.block}</span>`);
  if (fighter.strength) chips.push(`<span class="chip chip-str" title="Strength: attacks deal more">💪 ${fighter.strength}</span>`);
  if (fighter.poison > 0) chips.push(`<span class="chip chip-poison" title="Poison: loses HP each turn">☠ ${fighter.poison}</span>`);
  if (fighter.vuln > 0) chips.push(`<span class="chip chip-vuln" title="Vulnerable: takes 50% more attack damage">💔 ${fighter.vuln}</span>`);
  if (fighter.weak > 0) chips.push(`<span class="chip chip-weak" title="Weak: deals 25% less attack damage">🌀 ${fighter.weak}</span>`);
  return chips.join("");
}

export function enemyHtml(enemy, opts) {
  const o = opts || {};
  const intent = intentSummary(enemy);
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const dead = enemy.hp <= 0;
  const classes = ["enemy"];
  if (enemy.elite) classes.push("enemy-elite");
  if (enemy.boss) classes.push("enemy-boss");
  if (dead) classes.push("enemy-dead");
  if (o.targetable && !dead) classes.push("enemy-targetable");
  return `<div class="${classes.join(" ")}" data-enemy="${enemy.uid}">
    <div class="intent" title="${escapeHtml(intent.title || "")}"><span class="intent-icon">${intent.icon}</span> ${escapeHtml(intent.text)}</div>
    <div class="enemy-name">${escapeHtml(enemy.name)}${enemy.elite ? " · ELITE" : ""}${enemy.boss ? " · BOSS" : ""}</div>
    <div class="enemy-art">${enemyPortrait(enemy)}</div>
    <div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div><span class="hptext">${enemy.hp} / ${enemy.maxHp} HP</span></div>
    <div class="chips">${statusChips(enemy)}</div>
  </div>`;
}

// The branching map as one SVG: paths first, then clickable room nodes.
export function mapHtml(map, currentId, reachableIds) {
  const colW = 118;
  const rowH = 104;
  const width = map.columns.length * colW + 40;
  const height = 4 * rowH + 30;
  const pos = (node) => {
    const x = 50 + node.floor * colW;
    const spread = (node.rows - 1) * rowH;
    const y = height / 2 - spread / 2 + node.row * rowH;
    return { x, y };
  };
  let paths = "";
  for (const column of map.columns) {
    for (const node of column) {
      const from = pos(node);
      for (const nextId of node.next) {
        const to = pos(map.nodes[nextId]);
        const hot = node.id === currentId && reachableIds.includes(nextId);
        paths += `<path class="map-path ${hot ? "map-path-hot" : ""} ${node.visited ? "map-path-done" : ""}"
          d="M ${from.x} ${from.y} C ${from.x + 44} ${from.y}, ${to.x - 44} ${to.y}, ${to.x} ${to.y}" />`;
      }
    }
  }
  let nodes = "";
  for (const column of map.columns) {
    for (const node of column) {
      const p = pos(node);
      const kind = NODE_KINDS[node.kind];
      const reachable = reachableIds.includes(node.id);
      const isCurrent = node.id === currentId;
      const cls = ["map-node", "node-" + node.kind];
      if (reachable) cls.push("node-reachable");
      if (isCurrent) cls.push("node-current");
      if (node.visited && !isCurrent) cls.push("node-visited");
      nodes += `<g class="${cls.join(" ")}" data-node="${node.id}" transform="translate(${p.x},${p.y})">
        <circle r="${node.kind === "boss" ? 34 : 27}"></circle>
        <text class="node-icon" y="7">${kind.icon}</text>
        <text class="node-label" y="${node.kind === "boss" ? 52 : 45}">${kind.label}</text>
      </g>`;
    }
  }
  return `<svg class="map-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Run map">${paths}${nodes}</svg>`;
}

export function deckListHtml(deckIds) {
  const counts = {};
  for (const id of deckIds) counts[id] = (counts[id] || 0) + 1;
  return Object.entries(counts)
    .sort((a, b) => cardDef(a[0]).name.localeCompare(cardDef(b[0]).name))
    .map(([id, n]) => `<div class="deck-row">${cardHtml(id, {})}<span class="deck-count">×${n}</span></div>`)
    .join("");
}
