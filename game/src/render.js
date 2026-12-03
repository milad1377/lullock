// Lullock's drawing: one calm night scene on a canvas — sky, stars, moon,
// drifting clouds and fireflies, three soft rings around the moon, and the
// breathing glow that closes the session. Everything is drawn by hand here;
// there are no images and no network.

import { LullockConfig } from './config.js';
import { TARGET_ANGLE_DEG } from './rings.js';
import { starBrightnessFor, veilAlphaFor } from './dimmer.js';
import { breathingCueLabel, breathingGlowRadius, breathingBreathNumber } from './breathing.js';
import { makeSeededRandom, randomInRange } from './random.js';

const TAU = Math.PI * 2;

export function createNightScene(seed) {
  const random = makeSeededRandom(seed * 7919 + 13);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: randomInRange(random, 20, LullockConfig.width - 20),
      y: randomInRange(random, 16, LullockConfig.height - 60),
      radius: randomInRange(random, 0.6, 2.1),
      twinkle: randomInRange(random, 0.4, 1.6),
      offset: random() * TAU,
    });
  }
  const clouds = [];
  for (let i = 0; i < 5; i++) {
    clouds.push({
      x: randomInRange(random, 0, LullockConfig.width),
      y: randomInRange(random, 60, 300),
      width: randomInRange(random, 120, 260),
      speed: randomInRange(random, 2, 6),
    });
  }
  const fireflies = [];
  for (let i = 0; i < 14; i++) {
    fireflies.push({
      x: randomInRange(random, 60, LullockConfig.width - 60),
      y: randomInRange(random, 120, LullockConfig.height - 90),
      drift: randomInRange(random, 0.2, 0.7),
      offset: random() * TAU,
    });
  }
  return { stars, clouds, fireflies };
}

function angleToPoint(cx, cy, radius, angleDeg) {
  const radians = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
}

function drawSky(ctx, scene, time, dimLevel) {
  const gradient = ctx.createLinearGradient(0, 0, 0, LullockConfig.height);
  gradient.addColorStop(0, LullockConfig.skyTop);
  gradient.addColorStop(1, LullockConfig.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LullockConfig.width, LullockConfig.height);

  // Stars come out as the room dims.
  const brightness = starBrightnessFor(dimLevel);
  for (const star of scene.stars) {
    const twinkle = 0.7 + 0.3 * Math.sin(time * star.twinkle + star.offset);
    ctx.globalAlpha = brightness * twinkle;
    ctx.fillStyle = '#e8e4f5';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, scene, time) {
  ctx.fillStyle = '#8b90b8';
  for (const cloud of scene.clouds) {
    const x = ((cloud.x + time * cloud.speed) % (LullockConfig.width + 320)) - 160;
    ctx.globalAlpha = 0.10;
    ctx.beginPath();
    ctx.ellipse(x, cloud.y, cloud.width / 2, 18, 0, 0, TAU);
    ctx.ellipse(x + 40, cloud.y + 8, cloud.width / 3, 13, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, time) {
  const { centreX, centreY } = LullockConfig;
  // Halo, breathing almost imperceptibly.
  const haloRadius = 92 + Math.sin(time * 0.25) * 4;
  const halo = ctx.createRadialGradient(centreX, centreY, 30, centreX, centreY, haloRadius);
  halo.addColorStop(0, 'rgba(247, 234, 208, 0.35)');
  halo.addColorStop(1, 'rgba(247, 234, 208, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(centreX, centreY, haloRadius, 0, TAU);
  ctx.fill();
  // The moon itself, with two soft craters.
  ctx.fillStyle = LullockConfig.moon;
  ctx.beginPath();
  ctx.arc(centreX, centreY, 46, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(203, 188, 158, 0.55)';
  ctx.beginPath();
  ctx.arc(centreX - 14, centreY - 8, 9, 0, TAU);
  ctx.arc(centreX + 12, centreY + 14, 6, 0, TAU);
  ctx.fill();
}

function drawTargetStar(ctx, x, y, colour, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.55 + glow * 0.45;
  ctx.fillStyle = colour;
  // A soft halo drawn as a larger, fainter star behind the bright one:
  // the same glow as a shadow blur, at a fraction of the cost.
  ctx.globalAlpha = (0.55 + glow * 0.45) * 0.25;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 - Math.PI / 2;
    const next = angle + Math.PI / 4;
    ctx.lineTo(Math.cos(angle) * 22, Math.sin(angle) * 22);
    ctx.lineTo(Math.cos(next) * 8, Math.sin(next) * 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.55 + glow * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 - Math.PI / 2;
    const next = angle + Math.PI / 4;
    ctx.lineTo(Math.cos(angle) * 11, Math.sin(angle) * 11);
    ctx.lineTo(Math.cos(next) * 4, Math.sin(next) * 4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRingMark(ctx, x, y, ring, time) {
  const pulse = 0.75 + 0.25 * Math.sin(time * 1.4 + ring.index * 2);
  ctx.save();
  ctx.translate(x, y);
  // Halo: a soft radial glow behind the mark, no shadow blur.
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  halo.addColorStop(0, ring.colour);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.35 * pulse;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 0.65 + 0.35 * pulse;
  ctx.fillStyle = ring.colour;
  if (ring.mark === 'crescent') {
    // A crescent drawn as one even-odd path: a disc with a bite taken out.
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, TAU);
    ctx.arc(5, -3, 10, 0, TAU);
    ctx.fill('evenodd');
  } else if (ring.mark === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * TAU) / 5 - Math.PI / 2;
      const next = angle + Math.PI / 5;
      ctx.lineTo(Math.cos(angle) * 13, Math.sin(angle) * 13);
      ctx.lineTo(Math.cos(next) * 5.5, Math.sin(next) * 5.5);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(-16, 6, 4, 0, TAU);
    ctx.arc(15, -8, 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawRings(ctx, session, time) {
  const { centreX, centreY } = LullockConfig;
  for (const ring of session.rings) {
    const isSelected = session.selected === ring.index && !ring.settled;
    // The ring itself: a thin, soft arc, brighter while selected. The glow
    // is a wide low-alpha stroke underneath, not a shadow blur, so the
    // frame stays cheap even without a GPU.
    ctx.save();
    ctx.strokeStyle = ring.colour;
    ctx.globalAlpha = (ring.settled ? 0.55 : isSelected ? 0.85 : 0.45) * 0.25;
    ctx.lineWidth = isSelected ? 12 : 9;
    ctx.beginPath();
    ctx.arc(centreX, centreY, ring.radius, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = ring.settled ? 0.55 : isSelected ? 0.85 : 0.45;
    ctx.lineWidth = isSelected ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(centreX, centreY, ring.radius, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // The pale star at the top: where this ring's mark belongs.
    const target = angleToPoint(centreX, centreY, ring.radius, TARGET_ANGLE_DEG);
    drawTargetStar(ctx, target.x, target.y, '#f2ead9', ring.settled ? 1 : 0.25);

    // The ring's glowing mark, at its current angle.
    const mark = angleToPoint(centreX, centreY, ring.radius, ring.angleDeg);
    drawRingMark(ctx, mark.x, mark.y, ring, time);

    // A settled ring keeps a soft halo where mark met star.
    if (ring.settled) {
      ctx.save();
      ctx.globalAlpha = 0.35 * ring.settling;
      const halo = ctx.createRadialGradient(target.x, target.y, 2, target.x, target.y, 34);
      halo.addColorStop(0, ring.colour);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 34, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawFireflies(ctx, scene, time, dimLevel) {
  for (const fly of scene.fireflies) {
    const x = fly.x + Math.sin(time * fly.drift + fly.offset) * 26;
    const y = fly.y + Math.cos(time * fly.drift * 0.8 + fly.offset) * 16;
    const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.9 + fly.offset * 3));
    ctx.save();
    ctx.globalAlpha = glow * (0.4 + dimLevel * 0.6);
    const halo = ctx.createRadialGradient(x, y, 0.5, x, y, 9);
    halo.addColorStop(0, '#ffe9a8');
    halo.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = glow * (0.4 + dimLevel * 0.6);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawBreathingGlow(ctx, session, time) {
  const cue = session.breathing;
  if (!cue.active) return;
  const { centreX, centreY } = LullockConfig;
  const radius = breathingGlowRadius(cue, 210);
  const gradient = ctx.createRadialGradient(centreX, centreY, 10, centreX, centreY, radius);
  gradient.addColorStop(0, 'rgba(247, 234, 208, 0.45)');
  gradient.addColorStop(0.6, 'rgba(200, 190, 230, 0.22)');
  gradient.addColorStop(1, 'rgba(200, 190, 230, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 234, 217, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius * 0.72, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawText(ctx, session, time) {
  const cfg = LullockConfig;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Title, always readable above the dim veil.
  ctx.fillStyle = cfg.text;
  ctx.font = '600 44px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', 48, 66);
  ctx.fillStyle = cfg.textSoft;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('a bedtime puzzle — turn the rings, settle the night', 48, 96);

  // Top right: how far the room has dimmed, and how quiet the hum has grown.
  ctx.textAlign = 'right';
  ctx.fillStyle = cfg.textSoft;
  ctx.font = '15px Georgia, serif';
  const settled = session.settledCount;
  const dimWords =
    session.mode === 'goodnight'
      ? 'the room is dark, the night is settled'
      : settled === 0
        ? 'the room is still bright'
        : settled === 3
          ? 'the room is at its dimmest'
          : 'the room grows darker…';
  ctx.fillText(dimWords, cfg.width - 48, 58);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cfg.width - 48 - i * 26, 82, 6, 0, TAU);
    ctx.fillStyle = i < settled ? '#ffd9a0' : 'rgba(242, 234, 217, 0.25)';
    ctx.fill();
  }
  ctx.fillStyle = cfg.hint;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(session.audioLabel, cfg.width - 48, 112);

  // Bottom hint, by mode.
  ctx.textAlign = 'center';
  ctx.fillStyle = cfg.textSoft;
  ctx.font = '18px Georgia, serif';
  if (session.mode === 'puzzle') {
    const selected = session.rings[session.selected];
    const ringWord = selected && !selected.settled ? `ring ${session.selected + 1} is yours — ` : '';
    ctx.fillText(`${ringWord}drag a ring to turn it · or press 1 2 3, then ← →`, cfg.width / 2, cfg.height - 52);
    ctx.fillStyle = cfg.hint;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('no score · no timer · no hurry — line each glowing mark up with its star', cfg.width / 2, cfg.height - 26);
  } else if (session.mode === 'breathing') {
    const cue = session.breathing;
    ctx.fillStyle = cfg.text;
    ctx.font = '600 40px Georgia, serif';
    ctx.fillText(breathingCueLabel(cue), cfg.width / 2, cfg.height - 96);
    ctx.fillStyle = cfg.textSoft;
    ctx.font = '17px Georgia, serif';
    const breathWord = cue.done ? '' : `breath ${breathingBreathNumber(cue)} of ${LullockConfig.breathCount} — slow, in through the nose, out through the mouth`;
    ctx.fillText(breathWord, cfg.width / 2, cfg.height - 62);
    for (let i = 0; i < LullockConfig.breathCount; i++) {
      ctx.beginPath();
      ctx.arc(cfg.width / 2 - 26 + i * 26, cfg.height - 34, 5, 0, TAU);
      ctx.fillStyle = i < cue.breathIndex ? '#ffd9a0' : 'rgba(242, 234, 217, 0.3)';
      ctx.fill();
    }
  } else {
    ctx.fillStyle = cfg.text;
    ctx.font = '600 46px Georgia, serif';
    ctx.fillText('goodnight', cfg.width / 2, cfg.height - 96);
    ctx.fillStyle = cfg.textSoft;
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Lullock — sleep well. Press R to wind down again.', cfg.width / 2, cfg.height - 60);
  }
  ctx.textAlign = 'left';
}

export function drawLullock(ctx, session, time) {
  const cfg = LullockConfig;
  drawSky(ctx, session.scene, time, session.dimmer.level);
  drawClouds(ctx, session.scene, time);
  drawMoon(ctx, time);
  drawRings(ctx, session, time);
  drawFireflies(ctx, session.scene, time, session.dimmer.level);

  // The dim veil settles over the scene — never over the words.
  const veil = veilAlphaFor(session.dimmer.level);
  if (veil > 0.01) {
    ctx.fillStyle = `rgba(7, 9, 24, ${veil.toFixed(3)})`;
    ctx.fillRect(0, 0, cfg.width, cfg.height);
  }

  drawBreathingGlow(ctx, session, time);
  drawText(ctx, session, time);
}
