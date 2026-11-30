// Silat Street — hit resolution: damage, block, meter, hit-stop, sparks, KO.
import { ATTACKS, CFG, SPARK_COLORS } from './config.js';
import { spawnDamageNumber, spawnFloatText, spawnRing } from './fx.js';
import { attackHitbox, hurtbox } from './fighters.js';

export function spawnSparks(game, x, y, n, big) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const sp = (big ? 7 : 4) * (0.5 + ((i * 37) % 10) / 14);
    game.sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2,
      life: big ? 22 : 14,
      maxLife: big ? 22 : 14,
      size: big ? 8 : 4,
      big,
      color: SPARK_COLORS[i % SPARK_COLORS.length],
    });
  }
}

export function spawnBlockSpark(game, x, y) {
  for (let i = 0; i < 6; i++) {
    game.sparks.push({
      x, y: y - 20 + i * 8,
      vx: (i % 2 === 0 ? 2.5 : -2.5),
      vy: -1,
      life: 10, maxLife: 10, size: 3,
      color: '#9fd8ff',
    });
  }
}

// v8: parry flash — a bright blue-white burst at the parry point.
export function spawnParrySparks(game, x, y) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    game.sparks.push({
      x, y,
      vx: Math.cos(a) * 6,
      vy: Math.sin(a) * 6 - 1,
      life: 16, maxLife: 16, size: 6, big: true,
      color: i % 2 === 0 ? '#7fe3ff' : '#ffffff',
    });
  }
}

export function updateSparks(game) {
  for (const s of game.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.25;
    s.life -= 1;
  }
  game.sparks = game.sparks.filter((s) => s.life > 0);
}

// Resolve one attacker's active hitbox against the defender.
function resolveAttack(att, def, game) {
  const hb = attackHitbox(att);
  if (!hb || att.hasHit) return;
  const hurt = hurtbox(def);
  const overlap =
    hb.x1 > hurt.x0 && hb.x0 < hurt.x1 && hb.yBot > hurt.yTop && hb.yTop < hurt.yBot;
  if (!overlap) return;
  att.hasHit = true;
  const atk = ATTACKS[att.attack];
  const hitX = att.dir > 0 ? Math.min(hb.x1, hurt.x1) : Math.max(hb.x0, hurt.x0);
  const hitY = (hb.yTop + hb.yBot) / 2;
  const facingAttacker = def.dir === -att.dir;
  const isThrow = att.attack === 'throw';

  // v8: parry — a block started within the last 10 frames turns the hit
  // aside: no damage, the attacker staggers open, the defender gains meter.
  if (def.blocking && facingAttacker && def.state !== 'hit' && !isThrow && def.parryT <= 10) {
    att.hasHit = true;
    att.attack = null;
    att.state = 'hit';
    att.stateT = 0;
    att.hitstun = 30;
    att.flash = 4;
    att.vx = -att.dir * 4;
    att.x += att.vx;
    def.meter = Math.min(CFG.METER_MAX, def.meter + 15);
    att.meter = Math.min(CFG.METER_MAX, att.meter + 2);
    // A parry breaks the attacker's combo.
    if (game.combo && game.combo.attacker === att) {
      game.combo = { attacker: null, count: 0, timer: 0 };
    }
    spawnParrySparks(game, hitX, hitY);
    spawnRing(game, hitX, hitY, true);
    spawnFloatText(game, hitX, hitY - 60, 'PARRY!', '#7fe3ff');
    game.hitstop = Math.max(game.hitstop, 6);
    game.shake = Math.max(game.shake, 6);
    if (game.sfx) game.sfx.block();
    return;
  }

  // v8: throws beat blocking outright.
  if (def.blocking && facingAttacker && def.state !== 'hit' && !isThrow) {
    // Blocked: chip damage only, guard flash + clang.
    def.hp = Math.max(0, def.hp - 1);
    def.meter = Math.min(CFG.METER_MAX, def.meter + 2);
    att.meter = Math.min(CFG.METER_MAX, att.meter + 2);
    def.vx = att.dir * 2;
    def.x += def.vx;
    // A blocked hit breaks the attacker's combo.
    if (game.combo && game.combo.attacker === att) {
      game.combo = { attacker: null, count: 0, timer: 0 };
    }
    spawnBlockSpark(game, hitX, hitY);
    game.hitstop = Math.max(game.hitstop, 2);
    if (game.sfx) game.sfx.block();
    return;
  }

  const dmg = att.attack === 'punch' ? att.punchDamage
    : att.attack === 'kick' ? att.kickDamage : atk.damage;
  // v7 combo counter: chained unblocked hits by the same attacker build a
  // combo (90-frame window); hits from the 3rd on deal a small bonus,
  // +1 per hit past 2, capped at +3.
  let comboBonus = 0;
  if (game.combo && game.combo.attacker === att && game.combo.timer > 0) {
    game.combo.count += 1;
    comboBonus = Math.min(3, game.combo.count - 2);
  } else {
    game.combo = { attacker: att, count: 1, timer: 0 };
  }
  game.combo.timer = 90;
  const totalDmg = dmg + Math.max(0, comboBonus);
  def.hp = Math.max(0, def.hp - totalDmg);
  def.meter = Math.min(CFG.METER_MAX, def.meter + 4);
  att.meter = Math.min(CFG.METER_MAX, att.meter + atk.meter);
  def.state = 'hit';
  def.stateT = 0;
  def.hitstun = atk.hitstun;
  def.flash = 6;
  def.blocking = false;
  def.crouching = false;
  def.vx = att.dir * atk.kb;
  def.x += def.vx;
  const big = att.attack === 'special' || att.attack === 'special2' || att.attack === 'super';
  spawnSparks(game, hitX, hitY, big ? 28 : 16, big);
  // v10: a super lands with an even bigger burst on top of the normal one.
  if (att.attack === 'super') spawnSparks(game, hitX, hitY, 20, true);
  spawnRing(game, hitX, hitY, big);
  spawnDamageNumber(game, hitX, hitY - 34, totalDmg, big);
  // v8: a throw announces itself, and a special landing fires the crowd up.
  if (isThrow) spawnFloatText(game, hitX, hitY - 60, 'LEMPAR!', '#ffd23e');
  // v9: the second special announces its own name in its own colour.
  if (att.attack === 'special2') {
    spawnFloatText(game, hitX, hitY - 60, `${att.special2Name.toUpperCase()}!`, att.special2Color);
  }
  // v10: the super announces its own name in its own colour, and the
  // crowd erupts — this is the biggest moment in the match.
  if (att.attack === 'super') {
    spawnFloatText(game, hitX, hitY - 60, `${att.superName.toUpperCase()}!`, att.superColor);
  }
  if (big && game.crowdExcite !== undefined) game.crowdExcite = Math.max(game.crowdExcite, att.attack === 'super' ? 90 : 30);
  // Impact flash: full-screen wash, stronger on specials, strongest on a super.
  game.flash = Math.max(game.flash || 0, att.attack === 'super' ? 0.5 : big ? 0.35 : 0.12);
  game.hitstop = Math.max(game.hitstop, atk.hitstop);
  game.shake = Math.max(game.shake, atk.shake);
  if (game.sfx) {
    if (att.attack === 'punch') game.sfx.punch();
    else if (att.attack === 'kick') game.sfx.kick();
    else game.sfx.special();
  }
  if (def.hp <= 0) game.onKO(att, def);
}

export function resolveCombat(game) {
  const [a, b] = game.fighters;
  resolveAttack(a, b, game);
  resolveAttack(b, a, game);
  // Bodies cannot pass through each other.
  const dx = b.x - a.x;
  if (Math.abs(dx) < CFG.BODY_PUSH && a.state !== 'ko' && b.state !== 'ko') {
    const push = (CFG.BODY_PUSH - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    if (a.x < CFG.MIN_X) a.x = CFG.MIN_X;
    if (b.x > CFG.MAX_X) b.x = CFG.MAX_X;
  }
}
