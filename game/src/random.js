// Seeded random numbers (mulberry32). Same seed -> same sequence, so
// screenshots and replays are deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    angle: () => next() * Math.PI * 2,
    chance: (p) => next() < p,
  };
}

// A shared live RNG for gameplay (seeded from time at boot).
export const liveRng = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
