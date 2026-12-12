// Seeded run map: a branching road of rooms that ends at the boss.
// Columns are floors; each node links forward to one or two nodes in the
// next column, so every run offers real route choices (risk an elite for a
// relic, detour to a shop, rest before the boss...).

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Small deterministic PRNG (mulberry32) so a seed always builds the same run.
export function makeRng(seedText) {
  let a = hashSeed(seedText);
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

export function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

export const NODE_KINDS = {
  combat: { icon: "⚔", label: "Combat", blurb: "Fight for gold and a card." },
  elite:  { icon: "💀", label: "Elite", blurb: "A brutal fight. Win a relic." },
  rest:   { icon: "🔥", label: "Rest Site", blurb: "Heal, or upgrade a card." },
  shop:   { icon: "🪙", label: "Merchant", blurb: "Buy cards, relics and potions." },
  event:  { icon: "❓", label: "Unknown", blurb: "Something waits in the ash." },
  boss:   { icon: "👑", label: "BOSS", blurb: "The Ashen Sovereign. End the run." },
  start:  { icon: "🚩", label: "Start", blurb: "Where the descent begins." },
};

const FLOORS = 9; // columns before the boss column

function kindForFloor(floor, rng) {
  if (floor === 0) return "combat";
  if (floor === FLOORS - 1) return rng() < 0.6 ? "rest" : "shop";
  const roll = rng();
  if (floor >= 3 && roll < 0.16) return "elite";
  if (roll < 0.30) return "event";
  if (roll < 0.42) return "rest";
  if (roll < 0.54) return "shop";
  return "combat";
}

export function generateMap(rng) {
  const columns = [];
  let serial = 0;
  for (let floor = 0; floor < FLOORS; floor++) {
    const count = floor === 0 ? 3 : 2 + Math.floor(rng() * 3); // 2..4
    const column = [];
    for (let row = 0; row < count; row++) {
      serial += 1;
      column.push({
        id: "n" + serial,
        floor,
        row,
        rows: count,
        kind: kindForFloor(floor, rng),
        next: [],
        visited: false,
      });
    }
    columns.push(column);
  }
  const boss = { id: "boss", floor: FLOORS, row: 0, rows: 1, kind: "boss", next: [], visited: false };
  columns.push([boss]);

  // Link each node to the nearest node(s) in the next column.
  for (let floor = 0; floor < FLOORS; floor++) {
    const here = columns[floor];
    const ahead = columns[floor + 1];
    for (const node of here) {
      const myPos = here.length === 1 ? 0.5 : node.row / (here.length - 1);
      const sorted = ahead.slice().sort((a, b) => {
        const pa = ahead.length === 1 ? 0.5 : a.row / (ahead.length - 1);
        const pb = ahead.length === 1 ? 0.5 : b.row / (ahead.length - 1);
        return Math.abs(pa - myPos) - Math.abs(pb - myPos);
      });
      node.next.push(sorted[0].id);
      if (sorted.length > 1 && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // Guarantee every node ahead is reachable from somewhere.
    for (const target of ahead) {
      const linked = here.some((n) => n.next.includes(target.id));
      if (!linked) {
        const donor = here[Math.floor(rng() * here.length)];
        donor.next.push(target.id);
      }
    }
  }
  const nodes = {};
  for (const column of columns) for (const node of column) nodes[node.id] = node;
  return { columns, nodes, floors: FLOORS + 1 };
}
