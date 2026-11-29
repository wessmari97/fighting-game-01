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
    twoP: { x: 340, y: 500, w: 260, h: 72, label: '2 PEMAIN', hint: 'tekan Enter', hover: false },
    cpu: { x: 680, y: 500, w: 260, h: 72, label: 'VS CPU', hint: 'tekan C', hover: false },
    rematch: { x: 490, y: 500, w: 300, h: 72, label: 'TANDING ULANG', hint: 'tekan R', hover: false },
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
  }
  game.timerFrames = CFG.ROUND_TIME * 60;
  game.sparks = [];
  game.damageNumbers = [];
  game.dust = [];
  game.trails = [];
  game.rings = [];
  game.flash = 0;
  game.koZoom = 0;
  game.hitstop = 0;
  game.slowmo = 0;
  game.shake = 0;
}

function startMatch(mode) {
  game.mode = mode;
  game.round = 1;
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.fighters[0].meter = 0;
  game.fighters[1].meter = 0;
  resetRound();
  game.phase = 'intro';
  game.phaseT = 0;
  game.banner = { text: 'RONDE 1', sub: 'BARA vs BAYU', color: '#ffd23e', age: 0, pop: true };
  if (game.sfx) game.sfx.round();
}

function endRound(winner, reason) {
  if (winner) winner.wins += 1;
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
      game.banner = { text: 'FIGHT!', sub: null, color: '#ffffff', age: 0, pop: true };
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
      const winner = p1.wins >= CFG.ROUNDS_TO_WIN ? p1
        : p2.wins >= CFG.ROUNDS_TO_WIN ? p2 : null;
      if (winner) {
        endMatch(winner);
      } else {
        game.round += 1;
        resetRound();
        game.phase = 'intro';
        game.phaseT = 0;
        game.banner = { text: `RONDE ${game.round}`, sub: 'BARA vs BAYU', color: '#ffd23e', age: 0, pop: true };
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
  const c2 = game.mode === 'cpu'
    ? cpuControl(p2, p1, game.frame)
    : readControls(input, P2_KEYS, 2, game.frame);
  updateFighter(p1, p2, c1, game);
  updateFighter(p2, p1, c2, game);
  resolveCombat(game);
  updateSparks(game);
  updateFx(game);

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
  drawStage(ctx, game.frame);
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

// Deterministic screenshot poses (?shot=1..4).
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  setupShot(game, shot);
}

// Test hooks (used by the Playwright tests, harmless in play).
window.__game = {
  game,
  start: (mode) => startMatch(mode || '2p'),
  snapshot: () => ({
    phase: game.phase,
    mode: game.mode,
    round: game.round,
    timer: Math.ceil(game.timerFrames / 60),
    paused: game.paused,
    p1: { hp: game.fighters[0].hp, meter: game.fighters[0].meter, state: game.fighters[0].state, wins: game.fighters[0].wins, x: game.fighters[0].x, shadow: shadowMetrics(game.fighters[0]) },
    p2: { hp: game.fighters[1].hp, meter: game.fighters[1].meter, state: game.fighters[1].state, wins: game.fighters[1].wins, x: game.fighters[1].x, shadow: shadowMetrics(game.fighters[1]) },
    fx: {
      dmg: game.damageNumbers.length,
      dust: game.dust.length,
      trails: game.trails.length,
      rings: game.rings.length,
      flash: +game.flash.toFixed(2),
      koZoom: +game.koZoom.toFixed(2),
    },
  }),
};

requestAnimationFrame(loop);
