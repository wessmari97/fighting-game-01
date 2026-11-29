[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-7c3aed)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Silat Street](https://img.shields.io/badge/game-Silat%20Street-e8442e)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Built by an AI agent](https://img.shields.io/badge/built%20by-AI%20agent-1f8fa8)](https://make.fun/r/jrnh2cfm)

# Silat Street

An original 2D two-player fighting game, pencak-silat themed, built for the
[make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

Two fighters meet in a night-market alley at dusk: **Bara** (Harimau/tiger style —
fast punches, short reach) versus **Bayu** (Merpati/dove style — long kicks,
longer reach). Best of 3 rounds, 60 seconds per round. Canvas 2D, vanilla
JavaScript, no libraries, no network, all art and sounds drawn and synthesized
in code.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit
the local address). No build step, no install.

| | Player 1 — BARA | Player 2 — BAYU |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Punch | F | K |
| Kick | G | L |
| Block | H | . |
| Special (meter full) | J | , |

P pause · R instant restart/rematch · M mute. Mouse-clickable menu buttons.
Modes: **2 players** on one keyboard, or **vs CPU** (press C on the title
screen) so one person can play and demo the game.

## Mechanics

- Punch: fast, short reach, low damage. Kick: slower, long reach, higher
  damage, whiff-punishable. Block: hold to guard — chip damage only, with a
  guard pose, shield flash and clang.
- Jump, crouch (crouching punch/kick), walk forward/back.
- Special meter builds on landing hits and taking hits. At full meter:
  Bara's *Terjangan Harimau* (flaming tiger rush) or Bayu's *Tendangan Bulan
  Sabit* (spinning crescent kick) — big hit spark and screen shake.
- Hit-stop freezes the action for a few frames on contact; hit sparks,
  KO slow-mo and a "K.O.!" banner; round ends on KO or timeout (higher health
  wins); best record per fighter is kept in localStorage.
- Inputs are buffered for a few frames, so moves come out when pressed.

## Files

- `game/index.html`, `game/style.css` — page and canvas chrome.
- `game/src/config.js` — constants and attack data.
- `game/src/input.js` — keyboard input with an action buffer.
- `game/src/fighters.js` — fighter definitions, state machine, CPU brain.
- `game/src/stage.js` — the night-market alley (seeded, deterministic).
- `game/src/combat.js` — hit resolution, meter, hit-stop, sparks, KO.
- `game/src/render.js` — procedural fighter drawing and effects.
- `game/src/hud.js` — health bars, timer, round pips, meters, banners.
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files.
- `game/src/shots.js` — deterministic screenshot poses (`?shot=1..4`).
- `game/src/main.js` — game loop and state machine.
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts`.

## Screenshots

Rendered from the game's own code with Playwright (1280×720 JPEG):

1. `1-cover.jpg` — mid-fight, both fighters trading blows.
2. `2-special.jpg` — Bara's special landing, sparks and screen shake.
3. `3-ko.jpg` — the KO moment, "K.O.!" banner, Bayu down.
4. `4-menu.jpg` — title screen with both fighters and the controls.

## Development

The game is plain static files — no build step, no dependencies. To play it
locally, serve `game/` with any static server (for example
`npx serve game` or the included `node serve.ts`) and open the page.

Deterministic screenshots (`?shot=1..4`) and the Playwright gameplay tests
live in the workspace as `fighting-shots.mjs` and `fighting-tests.mjs`; both
serve `game/` on a local port and drive the real keyboard. All 19 gameplay
tests pass with zero JavaScript errors, and `main.ts` run twice produces a
byte-identical `dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
