// A small seeded random number generator (splitmix32): the same seed gives the same
// pass, the same quest and the same encounters, which is what makes the screenshot
// scenes repeatable. No state escapes the closure; every roll comes from here.

export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x9e3779b9) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad);
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
    t = (t ^ (t >>> 15)) >>> 0;
    return t / 4294967296;
  };
}

/** Whole number from 0 to `max` - 1. */
export function rollInt(random, max) {
  return Math.floor(random() * max);
}

/** One element of `list`, picked by the seeded roll. */
export function rollPick(random, list) {
  return list[rollInt(random, list.length)];
}

/** Fisher-Yates shuffle that spends the same rolls every time for the same seed. */
export function rollShuffle(random, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rollInt(random, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
