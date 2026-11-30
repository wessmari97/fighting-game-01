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
    special2Name: 'Uppercut Api',
    special2Color: '#ff5a2a',
    superName: 'Api Neraka',
    superColor: '#ff3d00',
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
    special2Name: 'Tendangan Putar Badai',
    special2Color: '#38bdf8',
    superName: 'Badai Langit',
    superColor: '#38bdf8',
  },
  // v6: third fighter. Srikandi (Kipas/fan style): quickest feet, lighter
  // hits, golden fan special. Female anime fighter — long ponytail, purple
  // and gold kit; the renderer draws her with a top instead of bare pecs.
  srikandi: {
    id: 'srikandi',
    name: 'SRIKANDI',
    style: 'Kipas',
    color: '#8b5cf6', // violet headband / trim
    dark: '#4c1d95',
    sash: '#ffd23e', // gold sash
    skin: '#c98d64',
    skinDark: '#9c6a44',
    skinLight: '#e0aa7c',
    shorts: '#6d28d9', // purple shorts
    glove: '#ffd23e', // gold gloves
    speed: 4.4,
    punchDamage: 6,
    kickDamage: 10,
    specialName: 'Sabetan Kipas Emas',
    specialColor: '#ffd23e',
    special2Name: 'Kipas Ganda Emas',
    special2Color: '#fbbf24',
    superName: 'Kipas Emas Raksasa',
    superColor: '#f59e0b',
    female: true,
  },
  // v7: fourth fighter. Garuda (Garuda style): a proud aerial striker —
  // strong kicks, a leaping special, gold-and-red kit with a wing crest.
  // Male anime fighter, gold headband, red sash, gold gloves.
  garuda: {
    id: 'garuda',
    name: 'GARUDA',
    style: 'Garuda',
    color: '#ffb800', // gold headband / trim
    dark: '#7f1d1d',
    sash: '#dc2626', // red sash
    skin: '#9c6b42',
    skinDark: '#7a4e2c',
    skinLight: '#c08a5e',
    shorts: '#b91c1c', // red shorts
    glove: '#ffb800', // gold gloves
    speed: 4.2,
    punchDamage: 7,
    kickDamage: 11,
    specialName: 'Sayap Garuda',
    specialColor: '#ffb800',
    special2Name: 'Sayap Badai',
    special2Color: '#f59e0b',
    superName: 'Sayap Langit',
    superColor: '#fbbf24',
  },
  // v9: fifth fighter. Dewi (Pencak style): the quickest fighter, a
  // lightning-fast green-and-blue kit, a hair bun instead of a ponytail,
  // and a leaf-whirlwind second special. Female anime fighter.
  dewi: {
    id: 'dewi',
    name: 'DEWI',
    style: 'Pencak',
    color: '#22c55e', // green headband / trim
    dark: '#14532d',
    sash: '#1d4ed8', // blue sash
    skin: '#b98a5e',
    skinDark: '#8f6a42',
    skinLight: '#d4a87a',
    shorts: '#1d4ed8', // blue shorts; the green top is f.top below
    top: '#16a34a', // green top (female: the torso uses f.top, not f.shorts)
    glove: '#22c55e', // green gloves
    speed: 4.9,
    punchDamage: 6,
    kickDamage: 10,
    specialName: 'Tendangan Kilat',
    specialColor: '#34d399',
    special2Name: 'Pusaran Daun',
    special2Color: '#a3e635',
    superName: 'Pusaran Kilat',
    superColor: '#84cc16',
    female: true,
    hair: 'bun',
  },
  // v10: sixth fighter. Jaka (Kilatan/lightning style): a fast male anime
  // fighter in a blue-and-white kit — white-blue shorts, blue gloves and
  // a blue headband, lightning-fast kicks and his own lightning specials.
  jaka: {
    id: 'jaka',
    name: 'JAKA',
    style: 'Kilatan',
    color: '#3b82f6', // blue headband / trim
    dark: '#1e3a8a',
    sash: '#3b82f6', // blue sash
    skin: '#a9744f',
    skinDark: '#8a5c38',
    skinLight: '#c08a5e',
    shorts: '#e2e8f0', // pale white-blue shorts
    glove: '#3b82f6', // blue gloves
    speed: 4.8,
    punchDamage: 6,
    kickDamage: 11,
    specialName: 'Tendangan Petir',
    specialColor: '#60a5fa',
    special2Name: 'Pukulan Kilat',
    special2Color: '#93c5fd',
    superName: 'Badai Petir',
    superColor: '#2563eb',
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
    parryT: 0, // v8: frames since this block started — a hit landing in the
    // first 10 frames is a parry, not a block.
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

// v8: air attack — the attack data is the air move (airpunch/airkick) but
// the pose state is the ground equivalent ('punch'/'kick'), so the renderer
// draws the extended limb and the attack branch runs as usual. A diving
// kick slams downward faster.
function startAirAttack(f, kind) {
  f.attack = kind;
  f.state = kind === 'airkick' ? 'kick' : 'punch';
  f.stateT = 0;
  f.hasHit = false;
  f.blocking = false;
  f.crouching = false;
  if (kind === 'airkick') f.vy = Math.max(f.vy, 6);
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
  if (f.state !== 'punch' && f.state !== 'kick' && f.state !== 'special' && f.state !== 'special2' && f.state !== 'super' && f.state !== 'throw' && f.state !== 'hit') {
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

  if (f.state === 'punch' || f.state === 'kick' || f.state === 'special' || f.state === 'special2' || f.state === 'super' || f.state === 'throw') {
    const atk = ATTACKS[f.attack];
    f.stateT += 1;
    // Specials lunge forward while active.
    if ((f.attack === 'special' || f.attack === 'special2' || f.attack === 'super') && f.stateT >= atk.startup && f.stateT < atk.startup + atk.active) {
      f.x += f.dir * 8;
    }
    // Special start: dust kick + first motion-trail ghost.
    if ((f.attack === 'special' || f.attack === 'special2' || f.attack === 'super') && f.stateT === atk.startup) {
      spawnDust(game, f.x, CFG.GROUND, 6);
    }
    // Motion trail: ghost snapshots every 2nd frame of the special's active window.
    if ((f.attack === 'special' || f.attack === 'special2' || f.attack === 'super') && f.stateT >= atk.startup && f.stateT < atk.startup + atk.active && f.stateT % 2 === 0) {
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
  // v8: the parry window is the first 10 frames of a fresh block.
  const wasBlocking = f.blocking;
  f.blocking = Boolean(ctl.block) && f.grounded;
  if (f.blocking && !wasBlocking) f.parryT = 0;
  else if (f.blocking) f.parryT += 1;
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
    // v8: crouch + punch up close is a throw (beats blocking).
    if (ctl.crouch && ctl.punch && Math.abs(opp.x - f.x) < 95) startAttack(f, 'throw');
    else if (ctl.punch) startAttack(f, 'punch');
    else if (ctl.kick) startAttack(f, 'kick');
    // v9: crouch + special at full meter is the second special — a
    // heavier, longer-reach jurus. Plain special is checked after it.
    else if (ctl.crouch && ctl.special && f.meter >= CFG.METER_MAX) {
      f.meter = 0;
      startAttack(f, 'special2');
      if (game.sfx) game.sfx.special();
    } else if (ctl.special && f.meter >= CFG.METER_MAX) {
      f.meter = 0;
      startAttack(f, 'special');
      if (game.sfx) game.sfx.special();
    }
  } else if (!f.grounded && ctl.special && f.meter >= CFG.METER_MAX) {
    // v10: super move — jump + special at full meter. The biggest hit in
    // the game: a lunging strike with a huge damage number and a SUPER!
    // callout. The meter empties, like the other specials.
    f.meter = 0;
    startAttack(f, 'super');
    if (game.sfx) game.sfx.special();
  } else if (!f.grounded && (ctl.punch || ctl.kick)) {
    // v8: distinct air attacks — a quick air jab and a diving kick.
    startAirAttack(f, ctl.punch ? 'airpunch' : 'airkick');
  }

  if (f.state !== 'punch' && f.state !== 'kick' && f.state !== 'special' && f.state !== 'special2' && f.state !== 'super' && f.state !== 'throw') {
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

// Deterministic "coin flips" for the CPU brain: a small integer hash of the
// frame number and a salt. Same frame + same salt always gives the same
// value, so the CPU plays identically every run — no Math.random, no clock,
// no Date. This keeps replays and screenshots reproducible.
export function detRand(frame, salt) {
  // v9 fix: the old version did the multiplies in float (h * 2246822519
  // exceeds 2^53, losing low bits) and returned h / 2^32 with h still
  // signed, so the output landed in [-0.5, 0.5) instead of [0, 1) — every
  // CPU threshold was effectively +0.5 and Normal/Hard attacked on nearly
  // every frame. Exact 32-bit multiplies + an unsigned return give a true
  // uniform [0, 1) value, so the difficulty thresholds mean what they say.
  let h = (Math.imul(frame, 2654435761) + Math.imul(salt, 40503) + 12345) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// v9: CPU difficulty — Easy hesitates (1 in 4 frames it does nothing),
// Normal plays as before, Hard blocks more, strikes more often and uses
// both specials. The params are thresholds on detRand, so the brain stays
// fully deterministic at every difficulty.
// v10: `super` is the chance an airborne CPU with a full meter fires its
// super move instead of an air kick.
const CPU_LEVELS = {
  easy: {
    block: 0.25, jumpIn: 0.006, approachKick: 0.03, airKick: 0.2,
    punch: 0.18, kick: 0.28, throw: 0.32, crouch: 0.4,
    special: 0.25, special2: 0.12, super: 0.2, hesitate: 0.25,
  },
  normal: {
    block: 0.45, jumpIn: 0.012, approachKick: 0.06, airKick: 0.35,
    punch: 0.28, kick: 0.42, throw: 0.5, crouch: 0.55,
    special: 0.5, special2: 0.25, super: 0.35, hesitate: 0,
  },
  hard: {
    block: 0.6, jumpIn: 0.02, approachKick: 0.1, airKick: 0.5,
    punch: 0.34, kick: 0.5, throw: 0.58, crouch: 0.62,
    special: 0.7, special2: 0.4, super: 0.5, hesitate: 0,
  },
};

// Simple CPU brain: approach, strike in range, block sometimes, jump in.
// Deterministic: every decision comes from detRand(frame, salt), so the
// same game state at the same frame always produces the same control.
export function cpuControl(f, opp, frame, difficulty) {
  const p = CPU_LEVELS[difficulty] || CPU_LEVELS.normal;
  const dist = Math.abs(opp.x - f.x);
  const ctl = { move: 0, jump: false, crouch: false, block: false, punch: false, kick: false, special: false };
  const oppAttacking = opp.state === 'punch' || opp.state === 'kick' || opp.state === 'special' || opp.state === 'special2' || opp.state === 'super';
  if (f.state === 'hit' || f.state === 'ko') return ctl;
  // Easy hesitates: a quarter of its frames it does nothing at all.
  if (p.hesitate > 0 && detRand(frame, 199) < p.hesitate) return ctl;
  // Block a likely incoming hit.
  if (oppAttacking && dist < 200 && detRand(frame, 11) < p.block) {
    ctl.block = true;
    return ctl;
  }
  // v10: super move while airborne with a full meter — before the air
  // kick, so a CPU that jumps in with meter ready can unleash it.
  if (!f.grounded && f.meter >= CFG.METER_MAX && detRand(frame, 211) < p.super) {
    ctl.special = true;
    return ctl;
  }
  // v8: diving kick while airborne and close to the foe.
  if (!f.grounded && dist < 110 && detRand(frame, 101) < p.airKick) {
    ctl.kick = true;
    return ctl;
  }
  if (dist > 120) {
    ctl.move = opp.x > f.x ? 1 : -1;
    if (detRand(frame, 23) < p.jumpIn) ctl.jump = true;
  } else if (dist > 70) {
    ctl.move = opp.x > f.x ? 1 : -1;
    if (detRand(frame, 37) < p.approachKick) ctl.kick = true;
  } else {
    const r = detRand(frame, 53);
    if (r < p.punch) ctl.punch = true;
    else if (r < p.kick) ctl.kick = true;
    else if (r < p.throw) { ctl.crouch = true; ctl.punch = true; } // v8: throw
    else if (r < p.crouch) ctl.crouch = true;
    else if (r < p.crouch + 0.05) ctl.move = opp.x > f.x ? -1 : 1;
  }
  // v9: second special — crouch + special at close range, rarer than the
  // first special and only when the meter is full.
  if (f.meter >= CFG.METER_MAX && dist < 160 && detRand(frame, 173) < p.special2) {
    ctl.crouch = true;
    ctl.special = true;
  } else if (f.meter >= CFG.METER_MAX && dist < 200 && detRand(frame, 71) < p.special) {
    ctl.special = true;
  }
  return ctl;
}
