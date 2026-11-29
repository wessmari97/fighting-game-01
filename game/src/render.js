// Silat Street — canvas rendering of fighters, sparks and effects.
// Every fighter is drawn from procedural poses: no images, no copied art.
import { ATTACKS, CFG } from './config.js';

function seg(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circ(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    circ(ctx, s.x, s.y, s.size, s.color);
    // Star cross on bright sparks.
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.big ? 4 : 2;
    const arm = s.size * (s.big ? 3 : 2);
    ctx.beginPath();
    ctx.moveTo(s.x - arm, s.y);
    ctx.lineTo(s.x + arm, s.y);
    ctx.moveTo(s.x, s.y - arm);
    ctx.lineTo(s.x, s.y + arm);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// Dynamic shadow: shrinks and fades as the fighter jumps higher, grows and
// darkens on landing (landT pulse). Returns the metrics the tests read.
export function shadowMetrics(f) {
  const height = Math.max(0, CFG.GROUND - f.y);
  const airK = Math.max(0.3, 1 - height / 420);
  const landK = 1 + 0.3 * ((f.landT || 0) / 6);
  return {
    height,
    scale: Math.min(1.25, airK * landK),
    alpha: 0.38 * airK * Math.min(1.2, landK),
    rx: 52 * (0.55 + 0.45 * airK) * landK,
    ry: 10 * (0.55 + 0.45 * airK) * landK,
  };
}

export function drawFighter(ctx, f, frame) {
  // Dynamic ground shadow (soft, blurred).
  const sm = shadowMetrics(f);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = `rgba(0,0,0,${sm.alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(f.x, CFG.GROUND + 8, sm.rx, sm.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rim-light glow behind the fighter so they pop off the background.
  const glow = ctx.createRadialGradient(f.x, f.y - 100, 20, f.x, f.y - 100, 130);
  glow.addColorStop(0, hexA(f.specialColor, 0.16));
  glow.addColorStop(1, hexA(f.specialColor, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(f.x - 130, f.y - 230, 260, 260);

  if (f.state === 'ko') {
    drawDown(ctx, f, frame);
    return;
  }

  const d = f.dir;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.08 + (f.id === 'bayu' ? 2 : 0)) * 2 : 0;
  const crouchK = (f.state === 'crouch' || f.crouching) ? 0.72 : 1;
  const hipY = f.y - 96 * crouchK + bob * 0.3;
  const shY = f.y - 148 * crouchK + bob;
  const headY = f.y - 176 * crouchK + bob;
  const hx = f.x;
  const lean = f.state === 'hit' ? -d * 12 : f.state === 'walk' ? d * 4 : 0;
  const shX = hx + lean;
  const atk = f.attack ? ATTACKS[f.attack] : null;
  const atkP = atk ? Math.min(1, f.stateT / atk.startup) : 0; // 0..1 extension

  // Meter-full aura.
  if (f.meter >= CFG.METER_MAX && f.state !== 'ko') {
    const pulse = 0.35 + 0.2 * Math.sin(frame * 0.12);
    ctx.strokeStyle = f.specialColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 100, 104, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // --- Legs ---
  const walkSwing = f.state === 'walk' ? Math.sin(frame * 0.3) * 16 : 0;
  const airTuck = !f.grounded ? 26 : 0;
  let frontFoot = { x: hx + d * (26 + walkSwing), y: f.y - airTuck };
  let backFoot = { x: hx - d * (26 - walkSwing), y: f.y - (airTuck > 0 ? 14 : 0) };
  if (f.state === 'kick' && atk) {
    // Front leg snaps out horizontally.
    frontFoot = { x: hx + d * (30 + 78 * atkP), y: hipY + 6 };
  } else if (f.state === 'special' && f.id === 'bayu' && atk) {
    frontFoot = { x: hx + d * (30 + 110 * atkP), y: hipY - 10 };
  }
  const frontKnee = { x: (hx + frontFoot.x) / 2 + d * 6, y: (hipY + frontFoot.y) / 2 + 8 };
  const backKnee = { x: (hx + backFoot.x) / 2 - d * 6, y: (hipY + backFoot.y) / 2 + 8 };
  seg(ctx, hx, hipY, frontKnee.x, frontKnee.y, 15, f.pants);
  seg(ctx, frontKnee.x, frontKnee.y, frontFoot.x, frontFoot.y, 13, f.pants);
  seg(ctx, hx, hipY, backKnee.x, backKnee.y, 15, f.pants);
  seg(ctx, backKnee.x, backKnee.y, backFoot.x, backFoot.y, 13, f.pants);
  circ(ctx, frontFoot.x, frontFoot.y - 2, 8, f.dark);
  circ(ctx, backFoot.x, backFoot.y - 2, 8, f.dark);

  // --- Torso (gi top + sash) ---
  const torsoTop = { x: shX, y: shY };
  const torsoBot = { x: hx, y: hipY + 6 };
  seg(ctx, torsoBot.x, torsoBot.y, torsoTop.x, torsoTop.y, 34, f.gi);
  // Gi lapel V.
  seg(ctx, shX - d * 8, shY + 4, shX + d * 10, shY + 26, 5, f.color);
  // Sash.
  seg(ctx, hx - 20, hipY + 2, hx + 20, hipY + 2, 10, f.sash);
  seg(ctx, hx + d * 14, hipY + 4, hx + d * 22, hipY + 26, 6, f.sash);

  // --- Arms ---
  const sh = { x: shX, y: shY + 6 };
  let frontHand, backHand, frontElbow, backElbow;
  if (f.state === 'punch' && atk) {
    frontHand = { x: sh.x + d * (26 + 62 * atkP), y: sh.y + 6 };
    frontElbow = { x: sh.x + d * (14 + 26 * atkP), y: sh.y + 16 };
    backHand = { x: sh.x - d * 6, y: sh.y + 22 };
    backElbow = { x: sh.x - d * 16, y: sh.y + 12 };
  } else if (f.state === 'special' && f.id === 'bara' && atk) {
    // Tiger rush: both fists forward, flame trail behind.
    frontHand = { x: sh.x + d * (30 + 70 * atkP), y: sh.y + 2 };
    frontElbow = { x: sh.x + d * 16, y: sh.y + 14 };
    backHand = { x: sh.x + d * (24 + 56 * atkP), y: sh.y + 26 };
    backElbow = { x: sh.x + d * 12, y: sh.y + 30 };
    drawFlames(ctx, f, frame);
  } else if (f.state === 'block') {
    frontHand = { x: sh.x + d * 26, y: sh.y - 6 };
    frontElbow = { x: sh.x + d * 20, y: sh.y + 18 };
    backHand = { x: sh.x + d * 24, y: sh.y + 26 };
    backElbow = { x: sh.x + d * 14, y: sh.y + 34 };
    // Guard flash: pale shield arc.
    ctx.strokeStyle = 'rgba(160,220,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sh.x + d * 34, sh.y + 8, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  } else if (f.state === 'hit') {
    frontHand = { x: sh.x - d * 26, y: sh.y - 18 };
    frontElbow = { x: sh.x - d * 12, y: sh.y + 2 };
    backHand = { x: sh.x - d * 30, y: sh.y + 24 };
    backElbow = { x: sh.x - d * 16, y: sh.y + 26 };
  } else if (f.state === 'win') {
    frontHand = { x: sh.x + d * 10, y: sh.y - 62 };
    frontElbow = { x: sh.x + d * 18, y: sh.y - 30 };
    backHand = { x: sh.x - d * 14, y: sh.y + 24 };
    backElbow = { x: sh.x - d * 22, y: sh.y + 14 };
  } else {
    // Guard stance (idle / walk / crouch / jump).
    const guardBob = Math.sin(frame * 0.08) * 3;
    frontHand = { x: sh.x + d * 22, y: sh.y + 2 + guardBob };
    frontElbow = { x: sh.x + d * 16, y: sh.y + 20 };
    backHand = { x: sh.x + d * 8, y: sh.y + 20 - guardBob };
    backElbow = { x: sh.x - d * 8, y: sh.y + 26 };
  }
  seg(ctx, sh.x, sh.y, frontElbow.x, frontElbow.y, 11, f.gi);
  seg(ctx, frontElbow.x, frontElbow.y, frontHand.x, frontHand.y, 10, f.skin);
  seg(ctx, sh.x, sh.y, backElbow.x, backElbow.y, 11, f.gi);
  seg(ctx, backElbow.x, backElbow.y, backHand.x, backHand.y, 10, f.skin);
  circ(ctx, frontHand.x, frontHand.y, 8, f.skin);
  circ(ctx, backHand.x, backHand.y, 8, f.skin);

  // Bayu special: crescent arcs around the spinning kick.
  if (f.state === 'special' && f.id === 'bayu' && atk) {
    ctx.strokeStyle = f.specialColor;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(f.x, hipY, 60 + i * 22, frame * 0.25 + i, frame * 0.25 + i + 1.8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // --- Head + headband ---
  circ(ctx, shX + lean * 0.4, headY, 20, f.skin);
  // Headband with fluttering tails.
  ctx.fillStyle = f.color;
  ctx.fillRect(shX + lean * 0.4 - 20, headY - 8, 40, 7);
  const flutter = Math.sin(frame * 0.2 + (f.id === 'bayu' ? 1 : 0)) * 5;
  seg(ctx, shX + lean * 0.4 - d * 18, headY - 4, shX + lean * 0.4 - d * 38, headY + 6 + flutter, 5, f.color);
  seg(ctx, shX + lean * 0.4 - d * 18, headY - 2, shX + lean * 0.4 - d * 34, headY + 14 + flutter, 4, f.dark);
  // Eyes: determined look toward the opponent.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(shX + lean * 0.4 + d * 8, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Rim-light arc on the side facing the opponent.
  ctx.strokeStyle = f.specialColor;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const a0 = d > 0 ? -1.15 : Math.PI - 1.15;
  ctx.arc(f.x, f.y - 100, 96, a0, a0 + 2.3);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Hit flash: a tight white wash over the torso, never hiding the fighter.
  // Stronger on fresh hits, with a red edge on heavy hits.
  if (f.flash > 0) {
    ctx.globalAlpha = Math.min(0.55, f.flash / 10);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - 100, 32, 76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (f.flash >= 6) {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 100, 32, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawFlames(ctx, f, frame) {
  // Flame trail behind Bara's tiger rush.
  for (let i = 0; i < 5; i++) {
    const tx = f.x - f.dir * (30 + i * 22);
    const ty = f.y - 110 + Math.sin(frame * 0.4 + i * 1.3) * 10;
    const r = 20 - i * 2.5;
    ctx.globalAlpha = 0.8 - i * 0.12;
    circ(ctx, tx, ty, r, i % 2 === 0 ? '#ff7a1a' : '#ffd23e');
  }
  ctx.globalAlpha = 1;
}

function drawDown(ctx, f, frame) {
  const d = f.dir;
  const x = f.x;
  const y = CFG.GROUND;
  // Lying body: torso horizontal, head to one side, limbs sprawled.
  seg(ctx, x - d * 70, y - 16, x + d * 40, y - 16, 32, f.gi);
  circ(ctx, x - d * 88, y - 20, 19, f.skin);
  ctx.fillStyle = f.color;
  ctx.fillRect(x - d * 106, y - 28, 36, 6);
  seg(ctx, x - d * 60, y - 16, x - d * 30, y - 44, 10, f.skin);
  seg(ctx, x - d * 40, y - 16, x - d * 6, y - 40, 10, f.skin);
  seg(ctx, x + d * 30, y - 16, x + d * 66, y - 4, 13, f.pants);
  seg(ctx, x + d * 30, y - 16, x + d * 58, y - 34, 13, f.pants);
  // Dizzy stars circling the head.
  for (let i = 0; i < 3; i++) {
    const a = frame * 0.06 + (i * Math.PI * 2) / 3;
    circ(ctx, x - d * 88 + Math.cos(a) * 30, y - 46 + Math.sin(a) * 10, 3.5, '#ffd23e');
  }
  // X eyes.
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  const ex = x - d * 88, ey = y - 22;
  ctx.beginPath();
  ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4);
  ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4);
  ctx.stroke();
}
