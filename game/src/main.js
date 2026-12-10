// main.js — boot: read the seed (and screenshot scene) from the URL, build
// the pass, wire keyboard turns to the rules, and redraw after every turn.
// ?seed=NAME picks a pass; ?shot=start|encounter|return|end stages a scene.

import { bindInput } from './input.js';
import { render } from './render.js';
import { act, decideIntents } from './rules.js';
import { stageShot } from './shots.js';
import { buildWorld } from './world.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') ?? '7';
const shot = params.get('shot');
const state = buildWorld(seed);

const els = {
  map: document.getElementById('map'),
  panel: document.getElementById('panel'),
  banner: document.getElementById('banner'),
  credits: document.getElementById('credits'),
  status: document.getElementById('status'),
};

if (shot) {
  stageShot(shot, state);
} else {
  decideIntents(state);
}
render(state, els);
els.status.textContent = `${state.quest.title}. Seed ${seed}. ${state.clue}`;
if (shot) window.__shotReady = true;

bindInput((action) => {
  if (action.type === 'arm-shove') {
    state.log.push('Shove armed: press a direction to shove that beast (2 breath).');
    render(state, els);
    return;
  }
  act(state, action);
  render(state, els);
  els.status.textContent = state.log[state.log.length - 1] ?? '';
}, () => {
  const next = Math.floor(Math.random() * 100000);
  location.search = `?seed=${next}`;
});
