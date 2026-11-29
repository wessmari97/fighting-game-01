// Silat Street — HUD: health bars, timer, round pips, special meters, banners.
import { CFG } from './config.js';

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

  // Names.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(p1.name, 44, 28);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, CFG.W - 44, 28);
  ctx.shadowBlur = 0;

  // Health bars (P2 drains right-to-left).
  bar(ctx, 44, by, bw, bh, p1.hp / 100, '#7ac74f', p1.dispHp / 100, false);
  bar(ctx, CFG.W - 44 - bw, by, bw, bh, p2.hp / 100, '#7ac74f', p2.dispHp / 100, true);

  // Round pips (best of 3).
  for (let i = 0; i < CFG.ROUNDS_TO_WIN; i++) {
    ctx.fillStyle = i < p1.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(60 + i * 26, 72, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(CFG.W - 60 - i * 26, 72, 8, 0, Math.PI * 2);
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
  meter(ctx, 44, 66, bw, 10, p1.meter / CFG.METER_MAX, p1.specialColor, false);
  meter(ctx, CFG.W - 44 - bw, 66, bw, 10, p2.meter / CFG.METER_MAX, p2.specialColor, true);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = p1.meter >= CFG.METER_MAX ? '#ffd23e' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= CFG.METER_MAX ? `${p1.specialName.toUpperCase()} — SIAP! (J)` : 'SPECIAL', 44, 92);
  ctx.fillStyle = p2.meter >= CFG.METER_MAX ? '#ffd23e' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= CFG.METER_MAX ? `${p2.specialName.toUpperCase()} — SIAP! (,)` : 'SPECIAL', CFG.W - 44, 92);

  // Round label.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`RONDE ${game.round}`, CFG.W / 2, 104);

  // Banners.
  if (game.banner) {
    const b = game.banner;
    const scale = b.pop && b.age < 8 ? 0.7 + (b.age / 8) * 0.3 : 1;
    ctx.save();
    ctx.translate(CFG.W / 2, 300);
    ctx.scale(scale, scale);
    ctx.font = 'bold 84px "Arial Black", Arial, sans-serif';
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

function meter(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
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
  ctx.fillText('Duel pencak silat di gang pasar malam — dua pemain, satu layar', CFG.W / 2, 196);
  ctx.fillStyle = '#ffb08a';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('BARA (Harimau)  vs  BAYU (Merpati) — best of 3, 60 detik per ronde', CFG.W / 2, 232);

  // Controls panel.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(290, 268, 700, 150);
  ctx.strokeStyle = 'rgba(255,210,62,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(290, 268, 700, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Pemain 1 — BARA:  A/D gerak · W lompat · S jongkok', 320, 300);
  ctx.fillText('                        F pukul · G tendang · H tahan · J jurus', 320, 328);
  ctx.fillText('Pemain 2 — BAYU:  ←/→ gerak · ↑ lompat · ↓ jongkok', 320, 360);
  ctx.fillText('                        K pukul · L tendang · . tahan · , jurus', 320, 388);
  ctx.fillStyle = '#ffd23e';
  ctx.textAlign = 'center';
  ctx.fillText('P jeda · R ulang · M bisu', CFG.W / 2, 448);

  // Mode buttons (clickable; also Enter / C).
  drawButton(ctx, game.buttons.twoP);
  drawButton(ctx, game.buttons.cpu);

  // Best record.
  const rec = game.record || { bara: 0, bayu: 0 };
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '16px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Rekor kemenangan — BARA ${rec.bara} · BAYU ${rec.bayu}`, CFG.W / 2, 660);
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
