// Silat Street — shared constants and attack data.
// Original game, written for the make.fun two-player fighting game bounty.
export const CFG = {
  W: 1280,
  H: 720,
  GROUND: 600,
  GRAVITY: 0.9,
  JUMP_V: -16.5,
  MIN_X: 70,
  MAX_X: 1210,
  ROUND_TIME: 60, // seconds
  ROUNDS_TO_WIN: 2, // best of 3
  FIGHTER_HALF: 34, // half-width of a hurtbox
  BODY_PUSH: 64, // minimum separation between fighters
  METER_MAX: 100,
};

// Attack frames are counted at 60 logic steps per second.
// yOff = height of the hitbox centre above the attacker's feet.
export const ATTACKS = {
  punch: {
    startup: 4, active: 4, recover: 9,
    range: 78, damage: 6, kb: 3, hitstun: 11,
    height: 46, yOff: 118, meter: 8, hitstop: 4, shake: 3,
  },
  kick: {
    startup: 8, active: 5, recover: 15,
    range: 118, damage: 10, kb: 6, hitstun: 15,
    height: 52, yOff: 88, meter: 12, hitstop: 5, shake: 5,
  },
  special: {
    startup: 10, active: 12, recover: 20,
    range: 170, damage: 22, kb: 12, hitstun: 24,
    height: 70, yOff: 108, meter: 0, hitstop: 10, shake: 14,
  },
  // v9: second special — crouch + special at full meter. Slower to start,
  // longer reach, heavier damage and knockback than the first special.
  special2: {
    startup: 14, active: 8, recover: 24,
    range: 150, damage: 26, kb: 14, hitstun: 28,
    height: 76, yOff: 100, meter: 0, hitstop: 12, shake: 16,
  },
  // v10: super move — jump + special at full meter. The biggest hit in
  // the game: long startup, huge range and damage, heavy knockback.
  super: {
    startup: 12, active: 10, recover: 26,
    range: 190, damage: 34, kb: 16, hitstun: 32,
    height: 80, yOff: 100, meter: 0, hitstop: 14, shake: 20,
  },
  // v8: air attacks — quick jab and a diving kick, aimed down at the
  // opponent (low yOff so they connect while descending onto the foe).
  airpunch: {
    startup: 3, active: 4, recover: 8,
    range: 70, damage: 5, kb: 2, hitstun: 9,
    height: 60, yOff: 100, meter: 6, hitstop: 3, shake: 2,
  },
  airkick: {
    startup: 6, active: 6, recover: 14,
    range: 100, damage: 12, kb: 8, hitstun: 18,
    height: 70, yOff: 60, meter: 12, hitstop: 6, shake: 7,
  },
  // v8: throw — a close grab (crouch + punch). Beats blocking outright.
  throw: {
    startup: 6, active: 4, recover: 16,
    range: 60, damage: 12, kb: 10, hitstun: 20,
    height: 60, yOff: 100, meter: 10, hitstop: 6, shake: 8,
  },
};

// Colours for hit sparks.
export const SPARK_COLORS = ['#ffd23e', '#ff9a3d', '#ffffff', '#ff5a2a'];
