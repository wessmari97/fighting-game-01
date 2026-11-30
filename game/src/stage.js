// Silat Street — boxing-ring arena stage, drawn with canvas shapes only.
// v4: the night-market alley is replaced by a ring (crowd, ropes, corner posts,
// canvas floor, SILAT STREET apron), after Dan's mobile-boxing reference.
// All decoration positions come from a fixed seed, so every render is identical.
import { CFG } from './config.js';

// Deterministic PRNG (mulberry32) — the stage never changes between runs.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261129);
// Crowd heads in the stands: rows of small dots, varied skin and shirt colours.
const CROWD = [];
const CROWD_COLORS = ['#8a5a3b', '#a9744f', '#c08a5e', '#6e4527', '#e8b48a', '#5a3a28'];
const SHIRT_COLORS = ['#e8442e', '#2456c8', '#ffd23e', '#7ac74f', '#f5f2ea', '#ff7a5c', '#1f8fa8'];
for (let row = 0; row < 5; row++) {
  const y = 118 + row * 62;
  const n = 26 - row * 2;
  for (let i = 0; i < n; i++) {
    CROWD.push({
      x: 30 + (i + 0.5) * (1220 / n) + (rand() - 0.5) * 18,
      y: y + (rand() - 0.5) * 10,
      r: 6 + rand() * 3,
      skin: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
      shirt: SHIRT_COLORS[Math.floor(rand() * SHIRT_COLORS.length)],
      ph: rand() * Math.PI * 2,
    });
  }
}

export function drawStage(ctx, frame, stage) {
  // v7: second arena — Pasar Malam (night market). Warm lantern light,
  // string bulbs, food-stall awnings; the ring stays the default.
  if (stage === 'pasar') {
    drawPasar(ctx, frame);
    return;
  }
  // Arena: dark blue-purple gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#10142a');
  sky.addColorStop(0.55, '#241a3d');
  sky.addColorStop(1, '#120e20');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Spotlights from the top corners.
  for (const sx of [220, 1060]) {
    const beam = ctx.createRadialGradient(sx, 0, 10, sx, 240, 420);
    beam.addColorStop(0, 'rgba(255,244,200,0.22)');
    beam.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(sx - 420, 0, 840, 480);
  }

  // Crowd in the stands (behind the ring).
  for (const c of CROWD) {
    const bob = Math.sin(frame * 0.04 + c.ph) * 1.5;
    ctx.fillStyle = c.shirt;
    ctx.fillRect(c.x - 8, c.y + 4 + bob, 16, 22);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Corner posts (behind the fighters).
  for (const [px, col] of [[70, '#e8442e'], [420, '#2456c8'], [860, '#2456c8'], [1210, '#e8442e']]) {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(px - 5, 428, 10, 172);
    ctx.fillStyle = col;
    ctx.fillRect(px - 8, 420, 16, 14);
  }

  // Ring ropes: red, white, blue — slight sag, behind the fighters.
  const ropes = [['#e8442e', 452], ['#f5f2ea', 486], ['#2456c8', 520]];
  for (const [col, y] of ropes) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(CFG.W / 2, y + 10, CFG.W, y);
    ctx.stroke();
  }

  // Ring canvas floor (fighters stand on it; feet at CFG.GROUND = 600).
  ctx.fillStyle = '#79c9b8';
  ctx.fillRect(0, 560, CFG.W, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 560, CFG.W, 4);
  // Centre logo circle under the fighters.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 600, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SILAT', 640, 596);
  ctx.fillText('STREET', 640, 618);

  // Ring apron with the SILAT STREET banner.
  ctx.fillStyle = '#16213a';
  ctx.fillRect(0, 640, CFG.W, 80);
  ctx.fillStyle = '#e8442e';
  ctx.fillRect(0, 640, CFG.W, 6);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ SILAT STREET ★', CFG.W / 2, 682);

  // Soft vignette so the fighters read first.
  drawVignette(ctx);
}

function drawVignette(ctx) {
  const v = ctx.createRadialGradient(640, 360, 260, 640, 360, 780);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
}

// v7: Pasar Malam arena — a night-market street fight. Warm lantern light,
// string bulbs overhead, food-stall awnings flanking the crowd, a stone
// floor with warm light pools and a dark-red apron. Same crowd, same
// ground line (fighters stand at CFG.GROUND = 600), no ropes — it is a
// street fight, not a ring bout.
const BULB_COLORS = ['#ffd23e', '#ff7a5c', '#7ac74f', '#ff9a3d', '#f5f2ea'];

function drawPasar(ctx, frame) {
  // Warm night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#1a0f2e');
  sky.addColorStop(0.55, '#3d1a2e');
  sky.addColorStop(1, '#120e20');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  // Warm glow low on the horizon.
  const glow = ctx.createRadialGradient(640, 560, 40, 640, 560, 620);
  glow.addColorStop(0, 'rgba(255,150,60,0.20)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // String lights: three sagging rows of coloured bulbs across the top.
  for (let row = 0; row < 3; row++) {
    const baseY = 84 + row * 40;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(CFG.W / 2, baseY + 44, CFG.W, baseY);
    ctx.stroke();
    let i = 0;
    for (let x = 60; x <= 1220; x += 64, i++) {
      const y = baseY + Math.round(22 * Math.sin((Math.PI * x) / CFG.W));
      const col = BULB_COLORS[(i + row * 2) % BULB_COLORS.length];
      // Glow halo, then the bulb, then a white core.
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crowd in the stands (same seeded crowd as the ring).
  for (const c of CROWD) {
    const bob = Math.sin(frame * 0.04 + c.ph) * 1.5;
    ctx.fillStyle = c.shirt;
    ctx.fillRect(c.x - 8, c.y + 4 + bob, 16, 22);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Food stalls flanking the arena: striped awning, warm counter light,
  // hanging red lanterns.
  for (const [sx, stripeA, stripeB] of [[30, '#e8442e', '#f5f2ea'], [1030, '#2e7d32', '#ffd23e']]) {
    const sw = 220;
    // Awning: slanted, striped.
    for (let s = 0; s < 8; s++) {
      ctx.fillStyle = s % 2 === 0 ? stripeA : stripeB;
      ctx.beginPath();
      ctx.moveTo(sx + (s * sw) / 8, 400);
      ctx.lineTo(sx + ((s + 1) * sw) / 8, 400);
      ctx.lineTo(sx + ((s + 1) * sw) / 8 + 10, 436);
      ctx.lineTo(sx + (s * sw) / 8 + 10, 436);
      ctx.closePath();
      ctx.fill();
    }
    // Counter with a warm light strip.
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(sx, 470, sw, 56);
    ctx.fillStyle = 'rgba(255,190,90,0.85)';
    ctx.fillRect(sx, 470, sw, 6);
    // Hanging lanterns under the awning.
    for (const lx of [sx + 50, sx + sw - 50]) {
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 436);
      ctx.lineTo(lx, 448);
      ctx.stroke();
      ctx.fillStyle = '#e8442e';
      ctx.beginPath();
      ctx.ellipse(lx, 458, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(lx - 5, 442, 10, 4);
      ctx.fillRect(lx - 5, 470, 10, 4);
    }
  }

  // Stone floor (fighters stand on it; feet at CFG.GROUND = 600).
  ctx.fillStyle = '#4a3436';
  ctx.fillRect(0, 560, CFG.W, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 560, CFG.W, 4);
  // Warm light pools on the floor.
  for (const px of [200, 640, 1080]) {
    ctx.fillStyle = 'rgba(255,180,80,0.10)';
    ctx.beginPath();
    ctx.ellipse(px, 600, 130, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre logo circle under the fighters.
  ctx.strokeStyle = 'rgba(255,210,62,0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 600, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,210,62,0.35)';
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PASAR', 640, 596);
  ctx.fillText('MALAM', 640, 618);

  // Dark-red apron with the PASAR MALAM banner.
  ctx.fillStyle = '#3d1414';
  ctx.fillRect(0, 640, CFG.W, 80);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 640, CFG.W, 6);
  ctx.font = 'bold 44px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ PASAR MALAM ★', CFG.W / 2, 682);

  drawVignette(ctx);
}
