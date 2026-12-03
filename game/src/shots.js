// Deterministic screenshot states for Lullock: the same ?shot= query always
// shows the same moment of the same night, so the screenshots are honest
// renders of the real game at each stage of the wind-down.
//
//   ?shot=start  the bright opening puzzle, no ring settled
//   ?shot=play   mid-session: one ring settled, the room dimmed, a second
//                ring nearly lined up with its star
//   ?shot=dim    the dimmest puzzle: all three rings settled, just before
//                the breathing cue begins
//   ?shot=end    the closing breathing cue, mid in-breath

import { TARGET_ANGLE_DEG } from './rings.js';
import { startBreathingCue } from './breathing.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1;
}

function settleRingForShot(ring) {
  ring.settled = true;
  ring.settling = 1;
  ring.angleDeg = TARGET_ANGLE_DEG;
  ring.settledAt = 0;
}

// Put the session into the named screenshot state. Returns true when a
// shot state was applied.
export function applyShotState(session, shot) {
  if (!shot) return false;
  const rings = session.rings;
  if (shot === 'start') {
    return true;
  }
  if (shot === 'play') {
    settleRingForShot(rings[0]);
    // The second ring is a breath away from its star: the puzzle in motion.
    rings[1].angleDeg = TARGET_ANGLE_DEG - 14;
    session.selected = 1;
    session.settledCount = 1;
    session.dimmer.level = 0.3;
    return true;
  }
  if (shot === 'dim') {
    for (const ring of rings) settleRingForShot(ring);
    session.settledCount = 3;
    session.dimmer.level = 0.78;
    session.mode = 'puzzle';
    return true;
  }
  if (shot === 'end') {
    for (const ring of rings) settleRingForShot(ring);
    session.settledCount = 3;
    session.mode = 'breathing';
    session.dimmer.level = 0.92;
    startBreathingCue(session.breathing);
    session.breathing.pauseTime = 0;
    session.breathing.breathIndex = 1;
    session.breathing.phase = 'in';
    // Halfway through the second breath's inhale: the glow is wide open.
    session.breathing.phaseTime = 2;
    return true;
  }
  return false;
}

