// Lullock's input: drag a ring with mouse or touch, or pick a ring with
// 1, 2, 3 (or Tab) and turn it slowly with the arrow keys. Nothing here is
// fast: keys turn at a gentle pace and drags are smoothed, so the puzzle
// can never rush the player.

import { LullockConfig } from './config.js';
import { turnRing, dragRingToward } from './rings.js';
import { ensureAudioStarted } from './audio.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * LullockConfig.width;
  const y = ((event.clientY - rect.top) / rect.height) * LullockConfig.height;
  return { x, y };
}

function angleFromCentre(point) {
  const dx = point.x - LullockConfig.centreX;
  const dy = point.y - LullockConfig.centreY;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function distanceFromCentre(point) {
  const dx = point.x - LullockConfig.centreX;
  const dy = point.y - LullockConfig.centreY;
  return Math.hypot(dx, dy);
}

// The ring whose band the pointer is nearest to (within 34px of its arc).
export function ringNearestPoint(rings, point) {
  const distance = distanceFromCentre(point);
  let best = null;
  let bestGap = Infinity;
  for (const ring of rings) {
    if (ring.settled) continue;
    const gap = Math.abs(distance - ring.radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = ring;
    }
  }
  return bestGap <= 34 ? best : null;
}

export function attachLullockInput(canvas, session) {
  let dragging = null;

  function wakeAudio() {
    ensureAudioStarted(session.audio);
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (session.mode !== 'puzzle') return;
    wakeAudio();
    const point = canvasPoint(canvas, event);
    const ring = ringNearestPoint(session.rings, point);
    if (!ring) return;
    session.selected = ring.index;
    dragging = { ring, lastAngle: angleFromCentre(point) };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || session.mode !== 'puzzle') return;
    const point = canvasPoint(canvas, event);
    dragRingToward(dragging.ring, angleFromCentre(point));
  });

  function endDrag() {
    dragging = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    wakeAudio();
    if (event.key === 'r' || event.key === 'R') {
      session.requestRestart();
      return;
    }
    if (session.mode !== 'puzzle') return;
    if (event.key === 'Tab') {
      event.preventDefault();
      selectNextUnsettledRing(session);
      return;
    }
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      const index = Number(event.key) - 1;
      if (!session.rings[index].settled) session.selected = index;
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const ring = session.rings[session.selected];
      if (!ring || ring.settled) {
        selectNextUnsettledRing(session);
        return;
      }
      const step = LullockConfig.keyTurnSpeedDeg / 60;
      turnRing(ring, event.key === 'ArrowRight' ? step : -step);
    }
  });

  // A held arrow key is tracked here and turned a little every frame (see
  // applyHeldKey), so holding a key turns the ring in a slow, steady way
  // instead of depending on the operating system's key-repeat.
  session.heldArrowKey = null;
  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') session.heldArrowKey = event.key;
  });
  window.addEventListener('keyup', (event) => {
    if (session.heldArrowKey === event.key) session.heldArrowKey = null;
  });
  window.addEventListener('blur', () => {
    session.heldArrowKey = null;
  });
}

export function selectNextUnsettledRing(session) {
  const rings = session.rings;
  for (let step = 1; step <= rings.length; step++) {
    const index = (session.selected + step) % rings.length;
    if (!rings[index].settled) {
      session.selected = index;
      return;
    }
  }
}

// Turn the selected ring a little each frame while an arrow key is held:
// a slow, steady turn that never depends on key-repeat.
export function applyHeldArrowKey(session, dtSeconds) {
  if (!session.heldArrowKey || session.mode !== 'puzzle') return;
  const ring = session.rings[session.selected];
  if (!ring || ring.settled) return;
  const delta = LullockConfig.keyTurnSpeedDeg * dtSeconds;
  turnRing(ring, session.heldArrowKey === 'ArrowRight' ? delta : -delta);
}

