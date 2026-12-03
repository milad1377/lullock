// Seeded randomness for Lullock: star fields, fireflies, drifting clouds and
// the rings' opening angles are all drawn from one seed, so a screenshot
// taken with ?seed=1 always shows the same night.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  // mulberry32: small, deterministic, good enough for a night sky.
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInRange(random, min, max) {
  return min + random() * (max - min);
}

export function pickAngleAwayFromTop(random, minAwayDeg) {
  // An opening angle at least minAwayDeg from the top (-90deg), so the
  // player always has a gentle turn ahead of them.
  for (let attempt = 0; attempt < 24; attempt++) {
    const angle = random() * 360 - 180;
    const away = Math.abs(((angle + 90 + 540) % 360) - 180);
    if (away >= minAwayDeg) return angle;
  }
  return 90;
}
