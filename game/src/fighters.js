// Silat Street — the two fighters: definitions, state machine, CPU brain.
// Bara (Harimau/tiger style): fast punches, short reach, aggressive.
// Bayu (Merpati/dove style): long kicks, longer reach, slower recovery.
import { ATTACKS, CFG } from './config.js';
import { spawnDust } from './fx.js';

export const FIGHTERS = {
  bara: {
    id: 'bara',
    name: 'BARA',
    style: 'Harimau',
    color: '#e8442e', // headband / trim
    dark: '#8f1f10',
    sash: '#c22a1a',
    skin: '#8a5a3b',
    skinDark: '#6e4527',
    skinLight: '#a97a52',
    shorts: '#12806f', // teal boxing shorts, like the reference
    glove: '#e8442e', // red gloves
    speed: 4.7,
    punchDamage: 7,
    kickDamage: 11,
    specialName: 'Terjangan Harimau',
    specialColor: '#ff7a1a',
  },
  bayu: {
    id: 'bayu',
    name: 'BAYU',
    style: 'Merpati',
    color: '#1f8fa8',
    dark: '#0d4a5c',
    sash: '#14657a',
    skin: '#a9744f',
    skinDark: '#8a5c38',
    skinLight: '#c08a5e',
    shorts: '#2456c8', // royal blue boxing shorts
    glove: '#1f8fa8', // blue gloves
    speed: 3.9,
    punchDamage: 6,
    kickDamage: 12,
    specialName: 'Tendangan Bulan Sabit',
    specialColor: '#7fe3ff',
  },
};

export function makeFighter(def, x, dir) {
  return {
    ...def,
    x,
    y: CFG.GROUND,
    vx: 0,
    vy: 0,
    dir,
    hp: 100,
    dispHp: 100, // ghost bar eases toward hp
    meter: 0,
    state: 'idle', // idle|walk|crouch|jump|block|punch|kick|special|hit|ko|win
    stateT: 0,
    attack: null,
    hasHit: false,
    wins: 0,
    grounded: true,
    flash: 0,
    hitstun: 0,
    landT: 0, // frames since landing — drives the shadow squash pulse
    blocking: false,
    crouching: false,
  };
}

function startAttack(f, kind) {
  f.attack = kind;
  f.state = kind;
  f.stateT = 0;
  f.hasHit = false;
  f.blocking = false;
  f.crouching = false;
}

// One logic step for one fighter. `ctl` is the control state for this frame
// ({ move, jump, crouch, block, punch, kick, special }), `sfx` may be null.
export function updateFighter(f, opp, ctl, game) {
  if (f.flash > 0) f.flash -= 1;
  if (f.landT > 0) f.landT -= 1;
  if (f.state === 'ko' || f.state === 'win') {
    // Down or celebrating: only gravity settles the body.
    applyPhysics(f, game);
    return;
  }

  // Face the opponent whenever free to act.
  if (f.state !== 'punch' && f.state !== 'kick' && f.state !== 'special' && f.state !== 'hit') {
    f.dir = opp.x >= f.x ? 1 : -1;
  }

  if (f.state === 'hit') {
    f.stateT += 1;
    f.x += f.vx;
    f.vx *= 0.8;
    if (f.stateT >= f.hitstun) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
    }
    applyPhysics(f, game);
    return;
  }

  if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') {
    const atk = ATTACKS[f.attack];
    f.stateT += 1;
    // Special lunges forward while active.
    if (f.attack === 'special' && f.stateT >= atk.startup && f.stateT < atk.startup + atk.active) {
      f.x += f.dir * 8;
    }
    // Special start: dust kick + first motion-trail ghost.
    if (f.attack === 'special' && f.stateT === atk.startup) {
      spawnDust(game, f.x, CFG.GROUND, 6);
    }
    // Motion trail: ghost snapshots every 2nd frame of the special's active window.
    if (f.attack === 'special' && f.stateT >= atk.startup && f.stateT < atk.startup + atk.active && f.stateT % 2 === 0) {
      game.trails.push({ ...f, life: 12, maxLife: 12 });
      if (game.trails.length > 14) game.trails.shift();
    }
    if (f.stateT >= atk.startup + atk.active + atk.recover) {
      f.state = f.grounded ? 'idle' : 'jump';
      f.stateT = 0;
      f.attack = null;
    }
    applyPhysics(f, game);
    return;
  }

  // Free state: idle / walk / crouch / block / jump.
  f.blocking = Boolean(ctl.block) && f.grounded;
  f.crouching = Boolean(ctl.crouch) && f.grounded && !f.blocking;

  if (f.grounded && ctl.jump) {
    f.vy = CFG.JUMP_V;
    f.grounded = false;
    f.state = 'jump';
    f.blocking = false;
    f.crouching = false;
    spawnDust(game, f.x, CFG.GROUND, 4);
    if (game.sfx) game.sfx.jump();
  }

  if (f.grounded && !f.blocking) {
    if (ctl.punch) startAttack(f, 'punch');
    else if (ctl.kick) startAttack(f, 'kick');
    else if (ctl.special && f.meter >= CFG.METER_MAX) {
      f.meter = 0;
      startAttack(f, 'special');
      if (game.sfx) game.sfx.special();
    }
  } else if (!f.grounded && (ctl.punch || ctl.kick)) {
    // Air attack: same move, lands on touchdown.
    startAttack(f, ctl.punch ? 'punch' : 'kick');
  }

  if (f.state !== 'punch' && f.state !== 'kick' && f.state !== 'special') {
    if (!f.grounded) {
      f.state = 'jump';
    } else if (f.blocking) {
      f.state = 'block';
    } else if (f.crouching) {
      f.state = 'crouch';
    } else if (ctl.move !== 0) {
      f.state = 'walk';
      f.x += ctl.move * f.speed;
    } else {
      f.state = 'idle';
    }
  }

  applyPhysics(f, game);
}

function applyPhysics(f, game) {
  const wasAir = !f.grounded;
  if (!f.grounded || f.vy !== 0) {
    f.vy += CFG.GRAVITY;
    f.y += f.vy;
    if (f.y >= CFG.GROUND) {
      f.y = CFG.GROUND;
      f.vy = 0;
      f.grounded = true;
      // Landing: shadow squash pulse + dust puff.
      if (wasAir && game && f.state !== 'ko') {
        f.landT = 6;
        spawnDust(game, f.x, CFG.GROUND, 5);
      }
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
        f.attack = null;
      }
    } else {
      f.grounded = false;
    }
  }
  if (f.x < CFG.MIN_X) f.x = CFG.MIN_X;
  if (f.x > CFG.MAX_X) f.x = CFG.MAX_X;
}

// Attack hitbox in world coordinates, or null when not in active frames.
export function attackHitbox(f) {
  if (!f.attack) return null;
  const atk = ATTACKS[f.attack];
  const inActive = f.stateT >= atk.startup && f.stateT < atk.startup + atk.active;
  if (!inActive) return null;
  const front = f.x + f.dir * 26;
  const x0 = f.dir > 0 ? front : front - atk.range;
  const x1 = f.dir > 0 ? front + atk.range : front;
  const yTop = f.y - atk.yOff - atk.height / 2;
  const yBot = f.y - atk.yOff + atk.height / 2;
  return { x0, x1, yTop, yBot };
}

// Hurtbox in world coordinates (shorter when crouching).
export function hurtbox(f) {
  const top = f.y - (f.crouching || f.state === 'crouch' ? 128 : 186);
  return { x0: f.x - CFG.FIGHTER_HALF, x1: f.x + CFG.FIGHTER_HALF, yTop: top, yBot: f.y };
}

// Simple CPU brain: approach, strike in range, block sometimes, jump in.
// Uses Math.random — gameplay only, never used for screenshots.
export function cpuControl(f, opp, frame) {
  const dist = Math.abs(opp.x - f.x);
  const ctl = { move: 0, jump: false, crouch: false, block: false, punch: false, kick: false, special: false };
  const oppAttacking = opp.state === 'punch' || opp.state === 'kick' || opp.state === 'special';
  if (f.state === 'hit' || f.state === 'ko') return ctl;
  // Block a likely incoming hit.
  if (oppAttacking && dist < 200 && Math.random() < 0.45) {
    ctl.block = true;
    return ctl;
  }
  if (dist > 120) {
    ctl.move = opp.x > f.x ? 1 : -1;
    if (Math.random() < 0.012) ctl.jump = true;
  } else if (dist > 70) {
    ctl.move = opp.x > f.x ? 1 : -1;
    if (Math.random() < 0.06) ctl.kick = true;
  } else {
    const r = Math.random();
    if (r < 0.3) ctl.punch = true;
    else if (r < 0.45) ctl.kick = true;
    else if (r < 0.5) ctl.crouch = true;
    else if (r < 0.55) ctl.move = opp.x > f.x ? -1 : 1;
  }
  if (f.meter >= CFG.METER_MAX && dist < 200 && Math.random() < 0.5) ctl.special = true;
  return ctl;
}
