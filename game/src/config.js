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
    height: 46, yOff: 118, meter: 8, hitstop: 4, shake: 2,
  },
  kick: {
    startup: 8, active: 5, recover: 15,
    range: 118, damage: 10, kb: 6, hitstun: 15,
    height: 52, yOff: 88, meter: 12, hitstop: 6, shake: 4,
  },
  special: {
    startup: 10, active: 12, recover: 20,
    range: 170, damage: 22, kb: 12, hitstun: 24,
    height: 70, yOff: 108, meter: 0, hitstop: 10, shake: 10,
  },
};

// Colours for hit sparks.
export const SPARK_COLORS = ['#ffd23e', '#ff9a3d', '#ffffff', '#ff5a2a'];
