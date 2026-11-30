// Silat Street — visual effects: damage numbers, dust puffs, impact rings.
// Pure canvas effects; no gameplay logic lives here. All motion is
// deterministic (no Math.random) so screenshots are reproducible.
import { CFG } from './config.js';

export function spawnDamageNumber(game, x, y, dmg, big) {
  game.damageNumbers.push({ x, y, dmg, big: !!big, life: 45, maxLife: 45 });
}

export function spawnDust(game, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i / n) + (i % 2 ? 0.4 : -0.4);
    game.dust.push({
      x: x + Math.cos(a) * 7 * (i % 3 + 1),
      y: y - 4 - (i % 3) * 3,
      vx: Math.cos(a) * 1.6,
      vy: -0.4 - (i % 3) * 0.25,
      r: 6 + (i % 4) * 2,
      life: 26, maxLife: 26,
    });
  }
}

export function spawnRing(game, x, y, big) {
  game.rings.push({ x, y, r: 8, life: big ? 16 : 11, maxLife: big ? 16 : 11, big: !!big });
}

// v8: floating callout text (PARRY!, LEMPAR!, …) — big outlined words that
// rise and fade like damage numbers.
export function spawnFloatText(game, x, y, text, color) {
  if (!game.floatTexts) game.floatTexts = [];
  game.floatTexts.push({ x, y, text, color: color || '#ffd23e', life: 50, maxLife: 50 });
}

export function updateFx(game) {
  for (const d of game.damageNumbers) {
    d.y -= 1.4;
    d.life -= 1;
  }
  game.damageNumbers = game.damageNumbers.filter((d) => d.life > 0);
  for (const p of game.dust) {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.r += 0.7;
    p.life -= 1;
  }
  game.dust = game.dust.filter((p) => p.life > 0);
  for (const r of game.rings) {
    r.r += r.big ? 7 : 5;
    r.life -= 1;
  }
  game.rings = game.rings.filter((r) => r.life > 0);
  for (const t of game.trails) t.life -= 1;
  game.trails = game.trails.filter((t) => t.life > 0);
  if (game.floatTexts) {
    for (const t of game.floatTexts) {
      t.y -= 1.2;
      t.life -= 1;
    }
    game.floatTexts = game.floatTexts.filter((t) => t.life > 0);
  }
}

export function drawFx(ctx, game) {
  // Impact rings (expanding circles at the hit point).
  for (const r of game.rings) {
    const a = Math.max(0, r.life / r.maxLife);
    ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = r.big ? '#ffd23e' : '#ffffff';
    ctx.lineWidth = r.big ? 5 : 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Dust puffs (soft tan circles near the ground).
  for (const p of game.dust) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.45;
    ctx.fillStyle = '#d8c9a8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating damage numbers (pop in, rise, fade).
  ctx.textAlign = 'center';
  for (const d of game.damageNumbers) {
    const a = Math.max(0, d.life / d.maxLife);
    const pop = d.life > d.maxLife - 5 ? 1 + (d.maxLife - d.life) * 0.06 : 1;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(pop, pop);
    ctx.globalAlpha = a;
    ctx.font = `bold ${d.big ? 44 : 32}px "Arial Black", Arial, sans-serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(20,8,4,0.9)';
    ctx.strokeText(String(d.dmg), 0, 0);
    ctx.fillStyle = d.big ? '#ff7a1a' : '#ffd23e';
    ctx.fillText(String(d.dmg), 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // Floating callout words (PARRY!, LEMPAR!) — pop in, rise, fade.
  if (game.floatTexts) {
    for (const t of game.floatTexts) {
      const a = Math.max(0, t.life / t.maxLife);
      const pop = t.life > t.maxLife - 5 ? 1 + (t.maxLife - t.life) * 0.05 : 1;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = a;
      ctx.font = 'bold 40px "Arial Black", Arial, sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(20,8,4,0.9)';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
