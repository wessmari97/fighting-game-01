// Silat Street — night-market alley stage, drawn with canvas shapes only.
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
// String-light bulbs along two catenary-ish rows.
const LIGHTS = [];
for (let row = 0; row < 2; row++) {
  const y0 = 96 + row * 46;
  for (let i = 0; i <= 24; i++) {
    const x = 30 + i * 52;
    const sag = Math.sin((i / 24) * Math.PI) * 26;
    LIGHTS.push({ x, y: y0 + sag, hue: ['#ffd23e', '#ff7a5c', '#7fe3ff', '#b6ff7a'][i % 4] });
  }
}
// Stall awning stripes and crates.
const CRATES = [];
for (let i = 0; i < 7; i++) {
  CRATES.push({ x: 60 + rand() * 1160, w: 34 + rand() * 26, h: 26 + rand() * 22 });
}
const STARS = [];
for (let i = 0; i < 60; i++) {
  STARS.push({ x: rand() * CFG.W, y: rand() * 150, r: rand() * 1.6 + 0.4 });
}

export function drawStage(ctx, frame) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#241a3d');
  sky.addColorStop(0.45, '#5c2a4d');
  sky.addColorStop(0.72, '#c65a3a');
  sky.addColorStop(1, '#2a1a20');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(frame * 0.02 + s.x);
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // Full moon with glow.
  const mx = 1060, my = 110;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
  glow.addColorStop(0, 'rgba(255,244,200,0.85)');
  glow.addColorStop(0.35, 'rgba(255,244,200,0.25)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 130, my - 130, 260, 260);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(mx, my, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,0.55)';
  ctx.beginPath(); ctx.arc(mx - 14, my - 8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 12, my + 14, 6, 0, Math.PI * 2); ctx.fill();

  // Distant tiled roofs.
  ctx.fillStyle = '#1c1226';
  for (let i = 0; i < 6; i++) {
    const rx = i * 230 - 40;
    ctx.beginPath();
    ctx.moveTo(rx, 300);
    ctx.lineTo(rx + 110, 210);
    ctx.lineTo(rx + 220, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#241731';
    ctx.fillRect(rx + 96, 210, 28, 26);
    ctx.fillStyle = '#1c1226';
  }

  // Market stalls left and right (muted, so fighters pop).
  drawStall(ctx, 30, 470, 250, '#7a3b2e', '#e8a34c');
  drawStall(ctx, 1000, 470, 250, '#2e4a5c', '#e8a34c');

  // String lights.
  for (const l of LIGHTS) {
    ctx.strokeStyle = 'rgba(40,25,40,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.x - 26, l.y - 14);
    ctx.quadraticCurveTo(l.x, l.y + 6, l.x + 26, l.y - 14);
    ctx.stroke();
    const tw = 0.75 + 0.25 * Math.sin(frame * 0.05 + l.x * 0.13);
    ctx.globalAlpha = tw;
    ctx.fillStyle = l.hue;
    ctx.beginPath();
    ctx.arc(l.x, l.y + 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25 * tw;
    ctx.beginPath();
    ctx.arc(l.x, l.y + 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Ground: cobbled alley.
  const g = ctx.createLinearGradient(0, CFG.GROUND, 0, CFG.H);
  g.addColorStop(0, '#4a3430');
  g.addColorStop(1, '#241a18');
  ctx.fillStyle = g;
  ctx.fillRect(0, CFG.GROUND, CFG.W, CFG.H - CFG.GROUND);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(40 + i * 78, CFG.GROUND + 26 + (i % 3) * 30, 56, 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, CFG.GROUND, CFG.W, 4);

  // Crates.
  for (const c of CRATES) {
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(c.x, CFG.GROUND - c.h, c.w, c.h);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, CFG.GROUND - c.h, c.w, c.h);
  }

  // Soft vignette so the fighters read first.
  const v = ctx.createRadialGradient(640, 360, 260, 640, 360, 780);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
}

function drawStall(ctx, x, y, w, color, awning) {
  // Counter + posts.
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 90);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(x + 8, y - 96, 10, 96);
  ctx.fillRect(x + w - 18, y - 96, 10, 96);
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? awning : '#f5e6c8';
    const ax = x - 6 + i * ((w + 12) / 6);
    ctx.beginPath();
    ctx.moveTo(ax, y - 96);
    ctx.lineTo(ax + (w + 12) / 6, y - 96);
    ctx.lineTo(ax + (w + 12) / 6 - 8, y - 58);
    ctx.lineTo(ax - 8, y - 58);
    ctx.closePath();
    ctx.fill();
  }
  // Goods on the counter: fruit / snacks as coloured dots.
  const goods = ['#ff5a3c', '#ffd23e', '#7ac74f', '#ff9a3d'];
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = goods[i % goods.length];
    ctx.beginPath();
    ctx.arc(x + 24 + i * 22, y - 8, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Warm lantern glow.
  const lg = ctx.createRadialGradient(x + w / 2, y - 40, 4, x + w / 2, y - 40, 90);
  lg.addColorStop(0, 'rgba(255,190,90,0.28)');
  lg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(x - 60, y - 130, w + 120, 180);
}
