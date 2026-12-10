// shots.js — the four screenshot scenes behind ?shot=start|encounter|return|end.
// Each stages a real run state (same world builder, same intent rules, same
// renderer) at the moment that best shows one part of the game: the whole
// pass with a charge telegraphed, an ordinary encounter's choices, the changed
// pass on the way home, and the run's outcome at the cairn.

import { act, decideIntents } from './rules.js';
import { changePass, regionCentre } from './world.js';

function place(state, kind, x, y) {
  const enemy = state.enemies.find((e) => e.kind === kind);
  if (enemy) {
    enemy.x = x; enemy.y = y; enemy.intent = null; enemy.cooldown = 0; enemy.stunned = 0;
    if (['#', 'T', 'S'].includes(state.tiles[y][x])) state.tiles[y][x] = '.';
  }
  return enemy;
}

function quietOthers(state, keep) {
  for (const e of state.enemies) {
    if (!keep.includes(e)) { e.intent = null; e.cooldown = 99; }
  }
}

function give(state, gear, stats) {
  for (const g of gear) state.player.gear.add(g);
  // Carried gear is no longer lying in the pass; neither is a taken relic.
  state.items = state.items.filter((i) => !gear.includes(i.kind)
    && !(stats.hasRelic && i.kind === 'relic'));
  Object.assign(state.player, stats);
}

/** Stage `state` for the named screenshot; unknown names stage the start. */
export function stageShot(name, state) {
  const p = state.player;
  if (name === 'encounter') {
    const c = regionCentre(5);
    p.x = c.x; p.y = c.y;
    give(state, ['rope', 'crampons'], { hp: 9, breath: 4, rations: 2, stones: 2 });
    state.turn = 74;
    const sentinel = place(state, 'sentinel', c.x + 1, c.y);
    const wolf = place(state, 'wolf', c.x, c.y - 3);
    quietOthers(state, [sentinel, wolf]);
    state.log = ['Region 5, Old Shrine. Two beasts wind up at once.', 'The sentinel will slam; the wolf will lunge. One turn, one answer.'];
    decideIntents(state);
  } else if (name === 'return') {
    const c = regionCentre(5);
    p.x = c.x - 3; p.y = c.y - 3; // on the melted side path, above the avalanche
    give(state, ['rope', 'crampons', 'lantern', 'cloak'], { hp: 8, breath: 5, rations: 1, stones: 2, hasRelic: state.questKind === 'relic' });
    state.turn = 121; state.kills = 4;
    state.objectiveDone = true;
    changePass(state);
    const wolf = place(state, 'wolf', c.x, c.y - 3);
    quietOthers(state, [wolf]);
    state.log.push('Avalanche (R) seals the main path. The side path melted open — take it home.');
    decideIntents(state);
  } else if (name === 'end') {
    give(state, ['rope', 'crampons', 'lantern', 'cloak'], { hp: 7, breath: 3, rations: 1, stones: 1, hasRelic: state.questKind === 'relic' });
    state.turn = 148; state.kills = 5;
    state.objectiveDone = true;
    changePass(state);
    quietOthers(state, []);
    p.x = 4; p.y = 22;
    act(state, { type: 'move', dx: -1, dy: 0 }); // step onto the cairn: the real win rule
  } else {
    // start / cover: Region 3, rope in hand, a ram lining up its charge.
    const c = regionCentre(3);
    p.x = c.x; p.y = c.y;
    give(state, ['rope'], { hp: 12, breath: 5, rations: 3, stones: 3 });
    state.turn = 38;
    const ram = place(state, 'ram', c.x + 3, c.y);
    const wolf = place(state, 'wolf', c.x - 4, c.y - 3);
    quietOthers(state, [ram, wolf]);
    state.log = [
      `Seed ${state.seed}. ${state.quest.title}. Rope found in Region 2.`,
      'Region 3, Scree Slope: the ram paws the stone, lining up a charge.',
    ];
    decideIntents(state);
  }
  return state;
}
