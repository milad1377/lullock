// The dimmer: Lullock's room grows darker as the night settles. The dim level
// is 0 at the bright opening and approaches 1 at the dimmest; it always moves
// slowly toward its target, so the light never jumps. The sound's hush
// follows the same level, so light and quiet fade together.

import { LullockConfig } from './config.js';

export function createDimmer() {
  return {
    level: 0, // 0 = bright opening, 1 = dimmest
    target: 0,
  };
}

// The target dim follows how many rings have settled; the breathing cue
// takes the room to its dimmest.
export function dimTargetFor(session) {
  if (session.mode === 'breathing' || session.mode === 'goodnight') {
    return LullockConfig.dimDuringBreathing;
  }
  return session.settledCount * LullockConfig.dimPerSettledRing;
}

export function updateDimmer(dimmer, session, dtSeconds) {
  dimmer.target = dimTargetFor(session);
  const approach = LullockConfig.dimApproachPerSecond * dtSeconds;
  if (dimmer.level < dimmer.target) {
    dimmer.level = Math.min(dimmer.target, dimmer.level + approach);
  } else if (dimmer.level > dimmer.target) {
    dimmer.level = Math.max(dimmer.target, dimmer.level - approach);
  }
  return dimmer.level;
}

// How loud the hum should be at this dim level: full at the opening,
// hushFloor at the dimmest, sliding smoothly between.
export function hushVolumeFor(dimLevel) {
  const floor = LullockConfig.hushFloor;
  return 1 - dimLevel * (1 - floor);
}

// How dark the veil over the scene should be at this dim level.
export function veilAlphaFor(dimLevel) {
  return dimLevel * 0.52;
}

// As the room dims, the stars come out: they brighten with the dim level.
export function starBrightnessFor(dimLevel) {
  return 0.45 + dimLevel * 0.55;
}
