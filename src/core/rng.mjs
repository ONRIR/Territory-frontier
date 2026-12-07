/** Seeded PRNG (mulberry32). No Math.random anywhere in src/core - see D-003. */

export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max], both ends included. */
export function randInt(rng, min, max) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
    throw new Error(`randInt needs integers with max >= min, got ${min}..${max}`);
  }
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of a non-empty array, chosen by the generator. */
export function pick(rng, items) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('pick needs a non-empty array');
  return items[randInt(rng, 0, items.length - 1)];
}
