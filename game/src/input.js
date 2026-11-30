// Silat Street — keyboard input with a short action buffer.
// Two players share one keyboard. No network, no libraries.
export class Input {
  constructor() {
    this.down = new Set(); // codes currently held
    this.pressed = new Set(); // codes pressed since the last frame
    this.buf = []; // { player, action, frame } — buffered attacks
    this.anyKey = false; // any key pressed since last frame (for title screens)
  }

  attach(target) {
    target.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      this.anyKey = true;
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });
  }

  isDown(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Record an attack press so it still comes out a few frames later
  // (input buffer: forgiving, no input lag feel).
  pushBuffer(player, action, frame) {
    this.buf.push({ player, action, frame });
  }

  // Take a buffered action if one was pressed within the last 8 frames.
  takeBuffer(player, action, frame) {
    const i = this.buf.findIndex(
      (b) => b.player === player && b.action === action && frame - b.frame <= 8,
    );
    if (i >= 0) {
      this.buf.splice(i, 1);
      return true;
    }
    return false;
  }

  prune(frame) {
    this.buf = this.buf.filter((b) => frame - b.frame <= 8);
  }

  endFrame() {
    this.pressed.clear();
    this.anyKey = false;
  }
}

// Every code the game listens to (prevents page scroll on arrows/space).
export const GAME_KEYS = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH', 'KeyJ',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyK', 'KeyL', 'Comma', 'Period',
  'KeyP', 'KeyR', 'KeyM', 'KeyC', 'Enter', 'Space', 'Escape',
  'KeyV', // v10: survival mode on the title screen
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', // v6 fighter select, v9: 5th fighter, v10: 6th fighter
]);

// Per-player control mapping.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', block: 'KeyH', special: 'KeyJ',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', block: 'Period', special: 'Comma',
};

// Build the per-frame control state for one player from the raw input.
export function readControls(input, keys, player, frame) {
  const move =
    (input.isDown(keys.right) ? 1 : 0) - (input.isDown(keys.left) ? 1 : 0);
  if (input.wasPressed(keys.punch)) input.pushBuffer(player, 'punch', frame);
  if (input.wasPressed(keys.kick)) input.pushBuffer(player, 'kick', frame);
  if (input.wasPressed(keys.special)) input.pushBuffer(player, 'special', frame);
  return {
    move,
    jump: input.wasPressed(keys.jump),
    crouch: input.isDown(keys.crouch),
    block: input.isDown(keys.block),
    punch: input.takeBuffer(player, 'punch', frame),
    kick: input.takeBuffer(player, 'kick', frame),
    special: input.takeBuffer(player, 'special', frame),
  };
}
