// Silat Street — deterministic screenshot poses (?shot=1..4), v3 muscular edition.
// Sets the game state directly; the loop then renders it frozen.
import { CFG } from './config.js';
import { spawnSparks, updateSparks } from './combat.js';
import { spawnDamageNumber, spawnDust, spawnFloatText, spawnRing, updateFx } from './fx.js';

export function setupShot(game, n) {
  const [p1, p2] = game.fighters;
  game.shotMode = true;
  game.paused = false;
  game.sparks = [];
  game.damageNumbers = [];
  game.dust = [];
  game.trails = [];
  game.rings = [];
  game.flash = 0;
  game.koZoom = 0;
  game.hitstop = 0;
  game.shake = 0;
  game.banner = null;

  if (n === 1) {
    // Full anime stance: both fighters in guard stance, grounded and facing
    // each other — slim cel-shaded anime bodies, big eyes, spiky hair, ring
    // ropes and crowd behind them.
    // v9: shot 1 debuts Dewi on the Candi arena — unless the URL asks for
    // another arena explicitly (?stage=ring&shot=1 keeps the ring).
    if (!new URLSearchParams(location.search).get('stage')) game.stage = 'candi';
    game.phase = 'fight';
    game.round = 1;
    game.timerFrames = 47 * 60;
    p1.x = 500; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'idle'; p1.stateT = 0; p1.attack = null; p1.landT = 0; p1.grounded = true;
    p1.hp = 90; p1.dispHp = 90; p1.meter = 55;
    p2.x = 780; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'idle'; p2.stateT = 0; p2.attack = null; p2.landT = 0; p2.grounded = true;
    p2.hp = 88; p2.dispHp = 88; p2.meter = 70;
    p1.wins = 0; p2.wins = 0;
  } else if (n === 2) {
    // v8: diving air kick connects — P1 airborne in a kick pose, impact
    // flash on the struck fighter, spark burst, impact ring, floating
    // damage number, small screen shake. Still on the Pasar Malam arena
    // (string lights, stalls), so the v7 arena checks keep passing.
    game.stage = 'pasar';
    game.phase = 'fight';
    game.round = 2;
    game.timerFrames = 31 * 60;
    p1.x = 560; p1.y = CFG.GROUND - 90; p1.dir = 1; p1.grounded = false;
    p1.state = 'kick'; p1.stateT = 8; p1.attack = 'airkick'; p1.hasHit = true;
    p1.hp = 74; p1.dispHp = 74; p1.meter = 45;
    p2.x = 700; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'hit'; p2.stateT = 4; p2.hitstun = 18; p2.flash = 8; p2.vx = 6;
    p2.hp = 88; p2.dispHp = 100; p2.meter = 88;
    p1.wins = 1; p2.wins = 0;
    spawnSparks(game, 680, CFG.GROUND - 100, 16, false);
    for (let i = 0; i < 4; i++) updateSparks(game);
    spawnRing(game, 680, CFG.GROUND - 100, false);
    spawnDamageNumber(game, 680, CFG.GROUND - 165, 12, false);
    game.flash = 0.12;
    game.shake = 7;
    game.shakeX = 3;
    game.shakeY = -2;
  } else if (n === 3) {
    // v10 super: Bara's Api Neraka super with motion-trail ghosts, a huge
    // spark burst, impact ring, big damage number, heavy screen shake and
    // a SUPER! callout. Still on the Pantai arena (sunset beach, perahu,
    // palm), so the v8 arena checks keep passing.
    game.stage = 'pantai';
    game.phase = 'fight';
    game.round = 2;
    game.timerFrames = 24 * 60;
    p1.x = 560; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'super'; p1.stateT = 16; p1.attack = 'super'; p1.hasHit = true;
    p1.hp = 74; p1.dispHp = 74; p1.meter = 0;
    p2.x = 720; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'hit'; p2.stateT = 4; p2.hitstun = 32; p2.flash = 6; p2.vx = 6;
    p2.hp = 30; p2.dispHp = 52; p2.meter = 88;
    p1.wins = 1; p2.wins = 0;
    // Motion-trail ghosts trailing behind the lunge.
    for (let i = 0; i < 4; i++) {
      game.trails.push({ ...p1, x: p1.x - 44 * (i + 1), life: 12 - i * 2, maxLife: 12 });
    }
    spawnSparks(game, 690, CFG.GROUND - 108, 28, true);
    for (let i = 0; i < 5; i++) updateSparks(game);
    spawnRing(game, 690, CFG.GROUND - 108, true);
    spawnDamageNumber(game, 690, CFG.GROUND - 185, 34, true);
    spawnFloatText(game, 690, CFG.GROUND - 240, 'API NERAKA!', '#ff3d00');
    game.flash = 0.4;
    game.shake = 20;
    game.shakeX = 12;
    game.shakeY = -8;
  } else {
    // KO: Bayu down, K.O.! banner, KO slow-mo zoom on the downed fighter.
    game.phase = 'roundEnd';
    game.round = 1;
    game.timerFrames = 12 * 60;
    p1.x = 560; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'win'; p1.hp = 58; p1.dispHp = 58; p1.meter = 20;
    p2.x = 780; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'ko'; p2.hp = 0; p2.dispHp = 0; p2.meter = 40;
    p1.wins = 1; p2.wins = 0;
    game.banner = { text: 'K.O.!', sub: 'BARA memenangkan ronde 1', color: '#ff5a3c', age: 20, pop: false };
    game.koZoom = 1;
    game.koZoomX = p2.x;
    game.koZoomY = CFG.GROUND - 80;
    game.flash = 0.15;
    spawnDust(game, p2.x, CFG.GROUND, 6);
    for (let i = 0; i < 3; i++) updateFx(game);
  }
}
