// world.js — builds the seeded pass: nine walled regions joined by eight
// passes in journey order, one quest, a true clue, gear before each gate,
// and the changed pass you must walk back through. No turns are taken here;
// rules.js moves things, render.js only draws what this file made.

import { BEASTS, GEAR, MAP_H, MAP_W, PLAYER, QUESTS, REGIONS } from './config.js';
import { makeRng } from './random.js';

export const key = (x, y) => `${x},${y}`;

/** Which of the nine regions a tile belongs to (1 = start, 9 = summit). */
export function regionAt(x, y) {
  const col = Math.min(2, Math.floor(x / 21));
  const row = Math.min(2, Math.floor(y / 9)); // 0 top, 2 bottom
  if (row === 2) return col + 1;
  if (row === 1) return 6 - col;
  return 7 + col;
}

/** Centre tile of a region, by journey number. */
export function regionCentre(n) {
  const layout = { 1: [0, 2], 2: [1, 2], 3: [2, 2], 4: [2, 1], 5: [1, 1], 6: [0, 1], 7: [0, 0], 8: [1, 0], 9: [2, 0] };
  const [col, row] = layout[n];
  return { x: col * 21 + 10, y: row * 9 + 4 };
}

const DOORS = [ // the eight passes, between consecutive regions
  { x: 20, y: 22 }, { x: 41, y: 22 }, { x: 52, y: 17 }, { x: 41, y: 13 },
  { x: 20, y: 13 }, { x: 10, y: 8 }, { x: 20, y: 4 }, { x: 41, y: 4 },
];

function scatter(state, rng, region, glyph, count, avoid) {
  const c = regionCentre(region);
  let placed = 0;
  for (let tries = 0; tries < 200 && placed < count; tries += 1) {
    const x = c.x + rng.int(-9, 9);
    const y = c.y + rng.int(-3, 3);
    if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) continue;
    if (regionAt(x, y) !== region || avoid.has(key(x, y))) continue;
    if (!['.', ',', ':', '='].includes(state.tiles[y][x])) continue;
    state.tiles[y][x] = glyph;
    placed += 1;
  }
}

/** Build a fresh run from a seed. The same seed always builds the same pass. */
export function buildWorld(seedText) {
  const seed = String(seedText ?? '7');
  const rng = makeRng(seed);
  const questKind = ['relic', 'curse', 'beast'][rng.int(0, 2)];
  const tiles = [];
  for (let y = 0; y < MAP_H; y += 1) {
    const row = [];
    for (let x = 0; x < MAP_W; x += 1) row.push(REGIONS[regionAt(x, y) - 1].ground);
    tiles.push(row);
  }
  const state = {
    seed, rng, tiles, questKind, quest: QUESTS[questKind],
    turn: 0, phase: 'play', objectiveDone: false, changed: false,
    changedTiles: new Set(), log: [], kills: 0, shoveMode: false, braced: false,
    player: {
      x: 4, y: 22, hp: PLAYER.hp, maxHp: PLAYER.hp, breath: PLAYER.breath,
      maxBreath: PLAYER.breath, rations: PLAYER.rations, stones: PLAYER.stones,
      gear: new Set(), hasRelic: false,
    },
    enemies: [], items: [], clue: '', outcome: null,
  };

  // Region walls and the outer rim; the eight passes are cut back open below.
  for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) {
    if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) tiles[y][x] = '#';
    else if (x === 20 || x === 41 || y === 8 || y === 17) tiles[y][x] = '#';
  }

  // The walking path through every region centre, kept clear of scatter.
  const path = new Set();
  const carve = (x, y) => {
    if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) return;
    const region = regionAt(x, y);
    tiles[y][x] = region === 6 ? '=' : region === 7 ? ':' : '.';
    path.add(key(x, y));
  };
  for (let n = 1; n < 9; n += 1) {
    const a = regionCentre(n); const b = regionCentre(n + 1);
    let { x, y } = a;
    while (x !== b.x) { carve(x, y); x += Math.sign(b.x - x); }
    while (y !== b.y) { carve(x, y); y += Math.sign(b.y - y); }
    carve(x, y);
  }
  // A snow-blocked side path across Region 5: useless on the way up, and the
  // only way home once the avalanche takes the main path (see changePass).
  const c5 = regionCentre(5);
  for (let x = c5.x - 9; x <= c5.x + 9; x += 1) carve(x, c5.y - 3);
  for (let y = c5.y - 3; y <= c5.y; y += 1) { carve(c5.x - 9, y); carve(c5.x + 9, y); }
  for (let x = c5.x - 1; x <= c5.x + 1; x += 1) tiles[c5.y - 3][x] = 'S';

  // Gates: the chasm before Region 4 wants the Rope; the cave door before
  // Region 7 wants the Lantern. Ice and blizzard gate by harm, not by wall.
  tiles[17][52] = 'v'; tiles[17][51] = 'v'; tiles[17][53] = 'v';
  tiles[8][10] = 'D';
  for (const d of DOORS) path.add(key(d.x, d.y));

  // Terrain character per region, seeded but never on the path.
  const avoid = new Set([...path, key(4, 22), key(3, 22)]);
  scatter(state, rng, 1, 'T', 16, avoid); scatter(state, rng, 2, 'T', 8, avoid);
  scatter(state, rng, 2, '~', 10, avoid); scatter(state, rng, 3, '#', 10, avoid);
  scatter(state, rng, 3, ',', 14, avoid); scatter(state, rng, 4, 'T', 7, avoid);
  scatter(state, rng, 4, ',', 12, avoid); scatter(state, rng, 5, 'T', 8, avoid);
  scatter(state, rng, 5, '"', 8, avoid); scatter(state, rng, 6, '#', 9, avoid);
  scatter(state, rng, 6, '=', 40, avoid); scatter(state, rng, 7, '#', 14, avoid);
  scatter(state, rng, 8, 'S', 12, avoid); scatter(state, rng, 9, '#', 8, avoid);
  scatter(state, rng, 9, ',', 8, avoid);

  // Cairn (home), clue stone, gear before its gate, food and stones.
  tiles[22][3] = 'A';
  tiles[20][regionCentre(2).x - 4] = '?';
  for (const [kind, gear] of Object.entries(GEAR)) {
    const c = regionCentre(gear.foundIn);
    const spot = { x: c.x + rng.int(-4, 4), y: c.y + (rng.chance(0.5) ? -2 : 2) };
    tiles[spot.y][spot.x] = REGIONS[gear.foundIn - 1].ground;
    state.items.push({ ...spot, kind, glyph: gear.glyph, name: gear.name });
  }
  for (const region of [2, 4, 6, 8]) {
    const c = regionCentre(region);
    tiles[c.y + 2][c.x - 6] = REGIONS[region - 1].ground;
    tiles[c.y - 2][c.x + 6] = REGIONS[region - 1].ground;
    state.items.push({ x: c.x - 6, y: c.y + 2, kind: 'ration', glyph: 'f', name: 'Ration' });
    state.items.push({ x: c.x + 6, y: c.y - 2, kind: 'stone', glyph: 'o', name: 'Throwing stone' });
  }

  // The quest waits on the summit, on cleared ground whatever the scatter did.
  const summit = regionCentre(9);
  tiles[summit.y][summit.x + 4] = '.';
  tiles[summit.y][summit.x + 3] = '.';
  if (questKind === 'relic') {
    state.items.push({ x: summit.x + 4, y: summit.y, kind: 'relic', glyph: '*', name: 'Sun Relic' });
  } else if (questKind === 'curse') {
    tiles[summit.y][summit.x + 4] = '&';
  }

  // Beasts, thicker and heavier the higher you climb.
  const roster = {
    1: [], 2: ['wolf'], 3: ['ram', 'wolf'], 4: ['ram', 'raven'],
    5: ['sentinel', 'wolf'], 6: ['wolf', 'ram'], 7: ['sentinel', 'raven'],
    8: ['wolf', 'sentinel'], 9: questKind === 'beast' ? [] : ['sentinel', 'wolf'],
  };
  let id = 0;
  const spawn = (kind, region, at) => {
    const c = regionCentre(region);
    let x = at?.x ?? c.x + rng.int(-7, 7);
    let y = at?.y ?? c.y + rng.int(-3, 3);
    for (let tries = 0; tries < 80 && !isOpen(state, x, y); tries += 1) {
      x = c.x + rng.int(-8, 8); y = c.y + rng.int(-3, 3);
    }
    const def = BEASTS[kind];
    state.enemies.push({
      id: id += 1, kind, glyph: def.glyph, name: def.name, x, y,
      hp: def.hp, maxHp: def.hp, dmg: def.dmg, intent: null, stunned: 0, cooldown: 0,
    });
  };
  for (const [region, kinds] of Object.entries(roster)) {
    for (const kind of kinds) spawn(kind, Number(region));
  }
  if (questKind === 'beast') {
    state.enemies.push({
      id: id += 1, kind: 'beast', glyph: 'B', name: 'Summit Beast',
      x: summit.x + 4, y: summit.y, hp: 14, maxHp: 14, dmg: 3,
      intent: null, stunned: 0, cooldown: 0,
    });
  }
  state.spawnBeast = spawn;

  // The elder's clue is generated from the actual pass, so it is always true.
  const weakness = {
    relic: 'the relic lies east of the summit centre, guarded',
    curse: 'touch the shrine (&) east of the summit centre to break it',
    beast: 'wound the Beast (B) until it flees — shoves into scree hurt it most',
  }[questKind];
  state.clue = `TRUE CLUE: ${weakness}. Rope (R2) crosses the chasm; Crampons (R5) `
    + 'hold on ice; Lantern (R6) opens the cave; Warm Cloak (R7) beats the blizzard.';
  state.log = [
    `Seed ${seed}. ${state.quest.title}.`,
    'Walk with arrows / WASD. Bump a beast to strike it.',
    'Read each beast\u2019s intent — then choose your answer.',
  ];
  return state;
}

/** Can a body stand here? Gear opens the chasm and the cave door for you. */
export function isOpen(state, x, y, isPlayer = false) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
  const t = state.tiles[y][x];
  if (['#', 'T', 'R', 'S', '&'].includes(t)) return false;
  if (t === 'v') return isPlayer && state.player.gear.has('rope');
  if (t === 'D') return isPlayer && state.player.gear.has('lantern');
  return true;
}

export function enemyAt(state, x, y) {
  return state.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y) ?? null;
}

/**
 * The return journey: once the quest is settled the pass changes behind you.
 * An avalanche seals Region 5's main path (the snow side path melts open),
 * the river rises, fresh wolves den in Regions 2 and 4, and pines fall in
 * Region 1. Changed tiles are marked so the screenshot — and the player —
 * can see exactly what is different.
 */
export function changePass(state) {
  if (state.changed) return;
  state.changed = true;
  const mark = (x, y, glyph) => {
    state.tiles[y][x] = glyph;
    state.changedTiles.add(key(x, y));
  };
  const c5 = regionCentre(5);
  for (let y = c5.y - 1; y <= c5.y + 1; y += 1) mark(c5.x, y, 'R'); // avalanche
  for (let x = c5.x - 1; x <= c5.x + 1; x += 1) mark(x, c5.y - 3, '.'); // side path melts
  const c2 = regionCentre(2);
  for (let y = c2.y - 3; y <= c2.y + 3; y += 1) {
    if (y !== c2.y + 2 && state.tiles[y][c2.x] === '.') mark(c2.x, y, '~'); // river rises
  }
  mark(8, 20, 'T'); mark(9, 20, 'T'); mark(8, 21, 'T'); // fallen pines, Region 1
  state.spawnBeast('wolf', 4);
  state.spawnBeast('wolf', 2);
  state.log.unshift('THE PASS HAS CHANGED: avalanche in Region 5, river risen, wolves returned.');
}
