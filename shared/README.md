# Shared engine for the 3D games

- `three.bundle.js`: Three.js 0.188 and cannon-es 0.20 in one plain script (both MIT licensed). It sets `THREE` and `CANNON`.
- `engine.js`: the title screen, score, pause, sound, input, camera and drawing helpers. Each game calls `Arcade({ ... })`.
- `engine.css`: styles for the title screen and score.
- `games.js`: the list the home page uses to show the 3D games.

Everything is loaded as plain scripts, so the games work from a web server or by opening the file directly.

## Adding a game

1. Copy a small game folder such as `cake-tower` and change `game.js`.
2. Add a `thumb.jpg` (600 x 375) to the folder.
3. Add a line to `games.js`.
