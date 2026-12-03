// The rings of Lullock: three soft rings around the moon. The player turns a
// ring until its glowing mark lines up with the pale star at the top of its
// arc; the ring then settles with a soft chime and never turns again.
// There is no score, no timer and no fail state — only settling.

import { LullockConfig } from './config.js';
import { makeSeededRandom, pickAngleAwayFromTop } from './random.js';

export const TARGET_ANGLE_DEG = -90; // the top of the circle, where the star sits

export function angleDifferenceDeg(fromDeg, toDeg) {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

export function createRings(seed) {
  const random = makeSeededRandom(seed);
  return LullockConfig.rings.map((spec, index) => ({
    index,
    radius: spec.radius,
    colour: spec.colour,
    mark: spec.mark,
    chime: spec.chime,
    // Opening angle: well away from the star, so the first turn is a real one.
    angleDeg: pickAngleAwayFromTop(random, 55 + index * 20),
    settled: false,
    settling: 0, // 0..1, eases the mark into the star when it is close
    settledAt: null,
  }));
}

export function ringIsAligned(ring) {
  return Math.abs(angleDifferenceDeg(ring.angleDeg, TARGET_ANGLE_DEG)) <= LullockConfig.settleToleranceDeg;
}

// Turn a ring by a small step (keyboard). Settled rings do not move.
export function turnRing(ring, deltaDeg) {
  if (ring.settled) return;
  ring.angleDeg = ((ring.angleDeg + deltaDeg + 180) % 360) - 180;
  maybeSettleRing(ring);
}

// Ease a dragged ring toward the pointer's angle. Settled rings do not move.
export function dragRingToward(ring, pointerAngleDeg) {
  if (ring.settled) return;
  const follow = LullockConfig.dragFollow;
  ring.angleDeg = ((ring.angleDeg + angleDifferenceDeg(ring.angleDeg, pointerAngleDeg) * follow + 180) % 360) - 180;
  maybeSettleRing(ring);
}

// When a mark drifts within reach of its star, the ring is drawn gently in
// and settles. This is the puzzle's only "win" moment, and it is a soft one.
export function maybeSettleRing(ring) {
  if (ring.settled || !ringIsAligned(ring)) return;
  ring.settled = true;
  ring.settling = 1;
  ring.angleDeg = TARGET_ANGLE_DEG;
  ring.settledAt = Date.now();
}

export function settledRingCount(rings) {
  return rings.filter((ring) => ring.settled).length;
}

export function allRingsSettled(rings) {
  return rings.length > 0 && rings.every((ring) => ring.settled);
}

// The settled ring's glow fades in over a couple of seconds after settling.
export function updateRingGlow(ring, dtSeconds) {
  if (!ring.settled) return;
  ring.settling = Math.min(1, ring.settling + dtSeconds / 2);
}
