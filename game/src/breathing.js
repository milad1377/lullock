// The closing breathing cue: when the last ring settles, the puzzle rests
// and a slow glow breathes with the player — in for four seconds, out for
// six, three breaths — then a quiet goodnight. Nothing to win, nothing to
// lose; the session simply ends the way a bedtime should.

import { LullockConfig } from './config.js';

export function createBreathingCue() {
  return {
    active: false,
    breathIndex: 0, // 0-based: which of the three breaths
    phase: 'in', // 'in' | 'out'
    phaseTime: 0, // seconds into the current phase
    done: false,
    pauseTime: 0, // a short stillness before the first breath
  };
}

export function startBreathingCue(cue) {
  cue.active = true;
  cue.breathIndex = 0;
  cue.phase = 'in';
  cue.phaseTime = 0;
  cue.done = false;
  cue.pauseTime = 1.6;
}

export function breathingPhaseSeconds(cue) {
  return cue.phase === 'in' ? LullockConfig.breathInSeconds : LullockConfig.breathOutSeconds;
}

// Advance the cue by dt seconds. Returns the breath's 0..1 progress and
// whether the cue has finished.
export function updateBreathingCue(cue, dtSeconds) {
  if (!cue.active || cue.done) return { progress: 0, done: cue.done };
  if (cue.pauseTime > 0) {
    cue.pauseTime = Math.max(0, cue.pauseTime - dtSeconds);
    return { progress: 0, done: false };
  }
  cue.phaseTime += dtSeconds;
  const phaseSeconds = breathingPhaseSeconds(cue);
  const progress = Math.min(1, cue.phaseTime / phaseSeconds);
  if (progress >= 1) {
    if (cue.phase === 'in') {
      cue.phase = 'out';
      cue.phaseTime = 0;
    } else {
      cue.breathIndex += 1;
      if (cue.breathIndex >= LullockConfig.breathCount) {
        cue.done = true;
      } else {
        cue.phase = 'in';
        cue.phaseTime = 0;
      }
    }
  }
  return { progress, done: cue.done };
}

// The words the cue shows, paced to the breath it is in.
export function breathingCueLabel(cue) {
  if (!cue.active) return '';
  if (cue.pauseTime > 0) return 'the night is settled…';
  if (cue.done) return 'goodnight';
  return cue.phase === 'in' ? 'breathe in…' : 'breathe out…';
}

// How large the breathing glow should be: it grows with the in-breath and
// shrinks with the out-breath, eased so it never jumps.
export function breathingGlowRadius(cue, baseRadius) {
  if (!cue.active) return baseRadius;
  if (cue.pauseTime > 0) return baseRadius * 0.55;
  const phaseSeconds = breathingPhaseSeconds(cue);
  const progress = Math.min(1, cue.phaseTime / phaseSeconds);
  const eased = progress * progress * (3 - 2 * progress);
  const from = cue.phase === 'in' ? 0.55 : 1.0;
  const to = cue.phase === 'in' ? 1.0 : 0.55;
  return baseRadius * (from + (to - from) * eased);
}

// Which breath the player is on, for the three small dots under the cue.
export function breathingBreathNumber(cue) {
  return Math.min(LullockConfig.breathCount, cue.breathIndex + 1);
}
