// input.js — keyboard turns only. Arrows / WASD / vi-keys move or bump-strike,
// F then a direction shoves, Space braces, G throws a stone, E eats, . waits,
// R starts a new seed. Every key that acts passes exactly one turn (rules.js
// refuses locked gates and empty pockets without passing a turn).

const DIRECTIONS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  // Four-way movement only: telegraphs are straight lines, so sidesteps are too.
};

/** Wire the keyboard to `onAction(action)`; returns nothing. */
export function bindInput(onAction, onRestart) {
  let shoveArmed = false;
  window.addEventListener('keydown', (event) => {
    const keyName = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (keyName === 'r') { onRestart(); return; }
    if (keyName === 'f') { shoveArmed = true; onAction({ type: 'arm-shove' }); return; }
    const dir = DIRECTIONS[keyName];
    if (dir) {
      onAction(shoveArmed
        ? { type: 'shove', dx: dir[0], dy: dir[1] }
        : { type: 'move', dx: dir[0], dy: dir[1] });
      shoveArmed = false;
      return;
    }
    shoveArmed = false;
    if (event.key === ' ') onAction({ type: 'brace' });
    else if (keyName === 'g') onAction({ type: 'throw' });
    else if (keyName === 'e') onAction({ type: 'eat' });
    else if (keyName === '.') onAction({ type: 'wait' });
  });
}
