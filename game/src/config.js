// Lullock configuration: every tunable number of the bedtime puzzle lives here,
// so the feel of the wind-down can be read (and tuned) in one place.

export const LullockConfig = {
  // Canvas the game is drawn in; the page scales it to the window.
  width: 1280,
  height: 720,

  // The puzzle sits in the middle of the night scene.
  centreX: 640,
  centreY: 372,

  // Three rings, from the moon outward. Each ring turns slowly and settles
  // when its glowing mark lines up with the pale star at the top of its arc.
  rings: [
    { radius: 118, colour: '#ffd9a0', mark: 'crescent', chime: 523.25 },
    { radius: 184, colour: '#a8d8c8', mark: 'star', chime: 587.33 },
    { radius: 250, colour: '#c9b8e8', mark: 'firefly', chime: 659.25 },
  ],

  // How close (degrees) a mark must be to its star before the ring is
  // gently drawn in and settles. Wide on purpose: nothing here should fight.
  settleToleranceDeg: 7,
  // How fast a held arrow key turns the selected ring (degrees per second).
  keyTurnSpeedDeg: 16,
  // How quickly a dragged ring follows the pointer (0..1 per frame, smoothed).
  dragFollow: 0.35,

  // Dimming: the room darkens in three soft steps, one per settled ring.
  // dim is 0 at the bright opening and 1 at the dimmest, and it always moves
  // slowly toward its target so there is never a sudden jump in light.
  dimPerSettledRing: 0.26,
  dimDuringBreathing: 0.92,
  dimApproachPerSecond: 0.12,

  // Sound quiets with the light: the hum's volume is 1 at the opening and
  // hushFloor at the dimmest, sliding smoothly with the dim level.
  hushFloor: 0.25,

  // The closing breathing cue: slow breaths, 4 seconds in, 6 seconds out,
  // three breaths, then a quiet goodnight.
  breathInSeconds: 4,
  breathOutSeconds: 6,
  breathCount: 3,

  // Palette: calm, low-contrast, readable as the scene darkens.
  skyTop: '#2b3358',
  skyBottom: '#171a33',
  moon: '#f7ead0',
  text: '#f2ead9',
  textSoft: '#c9c2ae',
  hint: '#9d97a8',
};
