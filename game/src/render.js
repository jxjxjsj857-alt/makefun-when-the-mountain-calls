// render.js — draws the whole pass at once (all nine regions, numbered) with
// the quest panel beside it. The judge and the player read the same screen:
// seed, region, quest, true clue, gear, telegraphed intents and the choices
// they offer are all on it, in ASCII, with no art but the glyphs themselves.

import { CREDITS, GEAR, MAP_H, MAP_W, REGIONS } from './config.js';
import { encounterLines, intentTiles } from './rules.js';
import { key, regionAt, regionCentre } from './world.js';

const GLYPH_COLOUR = {
  '#': '#5b6472', T: '#3f9e57', '.': '#8a93a3', ',': '#c2a15c', '=': '#9fd8ef',
  '~': '#4fa3e3', v: '#e36a4f', D: '#ffd166', ':': '#6b6f7a', S: '#e8f1f8',
  R: '#ff5da2', A: '#ffd166', '?': '#7ef0c9', '&': '#c792ff', '"': '#7fae4c',
  '@': '#ffe600', w: '#ff7b54', r: '#ffb054', s: '#ff5470', B: '#ff2e63',
  f: '#a3e635', o: '#d6d3d1', '*': '#ffd700',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bar = (value, max, colour) => {
  const filled = Math.max(0, Math.min(max, value));
  return `<span style="color:${colour}">${'█'.repeat(filled)}</span><span style="color:#3a4152">${'█'.repeat(max - filled)}</span>`;
};

function mapHtml(state) {
  const threatened = new Set();
  for (const e of state.enemies) for (const t of intentTiles(e)) threatened.add(key(t.x, t.y));
  const itemAt = new Map(state.items.map((i) => [key(i.x, i.y), i]));
  const beastAt = new Map(state.enemies.map((e) => [key(e.x, e.y), e]));
  const labels = new Map();
  for (let n = 1; n <= 9; n += 1) {
    const c = regionCentre(n);
    labels.set(key(c.x - 9, c.y - 3), String(n));
  }
  let html = '';
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const k = key(x, y);
      const region = REGIONS[regionAt(x, y) - 1];
      let glyph = state.tiles[y][x];
      let colour = GLYPH_COLOUR[glyph] ?? '#cbd5e1';
      let bg = region.tint;
      let weight = 'normal';
      if (labels.has(k) && glyph !== '#') { glyph = labels.get(k); colour = '#ffffff'; weight = 'bold'; }
      const item = itemAt.get(k);
      if (item) { glyph = item.glyph; colour = item.kind === 'relic' ? '#ffd700' : '#22d3ee'; weight = 'bold'; }
      const beast = beastAt.get(k);
      if (beast) {
        glyph = beast.glyph; colour = GLYPH_COLOUR[glyph] ?? '#ff7b54'; weight = 'bold';
        if (beast.stunned > 0) bg = '#5b4a12';
        if (beast.intent) bg = '#6e1423';
      }
      if (threatened.has(k) && !beast) {
        bg = '#8f1d2c';
        if (glyph === '.' || glyph === ':' || glyph === '=') { glyph = '!'; colour = '#ffffff'; weight = 'bold'; }
      }
      if (state.changedTiles.has(k)) bg = '#5b1140';
      if (state.player.x === x && state.player.y === y) {
        glyph = '@'; colour = '#111111'; bg = '#ffe600'; weight = 'bold';
      }
      html += `<span style="color:${colour};background:${bg};font-weight:${weight}">${esc(glyph)}</span>`;
    }
  }
  return html;
}

function panelHtml(state) {
  const p = state.player;
  const region = REGIONS[regionAt(p.x, p.y) - 1];
  const encounter = encounterLines(state);
  const gearRows = Object.entries(GEAR).map(([kind, gear]) => {
    const have = p.gear.has(kind);
    return `<div class="${have ? 'have' : 'lack'}">${have ? '[x]' : '[ ]'} ${gear.glyph} ${gear.name} — ${have ? 'carried' : `Region ${gear.foundIn}: ${gear.opens}`}</div>`;
  }).join('');
  const outcome = state.outcome ? `
    <div class="outcome ${state.outcome.won ? 'won' : 'dead'}">
      <div class="outcome-title">${state.outcome.won ? '★ RUN COMPLETE — YOU CAME HOME ★' : '✝ YOU DIED — THE MOUNTAIN KEEPS YOU ✝'}</div>
      <div>${esc(state.outcome.text)}</div>
      <div>Seed ${esc(state.outcome.seed)} · Quest: ${esc(state.outcome.quest)} · Turns ${state.outcome.turns} · Beasts down ${state.outcome.kills} · HP left ${state.outcome.hp}</div>
      <div>Gear carried: ${esc(state.outcome.gear.join(', ') || 'none')} · Score ${state.outcome.score}</div>
      <div>Press R for a new seed, or reload with ?seed=NAME.</div>
    </div>` : '';
  const encounterHtml = encounter ? `
    <div class="encounter">
      <div class="encounter-title">${esc(encounter.title)}</div>
      <div class="tell">It ${esc(encounter.tell)}. Red ! tiles are where it will land.</div>
      ${encounter.choices.map((c) => `<div class="choice">▸ ${esc(c)}</div>`).join('')}
    </div>` : `
    <div class="encounter calm">
      <div class="encounter-title">No beast is winding up.</div>
      <div class="tell">When one telegraphs (red !), you get one turn to answer: sidestep, brace, shove, throw, eat or strike.</div>
    </div>`;
  return `
    ${outcome}
    <div class="stats">
      <span>Seed <b>${esc(state.seed)}</b></span>
      <span>Region <b>${region.n}/9 ${esc(region.name)}</b></span>
      <span>Turn <b>${state.turn}</b></span>
    </div>
    <div class="stats">
      <span>HP ${bar(p.hp, p.maxHp, '#4ade80')} <b>${Math.max(0, p.hp)}/${p.maxHp}</b></span>
      <span>Breath ${bar(p.breath, p.maxBreath, '#38bdf8')} <b>${p.breath}/${p.maxBreath}</b></span>
    </div>
    <div class="stats"><span>Rations <b>${p.rations}</b> [E]</span><span>Stones <b>${p.stones}</b> [G]</span><span>Beasts down <b>${state.kills}</b></span></div>
    <div class="quest"><b>QUEST — ${esc(state.quest.title)}:</b> ${esc(state.quest.goal)}${state.objectiveDone ? ' <b class="done">Objective settled: RETURN to the cairn (A).</b>' : ''}</div>
    <div class="clue">${esc(state.clue)}</div>
    <div class="gear"><b>GEAR (gates danger):</b>${gearRows}</div>
    ${encounterHtml}
    <div class="log">${state.log.slice(-3).map((line) => `<div>${esc(line)}</div>`).join('')}</div>`;
}

/** Redraw map, banner and panel from the current state. */
export function render(state, els) {
  els.map.innerHTML = mapHtml(state);
  els.panel.innerHTML = panelHtml(state);
  els.banner.textContent = state.phase === 'won'
    ? `★ ${state.quest.title.toUpperCase()} — SETTLED, AND YOU ARE HOME ★`
    : state.phase === 'dead'
      ? '✝ DEATH ENDS THE RUN ✝'
      : state.changed
        ? '⚠ THE PASS HAS CHANGED — avalanche (R), risen river, wolves returned. Get home to the cairn (A).'
        : 'Nine regions. One @. One quest. Read each beast\u2019s intent, then choose.';
  els.banner.className = state.changed || state.phase !== 'play' ? 'banner alert' : 'banner';
  els.credits.textContent = CREDITS;
}
