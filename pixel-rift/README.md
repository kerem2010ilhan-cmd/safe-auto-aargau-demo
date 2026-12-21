# Pixel Rift: Legends

A browser RPG with no build step. Serve this folder and open it: `python3 -m http.server`, then http://localhost:8000.

- `js/data-*.js` hold the content. A fighter is one line in `data-fighters.js`.
- `js/state.js` is the save and progression; `js/combat.js` is the battle simulation, with no drawing code; `js/battleview.js` draws it.
- `js/px.js`, `js/fighterart.js`, `js/art.js` and `js/scenes.js` generate the art. `js/audio.js` generates the sound.

## Tests

The browser tests need Playwright and a served copy.

- `node tests/balance.cjs 420`: a bot plays the campaign and reports pacing.
- `node tests/modes.cjs URL [0-2]`: plays every mode to its reward screen.
- `node tests/actions.cjs URL`: clicks the rarely reached buttons and checks what changed.
- `node tests/monkey.cjs URL 50 SEED [phone]`: random clicking.
