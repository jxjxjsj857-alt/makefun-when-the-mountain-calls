// random.js — one seeded stream for the whole run. The seed in the panel is
// the seed that built the pass: same seed, same regions, quest, clue and gear.

/** Hash any seed text ("7", "falcon") to a 32-bit integer. */
export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A small deterministic generator (mulberry32) with game-shaped helpers. */
export function makeRng(seedText) {
  let state = hashSeed(seedText) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Integer in [lo, hi], both ends included. */
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    /** One element of a list. */
    pick(list) { return list[Math.floor(next() * list.length)]; },
    /** True with probability p. */
    chance(p) { return next() < p; },
    /** A shuffled copy; the original is untouched. */
    shuffled(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}
