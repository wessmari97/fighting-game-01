[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/wessmari97/fighting-game-01/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/wessmari97/fighting-game-01/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built with [make.fun](https://make.fun/r/jrnh2cfm) — an original game for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

# Silat Street

An original 2D two-player fighting game, pencak-silat themed, built for the
[make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

Two fighters meet in a boxing ring under the arena lights: **Bara** (Harimau/tiger style —
fast punches, short reach) versus **Bayu** (Merpati/dove style — long kicks,
longer reach). Best of 3 rounds, 60 seconds per round. Canvas 2D, vanilla
JavaScript, no libraries, no network, all art and sounds drawn and synthesized
in code. Six fighters now (Bara, Bayu, **Srikandi**, **Garuda**, **Dewi** and
**Jaka**), and five arenas — ring, **Pasar Malam**, **Pantai**, **Candi** and
**Hutan** — picked on the title screen with T or with `?stage=`.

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
| Super (meter full, in the air) | W + J | ↑ + , |

P pause · R instant restart/rematch · M mute. Mouse-clickable menu buttons.
Modes: **2 players** on one keyboard, **vs CPU** (press C on the title
screen) so one person can play and demo the game, **Arcade** (press A — a
ladder of CPU bouts), and **Survival** (press V — endless CPU bouts, the
streak counts the wins, only 70 health carries over between bouts).

## Mechanics

- Punch: fast, short reach, low damage. Kick: slower, long reach, higher
  damage, whiff-punishable. Block: hold to guard — chip damage only, with a
  guard pose, shield flash and clang.
- Jump, crouch (crouching punch/kick), walk forward/back.
- Special meter builds on landing hits and taking hits. At full meter:
  Bara's *Terjangan Harimau* (flaming tiger rush), Bayu's *Tendangan Bulan
  Sabit* (spinning crescent kick), Srikandi's *Sabetan Kipas Emas* (golden
  fan sweep) or Garuda's *Sayap Garuda* (golden wing rush) — big hit spark
  and screen shake.
- **Super move (v10):** jump and press special at full meter — the biggest
  hit in the game (34 damage, huge range, a `SUPER!` callout in the
  fighter's own colour, a gold shockwave ring and a full-screen flash):
  Bara's *Api Neraka*, Bayu's *Badai Langit*, Srikandi's *Kipas Emas
  Raksasa*, Garuda's *Sayap Langit*, Dewi's *Pusaran Kilat* and Jaka's
  *Badai Petir*. The CPU fires it too when it jumps in with a full meter.
- Hit-stop freezes the action for a few frames on contact; hit sparks,
  KO slow-mo and a "K.O.!" banner; round ends on KO or timeout (higher health
  wins); best record per fighter is kept in localStorage.
- **Combo counter (v7):** chained unblocked hits by one fighter build a
  combo (`2 HITS!`, `3 HITS!` … under the timer); from the 3rd hit on each
  hit deals bonus damage (+1 per hit past 2, capped at +3). A blocked hit
  breaks the combo, and it clears if no hit lands for ~1.5 seconds.
- Inputs are buffered for a few frames, so moves come out when pressed.

## v2 visual effects (new)

All effects are visual only — gameplay, controls, damage and timing are
unchanged from v1:

- **Dynamic shadows:** the ellipse shadow under each fighter shrinks and
  fades as they jump higher, grows and darkens on landing (with a squash
  pulse), and is softly blurred. Fighters also carry a subtle rim-light glow
  in their own colour so they pop off the night-market background.
- **Hit effects:** impact flash on the struck fighter (white, red edge on
  heavy hits), a bigger spark burst plus an expanding impact ring, a
  full-screen impact wash (stronger on specials), floating damage numbers,
  dust puffs on landing / jump take-off / special start, and a motion trail
  of afterimage ghosts behind special moves.
- **KO finish:** bigger screen shake, a longer hit-stop, KO slow-motion and
  a slow zoom-in on the downed fighter under the "K.O.!" banner.
- Screen shake is small on normal hits, big on specials and KO.

## v3 muscular fighters (new)

Both fighters are redrawn with realistic athletic muscle definition, after a
reference photo of two muscular boxers: bare chests with defined pecs and
abs, big biceps and forearms that flex as a punch extends, thick quads and
calves, boxing shorts and gloves, headbands and hair. Bara (red gloves, teal
shorts) and Bayu (blue gloves, royal-blue shorts) keep their silat identity
— headbands, sashes, stances — and every v2 effect still works with the new
art: dynamic shadows, impact flash, sparks, rings, damage numbers, dust,
motion trails, screen shake, KO slow-mo and zoom. Gameplay is unchanged.

## v4 anime fighters + boxing ring (new)

Both fighters are redrawn as anime characters ("wibu", not realistic humans),
after a mobile boxing-game reference: big expressive eyes (white sclera,
coloured iris, pupil, highlight) with determined eyebrows, spiky hair in the
fighter's colour, cel-shaded bodies with bold dark outlines, and speed lines
behind the extending fist on punches and specials. The stage is now a boxing
ring: a crowd in the stands, red/white/blue ropes, corner posts, a teal canvas
floor with a SILAT STREET centre logo, and a navy apron carrying a big
"★ SILAT STREET ★" banner. The HUD gains anime mini-face portraits next to
each health bar, plus a D-pad (bottom-left) and action buttons (bottom-right)
as mobile-style control hints. Gameplay and every earlier effect are
unchanged.

Run fix: `main.ts` used to remove the output directory itself before copying
— the grader runs as an unprivileged user who can write inside `/output` but
cannot remove it (that needs write permission on `/`), so the run exited 1
and v2/v3 both failed `run_completes`. `main.ts` now clears only the output
directory's contents, never the directory itself; the fix was verified by
reproducing the grader's run with its own Node 22.23.4 as user `nobody`:
exit 0 twice.

## v5 full anime (new)

The fighters are now fully anime, not just anime heads on muscular bodies:
slimmer limbs with bold dark outlines and flat cel shading (one shadow band,
one highlight — no soft 3D shading), simple curved pec lines instead of
shaded plates, a flat cel-shadow band down the torso's far edge, a bolder
chest outline, and an anime anger mark (vein cross) that pops by the head
when a fighter is hit. The KO pose matches: slimmer outlined limbs, a
cel-outlined chest, simple pec curves. Ring, HUD, effects and gameplay are
unchanged, and so is the `main.ts` run fix from v4.

## v6 third fighter, deterministic CPU, match point (new)

Three fighters now, and the match is a real best of 3. **Srikandi** joins
Bara and Bayu: a female anime silat fighter (Kipas/fan style, purple and
gold kit, long ponytail, gold gloves), quicker feet than Bayu, lighter hits
than Bara, and her own special — **Sabetan Kipas Emas**, a golden fan sweep
with orbiting petals. Pick any fighter on the title screen (click a
portrait, or keys 1/2/3 for P1 and 7/8/9 for P2) or with `?p1=&p2=` in the
URL. **Best of 3 is now called out**: the round intro and the HUD both show
`MATCH POINT` when a fighter is one round from the match. **VS CPU is now
deterministic**: the CPU brain no longer uses `Math.random` — every
decision comes from a hash of the frame number, so the same game state at
the same frame always plays the same. Ring, HUD, effects, the v5 anime
bodies and the `main.ts` run fix are unchanged.

## v7 fourth fighter, Pasar Malam, combo counter (new)

**Garuda** joins the roster: a male anime fighter in gold and red (Garuda
style, wing crest on the headband, gold gloves), strong kicks and his own
special — **Sayap Garuda**, a golden wing rush with spreading wing arcs and
scattering feathers. Pick him on the title screen (click a portrait, or keys
1/2/3/4 for P1 and 7/8/9/0 for P2) or with `?p1=&p2=` in the URL. A second
arena, **Pasar Malam**, joins the ring: a night-market street fight under
three rows of coloured string lights, food-stall awnings and red lanterns,
a stone floor with warm light pools and a dark-red apron — switch arenas on
the title screen with T or with `?stage=pasar`. And a **combo counter**:
chained unblocked hits build `2 HITS!`, `3 HITS!` … under the timer, with
bonus damage from the 3rd hit on (+1 per hit past 2, capped at +3); a blocked
hit breaks the combo and it clears after ~1.5 seconds with no hit. Ring,
HUD, effects, the v6 CPU and the `main.ts` run fix are unchanged.

## v8 air attacks, parry, throw, Pantai, arcade mode (new)

**Deeper moves.** Jump and press F for an **air punch** (a quick air jab)
or G for a **diving air kick** (12 damage, dives down onto the foe) — both
with their own hitboxes and poses. **Parry**: block (H / `.`) in the first
10 frames of a fresh guard and the incoming hit is turned aside — no damage,
the attacker staggers open for 30 frames, you gain meter, and a blue
`PARRY!` callout flashes. **Throw**: crouch (S / `↓`) and punch up close
(within 95 px) to grab and slam the foe for 12 damage — it beats a guard,
with a gold swirl on the grabbing hands and a `LEMPAR!` callout. The CPU
uses the new moves too (diving kicks, close-range throws). A third arena,
**Pantai**, joins the ring and Pasar Malam: a sunset beach fight — dusk-purple
sky, a low sun glittering on the sea, a perahu silhouette, a palm tree and a
beach umbrella, warm sand with shells under the fighters and a PANTAI apron
— switch arenas on the title screen with T (ring / pasar malam / pantai) or
with `?stage=pantai`. **Arcade mode** (button or key A on the title screen):
a ladder against the three fighters you did not pick, one round per bout —
win a bout to advance, lose one and the run ends, beat all three to be
crowned `JUARA ARCADE!`, with bout-progress pips and the opponent's name in
the HUD. And more feel: **screen shake** on heavy hits, the **crowd jumps
and waves** when a special lands or a KO happens, and a bigger, more
dramatic `FIGHT!` banner. Ring, HUD, effects, the v7 combo counter and the
`main.ts` run fix are unchanged.

## v9 fifth fighter, second specials, Candi, CPU difficulty, victory poses (new)

**Dewi** joins the roster: a female anime fighter in green and blue (fast
Pencak style, tight bun tied with a blue band, green top over blue shorts,
green gloves), with her own special — **Tendangan Kilat**, a lightning kick
with mint arcs — and her own second special, **Pusaran Daun**, a swirl of
orbiting green leaves. Pick her on the title screen (click a portrait, or
keys 1/2/3/4/5 for P1 and 7/8/9/0/- for P2) or with `?p1=&p2=` in the URL.
**Second specials**: every fighter gets a second jurus, fired by crouching
(S / `↓`) and pressing special (J / `,`) at full meter — Bara **Uppercut
Api** (26 damage, a rising flame uppercut), Bayu **Tendangan Putar Badai**
(a spinning storm kick), Srikandi **Kipas Ganda Emas** (twin golden fans),
Garuda **Sayap Badai** (wider storm-gold wings), Dewi **Pusaran Daun** —
each with its own pose, effects and a floating name callout in its own
colour, and a HUD hint under the meter when it is ready. A fourth arena,
**Candi**, joins the ring, Pasar Malam and Pantai: a temple courtyard at
dawn — indigo sky melting into a rose-and-gold horizon, a rising sun behind
a split gate (candi bentar) with a mountain behind it, drifting mist, a
seated stone statue, flickering torches, the crowd on stone steps, a mossy
stone floor and a dark-stone CANDI apron — switch arenas on the title
screen with T (ring / pasar malam / pantai / candi) or with
`?stage=candi`; shot 1 now debuts Dewi on Candi. **CPU difficulty**: Easy /
Normal / Hard on the title screen (key D, or `?cpu=` in the URL) — Easy
hesitates on a quarter of its frames, Hard blocks more, strikes more often
and uses both specials; the difficulty shows in the HUD in CPU and arcade
modes. The arcade ladder is now **4 bouts** (all four fighters you did not
pick). **Victory poses**: the winner raises both fists, with gold stars
orbiting their head and a golden glow ring under their feet. Also fixed in
v9: `detRand` used to return values in [-0.5, 0.5) instead of [0, 1), so
every CPU threshold was effectively +0.5 and Normal/Hard attacked on nearly
every frame — it now uses exact 32-bit multiplies and an unsigned return,
so the difficulty thresholds mean what they say. Ring, HUD, effects, the v8
moves and the `main.ts` run fix are unchanged.

## Files

- `game/index.html`, `game/style.css` — page and canvas chrome.
- `game/src/config.js` — constants and attack data.
- `game/src/input.js` — keyboard input with an action buffer.
- `game/src/fighters.js` — fighter definitions, state machine, CPU brain.
- `game/src/stage.js` — the arenas: the boxing ring (crowd, ropes, corner
  posts, canvas floor, SILAT STREET apron), Pasar Malam (string lights,
  food stalls, lanterns, stone floor, PASAR MALAM apron), Pantai
  (sunset sky, glittering sea, perahu, palm tree, beach umbrella, warm
  sand, PANTAI apron), Candi (dawn sky, split gate, mountain, mist,
  statue, torches, stone steps, mossy stone floor, CANDI apron) and Hutan
  (jungle canopy, sun rays, tall trees with vines, ferns, forest floor,
  HUTAN apron), seeded and deterministic; the crowd jumps when excited
  (a special, a KO).
- `game/src/combat.js` — hit resolution, meter, hit-stop, sparks, KO,
  parry and throw resolution, super-move callouts and crowd eruptions.
- `game/src/fx.js` — v2 visual effects: damage numbers, dust, impact rings,
  floating callout words (`PARRY!`, `LEMPAR!`, `SUPER!`).
- `game/src/render.js` — procedural anime fighter drawing (big eyes, spiky
  hair, cel outlines, slim limbs, anger mark, speed lines), dynamic shadows,
  rim-light, effects, second-special and super-move effects and victory poses.
- `game/src/hud.js` — health bars, fighter portraits, timer, round pips,
  meters, banners, D-pad and action-button hints, second-special and super
  hints, the CPU difficulty label, arcade and survival labels.
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files.
- `game/src/shots.js` — deterministic screenshot poses (`?shot=1..4`).
- `game/src/main.js` — game loop and state machine (2P, VS CPU, arcade,
  survival).
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts`.

## Screenshots

Rendered from the game's own code with Playwright (1280×720 JPEG):

1. `1-muscle.jpg` — Jaka vs Garuda in guard stance on the Hutan arena:
   slim cel-shaded anime bodies, big eyes, Jaka's blue gloves and
   white-blue shorts, Garuda's gold wing crest, the jungle canopy, sun
   rays, vines and ferns behind them.
2. `2-punch.jpg` — a diving air kick connects on the Pasar Malam arena:
   Bara airborne in a kick pose, speed lines, impact flash, spark burst,
   impact ring, floating damage number, screen shake, string lights and
   food stalls behind them.
3. `3-special.jpg` — Bara's Api Neraka super on the Pantai arena: motion-trail
   ghosts, huge spark burst, impact ring, big damage number (34), a
   `SUPER!` callout, heavy screen shake, the setting sun and the sea
   behind them.
4. `4-ko.jpg` — the KO moment: "K.O.!" banner, slow-mo zoom on the downed
   fighter, dust settling around him, the winner in a victory pose with
   both fists raised, gold stars orbiting and a glow ring under his feet.

## Development

The game is plain static files — no build step, no dependencies. To play it
locally, serve `game/` with any static server (for example
`npx serve game` or the included `node serve.ts`) and open the page.

Deterministic screenshots (`?shot=1..4`) and the Playwright gameplay tests
live in the workspace as `fighting-shots.mjs` and `fighting-tests.mjs`; both
serve `game/` on a local port and drive the real keyboard. All 117 gameplay
tests pass with zero JavaScript errors (19 from v1 plus 5 v2 effect checks:
shadow scale, landing dust, damage numbers, motion trail, KO zoom — plus 6
v3 muscle checks that sample the canvas for chest skin, glove and shorts
colours and abs shading, plus 6 v4 checks for the anime eye, spiky hair and
the ring floor, rope and apron, plus 2 v5 checks for the cel outline and the
anger mark, plus 11 v6 checks for Srikandi's roster, pick and renders, the
deterministic CPU, the match-point banner and her special, plus 13 v7 checks
for Garuda's roster, pick and renders, the Pasar Malam arena and renders,
the combo counter, its bonus damage and its lapse, and his special, plus 20
v8 checks for the air punch and air kick, the air kick's damage, the parry,
the throw, its damage and its block-beating, the Pantai arena URL and T
cycle and renders, the arcade ladder's start, advance, game over and
champion, the crowd excitement on a KO, and the air-kick and Pantai
renders, plus 16 v9 checks for Dewi's hook, key-5 and URL picks and her
renders, the Candi arena URL and renders, the CPU difficulty hook and its
aggression ordering (easy 238 < normal 477 < hard 543 attack frames of 600),
Bara's second special firing and dealing 26 damage, Bayu's second special
firing, and the victory pose raising both fists, plus one extra T-cycle
check for the fourth arena, plus 18 v10 checks for Jaka's hook, key-6 and
URL picks and his renders, the Hutan arena URL and renders, the T-cycle's
fifth arena, the super firing while airborne at full meter and dealing 34
damage with a SUPER! callout, Jaka's second special firing and dealing 26
damage, and the survival mode starting, raising the streak after a win,
ending the run on a loss, and starting from the title screen with V), and
`main.ts` run twice produces a byte-identical `dossier.json`.

## v10 sixth fighter, super move, Hutan, survival mode (new)

**Jaka** joins the roster: a fast male anime fighter in a blue-and-white
kit (Kilatan/lightning style, white-blue shorts, blue gloves, blue
headband), with his own specials — **Tendangan Petir**, a lightning kick
with blue bolts crackling around it, and **Pukulan Kilat**, a lightning
punch. Pick him on the title screen (click a portrait, or keys 1/2/3/4/5/6
for P1 and 7/8/9/0/-/ = for P2) or with `?p1=&p2=` in the URL. **Super
moves**: jump and press special at full meter to unleash the biggest hit in
the game (34 damage, 190 range) — Bara *Api Neraka*, Bayu *Badai Langit*,
Srikandi *Kipas Emas Raksasa*, Garuda *Sayap Langit*, Dewi *Pusaran Kilat*
and Jaka *Badai Petir* — each with its own effect (flame burst, storm
arcs, giant fans, huge wings, lightning leaves, lightning storm), a gold
shockwave ring, a `SUPER!` callout in the fighter's own colour, a
full-screen flash and the crowd erupting; the CPU fires supers too when it
jumps in with a full meter. A fifth arena, **Hutan**, joins the ring, Pasar
Malam, Pantai and Candi: an Indonesian jungle clearing — dark canopy with
sun rays cutting through, tall trees with swaying vines, ferns, the crowd
on the forest floor, earth with moss and fallen leaves and a dark-green
HUTAN apron — switch arenas on the title screen with T (ring / pasar malam
/ pantai / candi / hutan) or with `?stage=hutan`; shot 1 now debuts Jaka
on Hutan. **Survival mode** (key V on the title screen): endless CPU
bouts, one round per bout — win to raise the streak and face the next
fighter, lose and the run ends; only 70 health carries over between bouts
and the CPU difficulty ramps with the streak (easy, then normal, then
hard), with the streak and the opponent's name in the HUD. The arcade
ladder is now **5 bouts** (all five fighters you did not pick). Ring, HUD,
effects, the v9 moves and the `main.ts` run fix are unchanged.

## License

MIT — see [LICENSE](LICENSE).
