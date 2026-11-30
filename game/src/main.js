// Silat Street — game loop, state machine, modes, menus.
// Original two-player fighting game: Canvas 2D, vanilla JS, no libraries.
import { ATTACKS, CFG } from './config.js';
import { Input, P1_KEYS, P2_KEYS, readControls } from './input.js';
import { FIGHTERS, cpuControl, makeFighter, updateFighter } from './fighters.js';
import { resolveCombat, updateSparks } from './combat.js';
import { updateFx, drawFx } from './fx.js';
import { drawStage } from './stage.js';
import { drawFighter, drawSparks, shadowMetrics } from './render.js';
import { drawHUD, drawTitle } from './hud.js';
import { Sfx } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  phase: 'title', // title | intro | fight | roundEnd | matchEnd
  mode: '2p', // '2p' | 'cpu'
  fighters: [makeFighter(FIGHTERS.bara, 440, 1), makeFighter(FIGHTERS.bayu, 840, -1)],
  picks: { p1: 'bara', p2: 'bayu' }, // v6: chosen fighters, changeable on title
  stage: 'ring', // v7: 'ring' | 'pasar' — arena, changeable on title (T) or ?stage=
  difficulty: 'normal', // v9: CPU difficulty — 'easy' | 'normal' | 'hard', cycle with D
  combo: { attacker: null, count: 0, timer: 0 }, // v7: chained-hit counter
  floatTexts: [], // v8: PARRY! / LEMPAR! callout words
  crowdExcite: 0, // v8: frames the crowd jumps (a special landed, a KO)
  arcade: null, // v8: { order: [fighter ids], idx, total } while in arcade mode
  survival: null, // v10: { order, streak, total, result, difficulty, p2pick } in survival mode
  lastRoundWinner: null, // v8: winner of the round just fought (arcade bouts)
  round: 1,
  timerFrames: CFG.ROUND_TIME * 60,
  frame: 0,
  phaseT: 0,
  hitstop: 0,
  slowmo: 0,
  shake: 0,
  shakeX: 0,
  shakeY: 0,
  sparks: [],
  // v2 visual effects state.
  damageNumbers: [],
  dust: [],
  trails: [],
  rings: [],
  flash: 0, // full-screen impact wash, decays each frame
  koZoom: 0, // KO zoom-in scale (0..1), set on KO, eases out in roundEnd
  koZoomX: 640,
  koZoomY: 420,
  banner: null,
  paused: false,
  shotMode: false,
  record: { bara: 0, bayu: 0 },
  sfx: new Sfx(),
  buttons: {
    twoP: { x: 250, y: 500, w: 260, h: 72, label: '2 PEMAIN', hint: 'tekan Enter', hover: false },
    cpu: { x: 510, y: 500, w: 260, h: 72, label: 'VS CPU', hint: 'tekan C', hover: false },
    arcade: { x: 770, y: 500, w: 260, h: 72, label: 'ARCADE', hint: 'tekan A', hover: false },
    rematch: { x: 490, y: 500, w: 300, h: 72, label: 'TANDING ULANG', hint: 'tekan R', hover: false },
    // v6 fighter select: three portraits per row on the title screen.
    selP1bara: { x: 470, y: 584, w: 46, h: 46, pick: { slot: 'p1', id: 'bara' }, hover: false },
    selP1bayu: { x: 530, y: 584, w: 46, h: 46, pick: { slot: 'p1', id: 'bayu' }, hover: false },
    selP1srikandi: { x: 590, y: 584, w: 46, h: 46, pick: { slot: 'p1', id: 'srikandi' }, hover: false },
    selP1garuda: { x: 650, y: 584, w: 46, h: 46, pick: { slot: 'p1', id: 'garuda' }, hover: false },
    selP1dewi: { x: 710, y: 584, w: 46, h: 46, pick: { slot: 'p1', id: 'dewi' }, hover: false },
    selP1jaka: { x: 770, y: 584, w: 46, h: 46, pick: { slot: 'p1', id: 'jaka' }, hover: false },
    selP2bara: { x: 470, y: 640, w: 46, h: 46, pick: { slot: 'p2', id: 'bara' }, hover: false },
    selP2bayu: { x: 530, y: 640, w: 46, h: 46, pick: { slot: 'p2', id: 'bayu' }, hover: false },
    selP2srikandi: { x: 590, y: 640, w: 46, h: 46, pick: { slot: 'p2', id: 'srikandi' }, hover: false },
    selP2garuda: { x: 650, y: 640, w: 46, h: 46, pick: { slot: 'p2', id: 'garuda' }, hover: false },
    selP2dewi: { x: 710, y: 640, w: 46, h: 46, pick: { slot: 'p2', id: 'dewi' }, hover: false },
    selP2jaka: { x: 770, y: 640, w: 46, h: 46, pick: { slot: 'p2', id: 'jaka' }, hover: false },
  },
};

const input = new Input();
input.attach(window);

// Best record in localStorage (wins per fighter).
try {
  const saved = JSON.parse(localStorage.getItem('silat-street-record') || 'null');
  if (saved && typeof saved.bara === 'number' && typeof saved.bayu === 'number') {
    game.record = saved;
  }
} catch { /* fresh record */ }

function saveRecord() {
  try {
    localStorage.setItem('silat-street-record', JSON.stringify(game.record));
  } catch { /* storage unavailable */ }
}

// v6: choose the fighters for the next match. Unknown ids fall back to the
// defaults (bara / bayu); both slots may not pick the same fighter — the
// other slot keeps its current pick instead.
export function pickFighters(p1id, p2id) {
  const valid = (id, fallback) => (id && FIGHTERS[id] ? id : fallback);
  const p1 = valid(p1id, game.picks.p1);
  let p2 = valid(p2id, game.picks.p2);
  if (p2 === p1) p2 = game.picks.p2 === p1 ? (p1 === 'bara' ? 'bayu' : 'bara') : game.picks.p2;
  game.picks = { p1, p2 };
  game.fighters = [makeFighter(FIGHTERS[p1], 440, 1), makeFighter(FIGHTERS[p2], 840, -1)];
  return { ...game.picks };
}

function resetRound() {
  const [p1, p2] = game.fighters;
  for (const [f, x, dir] of [[p1, 440, 1], [p2, 840, -1]]) {
    f.x = x;
    f.y = CFG.GROUND;
    f.vx = 0;
    f.vy = 0;
    f.dir = dir;
    f.hp = 100;
    f.dispHp = 100;
    f.state = 'idle';
    f.stateT = 0;
    f.attack = null;
    f.hasHit = false;
    f.grounded = true;
    f.flash = 0;
    f.landT = 0;
    f.blocking = false;
    f.crouching = false;
    f.parryT = 0;
  }
  game.timerFrames = CFG.ROUND_TIME * 60;
  game.sparks = [];
  game.damageNumbers = [];
  game.dust = [];
  game.trails = [];
  game.rings = [];
  game.floatTexts = [];
  game.flash = 0;
  game.crowdExcite = 0;
  game.koZoom = 0;
  game.hitstop = 0;
  game.slowmo = 0;
  game.shake = 0;
  game.combo = { attacker: null, count: 0, timer: 0 };
}

function startMatch(mode) {
  game.mode = mode;
  game.round = 1;
  game.arcade = null;
  game.survival = null;
  game.lastRoundWinner = null;
  if (mode === 'survival') {
    // v10: survival mode — endless CPU bouts, one round per bout. Win a
    // bout to raise the streak and face the next fighter; lose one and
    // the run ends. The opponent cycles the roster P1 did not pick, and
    // the difficulty ramps with the streak (easy, then normal, then hard).
    const order = ROSTER.filter((id) => id !== game.picks.p1);
    game.survival = { order, streak: 0, total: order.length, result: null, difficulty: 'easy', p2pick: game.picks.p2 };
    startSurvivalBout(0);
    return;
  }
  if (mode === 'arcade') {
    // v8: arcade ladder — the fighters P1 did not pick, one round per bout.
    const order = ROSTER.filter((id) => id !== game.picks.p1);
    game.arcade = { order, idx: 0, total: order.length, p2pick: game.picks.p2, result: null };
    startArcadeBout(0);
    return;
  }
  // Rebuild the fighters from the title-screen picks (or the URL params).
  pickFighters(game.picks.p1, game.picks.p2);
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.fighters[0].meter = 0;
  game.fighters[1].meter = 0;
  resetRound();
  game.phase = 'intro';
  game.phaseT = 0;
  game.banner = { text: 'RONDE 1', sub: `${game.fighters[0].name} vs ${game.fighters[1].name}`, color: '#ffd23e', age: 0, pop: true };
  if (game.sfx) game.sfx.round();
}

// v8: arcade mode — a ladder of CPU bouts against the fighters P1 did not
// pick, one round per bout. Win a bout to advance, lose one and the run ends.
const ROSTER = ['bara', 'bayu', 'srikandi', 'garuda', 'dewi', 'jaka'];
function startArcadeBout(idx) {
  const order = game.arcade.order;
  game.arcade.idx = idx;
  // P2 becomes the next opponent; both fighters start the bout fresh.
  pickFighters(game.picks.p1, order[idx]);
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.fighters[0].meter = 0;
  game.fighters[1].meter = 0;
  game.round = idx + 1;
  resetRound();
  game.phase = 'intro';
  game.phaseT = 0;
  game.banner = {
    text: `LAWAN ${idx + 1}/${order.length}`,
    sub: `${game.fighters[0].name} vs ${game.fighters[1].name} — kalahkan ${game.fighters[1].name}!`,
    color: '#ffd23e', age: 0, pop: true,
  };
  if (game.sfx) game.sfx.round();
}

function endArcade(champion) {
  const [p1] = game.fighters;
  game.arcade.result = champion ? 'champion' : 'gameover';
  game.phase = 'matchEnd';
  game.phaseT = 0;
  game.banner = champion
    ? { text: 'JUARA ARCADE!', sub: `${p1.name} mengalahkan semua ${game.arcade.total} lawan — tekan R untuk tanding ulang`, color: '#ffd23e', age: 0, pop: true }
    : { text: 'ARCADE BERAKHIR', sub: `${p1.name} kalah di lawan ${game.arcade.idx + 1} — tekan R untuk coba lagi`, color: '#ff5a3c', age: 0, pop: true };
  if (champion) {
    game.record[p1.id] = (game.record[p1.id] || 0) + 1;
    saveRecord();
  }
  // Restore the P2 pick from before the run.
  game.picks.p2 = game.arcade.p2pick;
  if (game.sfx) game.sfx.ko();
}

// v10: survival mode — one round per bout against the next fighter in the
// cycle. `streak` counts the bouts won so far; the bout number is streak+1.
// After the first bout the survivor only recovers to 70 health, so the
// streak is earned, not given; the CPU difficulty ramps with the streak.
function startSurvivalBout(idx) {
  const order = game.survival.order;
  const oppId = order[idx % order.length];
  game.survival.difficulty = game.survival.streak < 2 ? 'easy'
    : game.survival.streak < 4 ? 'normal' : 'hard';
  pickFighters(game.picks.p1, oppId);
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.fighters[0].meter = 0;
  game.fighters[1].meter = 0;
  game.round = idx + 1;
  resetRound();
  if (game.survival.streak > 0) {
    game.fighters[0].hp = 70;
    game.fighters[0].dispHp = 70;
  }
  game.phase = 'intro';
  game.phaseT = 0;
  game.banner = {
    text: `SURVIVAL ${game.survival.streak + 1}`,
    sub: `${game.fighters[0].name} vs ${game.fighters[1].name} — streak ${game.survival.streak}, kalahkan ${game.fighters[1].name}!`,
    color: '#ffd23e', age: 0, pop: true,
  };
  if (game.sfx) game.sfx.round();
}

function endSurvival() {
  const [p1] = game.fighters;
  game.survival.result = 'gameover';
  game.phase = 'matchEnd';
  game.phaseT = 0;
  game.banner = {
    text: 'SURVIVAL BERAKHIR',
    sub: `${p1.name} kalah di streak ${game.survival.streak} — tekan R untuk coba lagi`,
    color: '#ff5a3c', age: 0, pop: true,
  };
  // Restore the P2 pick from before the run.
  game.picks.p2 = game.survival.p2pick;
  if (game.sfx) game.sfx.ko();
}

function endRound(winner, reason) {
  game.lastRoundWinner = winner || null;
  if (winner) winner.wins += 1;
  game.combo = { attacker: null, count: 0, timer: 0 };
  const [p1, p2] = game.fighters;
  if (winner) {
    winner.state = 'win';
    winner.stateT = 0;
  }
  game.phase = 'roundEnd';
  game.phaseT = 0;
  const sub = winner
    ? `${winner.name} memenangkan ronde ${game.round}`
    : `Ronde ${game.round} seri — diulang`;
  game.banner = {
    text: reason === 'ko' ? 'K.O.!' : 'WAKTU HABIS',
    sub,
    color: reason === 'ko' ? '#ff5a3c' : '#ffffff',
    age: 0,
    pop: true,
  };
  if (game.sfx) game.sfx.ko();
}

function endMatch(winner) {
  game.phase = 'matchEnd';
  game.phaseT = 0;
  game.banner = {
    text: `${winner.name} MENANG!`,
    sub: `${winner.style} tak terkalahkan — tekan R untuk tanding ulang`,
    color: '#ffd23e',
    age: 0,
    pop: true,
  };
  game.record[winner.id] = (game.record[winner.id] || 0) + 1;
  saveRecord();
}

// Called by combat when a fighter's health reaches zero.
game.onKO = (att, def) => {
  if (game.phase !== 'fight') return;
  game.slowmo = 45; // KO slow-mo before the round banner.
  game.slowmoWinner = att;
  game.shake = 18;
  game.crowdExcite = 90; // v8: the crowd erupts on a KO.
  // KO zoom-in on the downed fighter + white impact flash.
  game.koZoom = 1;
  game.koZoomX = def.x;
  game.koZoomY = CFG.GROUND - 80;
  game.flash = Math.max(game.flash, 0.5);
};

// ---- update ---------------------------------------------------------------

function step() {
  game.frame += 1;
  if (game.banner) game.banner.age += 1;
  // v8: crowd excitement decays every frame.
  if (game.crowdExcite > 0) game.crowdExcite -= 1;
  // Impact flash decays in every phase.
  if (game.flash > 0) game.flash = Math.max(0, game.flash - 0.02);

  // Ghost health bars ease toward real health.
  for (const f of game.fighters) {
    if (f.dispHp > f.hp) f.dispHp = Math.max(f.hp, f.dispHp - 0.6);
    else f.dispHp = f.hp;
  }

  if (game.phase === 'title') {
    // Idle demo fighters on the title screen.
    for (const f of game.fighters) {
      f.state = 'idle';
      f.stateT = 0;
    }
    return;
  }

  if (game.phase === 'intro') {
    game.phaseT += 1;
    if (game.phaseT === 45) {
      // v8: the FIGHT! callout is bigger and more dramatic.
      game.banner = { text: 'FIGHT!', sub: null, color: '#ffffff', age: 0, pop: true, big: true };
      if (game.sfx) game.sfx.round();
    } else if (game.phaseT >= 70) {
      game.phase = 'fight';
      game.phaseT = 0;
      game.banner = null;
    }
    return;
  }

  if (game.phase === 'roundEnd') {
    game.phaseT += 1;
    updateSparks(game);
    updateFx(game);
    // KO zoom eases out while the banner is up.
    game.koZoom = Math.max(0, game.koZoom - 0.015);
    if (game.phaseT >= 110) {
      const [p1, p2] = game.fighters;
      if (game.mode === 'survival') {
        // v10: one round is one bout — the round winner takes the bout.
        // Win to raise the streak and face the next fighter, lose and
        // the run ends, draw and the same bout replays.
        const w = game.lastRoundWinner;
        if (w === p1) {
          game.survival.streak += 1;
          startSurvivalBout(game.survival.streak);
        } else if (w === p2) {
          endSurvival();
        } else {
          startSurvivalBout(game.survival.streak);
        }
        return;
      }
      if (game.mode === 'arcade') {
        // v8: one round is one bout — the round winner takes the bout.
        const w = game.lastRoundWinner;
        if (w === p1) {
          if (game.arcade.idx + 1 >= game.arcade.total) endArcade(true);
          else startArcadeBout(game.arcade.idx + 1);
        } else if (w === p2) {
          endArcade(false);
        } else {
          // Draw: replay the same bout.
          startArcadeBout(game.arcade.idx);
        }
        return;
      }
      const winner = p1.wins >= CFG.ROUNDS_TO_WIN ? p1
        : p2.wins >= CFG.ROUNDS_TO_WIN ? p2 : null;
      if (winner) {
        endMatch(winner);
      } else {
        game.round += 1;
        resetRound();
        game.phase = 'intro';
        game.phaseT = 0;
        // v6: call out match point — a fighter one round from the match.
        const mp = p1.wins === CFG.ROUNDS_TO_WIN - 1 ? p1
          : p2.wins === CFG.ROUNDS_TO_WIN - 1 ? p2 : null;
        game.banner = {
          text: `RONDE ${game.round}`,
          sub: mp ? `${mp.name} MATCH POINT — menang ronde ini = juara!`
            : `${p1.name} vs ${p2.name}`,
          color: '#ffd23e', age: 0, pop: true,
        };
        if (game.sfx) game.sfx.round();
      }
    }
    return;
  }

  if (game.phase === 'matchEnd') {
    game.phaseT += 1;
    return;
  }

  // phase === 'fight'
  if (game.hitstop > 0) {
    game.hitstop -= 1;
    return; // hits freeze the action for a few frames
  }
  if (game.slowmo > 0) {
    game.slowmo -= 1;
    // Slow motion: update only every third frame.
    if (game.frame % 3 === 0) {
      for (const f of game.fighters) updateFighter(f, other(f), idleCtl(), game);
      updateSparks(game);
      updateFx(game);
    }
    if (game.slowmo === 0) endRound(game.slowmoWinner, 'ko');
    return;
  }

  const [p1, p2] = game.fighters;
  const c1 = readControls(input, P1_KEYS, 1, game.frame);
  const c2 = game.mode === 'cpu' || game.mode === 'arcade' || game.mode === 'survival'
    ? cpuControl(p2, p1, game.frame, game.mode === 'survival' ? game.survival.difficulty : game.difficulty)
    : readControls(input, P2_KEYS, 2, game.frame);
  updateFighter(p1, p2, c1, game);
  updateFighter(p2, p1, c2, game);
  resolveCombat(game);
  updateSparks(game);
  updateFx(game);

  // v7: the combo window (90 frames) ticks down; when it lapses the
  // counter clears.
  if (game.combo.timer > 0) {
    game.combo.timer -= 1;
    if (game.combo.timer === 0) game.combo = { attacker: null, count: 0, timer: 0 };
  }

  // Round timer.
  game.timerFrames -= 1;
  if (game.timerFrames <= 0) {
    game.timerFrames = 0;
    const winner = p1.hp === p2.hp ? null : p1.hp > p2.hp ? p1 : p2;
    endRound(winner, 'timeout');
  }

  if (game.shake > 0) game.shake -= 0.5;
}

function other(f) {
  return game.fighters[0] === f ? game.fighters[1] : game.fighters[0];
}

function idleCtl() {
  return { move: 0, jump: false, crouch: false, block: false, punch: false, kick: false, special: false };
}

// ---- global keys ----------------------------------------------------------

function handleGlobalKeys() {
  if (input.wasPressed('KeyM')) {
    game.sfx.muted = !game.sfx.muted;
  }
  if (input.wasPressed('KeyP') && (game.phase === 'fight' || game.phase === 'intro')) {
    game.paused = !game.paused;
    if (game.sfx) game.sfx.click();
  }
  if (input.wasPressed('KeyR') && game.phase !== 'title') {
    startMatch(game.mode);
    return;
  }
  if (game.phase === 'title') {
    if (input.wasPressed('Enter')) {
      startMatch('2p');
      if (game.sfx) game.sfx.click();
    } else if (input.wasPressed('KeyC')) {
      startMatch('cpu');
      if (game.sfx) game.sfx.click();
    } else if (input.wasPressed('KeyA')) {
      startMatch('arcade');
      if (game.sfx) game.sfx.click();
    } else if (input.wasPressed('KeyV')) {
      // v10: survival mode — endless CPU bouts, streak counts the wins.
      startMatch('survival');
      if (game.sfx) game.sfx.click();
    }
    // v6: fighter select — 1/2/3/4/5/6 pick P1, 7/8/9/0/-/ = pick P2.
    const p1Keys = { Digit1: 'bara', Digit2: 'bayu', Digit3: 'srikandi', Digit4: 'garuda', Digit5: 'dewi', Digit6: 'jaka' };
    const p2Keys = { Digit7: 'bara', Digit8: 'bayu', Digit9: 'srikandi', Digit0: 'garuda', Minus: 'dewi', Equal: 'jaka' };
    for (const [code, id] of Object.entries(p1Keys)) {
      if (input.wasPressed(code)) pickFighters(id, game.picks.p2);
    }
    for (const [code, id] of Object.entries(p2Keys)) {
      if (input.wasPressed(code)) pickFighters(game.picks.p1, id);
    }
    // v8: T cycles the arena (ring / pasar malam / pantai / candi / hutan) on the title screen.
    if (input.wasPressed('KeyT')) {
      const order = ['ring', 'pasar', 'pantai', 'candi', 'hutan'];
      game.stage = order[(order.indexOf(game.stage) + 1) % order.length];
      if (game.sfx) game.sfx.click();
    }
    // v9: D cycles the CPU difficulty (easy / normal / hard) on the title screen.
    if (input.wasPressed('KeyD')) {
      const order = ['easy', 'normal', 'hard'];
      game.difficulty = order[(order.indexOf(game.difficulty) + 1) % order.length];
      if (game.sfx) game.sfx.click();
    }
  } else if (game.phase === 'matchEnd') {
    if (input.wasPressed('Enter')) {
      game.phase = 'title';
      game.banner = null;
      resetRound();
      game.fighters[0].wins = 0;
      game.fighters[1].wins = 0;
    }
  }
  // First gesture unlocks audio.
  if (input.anyKey) {
    game.sfx.ensure();
    game.sfx.startCrowd();
  }
}

// ---- mouse ----------------------------------------------------------------

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * CFG.W,
    y: ((e.clientY - r.top) / r.height) * CFG.H,
  };
}

function inButton(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  for (const b of Object.values(game.buttons)) b.hover = inButton(p, b);
});

canvas.addEventListener('click', (e) => {
  game.sfx.ensure();
  game.sfx.startCrowd();
  const p = canvasPos(e);
  if (game.phase === 'title') {
    if (inButton(p, game.buttons.twoP)) startMatch('2p');
    else if (inButton(p, game.buttons.cpu)) startMatch('cpu');
    else if (inButton(p, game.buttons.arcade)) startMatch('arcade');
    else {
      // v6: click a fighter portrait to pick that slot.
      for (const b of Object.values(game.buttons)) {
        if (b.pick && inButton(p, b)) pickFighters(
          b.pick.slot === 'p1' ? b.pick.id : game.picks.p1,
          b.pick.slot === 'p2' ? b.pick.id : game.picks.p2,
        );
      }
    }
  } else if (game.phase === 'matchEnd') {
    if (inButton(p, game.buttons.rematch)) startMatch(game.mode);
  }
});

// ---- render ---------------------------------------------------------------

function render() {
  ctx.save();
  if (game.shotMode && game.shake > 0) {
    ctx.translate(game.shakeX || 0, game.shakeY || 0);
  } else if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  // KO zoom-in: scale the world around the downed fighter.
  if (game.koZoom > 0) {
    const z = 1 + 0.22 * game.koZoom;
    ctx.translate(game.koZoomX, game.koZoomY);
    ctx.scale(z, z);
    ctx.translate(-game.koZoomX, -game.koZoomY);
  }
  drawStage(ctx, game.frame, game.stage, game.crowdExcite > 0 ? Math.min(1, game.crowdExcite / 45) : 0);
  // Motion-trail ghosts behind the fighters.
  for (const t of game.trails) {
    ctx.globalAlpha = 0.22 * Math.max(0, t.life / t.maxLife);
    drawFighter(ctx, t, game.frame);
  }
  ctx.globalAlpha = 1;
  for (const f of game.fighters) drawFighter(ctx, f, game.frame);
  drawSparks(ctx, game.sparks);
  drawFx(ctx, game);
  ctx.restore();

  // Full-screen impact flash (over the stage, under the HUD).
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,240,220,${game.flash.toFixed(3)})`;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
  }

  if (game.phase === 'title') {
    drawTitle(ctx, game);
  } else {
    drawHUD(ctx, game);
    if (game.phase === 'matchEnd') {
      // Rematch button under the winner banner.
      const b = game.buttons.rematch;
      ctx.fillStyle = b.hover ? '#ffd23e' : '#e8442e';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = b.hover ? '#241a18' : '#ffffff';
      ctx.font = 'bold 24px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + 35);
      ctx.font = '15px Arial, sans-serif';
      ctx.fillText(b.hint, b.x + b.w / 2, b.y + 58);
    }
  }
}

// ---- main loop ------------------------------------------------------------

function loop() {
  if (game.shotMode) {
    // Frozen pose: render the same frame every time (deterministic shot).
    render();
    requestAnimationFrame(loop);
    return;
  }
  if (!game.paused) {
    handleGlobalKeys();
    step();
    input.prune(game.frame);
  } else {
    handleGlobalKeys();
  }
  render();
  input.endFrame();
  requestAnimationFrame(loop);
}

// Fighter picks (?p1=bara|bayu|srikandi|garuda|dewi|jaka&p2=...), arena
// (?stage=ring|pasar|pantai|candi|hutan) and deterministic screenshot poses (?shot=1..4).
// Picks apply before the shot pose, so a shot URL can feature any fighter
// (e.g. ?p2=srikandi&shot=1).
const params = new URLSearchParams(location.search);
if (params.get('p1') || params.get('p2')) {
  pickFighters(params.get('p1'), params.get('p2'));
}
if (['ring', 'pasar', 'pantai', 'candi', 'hutan'].includes(params.get('stage'))) {
  game.stage = params.get('stage');
}
if (['easy', 'normal', 'hard'].includes(params.get('cpu'))) {
  game.difficulty = params.get('cpu');
}
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  setupShot(game, shot);
}

// Test hooks (used by the Playwright tests, harmless in play).
window.__game = {
  game,
  start: (mode) => startMatch(mode || '2p'),
  pick: (p1, p2) => pickFighters(p1, p2),
  stage: (s) => {
    if (['ring', 'pasar', 'pantai', 'candi', 'hutan'].includes(s)) game.stage = s;
    return game.stage;
  },
  difficulty: (d) => {
    if (['easy', 'normal', 'hard'].includes(d)) game.difficulty = d;
    return game.difficulty;
  },
  arcade: () => (game.arcade ? { idx: game.arcade.idx, total: game.arcade.total, opponent: game.fighters[1].id, result: game.arcade.result } : null),
  fighters: () => Object.keys(FIGHTERS),
  cpu: (f, opp, frame, diff) => cpuControl(f, opp, frame, diff || game.difficulty),
  snapshot: () => ({
    phase: game.phase,
    mode: game.mode,
    stage: game.stage,
    difficulty: game.difficulty,
    arcade: game.arcade ? { idx: game.arcade.idx, total: game.arcade.total, opponent: game.fighters[1].id, result: game.arcade.result } : null,
    survival: game.survival ? { streak: game.survival.streak, total: game.survival.total, opponent: game.fighters[1].id, result: game.survival.result, difficulty: game.survival.difficulty } : null,
    combo: { count: game.combo.count, attacker: game.combo.attacker ? game.combo.attacker.id : null },
    crowdExcite: game.crowdExcite,
    round: game.round,
    timer: Math.ceil(game.timerFrames / 60),
    paused: game.paused,
    picks: { ...game.picks },
    banner: game.banner ? { text: game.banner.text, sub: game.banner.sub || null, big: !!game.banner.big } : null,
    p1: { id: game.fighters[0].id, name: game.fighters[0].name, hp: game.fighters[0].hp, meter: game.fighters[0].meter, state: game.fighters[0].state, attack: game.fighters[0].attack, wins: game.fighters[0].wins, x: game.fighters[0].x, shadow: shadowMetrics(game.fighters[0]) },
    p2: { id: game.fighters[1].id, name: game.fighters[1].name, hp: game.fighters[1].hp, meter: game.fighters[1].meter, state: game.fighters[1].state, attack: game.fighters[1].attack, wins: game.fighters[1].wins, x: game.fighters[1].x, shadow: shadowMetrics(game.fighters[1]) },
    fx: {
      dmg: game.damageNumbers.length,
      dust: game.dust.length,
      trails: game.trails.length,
      rings: game.rings.length,
      floatTexts: game.floatTexts.length,
      flash: +game.flash.toFixed(2),
      koZoom: +game.koZoom.toFixed(2),
    },
  }),
};

requestAnimationFrame(loop);
