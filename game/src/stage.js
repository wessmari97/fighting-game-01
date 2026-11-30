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

export function drawStage(ctx, frame, stage, excite = 0) {
  // v10: fifth arena — Hutan (an Indonesian jungle clearing). Tall trees,
  // hanging vines, sun rays through the canopy, ferns, the crowd on the
  // forest floor; the ring stays the default.
  if (stage === 'hutan') {
    drawHutan(ctx, frame, excite);
    return;
  }
  // v9: fourth arena — Candi (a temple courtyard at dawn). Stone gates,
  // a statue, torches and mist; the ring stays the default.
  if (stage === 'candi') {
    drawCandi(ctx, frame, excite);
    return;
  }
  // v8: third arena — Pantai (sunset beach). Warm lantern light,
  // string bulbs, food-stall awnings; the ring stays the default.
  if (stage === 'pantai') {
    drawPantai(ctx, frame, excite);
    return;
  }
  // v7: second arena — Pasar Malam (night market). Warm lantern light,
  // string bulbs, food-stall awnings; the ring stays the default.
  if (stage === 'pasar') {
    drawPasar(ctx, frame, excite);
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

  // Crowd in the stands (behind the ring). v8: when the crowd is excited
  // (a special landed, a KO) they jump and wave — bigger bob, higher hop.
  for (const c of CROWD) {
    const bob = Math.sin(frame * 0.04 + c.ph) * (1.5 + excite * 7)
      - (excite > 0 ? Math.abs(Math.sin(frame * 0.25 + c.ph)) * excite * 8 : 0);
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

// v9: Candi arena — a temple courtyard at dawn. Indigo sky melting into a
// rose-and-gold horizon, drifting mist, a split gate (candi bentar) with a
// mountain behind it, a stone statue, flickering torches, stone steps with
// the crowd, a mossy stone floor and a dark-stone apron. Same ground line
// (fighters stand at CFG.GROUND = 600), no ropes — a temple bout.
const candiRand = mulberry32(20261201);
const MOSS = [];
for (let i = 0; i < 22; i++) {
  MOSS.push({
    x: 30 + candiRand() * 1220,
    y: 566 + candiRand() * 66,
    rx: 8 + candiRand() * 18,
    ry: 3 + candiRand() * 4,
  });
}

function drawCandi(ctx, frame, excite = 0) {
  // Dawn sky: indigo up top, rose in the middle, gold at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#141433');
  sky.addColorStop(0.45, '#5b2a4a');
  sky.addColorStop(0.72, '#c65d3a');
  sky.addColorStop(1, '#3d1f1f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // A low gold sun rising behind the gate gap.
  const sun = ctx.createRadialGradient(640, 470, 8, 640, 470, 170);
  sun.addColorStop(0, 'rgba(255,214,120,0.85)');
  sun.addColorStop(0.4, 'rgba(255,170,60,0.4)');
  sun.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(640 - 170, 470 - 170, 340, 340);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(640, 470, 40, 0, Math.PI * 2);
  ctx.fill();

  // A distant mountain silhouette behind the gate gap.
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.moveTo(430, 560);
  ctx.lineTo(640, 380);
  ctx.lineTo(850, 560);
  ctx.closePath();
  ctx.fill();

  // Candi bentar (split gate): two stepped stone towers flanking the gap.
  // Each tower is three tiers narrowing upward, with a moss cap.
  for (const baseX of [400, 780]) {
    const w0 = 110;
    for (let tier = 0; tier < 3; tier++) {
      const tw = w0 - tier * 24;
      const th = 84 - tier * 10;
      const ty = 560 - (tier + 1) * 84 + tier * 10;
      ctx.fillStyle = '#6b6b6b';
      ctx.fillRect(baseX, ty, tw, th);
      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(baseX, ty, tw, 6);
      ctx.fillStyle = '#7d7d7d';
      ctx.fillRect(baseX + 6, ty + 10, tw - 12, th - 16);
    }
    // Moss cap on the top tier.
    ctx.fillStyle = '#5a7d4a';
    ctx.fillRect(baseX + 8, 560 - 3 * 84 + 2 * 10, w0 - 48, 10);
    // A small stone finial on top.
    ctx.fillStyle = '#4a4a4a';
    ctx.beginPath();
    ctx.moveTo(baseX + (w0 - 48) / 2, 560 - 3 * 84 + 2 * 10 - 26);
    ctx.lineTo(baseX + (w0 - 48) / 2 + 14, 560 - 3 * 84 + 2 * 10);
    ctx.lineTo(baseX + (w0 - 48) / 2 - 14, 560 - 3 * 84 + 2 * 10);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting mist bands across the courtyard (deterministic from frame).
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  for (let i = 0; i < 3; i++) {
    const mx = 320 + i * 320 + Math.sin(frame * 0.01 + i * 2) * 24;
    const my = 470 + i * 26;
    ctx.beginPath();
    ctx.ellipse(mx, my, 260, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone statue (a seated figure) on the right, dark against the dawn.
  ctx.fillStyle = '#555555';
  ctx.beginPath();
  ctx.moveTo(1080, 560);
  ctx.lineTo(1092, 516);
  ctx.lineTo(1148, 516);
  ctx.lineTo(1160, 560);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1120, 496, 22, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1120, 462, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b6b6b';
  ctx.beginPath();
  ctx.ellipse(1120, 496, 16, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // The statue's arms resting on its lap.
  ctx.strokeStyle = '#555555';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(1104, 486);
  ctx.lineTo(1096, 516);
  ctx.moveTo(1136, 486);
  ctx.lineTo(1144, 516);
  ctx.stroke();

  // Torches with flickering flames (deterministic from the frame).
  for (const tx of [300, 980]) {
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(tx - 3, 448, 6, 112);
    ctx.fillStyle = '#6b6b6b';
    ctx.fillRect(tx - 10, 444, 20, 8);
    const flick = Math.sin(frame * 0.3 + tx) * 3;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.ellipse(tx, 430 + flick * 0.4, 10, 16 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(tx, 434 + flick * 0.4, 5, 9 + flick * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone steps with the crowd standing on them behind the fight.
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(0, 492, CFG.W, 14);
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 522, CFG.W, 14);
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(0, 548, CFG.W, 12);
  let ci = 0;
  for (const c of CROWD) {
    if (ci % 2 !== 0) { ci++; continue; }
    ci++;
    const bob = Math.sin(frame * 0.04 + c.ph) * (1.5 + excite * 7)
      - (excite > 0 ? Math.abs(Math.sin(frame * 0.25 + c.ph)) * excite * 8 : 0);
    const cy = 478 + (ci % 3) * 22;
    ctx.fillStyle = c.shirt;
    ctx.fillRect(c.x - 8, cy + 4 + bob, 16, 22);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, cy + bob, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mossy stone floor (fighters stand on it; feet at CFG.GROUND = 600).
  ctx.fillStyle = '#5d5d5d';
  ctx.fillRect(0, 560, CFG.W, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(0, 560, CFG.W, 4);
  for (const m of MOSS) {
    ctx.fillStyle = 'rgba(90,125,74,0.55)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre logo circle under the fighters.
  ctx.strokeStyle = 'rgba(217,160,91,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 600, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(217,160,91,0.45)';
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CANDI', 640, 608);

  // Dark-stone apron with the CANDI banner.
  ctx.fillStyle = '#292524';
  ctx.fillRect(0, 640, CFG.W, 80);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 640, CFG.W, 6);
  ctx.font = 'bold 44px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ CANDI ★', CFG.W / 2, 682);

  drawVignette(ctx);
}

// v7: Pasar Malam arena — a night-market street fight. Warm lantern light,
// string bulbs overhead, food-stall awnings flanking the crowd, a stone
// floor with warm light pools and a dark-red apron. Same crowd, same
// ground line (fighters stand at CFG.GROUND = 600), no ropes — it is a
// street fight, not a ring bout.
const BULB_COLORS = ['#ffd23e', '#ff7a5c', '#7ac74f', '#ff9a3d', '#f5f2ea'];

function drawPasar(ctx, frame, excite = 0) {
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
    const bob = Math.sin(frame * 0.04 + c.ph) * (1.5 + excite * 7)
      - (excite > 0 ? Math.abs(Math.sin(frame * 0.25 + c.ph)) * excite * 8 : 0);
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

// v8: Pantai arena — a sunset beach fight. Dusk-purple sky melting into
// an orange horizon, a low sun glittering on the sea, a perahu silhouette,
// a palm tree and a beach umbrella, warm sand under the fighters and a
// sandy apron. Same crowd (on the sand behind the fight), same ground line
// (fighters stand at CFG.GROUND = 600), no ropes — a beach bout.
const beachRand = mulberry32(20261130);
const SHELLS = [];
for (let i = 0; i < 26; i++) {
  SHELLS.push({
    x: 40 + beachRand() * 1200,
    y: 566 + beachRand() * 66,
    r: 2 + beachRand() * 3,
    col: ['#f5f2ea', '#e8b48a', '#ffd23e', '#ff9a3d'][Math.floor(beachRand() * 4)],
  });
}

function drawPantai(ctx, frame, excite = 0) {
  // Sunset sky: dusk purple up top, orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#241a4d');
  sky.addColorStop(0.45, '#7c2d12');
  sky.addColorStop(0.72, '#ea580c');
  sky.addColorStop(1, '#451a03');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Low sun with a warm halo, glittering on the sea below.
  const sun = ctx.createRadialGradient(880, 300, 10, 880, 300, 190);
  sun.addColorStop(0, 'rgba(255,220,120,0.9)');
  sun.addColorStop(0.35, 'rgba(255,170,60,0.45)');
  sun.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(880 - 190, 300 - 190, 380, 380);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(880, 300, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(880, 300, 38, 0, Math.PI * 2);
  ctx.fill();

  // The sea: a dark blue-purple band with wave lines and sun glints.
  const sea = ctx.createLinearGradient(0, 380, 0, 560);
  sea.addColorStop(0, '#1e3a5f');
  sea.addColorStop(1, '#0f2040');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 380, CFG.W, 180);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let w = 0; w < 4; w++) {
    const wy = 410 + w * 34;
    ctx.beginPath();
    for (let x = 0; x <= CFG.W; x += 40) {
      const yy = wy + Math.sin((x + frame * 1.2 + w * 90) * 0.02) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sun glints on the water under the sun.
  ctx.fillStyle = 'rgba(255,210,62,0.35)';
  for (let i = 0; i < 5; i++) {
    const gw = 90 - i * 12;
    ctx.fillRect(880 - gw / 2, 396 + i * 30, gw, 5);
  }

  // Perahu (outrigger canoe) silhouette on the sea, left side.
  ctx.fillStyle = '#0a0f1e';
  ctx.beginPath();
  ctx.moveTo(150, 470);
  ctx.quadraticCurveTo(260, 492, 380, 470);
  ctx.lineTo(360, 486);
  ctx.quadraticCurveTo(260, 506, 170, 486);
  ctx.closePath();
  ctx.fill();
  // Outrigger float and poles.
  ctx.fillRect(240, 478, 120, 3);
  ctx.fillRect(280, 470, 4, 12);
  ctx.fillRect(330, 470, 4, 12);
  ctx.fillStyle = '#0a0f1e';
  ctx.beginPath();
  ctx.ellipse(330, 488, 34, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // A small sail triangle.
  ctx.beginPath();
  ctx.moveTo(250, 470);
  ctx.lineTo(250, 420);
  ctx.lineTo(300, 470);
  ctx.closePath();
  ctx.fill();

  // Palm tree on the right, dark against the sunset.
  ctx.fillStyle = '#14100a';
  ctx.beginPath();
  ctx.moveTo(1150, 560);
  ctx.quadraticCurveTo(1160, 420, 1180, 340);
  ctx.lineTo(1192, 344);
  ctx.quadraticCurveTo(1176, 430, 1168, 560);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.15 - (i * Math.PI) / 7;
    ctx.beginPath();
    ctx.moveTo(1186, 344);
    ctx.quadraticCurveTo(1186 + Math.cos(a) * 70, 344 + Math.sin(a) * 40 - 14, 1186 + Math.cos(a) * 110, 344 + Math.sin(a) * 70 + 26);
    ctx.quadraticCurveTo(1186 + Math.cos(a) * 70, 344 + Math.sin(a) * 40 + 8, 1186, 344);
    ctx.closePath();
    ctx.fill();
  }

  // Beach umbrella on the left, striped red and cream.
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(96, 420, 6, 140);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e8442e' : '#f5f2ea';
    ctx.beginPath();
    ctx.moveTo(99, 420);
    ctx.lineTo(99 - 60 + (i * 120) / 6, 470);
    ctx.lineTo(99 - 60 + ((i + 1) * 120) / 6, 470);
    ctx.closePath();
    ctx.fill();
  }

  // Beach crowd: the seeded crowd, standing on the sand behind the fight.
  let ci = 0;
  for (const c of CROWD) {
    if (ci % 3 !== 0) { ci++; continue; }
    ci++;
    const bob = Math.sin(frame * 0.04 + c.ph) * (1.5 + excite * 7)
      - (excite > 0 ? Math.abs(Math.sin(frame * 0.25 + c.ph)) * excite * 8 : 0);
    const cy = 512 + (ci % 2) * 24;
    ctx.fillStyle = c.shirt;
    ctx.fillRect(c.x - 8, cy + 4 + bob, 16, 22);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, cy + bob, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm sand floor (fighters stand on it; feet at CFG.GROUND = 600).
  ctx.fillStyle = '#d9a05b';
  ctx.fillRect(0, 560, CFG.W, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 560, CFG.W, 4);
  // Wet sand band and shells.
  ctx.fillStyle = 'rgba(120,70,20,0.25)';
  ctx.fillRect(0, 600, CFG.W, 10);
  for (const s of SHELLS) {
    ctx.fillStyle = s.col;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre logo circle under the fighters.
  ctx.strokeStyle = 'rgba(120,50,10,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 600, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,50,10,0.45)';
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PANTAI', 640, 596);
  ctx.fillText('SUNSET', 640, 618);

  // Sandy apron with the PANTAI banner.
  ctx.fillStyle = '#3d2c14';
  ctx.fillRect(0, 640, CFG.W, 80);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 640, CFG.W, 6);
  ctx.font = 'bold 44px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ PANTAI ★', CFG.W / 2, 682);

  drawVignette(ctx);
}

// v10: Hutan arena — an Indonesian jungle clearing at midday. A dark
// canopy overhead with sun rays cutting through, tall trees with hanging
// vines, ferns at the edges, the crowd on the forest floor, earth and
// fallen leaves under the fighters and a dark-green apron. Same ground
// line (fighters stand at CFG.GROUND = 600), no ropes — a jungle bout.
const hutanRand = mulberry32(20261210);
const LEAVES = [];
for (let i = 0; i < 30; i++) {
  LEAVES.push({
    x: 30 + hutanRand() * 1220,
    y: 566 + hutanRand() * 66,
    rx: 4 + hutanRand() * 8,
    ry: 2 + hutanRand() * 3,
    col: ['#a16207', '#ca8a04', '#78350f', '#4a7c2e'][Math.floor(hutanRand() * 4)],
  });
}

function drawHutan(ctx, frame, excite = 0) {
  // Jungle sky: deep green canopy up top, lighter where the sun breaks
  // through, warm earth at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#0b1f14');
  sky.addColorStop(0.5, '#14532d');
  sky.addColorStop(0.8, '#3f6212');
  sky.addColorStop(1, '#2d1f0e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // God rays: translucent gold wedges slanting down from the canopy.
  ctx.fillStyle = 'rgba(255,230,150,0.10)';
  for (const [rx, rw] of [[300, 90], [620, 120], [950, 80]]) {
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + rw, 0);
    ctx.lineTo(rx + rw + 140, 560);
    ctx.lineTo(rx + 140, 560);
    ctx.closePath();
    ctx.fill();
  }

  // Canopy blobs along the top edge — dark green, overlapping.
  for (const [cx, cy, cr, col] of [
    [120, 30, 130, '#166534'], [420, 10, 150, '#14532d'], [760, 24, 140, '#166534'],
    [1060, 16, 150, '#14532d'], [640, 40, 120, '#15803d'],
  ]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cr, 60, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big bright leaves at fixed spots — the jungle's colour signature.
  for (const [lx, ly, rot, col] of [
    [190, 90, -0.5, '#22c55e'], [1090, 80, 0.4, '#22c55e'], [640, 58, 0.1, '#16a34a'],
  ]) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-44, 0);
    ctx.lineTo(44, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Tall trees on both sides: trunks with hanging vines.
  for (const tx of [110, 1170]) {
    ctx.fillStyle = '#3f2d1c';
    ctx.beginPath();
    ctx.moveTo(tx - 22, 560);
    ctx.quadraticCurveTo(tx - 14, 300, tx - 6, 120);
    ctx.lineTo(tx + 10, 120);
    ctx.quadraticCurveTo(tx + 18, 300, tx + 26, 560);
    ctx.closePath();
    ctx.fill();
    // Vines hanging from the canopy, swaying gently (deterministic).
    for (let v = 0; v < 3; v++) {
      const vx = tx + (v - 1) * 34;
      const sway = Math.sin(frame * 0.02 + tx + v * 2) * 6;
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(vx, 120);
      ctx.quadraticCurveTo(vx + sway, 220, vx + sway * 1.5, 300 + v * 24);
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(vx + sway * 1.5, 300 + v * 24, 12, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ferns at the floor edges.
  for (const fx of [60, 240, 1040, 1220]) {
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(fx, 560);
      ctx.quadraticCurveTo(fx + i * 14, 510, fx + i * 26, 470 + Math.abs(i) * 8);
      ctx.stroke();
    }
  }

  // Jungle crowd: the seeded crowd, standing on the forest floor behind
  // the fight.
  let ci = 0;
  for (const c of CROWD) {
    if (ci % 3 !== 0) { ci++; continue; }
    ci++;
    const bob = Math.sin(frame * 0.04 + c.ph) * (1.5 + excite * 7)
      - (excite > 0 ? Math.abs(Math.sin(frame * 0.25 + c.ph)) * excite * 8 : 0);
    const cy = 512 + (ci % 2) * 24;
    ctx.fillStyle = c.shirt;
    ctx.fillRect(c.x - 8, cy + 4 + bob, 16, 22);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, cy + bob, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Earth floor with moss patches and fallen leaves (fighters stand on it;
  // feet at CFG.GROUND = 600).
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(0, 560, CFG.W, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 560, CFG.W, 4);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#4a7c2e';
    ctx.beginPath();
    ctx.ellipse(120 + i * 150, 592 + (i % 3) * 12, 42, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const l of LEAVES) {
    ctx.fillStyle = l.col;
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx, l.ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre logo circle under the fighters.
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 600, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HUTAN', 640, 596);
  ctx.fillText('RIMBA', 640, 618);

  // Dark-green apron with the HUTAN banner.
  ctx.fillStyle = '#1a2e1a';
  ctx.fillRect(0, 640, CFG.W, 80);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 640, CFG.W, 6);
  ctx.font = 'bold 44px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ HUTAN ★', CFG.W / 2, 682);

  drawVignette(ctx);
}
