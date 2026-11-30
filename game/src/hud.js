// Silat Street — HUD: health bars, timer, round pips, special meters, banners.
import { CFG } from './config.js';
import { FIGHTERS } from './fighters.js';

function bar(ctx, x, y, w, h, frac, color, ghostFrac, flip) {
  // Frame.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  // Ghost (recent damage, drains after the bar).
  ctx.fillStyle = '#c22a2a';
  const gw = w * Math.max(0, Math.min(1, ghostFrac));
  if (flip) ctx.fillRect(x + w - gw, y, gw, h);
  else ctx.fillRect(x, y, gw, h);
  // Current health.
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#e8c33a');
  ctx.fillStyle = grad;
  const cw = w * Math.max(0, Math.min(1, frac));
  if (flip) ctx.fillRect(x + w - cw, y, cw, h);
  else ctx.fillRect(x, y, cw, h);
}

export function drawHUD(ctx, game) {
  const [p1, p2] = game.fighters;
  const bw = 480, bh = 22, by = 34;

  // Fighter portraits (anime mini-faces) at the outer ends of the bars.
  drawPortrait(ctx, p1, 44, 22, 52, false);
  drawPortrait(ctx, p2, CFG.W - 96, 22, 52, true);

  // Names.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(p1.name, 108, 28);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, CFG.W - 108, 28);
  ctx.shadowBlur = 0;

  // Health bars (P2 drains right-to-left).
  bar(ctx, 108, by, bw, bh, p1.hp / 100, '#7ac74f', p1.dispHp / 100, false);
  bar(ctx, CFG.W - 108 - bw, by, bw, bh, p2.hp / 100, '#7ac74f', p2.dispHp / 100, true);

  // Round pips (best of 3 — or arcade bout progress, or survival streak).
  const isArcade = game.mode === 'arcade' && game.arcade;
  const isSurvival = game.mode === 'survival' && game.survival;
  const nPips = isArcade ? game.arcade.total : isSurvival ? 5 : CFG.ROUNDS_TO_WIN;
  const p1Pips = isArcade ? game.arcade.idx : isSurvival ? Math.min(5, game.survival.streak) : p1.wins;
  for (let i = 0; i < nPips; i++) {
    ctx.fillStyle = i < p1Pips ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(124 + i * 26, 72, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(CFG.W - 124 - i * 26, 72, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer in the middle.
  const t = Math.max(0, Math.ceil(game.timerFrames / 60));
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(CFG.W / 2, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = t <= 10 ? '#ff5a3c' : '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = t <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(t), CFG.W / 2, 63);

  // Special meters under each health bar.
  meter(ctx, 108, 66, bw, 10, p1.meter / CFG.METER_MAX, p1.specialColor, false);
  meter(ctx, CFG.W - 108 - bw, 66, bw, 10, p2.meter / CFG.METER_MAX, p2.specialColor, true);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = p1.meter >= CFG.METER_MAX ? '#ffd23e' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= CFG.METER_MAX ? `${p1.specialName.toUpperCase()} — SIAP! (J)` : 'SPECIAL', 108, 92);
  ctx.fillStyle = p2.meter >= CFG.METER_MAX ? '#ffd23e' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= CFG.METER_MAX ? `${p2.specialName.toUpperCase()} — SIAP! (,)` : 'SPECIAL', CFG.W - 108, 92);
  // v9: second-special hint under the meter when it is full (crouch + J / ,).
  // v10: the super hint rides on the same line (jump + J / , at full meter).
  if (p1.meter >= CFG.METER_MAX) {
    ctx.fillStyle = p1.special2Color;
    ctx.textAlign = 'left';
    ctx.fillText(`${p1.special2Name.toUpperCase()} — SIAP! (S+J) · ${p1.superName.toUpperCase()} — SIAP! (lompat+J)`, 108, 108);
  }
  if (p2.meter >= CFG.METER_MAX) {
    ctx.fillStyle = p2.special2Color;
    ctx.textAlign = 'right';
    ctx.fillText(`${p2.special2Name.toUpperCase()} — SIAP! (↓+,) · ${p2.superName.toUpperCase()} — SIAP! (lompat+,)`, CFG.W - 108, 108);
  }

  // Round label (+ match point callout, v6) — or the arcade ladder position,
  // or the survival streak.
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  if (isArcade) {
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(`ARCADE ${game.arcade.idx + 1}/${game.arcade.total} · LAWAN ${game.fighters[1].name}`, CFG.W / 2, 104);
  } else if (isSurvival) {
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(`SURVIVAL · STREAK ${game.survival.streak} · LAWAN ${game.fighters[1].name}`, CFG.W / 2, 104);
  } else {
    const mp = p1.wins === CFG.ROUNDS_TO_WIN - 1 ? p1
      : p2.wins === CFG.ROUNDS_TO_WIN - 1 ? p2 : null;
    ctx.fillStyle = mp ? '#ffd23e' : 'rgba(255,255,255,0.85)';
    ctx.fillText(mp ? `RONDE ${game.round} · MATCH POINT — ${mp.name}` : `RONDE ${game.round}`, CFG.W / 2, 104);
  }
  // v9: CPU difficulty label in CPU and arcade modes (v10: survival too,
  // where the difficulty ramps with the streak).
  if (game.mode === 'cpu' || isArcade || isSurvival) {
    const diff = isSurvival ? game.survival.difficulty : game.difficulty;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(`CPU: ${diff.toUpperCase()}`, CFG.W / 2, 122);
  }

  // v7 combo counter: chained hits by one fighter, big under the timer.
  if (game.combo && game.combo.count >= 2) {
    const c = game.combo.count;
    const col = c >= 5 ? '#ff5a3c' : c >= 3 ? '#ffd23e' : '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = col;
    ctx.font = 'bold 40px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${c} HITS!`, CFG.W / 2, 168);
    if (c >= 3) {
      ctx.font = 'bold 15px Arial, sans-serif';
      ctx.fillStyle = '#ffd23e';
      ctx.fillText(`COMBO BONUS +${Math.min(3, c - 2)} DAMAGE`, CFG.W / 2, 192);
    }
    ctx.shadowBlur = 0;
  }

  // Mobile-style control hints (visual only, like the reference): a D-pad
  // bottom-left and action buttons bottom-right.
  if (game.phase !== 'title') {
    drawDPad(ctx);
    drawActionButtons(ctx);
  }

  // Banners.
  if (game.banner) {
    const b = game.banner;
    const scale = b.pop && b.age < 8 ? 0.7 + (b.age / 8) * 0.3 : 1;
    ctx.save();
    ctx.translate(CFG.W / 2, 300);
    ctx.scale(scale, scale);
    ctx.font = b.big ? 'bold 110px "Arial Black", Arial, sans-serif' : 'bold 84px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = b.color || '#ffd23e';
    ctx.fillText(b.text, 0, 0);
    ctx.shadowBlur = 0;
    if (b.sub) {
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(b.sub, 0, 44);
    }
    ctx.restore();
  }

  // Pause overlay.
  if (game.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA', CFG.W / 2, 340);
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('P untuk lanjut — R untuk mulai ulang — M untuk bisu', CFG.W / 2, 384);
  }
}

// An anime mini-face portrait: spiky hair, big eye, headband.
function drawPortrait(ctx, f, x, y, s, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, s + 4, s + 4);
  ctx.fillStyle = f.dark;
  ctx.fillRect(x, y, s, s);
  const cx = x + s / 2, cy = y + s * 0.56, r = s * 0.30;
  ctx.fillStyle = f.skin;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.dark;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.1, r, Math.PI * 1.05, Math.PI * 1.95);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  for (const [x1, y1, x2, y2, x3, y3] of [[-r * 0.8, -r * 0.3, -r * 1.1, -r * 1.3, -r * 0.3, -r * 0.7], [-r * 0.3, -r * 0.7, -r * 0.4, -r * 1.5, r * 0.3, -r * 0.75], [r * 0.3, -r * 0.7, r * 1.05, -r * 1.25, r * 0.8, -r * 0.3]]) {
    ctx.moveTo(cx + x1, cy + y1);
    ctx.lineTo(cx + x2, cy + y2);
    ctx.lineTo(cx + x3, cy + y3);
    ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = f.color;
  ctx.fillRect(cx - r, cy - r * 0.35, r * 2, r * 0.28);
  const d = flip ? -1 : 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx + d * r * 0.25, cy, r * 0.28, r * 0.36, d * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.arc(cx + d * r * 0.3, cy, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(cx + d * r * 0.32, cy, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
}

// D-pad hint, bottom-left (visual only).
function drawDPad(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.fillRect(36, 634, 84, 28);
  ctx.strokeRect(36, 634, 84, 28);
  ctx.fillRect(64, 606, 28, 84);
  ctx.strokeRect(64, 606, 28, 84);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(78, 648, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Action-button hints, bottom-right (visual only): P punch, K kick,
// B block, S special.
function drawActionButtons(ctx) {
  const btns = [
    { x: 1150, y: 640, label: 'P', color: '#e8442e' },
    { x: 1200, y: 612, label: 'K', color: '#2456c8' },
    { x: 1200, y: 668, label: 'B', color: '#12806f' },
    { x: 1250, y: 640, label: 'S', color: '#ffd23e' },
  ];
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const b of btns) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.label, b.x, b.y + 5);
  }
  ctx.restore();
}

function meter(ctx, x, y, w, h, frac, color, flip) {  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2a22';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = w * Math.max(0, Math.min(1, frac));
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  if (frac >= 1) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }
}

// Title screen: name, fighters, controls, mode buttons.
export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 96px "Arial Black", Arial, sans-serif';
  ctx.fillText('SILAT STREET', CFG.W / 2, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Duel pencak silat — dua pemain, satu layar · best of 3, 60 detik per ronde', CFG.W / 2, 196);
  ctx.fillStyle = '#ffb08a';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('BARA (Harimau) · BAYU (Merpati) · SRIKANDI (Kipas) · GARUDA (Garuda) · DEWI (Pencak) · JAKA (Kilatan)', CFG.W / 2, 232);

  // Controls panel.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(290, 268, 700, 200);
  ctx.strokeStyle = 'rgba(255,210,62,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(290, 268, 700, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Pemain 1 — ${game.fighters[0].name}:  A/D gerak · W lompat · S jongkok`, 320, 300);
  ctx.fillText('                        F pukul · G tendang · H tahan · J jurus', 320, 326);
  ctx.fillText(`Pemain 2 — ${game.fighters[1].name}:  ←/→ gerak · ↑ lompat · ↓ jongkok`, 320, 352);
  ctx.fillText('                        K pukul · L tendang · . tahan · , jurus', 320, 378);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Baru: lompat+F/G udara · H pas = parry · S+F dekat = lemparan · S+J jurus ke-2', 320, 404);
  ctx.fillText('SUPER: lompat+J saat meter penuh · SURVIVAL: tekan V — lawan CPU beruntun', 320, 430);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P jeda · R ulang · M bisu', CFG.W / 2, 456);

  // Mode buttons (clickable; also Enter / C / A).
  drawButton(ctx, game.buttons.twoP);
  drawButton(ctx, game.buttons.cpu);
  drawButton(ctx, game.buttons.arcade);

  // v6 fighter select: two rows of portraits (P1 row, P2 row), clickable
  // or with keys 1/2/3/4/5/6 (P1) and 7/8/9/0/-/ = (P2).
  const selIds = ['bara', 'bayu', 'srikandi', 'garuda', 'dewi', 'jaka'];
  const selKeys = { p1: ['1', '2', '3', '4', '5', '6'], p2: ['7', '8', '9', '0', '-', '='] };
  for (const slot of ['p1', 'p2']) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillStyle = '#ffd23e';
    const ly = slot === 'p1' ? 616 : 672;
    ctx.fillText(slot === 'p1' ? 'P1 (1/2/3/4/5/6):' : 'P2 (7/8/9/0/-/ =):', 460, ly);
    for (let i = 0; i < 6; i++) {
      const id = selIds[i];
      const b = game.buttons[`sel${slot === 'p1' ? 'P1' : 'P2'}${id}`];
      drawPortrait(ctx, FIGHTERS[id], b.x, b.y, 46, slot === 'p2');
      const selected = game.picks[slot] === id;
      ctx.strokeStyle = selected ? '#ffd23e' : (b.hover ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.25)');
      ctx.lineWidth = selected ? 3 : 2;
      ctx.strokeRect(b.x - 2, b.y - 2, 50, 50);
      // Key number chip at the portrait's bottom-right corner.
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(b.x + 30, b.y + 30, 16, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(selKeys[slot][i], b.x + 38, b.y + 42);
    }
  }

  // Best record.
  const rec = game.record || { bara: 0, bayu: 0, srikandi: 0, garuda: 0, dewi: 0, jaka: 0 };
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '16px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Rekor kemenangan — BARA ${rec.bara || 0} · BAYU ${rec.bayu || 0} · SRIKANDI ${rec.srikandi || 0} · GARUDA ${rec.garuda || 0} · DEWI ${rec.dewi || 0} · JAKA ${rec.jaka || 0}`, CFG.W / 2, 712);
  // v8 arena: current stage + how to switch it (5 arenas now), plus the
  // v9 CPU difficulty (D cycles it on the title screen) and the v10
  // survival mode (V starts it).
  const stageName = { ring: 'RING', pasar: 'PASAR MALAM', pantai: 'PANTAI', candi: 'CANDI', hutan: 'HUTAN' }[game.stage] || 'RING';
  ctx.fillStyle = game.stage === 'ring' ? 'rgba(255,255,255,0.8)' : '#ffd23e';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText(`Arena: ${stageName} — T untuk ganti · CPU: ${game.difficulty.toUpperCase()} — D untuk ganti · SURVIVAL: tekan V`, CFG.W / 2, 474);
}

function drawButton(ctx, b) {
  ctx.fillStyle = b.hover ? '#ffd23e' : '#e8442e';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = b.hover ? '#241a18' : '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + 35);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText(b.hint, b.x + b.w / 2, b.y + 58);
}
