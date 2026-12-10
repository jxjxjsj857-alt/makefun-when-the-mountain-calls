// config.js — the pass's fixed vocabulary: map size, the nine regions in journey
// order, the gear that gates danger, the beasts, and the three quests a seed can set.
// Everything seeded or stateful lives in world.js / rules.js; this file never changes
// during a run, so the panel, the legend and the clue all read the same words.

export const MAP_W = 63; // 3 regions across, 21 tiles each
export const MAP_H = 27; // 3 regions down, 9 tiles each
export const REGION_W = 21;
export const REGION_H = 9;

// Regions are numbered in the order you walk them: along the bottom row, back
// along the middle, then along the top to the summit. regionAt() in world.js
// turns a tile into one of these numbers.
export const REGIONS = [
  { n: 1, name: 'Pine Gate', ground: '.', tint: '#16241a' },
  { n: 2, name: 'River Ford', ground: '.', tint: '#14222b' },
  { n: 3, name: 'Scree Slope', ground: ',', tint: '#241f16' },
  { n: 4, name: 'Windy Ridge', ground: '.', tint: '#1b1e2b' },
  { n: 5, name: 'Old Shrine', ground: '.', tint: '#231a24' },
  { n: 6, name: 'The Glacier', ground: '=', tint: '#152631' },
  { n: 7, name: 'Dark Cave', ground: ':', tint: '#101014' },
  { n: 8, name: 'Blizzard Col', ground: '.', tint: '#1a2433' },
  { n: 9, name: 'The Summit', ground: '.', tint: '#2a2113' },
];

// Gear found in the pass. Each piece opens one named danger; the panel lists
// them as a checklist so a blocked gate always says what would open it.
export const GEAR = {
  rope: {
    glyph: '/', name: 'Rope', foundIn: 2,
    opens: 'cross the chasm to Region 4',
    detail: 'Rope: chasms (v) become crossable, slowly.',
  },
  crampons: {
    glyph: 'c', name: 'Crampons', foundIn: 5,
    opens: 'hold on Region 6 glacier ice',
    detail: 'Crampons: ice (=) no longer slides you.',
  },
  lantern: {
    glyph: 'L', name: 'Lantern', foundIn: 6,
    opens: 'enter the Dark Cave, Region 7',
    detail: 'Lantern: the cave door (D) opens; beasts there are seen.',
  },
  cloak: {
    glyph: 'C', name: 'Warm Cloak', foundIn: 7,
    opens: 'cross Region 8 blizzard unharmed',
    detail: 'Warm Cloak: blizzard cold cannot bite you.',
  },
};

// Ordinary beasts. `intent` is the telegraphed move the panel warns about:
// the whole tactical game is reading it one turn early and choosing an answer.
export const BEASTS = {
  wolf: {
    glyph: 'w', name: 'Wolf', hp: 4, dmg: 2, intent: 'LUNGE',
    tell: 'crouches, eyes fixed — it will lunge 2 tiles in a straight line',
  },
  ram: {
    glyph: 'r', name: 'Crag Ram', hp: 6, dmg: 3, intent: 'CHARGE',
    tell: 'paws the stone — it will charge in a straight line until it hits something',
  },
  sentinel: {
    glyph: 's', name: 'Stone Sentinel', hp: 8, dmg: 4, intent: 'SLAM',
    tell: 'raises both arms — it will slam the tile it faces for heavy damage',
  },
  raven: {
    glyph: 'v', name: 'Thief Raven', hp: 3, dmg: 1, intent: 'SNATCH',
    tell: 'tilts its head at your pack — it will dive in and steal a ration or a stone',
  },
};

// Exactly one quest per seed. All three end the same way: settle it at the
// summit, then walk the changed pass back to the cairn in Region 1.
export const QUESTS = {
  relic: {
    title: 'Recover the Relic',
    goal: 'Take the Sun Relic (*) from the summit shrine and bring it back to the cairn (A) in Region 1.',
    doneText: 'The Sun Relic is in your pack. Now get it home.',
  },
  curse: {
    title: 'Break the Curse',
    goal: 'Reach the cursed shrine (&) on the summit, break the curse by touching it, and return to the cairn (A) in Region 1.',
    doneText: 'The curse breaks like ice on a lake. Now get home.',
  },
  beast: {
    title: 'Drive Out the Beast',
    goal: 'Drive the Summit Beast (B) from its lair — wound it until it flees — then return to the cairn (A) in Region 1.',
    doneText: 'The Beast flees over the far ridge. Now get home.',
  },
};

export const PLAYER = { hp: 14, breath: 6, rations: 3, stones: 4, strike: 2 };
export const CREDITS = 'Credits: ASCII art & code original, drawn in code for this game. No external assets; no libraries.';
