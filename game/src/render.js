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

// An anime limb: a bold dark outline under the limb, a flat skin fill and
// one flat cel-shadow band — no soft shading, the whole fighter reads as
// cel animation. Slimmer belly than the v3/v4 muscle version.
function muscleLimb(ctx, x1, y1, x2, y2, w, bulge, color, dark, light) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len; // unit normal
  const mx = x1 + dx * 0.42, my = y1 + dy * 0.42; // muscle belly
  const bw = w * (0.5 + bulge * 0.4); // belly half-width
  // Bold outline: a wider dark copy of the belly and shaft underneath.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(mx, my, Math.max(w * 0.62, bw) + 2.5, w * 0.52 + 2.5, Math.atan2(dy, dx), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = w + 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Belly ellipse first, then the shaft over it, both flat.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(mx, my, Math.max(w * 0.62, bw), w * 0.52, Math.atan2(dy, dx), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // One flat cel-shadow band on the lower edge, one cel highlight above.
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = w * 0.28;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w * 0.3, y1 + ny * w * 0.3);
  ctx.lineTo(x2 + nx * w * 0.3, y2 + ny * w * 0.3);
  ctx.stroke();
  ctx.strokeStyle = light;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = w * 0.2;
  ctx.beginPath();
  ctx.moveTo(x1 - nx * w * 0.32, y1 - ny * w * 0.32);
  ctx.lineTo(x2 - nx * w * 0.32, y2 - ny * w * 0.32);
  ctx.stroke();
  ctx.globalAlpha = 1;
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
  const limbK = f.female ? 0.85 : 1; // slimmer anime limbs for Srikandi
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
  } else if (f.state === 'special' && (f.id === 'bayu' || f.id === 'jaka') && atk) {
    frontFoot = { x: hx + d * (30 + 110 * atkP), y: hipY - 10 };
  } else if (f.state === 'special2' && f.id === 'bayu' && atk) {
    // Bayu's second special is a spinning kick: the front leg snaps out high.
    frontFoot = { x: hx + d * (30 + 100 * atkP), y: hipY - 24 };
  }
  const frontKnee = { x: (hx + frontFoot.x) / 2 + d * 6, y: (hipY + frontFoot.y) / 2 + 8 };
  const backKnee = { x: (hx + backFoot.x) / 2 - d * 6, y: (hipY + backFoot.y) / 2 + 8 };
  // Slimmer anime legs: thinner thighs and calves, bare feet.
  const kickFlex = (f.state === 'kick' || (f.state === 'special' && (f.id === 'bayu' || f.id === 'jaka')) || (f.state === 'special2' && f.id === 'bayu')) ? 0.35 + 0.65 * atkP : 0.25;
  muscleLimb(ctx, hx, hipY, frontKnee.x, frontKnee.y, 15 * limbK, kickFlex, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, frontKnee.x, frontKnee.y, frontFoot.x, frontFoot.y, 11 * limbK, 0.45, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, hx, hipY, backKnee.x, backKnee.y, 15 * limbK, 0.2, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, backKnee.x, backKnee.y, backFoot.x, backFoot.y, 11 * limbK, 0.4, f.skin, f.skinDark, f.skinLight);
  circ(ctx, frontFoot.x, frontFoot.y - 2, 8, f.dark);
  circ(ctx, backFoot.x, backFoot.y - 2, 8, f.dark);
  // Boxing shorts over the hips and upper thighs, waistband in sash colour.
  ctx.fillStyle = f.shorts;
  ctx.beginPath();
  ctx.moveTo(hx - 24, hipY - 10);
  ctx.lineTo(hx + 24, hipY - 10);
  ctx.lineTo(hx + 30, hipY + 30);
  ctx.lineTo(hx + 12, hipY + 34);
  ctx.lineTo(hx, hipY + 22);
  ctx.lineTo(hx - 12, hipY + 34);
  ctx.lineTo(hx - 30, hipY + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = f.sash;
  ctx.fillRect(hx - 25, hipY - 12, 50, 7);

  // --- Torso: Srikandi wears a purple top with gold trim; the men fight
  // bare-chested, like the reference boxers. ---
  // Torso twists toward the opponent as a punch extends.
  const twist = (f.state === 'punch' || f.state === 'special' || f.state === 'special2' || f.state === 'super' || f.state === 'throw') && atk ? d * 8 * atkP : 0;
  const chestX = shX + twist;
  // Chest: rounded trapezoid, wide at the shoulders, narrow at the waist.
  // v9: a female fighter's top uses f.top when set (Dewi's green top over
  // blue shorts); otherwise the shorts colour (Srikandi's purple).
  ctx.fillStyle = f.female ? (f.top || f.shorts) : f.skin;
  ctx.beginPath();
  ctx.moveTo(chestX - 23, shY - 4);
  ctx.quadraticCurveTo(chestX - 26, shY + 22, chestX - 16, hipY + 2);
  ctx.lineTo(chestX + 16, hipY + 2);
  ctx.quadraticCurveTo(chestX + 26, shY + 22, chestX + 23, shY - 4);
  ctx.quadraticCurveTo(chestX, shY - 14, chestX - 23, shY - 4);
  ctx.closePath();
  ctx.fill();
  if (f.female) {
    // Gold trim along the top's lower edge.
    ctx.strokeStyle = f.sash;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(chestX - 17, hipY - 2);
    ctx.quadraticCurveTo(chestX, hipY + 6, chestX + 17, hipY - 2);
    ctx.stroke();
  } else {
    // Pecs, anime style: two clean curved lines, no 3D plates.
    ctx.strokeStyle = f.skinDark;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(chestX + side * 2, shY + 12);
      ctx.quadraticCurveTo(chestX + side * 12, shY + 22, chestX + side * 20, shY + 12);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Abs: centre line plus three horizontal separations.
    ctx.strokeStyle = f.skinDark;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(chestX, shY + 30);
    ctx.lineTo(chestX, hipY - 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const ay = shY + 38 + i * 9;
      ctx.beginPath();
      ctx.moveTo(chestX - 13, ay);
      ctx.lineTo(chestX + 13, ay);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Highlight down the chest's front edge.
    ctx.strokeStyle = f.skinLight;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(chestX + d * 12, shY + 2);
    ctx.lineTo(chestX + d * 8, hipY - 4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Cel shadow: a flat dark band down the torso's far edge.
  ctx.fillStyle = f.female ? f.dark : f.skinDark;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(chestX - d * 23, shY - 4);
  ctx.lineTo(chestX - d * 15, shY - 4);
  ctx.lineTo(chestX - d * 15, hipY + 2);
  ctx.lineTo(chestX - d * 16, hipY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Sash knot at the waist.
  seg(ctx, hx + d * 14, hipY - 6, hx + d * 22, hipY + 18, 6, f.sash);
  // Anime cel outline: a bold dark edge around the chest.
  ctx.strokeStyle = f.dark;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(chestX - 23, shY - 4);
  ctx.quadraticCurveTo(chestX - 26, shY + 22, chestX - 16, hipY + 2);
  ctx.lineTo(chestX + 16, hipY + 2);
  ctx.quadraticCurveTo(chestX + 26, shY + 22, chestX + 23, shY - 4);
  ctx.quadraticCurveTo(chestX, shY - 14, chestX - 23, shY - 4);
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;

  // --- Arms ---
  const sh = { x: chestX, y: shY + 6 };
  let frontHand, backHand, frontElbow, backElbow;
  if (f.state === 'punch' && atk) {
    frontHand = { x: sh.x + d * (26 + 62 * atkP), y: sh.y + 6 };
    frontElbow = { x: sh.x + d * (14 + 26 * atkP), y: sh.y + 16 };
    backHand = { x: sh.x - d * 6, y: sh.y + 22 };
    backElbow = { x: sh.x - d * 16, y: sh.y + 12 };
  } else if (f.state === 'throw' && atk) {
    // Throw: both fists shoot forward together to grab the foe.
    frontHand = { x: sh.x + d * (30 + 60 * atkP), y: sh.y + 2 };
    frontElbow = { x: sh.x + d * 16, y: sh.y + 14 };
    backHand = { x: sh.x + d * (26 + 52 * atkP), y: sh.y + 26 };
    backElbow = { x: sh.x + d * 12, y: sh.y + 30 };
  } else if (f.state === 'special' && f.id === 'bara' && atk) {
    // Tiger rush: both fists forward, flame trail behind.
    frontHand = { x: sh.x + d * (30 + 70 * atkP), y: sh.y + 2 };
    frontElbow = { x: sh.x + d * 16, y: sh.y + 14 };
    backHand = { x: sh.x + d * (24 + 56 * atkP), y: sh.y + 26 };
    backElbow = { x: sh.x + d * 12, y: sh.y + 30 };
    drawFlames(ctx, f, frame);
  } else if (f.state === 'special2' && atk) {
    // Second special: both fists drive forward together — except Bara's
    // Uppercut Api, whose front fist rises instead.
    if (f.id === 'bara') {
      frontHand = { x: sh.x + d * (20 + 30 * atkP), y: sh.y - 56 * atkP };
      frontElbow = { x: sh.x + d * 16, y: sh.y - 20 };
      backHand = { x: sh.x + d * 10, y: sh.y + 24 };
      backElbow = { x: sh.x - d * 8, y: sh.y + 28 };
    } else {
      frontHand = { x: sh.x + d * (30 + 66 * atkP), y: sh.y + 2 };
      frontElbow = { x: sh.x + d * 16, y: sh.y + 14 };
      backHand = { x: sh.x + d * (24 + 52 * atkP), y: sh.y + 26 };
      backElbow = { x: sh.x + d * 12, y: sh.y + 30 };
    }
  } else if (f.state === 'super' && atk) {
    // v10 super: both fists drive forward together, lower and harder than
    // the second special — the whole body commits to the strike.
    frontHand = { x: sh.x + d * (34 + 78 * atkP), y: sh.y + 4 };
    frontElbow = { x: sh.x + d * 18, y: sh.y + 16 };
    backHand = { x: sh.x + d * (28 + 62 * atkP), y: sh.y + 30 };
    backElbow = { x: sh.x + d * 14, y: sh.y + 34 };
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
    // v9 victory pose: BOTH fists raised high, not just one.
    frontHand = { x: sh.x + d * 10, y: sh.y - 62 };
    frontElbow = { x: sh.x + d * 18, y: sh.y - 30 };
    backHand = { x: sh.x - d * 18, y: sh.y - 48 };
    backElbow = { x: sh.x - d * 24, y: sh.y - 16 };
  } else {
    // Guard stance (idle / walk / crouch / jump).
    const guardBob = Math.sin(frame * 0.08) * 3;
    frontHand = { x: sh.x + d * 22, y: sh.y + 2 + guardBob };
    frontElbow = { x: sh.x + d * 16, y: sh.y + 20 };
    backHand = { x: sh.x + d * 8, y: sh.y + 20 - guardBob };
    backElbow = { x: sh.x - d * 8, y: sh.y + 26 };
  }
  // Slimmer anime arms: thinner upper arms and forearms, gloves on.
  const flex = (f.state === 'punch' || f.state === 'special' || f.state === 'special2' || f.state === 'super' || f.state === 'throw') && atk ? 0.4 + 0.6 * atkP : 0.35;
  muscleLimb(ctx, sh.x, sh.y, frontElbow.x, frontElbow.y, 12 * limbK, flex, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, frontElbow.x, frontElbow.y, frontHand.x, frontHand.y, 10 * limbK, 0.5, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, sh.x, sh.y, backElbow.x, backElbow.y, 12 * limbK, 0.3, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, backElbow.x, backElbow.y, backHand.x, backHand.y, 10 * limbK, 0.45, f.skin, f.skinDark, f.skinLight);
  // Gloves with a white cuff at the wrist.
  for (const [hand, elbow] of [[frontHand, frontElbow], [backHand, backElbow]]) {
    circ(ctx, hand.x, hand.y, 12, f.glove);
    ctx.strokeStyle = f.skinLight;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hand.x, hand.y, 8, -0.6, 1.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const ux = (elbow.x - hand.x) / (Math.hypot(elbow.x - hand.x, elbow.y - hand.y) || 1);
    const uy = (elbow.y - hand.y) / (Math.hypot(elbow.x - hand.x, elbow.y - hand.y) || 1);
    circ(ctx, hand.x + ux * 10, hand.y + uy * 10, 6.5, '#f5f2ea');
  }

  // Throw grab: a gold swirl arc in front of the grabbing hands.
  if (f.state === 'throw' && atk) {
    ctx.strokeStyle = '#ffd23e';
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(frontHand.x + d * 12, frontHand.y, 26, -1.2, 1.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Anime speed lines behind the extending fist on punches and specials.
  if ((f.state === 'punch' || f.state === 'special' || f.state === 'special2' || f.state === 'super' || f.state === 'throw') && atk && atkP > 0.3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const ly = sh.y - 14 + i * 12;
      ctx.beginPath();
      ctx.moveTo(sh.x - d * (10 + i * 6), ly);
      ctx.lineTo(sh.x + d * (34 + 58 * atkP), ly - 4);
      ctx.stroke();
    }
  }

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

  // Srikandi special: golden fan arcs around the spinning strike.
  if (f.state === 'special' && f.id === 'srikandi' && atk) {
    // Open fan at the front hand: gold semicircle with spokes.
    const fx0 = frontHand.x, fy0 = frontHand.y;
    ctx.fillStyle = f.specialColor;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(fx0, fy0);
    ctx.arc(fx0, fy0, 30, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = f.dark;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(fx0, fy0);
      ctx.lineTo(fx0 + d * 30 * Math.cos(i * 0.35), fy0 + 30 * Math.sin(i * 0.35) - 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Gold petals orbiting the fighter.
    for (let i = 0; i < 6; i++) {
      const a = frame * 0.18 + (i * Math.PI) / 3;
      const px = f.x + Math.cos(a) * 84;
      const py = f.y - 100 + Math.sin(a) * 52;
      ctx.fillStyle = i % 2 === 0 ? '#ffd23e' : '#ffe98a';
      ctx.beginPath();
      ctx.ellipse(px, py, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Garuda special: golden wings spread behind the strike, feathers
  // scattering — Sayap Garuda, a leaping wing rush.
  if (f.state === 'special' && f.id === 'garuda' && atk) {
    // Two wing arcs sweeping up and back from the shoulders.
    ctx.strokeStyle = f.specialColor;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sh.x - d * side * 10, sh.y + 10, 74, side > 0 ? -2.2 : -0.9, side > 0 ? -0.6 : 0.9);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sh.x - d * side * 10, sh.y + 10, 52, side > 0 ? -2.2 : -0.9, side > 0 ? -0.6 : 0.9);
      ctx.stroke();
      ctx.lineWidth = 6;
    }
    ctx.globalAlpha = 1;
    // Gold feathers orbiting the fighter, deterministic from the frame.
    for (let i = 0; i < 7; i++) {
      const a = frame * 0.14 + (i * Math.PI * 2) / 7;
      const px = f.x + Math.cos(a) * 96;
      const py = f.y - 100 + Math.sin(a) * 60;
      ctx.fillStyle = i % 2 === 0 ? '#ffb800' : '#ffe98a';
      ctx.beginPath();
      ctx.ellipse(px, py, 10, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // v10: Jaka special — Tendangan Petir: blue lightning bolts crackling
  // around the spinning kick.
  if (f.state === 'special' && f.id === 'jaka' && atk) {
    for (let i = 0; i < 3; i++) {
      const bx = f.x + d * (40 + i * 30);
      const by = hipY - 30 - i * 18;
      drawBolt(ctx, bx, by, 44, i % 2 === 0 ? f.specialColor : '#ffffff');
    }
  }

  // v9: second-special effects, one per fighter, in the second special's
  // own colour.
  if (f.state === 'special2' && atk) {
    if (f.id === 'bara') {
      // Uppercut Api: flame burst around the rising fist.
      for (let i = 0; i < 5; i++) {
        const fx0 = frontHand.x + (i - 2) * 14;
        const fy0 = frontHand.y - 6 - (i % 2) * 10;
        circ(ctx, fx0, fy0, 12 - i, i % 2 === 0 ? '#ff5a2a' : '#ffd23e');
      }
    } else if (f.id === 'bayu') {
      // Tendangan Putar Badai: storm-blue crescent arcs around the spin.
      ctx.strokeStyle = f.special2Color;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(f.x, hipY, 70 + i * 22, frame * 0.3 + i, frame * 0.3 + i + 1.8);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.id === 'srikandi') {
      // Kipas Ganda Emas: an open fan at each hand.
      for (const hand of [frontHand, backHand]) {
        ctx.fillStyle = f.special2Color;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(hand.x, hand.y);
        ctx.arc(hand.x, hand.y, 26, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (f.id === 'garuda') {
      // Sayap Badai: wider wing arcs in storm gold, more feathers.
      ctx.strokeStyle = f.special2Color;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 7;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sh.x - d * side * 10, sh.y + 10, 88, side > 0 ? -2.2 : -0.9, side > 0 ? -0.6 : 0.9);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 9; i++) {
        const a = frame * 0.2 + (i * Math.PI * 2) / 9;
        const px = f.x + Math.cos(a) * 108;
        const py = f.y - 100 + Math.sin(a) * 66;
        ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#fde68a';
        ctx.beginPath();
        ctx.ellipse(px, py, 10, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.id === 'dewi') {
      // Pusaran Daun: green leaves orbiting the fighter.
      for (let i = 0; i < 8; i++) {
        const a = frame * 0.22 + (i * Math.PI) / 4;
        const px = f.x + Math.cos(a) * 90;
        const py = f.y - 100 + Math.sin(a) * 56;
        ctx.fillStyle = i % 2 === 0 ? '#a3e635' : '#4ade80';
        ctx.beginPath();
        ctx.ellipse(px, py, 10, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.id === 'jaka') {
      // v10: Pukulan Kilat: blue lightning bolts bursting from the fist.
      for (let i = 0; i < 3; i++) {
        const bx = frontHand.x + d * (i * 18);
        const by = frontHand.y - 10 - (i % 2) * 14;
        drawBolt(ctx, bx, by, 40, i % 2 === 0 ? f.special2Color : '#ffffff');
      }
    }
  }

  // v10: super-move effects, one per fighter, in the super's own colour —
  // bigger than the specials, with a gold shockwave ring around the fighter.
  if (f.state === 'super' && atk) {
    ctx.strokeStyle = '#ffd23e';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 100, 110 + atkP * 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (f.id === 'bara') {
      // Api Neraka: a huge flame burst around the driving fists.
      for (let i = 0; i < 7; i++) {
        const fx0 = frontHand.x + (i - 3) * 16;
        const fy0 = frontHand.y - 8 - (i % 2) * 14;
        circ(ctx, fx0, fy0, 16 - i, i % 2 === 0 ? f.superColor : '#ffd23e');
      }
      drawFlames(ctx, f, frame);
    } else if (f.id === 'bayu') {
      // Badai Langit: four wide storm arcs around the spin.
      ctx.strokeStyle = f.superColor;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(f.x, hipY, 80 + i * 24, frame * 0.35 + i, frame * 0.35 + i + 1.8);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.id === 'srikandi') {
      // Kipas Emas Raksasa: a giant open fan at each hand.
      for (const hand of [frontHand, backHand]) {
        ctx.fillStyle = f.superColor;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(hand.x, hand.y);
        ctx.arc(hand.x, hand.y, 36, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (f.id === 'garuda') {
      // Sayap Langit: the widest wing arcs yet, a storm of gold feathers.
      ctx.strokeStyle = f.superColor;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 8;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sh.x - d * side * 10, sh.y + 10, 112, side > 0 ? -2.2 : -0.9, side > 0 ? -0.6 : 0.9);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 12; i++) {
        const a = frame * 0.24 + (i * Math.PI * 2) / 12;
        const px = f.x + Math.cos(a) * 122;
        const py = f.y - 100 + Math.sin(a) * 74;
        ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#fde68a';
        ctx.beginPath();
        ctx.ellipse(px, py, 11, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.id === 'dewi') {
      // Pusaran Kilat: a vortex of lightning-green leaves and bolts.
      for (let i = 0; i < 10; i++) {
        const a = frame * 0.26 + (i * Math.PI) / 5;
        const px = f.x + Math.cos(a) * 104;
        const py = f.y - 100 + Math.sin(a) * 64;
        ctx.fillStyle = i % 2 === 0 ? '#a3e635' : '#4ade80';
        ctx.beginPath();
        ctx.ellipse(px, py, 11, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 2; i++) {
        drawBolt(ctx, f.x + d * (30 + i * 40), f.y - 140 - i * 20, 48, '#d9f99d');
      }
    } else if (f.id === 'jaka') {
      // Badai Petir: a storm of blue lightning bolts around the fighter.
      for (let i = 0; i < 4; i++) {
        const bx = f.x + d * (20 + i * 34) - 40;
        const by = f.y - 170 + (i % 2) * 46;
        drawBolt(ctx, bx, by, 52, i % 2 === 0 ? f.superColor : '#ffffff');
      }
    }
  }

  // --- Head: anime style (wibu) — big eyes, spiky hair, headband ---
  const hx2 = shX + lean * 0.4;
  // Face.
  circ(ctx, hx2, headY, 20, f.skin);
  if (f.female) {
    // v9: Dewi wears a tight bun instead of Srikandi's long ponytail.
    if (f.hair === 'bun') {
      ctx.fillStyle = f.dark;
      ctx.beginPath();
      ctx.arc(hx2, headY - 2, 20, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      // The bun: a dark knot at the back of the head, tied with a blue band.
      circ(ctx, hx2 - d * 18, headY - 10, 9, f.dark);
      circ(ctx, hx2 - d * 18, headY - 10, 4, f.sash);
      // Fringe: three short points across the forehead.
      ctx.beginPath();
      ctx.moveTo(hx2 - 14, headY - 12); ctx.lineTo(hx2 - 8, headY + 2); ctx.lineTo(hx2 - 2, headY - 12); ctx.closePath();
      ctx.moveTo(hx2 + 2, headY - 12); ctx.lineTo(hx2 + 8, headY + 2); ctx.lineTo(hx2 + 14, headY - 12); ctx.closePath();
      ctx.fill();
    } else {
      // Srikandi: long ponytail flowing behind, tied with a gold band,
      // plus a short fringe — no spiky crown.
      ctx.fillStyle = f.dark;
      ctx.beginPath();
      ctx.arc(hx2, headY - 2, 20, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      const sway = Math.sin(frame * 0.15) * 6;
      ctx.beginPath();
      ctx.moveTo(hx2 - d * 12, headY - 14);
      ctx.quadraticCurveTo(hx2 - d * 44, headY - 6 + sway, hx2 - d * 40, headY + 52 + sway);
      ctx.quadraticCurveTo(hx2 - d * 30, headY + 66 + sway, hx2 - d * 22, headY + 46);
      ctx.quadraticCurveTo(hx2 - d * 18, headY + 8, hx2 - d * 12, headY - 14);
      ctx.closePath();
      ctx.fill();
      // Gold hair tie where the ponytail starts.
      circ(ctx, hx2 - d * 16, headY - 8, 5, f.sash);
      // Fringe: three short points across the forehead.
      ctx.beginPath();
      ctx.moveTo(hx2 - 14, headY - 12); ctx.lineTo(hx2 - 8, headY + 2); ctx.lineTo(hx2 - 2, headY - 12); ctx.closePath();
      ctx.moveTo(hx2 + 2, headY - 12); ctx.lineTo(hx2 + 8, headY + 2); ctx.lineTo(hx2 + 14, headY - 12); ctx.closePath();
      ctx.fill();
    }
  } else {
    // Spiky anime hair: a cap over the crown plus triangles fanning upward,
    // in the fighter's dark colour; the headband covers the spike bases.
    ctx.fillStyle = f.dark;
    ctx.beginPath();
    ctx.arc(hx2, headY - 2, 20, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (const [x1, y1, x2, y2, x3, y3] of [[-18, -8, -26, -30, -8, -16], [-8, -16, -10, -36, 4, -18], [2, -18, 8, -38, 16, -16], [12, -15, 24, -30, 20, -6], [18, -8, 30, -18, 20, 2]]) {
      ctx.moveTo(hx2 + x1, headY + y1);
      ctx.lineTo(hx2 + x2, headY + y2);
      ctx.lineTo(hx2 + x3, headY + y3);
      ctx.closePath();
    }
    ctx.fill();
    if (f.id === 'garuda') {
      // Gold wing crest: three feathers fanning up from the headband.
      ctx.fillStyle = f.specialColor;
      ctx.beginPath();
      ctx.moveTo(hx2 - 10, headY - 14); ctx.lineTo(hx2 - 16, headY - 34); ctx.lineTo(hx2 - 2, headY - 18); ctx.closePath();
      ctx.moveTo(hx2 - 2, headY - 18); ctx.lineTo(hx2, headY - 40); ctx.lineTo(hx2 + 6, headY - 18); ctx.closePath();
      ctx.moveTo(hx2 + 6, headY - 18); ctx.lineTo(hx2 + 16, headY - 32); ctx.lineTo(hx2 + 12, headY - 12); ctx.closePath();
      ctx.fill();
    }
  }
  // Headband with fluttering tails.
  ctx.fillStyle = f.color;
  ctx.fillRect(hx2 - 20, headY - 8, 40, 7);
  const flutter = Math.sin(frame * 0.2 + (f.id === 'bayu' ? 1 : 0)) * 5;
  seg(ctx, hx2 - d * 18, headY - 4, hx2 - d * 38, headY + 6 + flutter, 5, f.color);
  seg(ctx, hx2 - d * 18, headY - 2, hx2 - d * 34, headY + 14 + flutter, 4, f.dark);
  // Big anime eye: white sclera, coloured iris, pupil, highlight — a
  // determined look toward the opponent.
  const ex = hx2 + d * 8, ey = headY - 2;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(ex, ey, 6.5, 8, d * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.arc(ex + d * 1.5, ey, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(ex + d * 2, ey, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ex + d * 0.5, ey - 3, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Angled determined eyebrow and a small mouth.
  seg(ctx, ex - 7, ey - 12, ex + 7, ey - 8, 3, f.dark);
  seg(ctx, hx2 + d * 4, headY + 10, hx2 + d * 10, headY + 10, 2, f.skinDark);

  // Anime anger mark when the fighter is hit (a small vein cross by the head).
  if (f.state === 'hit') {
    const ax = hx2 + d * 14, ay = headY - 26;
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax - 6, ay - 6); ctx.lineTo(ax + 6, ay + 6);
    ctx.moveTo(ax + 6, ay - 6); ctx.lineTo(ax - 6, ay + 6);
    ctx.stroke();
  }

  // Rim-light arc on the side facing the opponent.
  ctx.strokeStyle = f.specialColor;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const a0 = d > 0 ? -1.15 : Math.PI - 1.15;
  ctx.arc(f.x, f.y - 100, 96, a0, a0 + 2.3);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // v9: victory pose extras — gold stars orbiting the champion's head and
  // a golden glow ring on the ground under their feet.
  if (f.state === 'win') {
    ctx.strokeStyle = 'rgba(255,210,62,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(f.x, CFG.GROUND + 8, 64, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.1 + (i * Math.PI * 2) / 3;
      drawStar(ctx, f.x + Math.cos(a) * 70, f.y - 200 + Math.sin(a) * 30, 9, '#ffd23e');
    }
  }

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

// v10: a jagged lightning bolt — a zigzag polyline of fixed length,
// drawn downward from (x, y). Used by Jaka's lightning specials and super.
function drawBolt(ctx, x, y, len, color) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  const segs = 4;
  for (let i = 1; i <= segs; i++) {
    const jx = x + (i % 2 === 0 ? -9 : 9) * (i === segs ? 0.4 : 1);
    ctx.lineTo(jx, y + (len * i) / segs);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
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

// v9: a small four-point gold star (victory sparkle above the champion).
function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.28, y - r * 0.28);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.28, y + r * 0.28);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.28, y + r * 0.28);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - r * 0.28, y - r * 0.28);
  ctx.closePath();
  ctx.fill();
}

function drawDown(ctx, f, frame) {
  const d = f.dir;
  const x = f.x;
  const y = CFG.GROUND;
  const limbK = f.female ? 0.85 : 1; // slimmer anime limbs for Srikandi
  // Lying body: chest horizontal; Srikandi wears her purple top, Dewi her
  // green top, the men lie bare-chested with pecs and abs visible. Shorts,
  // gloves, limbs sprawled.
  // Torso: chest plate (top for the women, pecs for the men).
  ctx.fillStyle = f.female ? (f.top || f.shorts) : f.skin;
  ctx.beginPath();
  ctx.ellipse(x - d * 15, y - 18, 52, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = f.dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (f.female) {
    // Gold trim across the top.
    ctx.strokeStyle = f.sash;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x - d * 15, y - 18, 52, 17, 0, 0, Math.PI);
    ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      const px = x - d * (15 + s * 16);
      ctx.strokeStyle = f.skinDark;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 10, y - 24);
      ctx.quadraticCurveTo(px, y - 12, px + 10, y - 24);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Abs lines along the belly.
    ctx.strokeStyle = f.skinDark;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ax = x + d * (18 + i * 9);
      ctx.beginPath();
      ctx.moveTo(ax, y - 28);
      ctx.lineTo(ax, y - 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Shorts at the hips.
  ctx.fillStyle = f.shorts;
  ctx.fillRect(x + d * 34, y - 30, 34, 24);
  ctx.fillStyle = f.sash;
  ctx.fillRect(x + d * 34, y - 30, 6, 24);
  // Head with headband, lying to one side.
  circ(ctx, x - d * 88, y - 20, 19, f.skin);
  ctx.fillStyle = f.dark;
  ctx.beginPath();
  ctx.arc(x - d * 88, y - 22, 19, Math.PI * 1.05, Math.PI * 1.95);
  ctx.closePath();
  ctx.fill();
  if (f.female) {
    if (f.hair === 'bun') {
      // Dewi's bun, resting on the canvas behind her head.
      circ(ctx, x - d * 100, y - 22, 9, f.dark);
      circ(ctx, x - d * 100, y - 22, 4, f.sash);
    } else {
      // Srikandi's long hair spread on the canvas behind her head.
      ctx.beginPath();
      ctx.ellipse(x - d * 118, y - 14, 26, 10, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x - d * 104, y - 2, 20, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      circ(ctx, x - d * 100, y - 22, 5, f.sash); // gold hair tie
    }
  } else {
    // Anime spikes on the downed head.
    ctx.beginPath();
    const dx0 = x - d * 88, dy0 = y - 20;
    ctx.moveTo(dx0 - 16, dy0 - 8); ctx.lineTo(dx0 - 22, dy0 - 28); ctx.lineTo(dx0 - 6, dy0 - 14); ctx.closePath();
    ctx.moveTo(dx0 - 4, dy0 - 14); ctx.lineTo(dx0 - 2, dy0 - 34); ctx.lineTo(dx0 + 10, dy0 - 14); ctx.closePath();
    ctx.moveTo(dx0 + 10, dy0 - 12); ctx.lineTo(dx0 + 24, dy0 - 26); ctx.lineTo(dx0 + 18, dy0 - 4); ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = f.color;
  ctx.fillRect(x - d * 106, y - 28, 36, 6);
  // Arms: one bent up, one out — gloves on.
  muscleLimb(ctx, x - d * 60, y - 16, x - d * 30, y - 44, 10 * limbK, 0.3, f.skin, f.skinDark, f.skinLight);
  circ(ctx, x - d * 30, y - 44, 11, f.glove);
  muscleLimb(ctx, x - d * 40, y - 16, x - d * 6, y - 40, 10 * limbK, 0.3, f.skin, f.skinDark, f.skinLight);
  circ(ctx, x - d * 6, y - 40, 11, f.glove);
  // Legs: slimmer anime legs, one bent, one straight.
  muscleLimb(ctx, x + d * 60, y - 16, x + d * 66, y - 4, 12 * limbK, 0.3, f.skin, f.skinDark, f.skinLight);
  muscleLimb(ctx, x + d * 60, y - 16, x + d * 58, y - 34, 12 * limbK, 0.3, f.skin, f.skinDark, f.skinLight);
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
