// Silat Street — deterministic screenshot poses (?shot=1..4).
// Sets the game state directly; the loop then renders it frozen.
import { CFG } from './config.js';
import { spawnSparks, updateSparks } from './combat.js';

export function setupShot(game, n) {
  const [p1, p2] = game.fighters;
  game.shotMode = true;
  game.paused = false;
  game.sparks = [];
  game.hitstop = 0;
  game.shake = 0;
  game.banner = null;

  if (n === 1) {
    // Cover: mid-fight, Bara's punch about to land, health bars lit.
    game.phase = 'fight';
    game.round = 1;
    game.timerFrames = 47 * 60;
    p1.x = 520; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'punch'; p1.stateT = 5; p1.attack = 'punch'; p1.hasHit = false;
    p1.hp = 82; p1.dispHp = 82; p1.meter = 45;
    p2.x = 640; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'block'; p2.blocking = true;
    p2.hp = 64; p2.dispHp = 64; p2.meter = 70;
    p1.wins = 0; p2.wins = 0;
  } else if (n === 2) {
    // Special landing: Bara's tiger rush connects, sparks + shake.
    game.phase = 'fight';
    game.round = 2;
    game.timerFrames = 31 * 60;
    p1.x = 560; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'special'; p1.stateT = 14; p1.attack = 'special'; p1.hasHit = true;
    p1.hp = 74; p1.dispHp = 74; p1.meter = 0;
    p2.x = 700; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'hit'; p2.stateT = 4; p2.hitstun = 24; p2.flash = 5; p2.vx = 4;
    p2.hp = 30; p2.dispHp = 42; p2.meter = 88;
    p1.wins = 1; p2.wins = 0;
    spawnSparks(game, 660, CFG.GROUND - 110, 22, true);
    // Advance the sparks a few fixed steps so they have spread (deterministic).
    for (let i = 0; i < 6; i++) updateSparks(game);
    game.shake = 10;
    game.shakeX = 8;
    game.shakeY = -5;
  } else if (n === 3) {
    // KO: Bayu down, K.O.! banner, Bara wins the round.
    game.phase = 'roundEnd';
    game.round = 1;
    game.timerFrames = 12 * 60;
    p1.x = 560; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'win'; p1.hp = 58; p1.dispHp = 58; p1.meter = 20;
    p2.x = 760; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'ko'; p2.hp = 0; p2.dispHp = 0; p2.meter = 40;
    p1.wins = 1; p2.wins = 0;
    game.banner = { text: 'K.O.!', sub: 'BARA memenangkan ronde 1', color: '#ff5a3c', age: 20, pop: false };
  } else {
    // Title screen with both fighters and controls.
    game.phase = 'title';
    game.round = 1;
    game.timerFrames = CFG.ROUND_TIME * 60;
    p1.x = 380; p1.y = CFG.GROUND; p1.dir = 1;
    p1.state = 'idle'; p1.hp = 100; p1.dispHp = 100; p1.meter = 60;
    p2.x = 900; p2.y = CFG.GROUND; p2.dir = -1;
    p2.state = 'idle'; p2.hp = 100; p2.dispHp = 100; p2.meter = 60;
    p1.wins = 0; p2.wins = 0;
  }
}
