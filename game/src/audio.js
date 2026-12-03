// Lullock's sound: nothing but WebAudio oscillators, no audio files and no
// network. A low, soft hum plays under the whole session and quiets as the
// room dims; each settled ring answers with one soft chime; the breathing
// cue swells gently with each breath. Sound only starts after the player's
// first gesture, as browsers require.

import { LullockConfig } from './config.js';

export function createLullabyAudio() {
  return {
    context: null,
    masterGain: null,
    humGain: null,
    humOscillators: [],
    started: false,
    volume: 1,
  };
}

export function ensureAudioStarted(audio) {
  if (audio.started) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const masterGain = context.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(context.destination);

    // The hum: two low sines a soft fifth apart, through a low-pass filter,
    // so it feels like a room tone rather than a note.
    const humGain = context.createGain();
    humGain.gain.value = 0.5;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    humGain.connect(filter);
    filter.connect(masterGain);
    const oscillators = [110, 164.81].map((frequency) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(humGain);
      oscillator.start();
      return oscillator;
    });

    audio.context = context;
    audio.masterGain = masterGain;
    audio.humGain = humGain;
    audio.humOscillators = oscillators;
    audio.started = true;
    // Fade the hum in slowly: no sudden sound, ever.
    masterGain.gain.linearRampToValueAtTime(0.14, context.currentTime + 2.5);
  } catch (error) {
    // A silent session is still a complete session.
    audio.started = false;
  }
}

// The hum's volume follows the dimmer: it quiets smoothly as the room dims.
export function setAudioHush(audio, volume01) {
  audio.volume = volume01;
  if (!audio.started || !audio.context || !audio.masterGain) return;
  try {
    audio.masterGain.gain.setTargetAtTime(
      0.14 * volume01,
      audio.context.currentTime,
      1.2,
    );
  } catch (error) {
    /* the hum keeps its last volume */
  }
}

// One soft chime when a ring settles: a sine that blooms and fades slowly.
export function playSettleChime(audio, frequency) {
  if (!audio.started || !audio.context || !audio.masterGain) return;
  try {
    const context = audio.context;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 3.2);
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(audio.masterGain);
    oscillator.start();
    oscillator.stop(context.currentTime + 3.4);
  } catch (error) {
    /* the chime is a kindness, not a requirement */
  }
}

// A slow swell that follows a breath: louder as the breath fills, softer
// as it leaves. Called every frame with the breath's 0..1 progress.
export function playBreathSwell(audio, progress01, breathingIn) {
  if (!audio.started || !audio.context || !audio.humGain) return;
  try {
    const swell = breathingIn ? 0.45 + progress01 * 0.35 : 0.8 - progress01 * 0.35;
    audio.humGain.gain.setTargetAtTime(swell * 0.5, audio.context.currentTime, 0.4);
  } catch (error) {
    /* the hum keeps its last volume */
  }
}

export function audioLabel(audio) {
  if (!audio.started) return 'sound: waiting for your first touch';
  const quiet = Math.round((1 - audio.volume) * 100);
  return quiet > 60
    ? 'sound: a soft hum, nearly hushed now'
    : quiet > 25
      ? 'sound: a soft hum, growing quieter'
      : 'sound: a soft hum under the night';
}

