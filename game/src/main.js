// Lullock's session: one slow rotating puzzle that dims and quiets as its
// rings settle, then closes on a short breathing cue. This file wires the
// pieces together — rings, dimmer, sound, breathing, drawing and input —
// and runs the frame loop. There is no score, no timer and no fail state.

import { LullockConfig } from './config.js';
import { createRings, settledRingCount, allRingsSettled, updateRingGlow } from './rings.js';
import { createDimmer, updateDimmer, hushVolumeFor } from './dimmer.js';
import { createLullabyAudio, setAudioHush, playSettleChime, playBreathSwell, audioLabel } from './audio.js';
import { createBreathingCue, startBreathingCue, updateBreathingCue } from './breathing.js';
import { createNightScene, drawLullock } from './render.js';
import { attachLullockInput, selectNextUnsettledRing, applyHeldArrowKey } from './input.js';
import { shotFromUrl, seedFromUrl, applyShotState } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = LullockConfig.width;
canvas.height = LullockConfig.height;

function createSession(seed) {
  const session = {
    seed,
    rings: createRings(seed),
    scene: createNightScene(seed),
    dimmer: createDimmer(),
    breathing: createBreathingCue(),
    audio: createLullabyAudio(),
    mode: 'puzzle', // 'puzzle' | 'breathing' | 'goodnight'
    selected: 0,
    settledCount: 0,
    chimesPlayed: new Set(),
    time: 0,
    audioLabel: 'sound: waiting for your first touch',
    allSettledAt: null,
  };
  session.requestRestart = () => restartSession(session);
  return session;
}

function restartSession(session) {
  session.rings = createRings(session.seed);
  session.scene = createNightScene(session.seed);
  session.dimmer = createDimmer();
  session.breathing = createBreathingCue();
  session.mode = 'puzzle';
  session.selected = 0;
  session.settledCount = 0;
  session.chimesPlayed = new Set();
  session.allSettledAt = null;
  session.audioLabel = audioLabel(session.audio);
  announce(session, 'Lullock begins again. Turn a ring to its star.');
}

function announce(session, message) {
  if (statusLine) statusLine.textContent = message;
}

function noteNewlySettledRings(session) {
  const count = settledRingCount(session.rings);
  if (count === session.settledCount) return;
  for (const ring of session.rings) {
    if (ring.settled && !session.chimesPlayed.has(ring.index)) {
      session.chimesPlayed.add(ring.index);
      playSettleChime(session.audio, ring.chime);
    }
  }
  session.settledCount = count;
  if (count === 1) announce(session, 'One ring settled. The room grows a little darker.');
  else if (count === 2) announce(session, 'Two rings settled. The room grows darker still.');
  else if (count === 3) {
    session.allSettledAt = session.time;
    announce(session, 'Every ring settled. The night is ready for one slow breath.');
  }
  // The next unsettled ring becomes the selected one.
  if (count < session.rings.length) selectNextUnsettledRing(session);
}

function updateSession(session, dtSeconds) {
  session.time += dtSeconds;
  applyHeldArrowKey(session, dtSeconds);
  for (const ring of session.rings) updateRingGlow(ring, dtSeconds);
  noteNewlySettledRings(session);
  updateDimmer(session.dimmer, session, dtSeconds);
  setAudioHush(session.audio, hushVolumeFor(session.dimmer.level));
  // A screenshot state keeps the sound line it was staged with; live play
  // follows the hum itself.
  if (!session.shot) session.audioLabel = audioLabel(session.audio);

  if (session.mode === 'puzzle' && allRingsSettled(session.rings)) {
    // A short stillness after the last ring settles, then the breathing cue.
    if (session.allSettledAt !== null && session.time - session.allSettledAt > 1.6) {
      session.mode = 'breathing';
      startBreathingCue(session.breathing);
      announce(session, 'Breathe in… breathe out… three slow breaths.');
    }
  } else if (session.mode === 'breathing') {
    const cue = session.breathing;
    const { progress, done } = updateBreathingCue(cue, dtSeconds);
    playBreathSwell(session.audio, progress, cue.phase === 'in');
    if (done) {
      session.mode = 'goodnight';
      announce(session, 'Goodnight. Lullock — sleep well.');
    }
  }
}

function frame(session, timestamp) {
  // dt is the gap between this frame's timestamp and the previous frame's:
  // the timestamp a frame receives names its own vsync, not the last one.
  const lastTimestamp = session.lastTimestamp;
  const dtSeconds =
    lastTimestamp === undefined
      ? 0.016
      : Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
  session.lastTimestamp = timestamp;
  const now = performance.now();
  updateSession(session, dtSeconds);
  drawLullock(ctx, session, session.time);
  session.frames = (session.frames || 0) + 1;
  session.lastFrameMs = performance.now() - now;
  requestAnimationFrame((nextTime) => frame(session, nextTime));
}

const seed = seedFromUrl();
const session = createSession(seed);
attachLullockInput(canvas, session);

// A deterministic screenshot state (?shot=start|play|dim|end) replaces live
// play for that load: the screenshots show the real game at each stage.
const shot = shotFromUrl();
if (shot) {
  session.shot = shot;
  applyShotState(session, shot);
  session.settledCount = settledRingCount(session.rings);
  for (const ring of session.rings) {
    if (ring.settled) session.chimesPlayed.add(ring.index);
  }
  session.audioLabel = 'sound: a soft hum, growing quieter';
  if (shot === 'start') session.audioLabel = 'sound: a soft hum under the night';
  if (shot === 'end') session.audioLabel = 'sound: a soft hum, nearly hushed now';
  if (shot === 'dim') session.audioLabel = 'sound: a soft hum, nearly hushed now';
}

// The session is visible to the page's own checks (and to a test driver) so
// the puzzle can be driven and verified without a mouse.
window.__lullock = session;

announce(session, 'Lullock. Turn each glowing ring until its mark meets its star.');
requestAnimationFrame((firstTime) => frame(session, firstTime));
