// rules.js — keyboard turns and the tactical heart of the game. Every beast
// telegraphs its next move one turn early (its intent); your answer — sidestep,
// brace, shove it into bad ground, throw a stone to interrupt, eat and take
// the hit, or strike first — is the choice each ordinary encounter asks for.

import { BEASTS, GEAR } from './config.js';
import { changePass, enemyAt, isOpen, regionAt } from './world.js';

const HAZARDS = { ',': 'scree', '"': 'thorns', '~': 'the river', '=': 'the ice', ':': 'the cave floor' };

function say(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.splice(0, state.log.length - 6);
}

function hurtPlayer(state, dmg, source) {
  const dealt = state.braced ? Math.floor(dmg / 2) : dmg;
  state.player.hp -= dealt;
  say(state, `${source} hits you for ${dealt}${state.braced ? ' (braced)' : ''}. HP ${Math.max(0, state.player.hp)}/${state.player.maxHp}.`);
  if (state.player.hp <= 0) finish(state, false, `Killed by ${source.toLowerCase()} in Region ${regionAt(state.player.x, state.player.y)}.`);
  return dealt;
}

function finish(state, won, text) {
  state.phase = won ? 'won' : 'dead';
  state.outcome = {
    won, text, seed: state.seed, quest: state.quest.title, turns: state.turn,
    kills: state.kills, hp: Math.max(0, state.player.hp),
    gear: [...state.player.gear].map((g) => GEAR[g].name),
    score: (won ? 500 : 0) + state.kills * 25 + Math.max(0, state.player.hp) * 10
      + state.player.gear.size * 40 - state.turn,
  };
  say(state, won ? 'RUN COMPLETE — you came home.' : 'YOU DIED — the mountain keeps you.');
}

function completeObjective(state) {
  if (state.objectiveDone) return;
  state.objectiveDone = true;
  say(state, state.quest.doneText);
  changePass(state);
}

function woundBeast(state, enemy, dmg, how) {
  enemy.hp -= dmg;
  say(state, `${how} ${enemy.name} for ${dmg}. (${Math.max(0, enemy.hp)}/${enemy.maxHp} HP)`);
  if (enemy.kind === 'beast' && enemy.hp <= 4 && enemy.hp > 0) {
    say(state, 'The Summit Beast breaks and flees over the far ridge!');
    state.enemies = state.enemies.filter((e) => e !== enemy);
    completeObjective(state);
    return;
  }
  if (enemy.hp <= 0) {
    state.kills += 1;
    say(state, `${enemy.name} is down.`);
    state.enemies = state.enemies.filter((e) => e !== enemy);
    if (enemy.kind === 'beast') completeObjective(state);
  }
}

function pickup(state) {
  const p = state.player;
  const item = state.items.find((i) => i.x === p.x && i.y === p.y);
  if (!item) return;
  state.items = state.items.filter((i) => i !== item);
  if (GEAR[item.kind]) {
    p.gear.add(item.kind);
    say(state, `GEAR: ${GEAR[item.kind].detail}`);
  } else if (item.kind === 'ration') { p.rations += 1; say(state, `Picked up a ration (${p.rations}). Press E to eat.`); }
  else if (item.kind === 'stone') { p.stones += 1; say(state, `Picked up a throwing stone (${p.stones}). Press G to throw.`); }
  else if (item.kind === 'relic') { p.hasRelic = true; completeObjective(state); }
}

/** Tiles an intent threatens, for the red telegraph on the map. */
export function intentTiles(enemy) {
  return enemy.intent ? enemy.intent.tiles : [];
}

function lineTiles(state, enemy, dx, dy, length) {
  const tiles = [];
  for (let i = 1; i <= length; i += 1) {
    const x = enemy.x + dx * i; const y = enemy.y + dy * i;
    tiles.push({ x, y });
    if (!isOpen(state, x, y)) break;
  }
  return tiles;
}

/**
 * Give every beast near you its next telegraphed intent, or step it closer.
 * Called at the end of your turn, so what you see is what happens next turn
 * unless you change it — that one-turn warning is the game.
 */
export function decideIntents(state) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.intent || state.phase !== 'play') continue;
    if (e.stunned > 0) { e.stunned -= 1; continue; }
    const dx = Math.sign(p.x - e.x); const dy = Math.sign(p.y - e.y);
    const dist = Math.abs(p.x - e.x) + Math.abs(p.y - e.y);
    const sameRegion = regionAt(e.x, e.y) === regionAt(p.x, p.y);
    if (!sameRegion || dist > 7) continue;
    if (e.cooldown > 0) {
      e.cooldown -= 1;
    } else if ((e.kind === 'ram' || e.kind === 'beast') && (dx === 0 || dy === 0) && dist >= 2 && dist <= 5) {
      e.intent = { kind: 'CHARGE', dx, dy, tiles: lineTiles(state, e, dx, dy, 6), dmg: e.dmg };
      continue;
    } else if (e.kind === 'wolf' && (dx === 0 || dy === 0) && dist <= 3) {
      e.intent = { kind: 'LUNGE', dx, dy, tiles: lineTiles(state, e, dx, dy, 2), dmg: e.dmg };
      continue;
    } else if ((e.kind === 'sentinel' || e.kind === 'beast') && dist === 1) {
      e.intent = { kind: 'SLAM', dx, dy, tiles: [{ x: p.x, y: p.y }], dmg: e.dmg };
      continue;
    } else if (e.kind === 'raven' && dist <= 3) {
      e.intent = { kind: 'SNATCH', dx, dy, tiles: [{ x: p.x, y: p.y }], dmg: e.dmg };
      continue;
    }
    // No intent this turn: close the distance, preferring the longer axis.
    const steps = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
    for (const [sx, sy] of steps) {
      const nx = e.x + sx; const ny = e.y + sy;
      if ((sx || sy) && isOpen(state, nx, ny) && !enemyAt(state, nx, ny) && !(nx === p.x && ny === p.y)) {
        e.x = nx; e.y = ny; break;
      }
    }
  }
}

function resolveIntents(state) {
  const p = state.player;
  for (const e of [...state.enemies]) {
    if (!e.intent || state.phase !== 'play') continue;
    const intent = e.intent;
    e.intent = null;
    e.cooldown = 1;
    if (intent.kind === 'SLAM' || intent.kind === 'SNATCH') {
      const target = intent.tiles[0];
      if (p.x === target.x && p.y === target.y) {
        if (intent.kind === 'SNATCH' && (p.rations > 0 || p.stones > 0)) {
          if (p.rations > 0) { p.rations -= 1; say(state, `The raven snatches a ration! (${p.rations} left)`); }
          else { p.stones -= 1; say(state, `The raven snatches a stone! (${p.stones} left)`); }
          hurtPlayer(state, 1, e.name);
        } else hurtPlayer(state, intent.dmg, e.name);
      } else say(state, `${e.name}'s ${intent.kind.toLowerCase()} smashes empty ground — you read it right.`);
      continue;
    }
    // LUNGE and CHARGE travel in a straight line until body or stone stops them.
    const maxSteps = intent.kind === 'LUNGE' ? 2 : 7;
    let travelled = 0;
    for (let i = 0; i < maxSteps; i += 1) {
      const nx = e.x + intent.dx; const ny = e.y + intent.dy;
      if (nx === p.x && ny === p.y) {
        hurtPlayer(state, intent.dmg, e.name);
        if (!state.braced && isOpen(state, p.x + intent.dx, p.y + intent.dy, true)
          && !enemyAt(state, p.x + intent.dx, p.y + intent.dy)) {
          p.x += intent.dx; p.y += intent.dy;
          say(state, 'You are knocked back a tile.');
        }
        break;
      }
      if (!isOpen(state, nx, ny) || enemyAt(state, nx, ny)) {
        if (intent.kind === 'CHARGE' && travelled >= 2) {
          e.stunned = 2;
          say(state, `${e.name} crashes into stone and is STUNNED — strike it now for +2!`);
        }
        break;
      }
      e.x = nx; e.y = ny; travelled += 1;
    }
    if (travelled > 0 && state.phase === 'play') say(state, `${e.name} ${intent.kind === 'LUNGE' ? 'lunges' : 'charges'} past where you stood.`);
  }
}

/** The nearest telegraphing beast, and the real choices it offers you. */
export function encounterLines(state) {
  const p = state.player;
  const threats = state.enemies.filter((e) => e.intent)
    .sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  if (!threats.length) return null;
  const e = threats[0];
  const dirName = e.intent.dx > 0 ? 'east' : e.intent.dx < 0 ? 'west' : e.intent.dy > 0 ? 'south' : 'north';
  const choices = [
    `Sidestep off the red ! tiles: its ${e.intent.kind.toLowerCase()} whiffs${e.intent.kind === 'CHARGE' ? ', it may crash stunned' : ''}.`,
    `Brace [Space]: take ${Math.floor(e.intent.dmg / 2)} not ${e.intent.dmg}, no knockback, +2 breath.`,
  ];
  if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1) {
    choices.push('Shove [F+dir, 2 breath]: interrupt; bad ground +2 dmg.');
    choices.push(`Strike [bump]: ${e.stunned ? 4 : 2} dmg, but its ${e.intent.kind.toLowerCase()} still lands.`);
  }
  if (p.stones > 0) choices.push(`Throw stone [G]: 1 dmg, interrupt its ${e.intent.kind.toLowerCase()}.`);
  if (p.rations > 0 && p.hp <= p.maxHp - 4) choices.push(`Eat [E]: +5 HP, but its ${e.intent.kind.toLowerCase()} resolves as you chew.`);
  return {
    title: `ENCOUNTER — ${e.name} will ${e.intent.kind} ${dirName} (${e.intent.dmg} dmg)`,
    tell: BEASTS[e.kind]?.tell ?? 'the Beast gathers itself for a charge',
    choices,
  };
}

function endTurn(state) {
  if (state.phase !== 'play') return;
  resolveIntents(state);
  const p = state.player;
  if (state.phase === 'play' && regionAt(p.x, p.y) === 8 && !p.gear.has('cloak')) {
    if (p.breath > 0) { p.breath -= 1; say(state, 'Blizzard cold eats your breath. A Warm Cloak would stop this.'); }
    else hurtPlayer(state, 1, 'The blizzard');
  }
  p.breath = Math.min(p.maxBreath, p.breath + 1);
  state.braced = false;
  decideIntents(state);
}

/**
 * Take one player action. Returns false when the action was refused (a locked
 * gate, no breath) and no turn passed, so the player can choose again.
 */
export function act(state, action) {
  if (state.phase !== 'play') return false;
  const p = state.player;
  state.turn += 1;

  if (action.type === 'brace') {
    state.braced = true;
    p.breath = Math.min(p.maxBreath, p.breath + 2);
    say(state, 'You brace behind your pack, breathing slow.');
  } else if (action.type === 'wait') {
    say(state, 'You wait and watch the beasts.');
  } else if (action.type === 'eat') {
    if (p.rations <= 0 || p.hp >= p.maxHp) { state.turn -= 1; say(state, p.rations <= 0 ? 'No rations left.' : 'Already full — save the ration.'); return false; }
    p.rations -= 1; p.hp = Math.min(p.maxHp, p.hp + 5);
    say(state, `You eat a ration. HP ${p.hp}/${p.maxHp}. (${p.rations} left)`);
  } else if (action.type === 'throw') {
    const target = state.enemies
      .filter((e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 4)
      .sort((a, b) => (b.intent ? 1 : 0) - (a.intent ? 1 : 0))[0];
    if (p.stones <= 0 || !target) { state.turn -= 1; say(state, p.stones <= 0 ? 'No stones left.' : 'No beast in throwing range (4 tiles).'); return false; }
    p.stones -= 1;
    if (target.intent) { target.intent = null; target.cooldown = 1; say(state, `Your stone interrupts the ${target.name}!`); }
    woundBeast(state, target, 1, 'Stone hits');
  } else if (action.type === 'shove') {
    const e = enemyAt(state, p.x + action.dx, p.y + action.dy);
    if (!e) { state.turn -= 1; say(state, 'Shove what? No beast that way.'); return false; }
    if (p.breath < 2) { state.turn -= 1; say(state, 'Too winded to shove (needs 2 breath). Brace to recover.'); return false; }
    p.breath -= 2;
    if (e.intent) { e.intent = null; e.cooldown = 1; }
    const nx = e.x + action.dx; const ny = e.y + action.dy;
    if (isOpen(state, nx, ny) && !enemyAt(state, nx, ny)) {
      e.x = nx; e.y = ny;
      const hazard = HAZARDS[state.tiles[ny][nx]];
      woundBeast(state, e, hazard ? 3 : 1, hazard ? `Shoved into ${hazard},` : 'Shoved,');
    } else {
      e.stunned = Math.max(e.stunned, 1);
      woundBeast(state, e, 2, 'Slammed into stone,');
    }
  } else if (action.type === 'move') {
    const nx = p.x + action.dx; const ny = p.y + action.dy;
    const e = enemyAt(state, nx, ny);
    if (e) {
      woundBeast(state, e, e.stunned > 0 ? 4 : 2, 'You strike');
    } else if (state.tiles[ny]?.[nx] === '&') {
      if (state.questKind === 'curse') { state.tiles[ny][nx] = '.'; completeObjective(state); }
      else { state.turn -= 1; return false; }
    } else if (!isOpen(state, nx, ny, true)) {
      state.turn -= 1;
      const t = state.tiles[ny]?.[nx];
      if (t === 'v') say(state, 'A chasm. The Rope from Region 2 would let you cross.');
      else if (t === 'D') say(state, 'A dark cave door. The Lantern from Region 6 would open it.');
      else if (t === 'S') say(state, 'Deep snow blocks the way — for now.');
      else if (t === 'R') say(state, 'Avalanche rockfall. Find the melted side path.');
      return false;
    } else {
      p.x = nx; p.y = ny;
      const t = state.tiles[ny][nx];
      if (t === '=' && !p.gear.has('crampons')) {
        const sx = p.x + action.dx; const sy = p.y + action.dy;
        if (isOpen(state, sx, sy, true) && !enemyAt(state, sx, sy)) {
          p.x = sx; p.y = sy;
          say(state, 'Ice! Without Crampons you slide a tile further.');
        }
      } else if (t === '~' || t === ',') {
        p.breath = Math.max(0, p.breath - 1);
      } else if (t === '"') {
        hurtPlayer(state, 1, 'Thorns');
      } else if (t === '?') {
        say(state, state.clue);
      }
      pickup(state);
      if (state.tiles[p.y][p.x] === 'A' && state.objectiveDone) {
        finish(state, true, `${state.quest.title} — done, and home to the cairn.`);
        return true;
      }
    }
  }
  endTurn(state);
  return true;
}
