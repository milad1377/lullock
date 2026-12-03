# Lullock — the bedtime puzzle that dims you to sleep

Lullock is a complete, original, playable web app: one slow rotating
puzzle for an adult winding down for the night. Three soft rings circle a
moon. Turn each ring — drag it with the mouse or touch, or pick it with
`1`, `2`, `3` (or `Tab`) and turn it slowly with the arrow keys — until its
glowing mark lines up with the pale star at the top of its arc. Each ring
that settles answers with a soft chime, the room dims a little, and the low
hum quiets a little. There is no score, no timer, no fail state and no fast
action. When all three rings settle, the scene is at its dimmest and a
short breathing cue closes the session: a slow glow breathes with you —
four seconds in, six seconds out, three breaths — then a quiet goodnight.
Press `R` to wind down again.

Sound is made only with WebAudio oscillators (a low hum, soft chimes, a
breath swell); it starts on your first gesture and quiets as the room dims.
There are no audio files and no network requests.

## How to open it

Serve the `game/` folder with any static server and open `index.html`
in desktop Chrome, for example:

```sh
node serve.ts
# then open http://localhost:8080
```

## Source layout

- `game/src/config.js` — every tunable number: rings, dimming, breathing
- `game/src/random.js` — seeded randomness (stars, clouds, opening angles)
- `game/src/rings.js` — the three rings: turning, aligning, settling
- `game/src/dimmer.js` — the room's slow dimming and the sound's hush
- `game/src/audio.js` — WebAudio hum, chimes and breath swell
- `game/src/breathing.js` — the closing breathing cue (4s in, 6s out, ×3)
- `game/src/render.js` — drawing the night scene, rings and breathing glow
- `game/src/input.js` — drag and keyboard input
- `game/src/shots.js` — deterministic `?shot=start|play|dim|end` states
- `game/src/main.js` — the session: wiring and the frame loop
- `main.ts` — hands the game and screenshots in (see the make.fun kit)
- `serve.ts` — a tiny static server for local play

## License

MIT — see `LICENSE`.
