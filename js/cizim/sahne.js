// Kapak / ana menü sahnesi, logo ve uygulama ikonu (hepsi kodla çizilir).

import { WORLDS } from '../config.js';
import { INK, TAU, FONT, prep, circ, ell, line, star, tone, rgba, seeded } from './lib.js';
import { drawPopeye } from './popeye.js';
import { drawEnemy, drawGhostEyes, ENEMY_COLORS } from './dusmanlar.js';
import { drawRock, drawGem, drawHarpoon } from './nesneler.js';
import { coverArt } from '../sprites.js';

/** Oyun logosu. cx: orta, top: üst kenar, size: "POPEYE" satırının punto boyu */
export function drawLogo(c, cx, top, size) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const row = (str, y, s, c1, c2, rot) => {
    c.save();
    c.translate(cx, y);
    c.rotate(rot);
    c.font = `900 ${s}px ${FONT}`;
    c.shadowColor = 'rgba(20, 10, 4, 0.45)';
    c.shadowBlur = s * 0.22;
    c.shadowOffsetY = s * 0.09;
    c.lineWidth = s * 0.3; c.strokeStyle = INK; c.strokeText(str, 0, s * 0.055);
    c.shadowColor = 'transparent';
    c.lineWidth = s * 0.16; c.strokeStyle = '#fff9e6'; c.strokeText(str, 0, 0);
    const g = c.createLinearGradient(0, -s * 0.48, 0, s * 0.48);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    c.fillStyle = g;
    c.fillText(str, 0, 0);
    c.restore();
  };
  row('POPEYE', top + size * 0.55, size, '#ff734f', '#c9231a', -0.032);
  row('DIG DOG', top + size * 1.72, size * 1.24, '#fff07a', '#f08910', 0.02);
  c.restore();
}

/** Kapak sahnesi (yükleme ekranı ve ana menü arka planı). t: saniye */
export function drawCover(c, W, H, t, withLogo = true) {
  const art = coverArt();
  if (art) {
    c.save();
    prep(c);
    const k = Math.max(W / art.width, H / art.height);
    const dw = art.width * k, dh = art.height * k;
    const dx = (W - dw) / 2, dy = (H - dh) / 2;
    c.drawImage(art, dx, dy, dw, dh);
    // Elmasların üzerinde hafif canlı parıltılar
    const spots = [[0.039, 0.67], [0.87, 0.555], [0.895, 0.885]];
    for (let i = 0; i < spots.length; i++) {
      const pulse = Math.max(0, Math.sin(t * 2.6 + i * 2.1));
      if (pulse <= 0.05) continue;
      c.globalAlpha = pulse * 0.9;
      const sx = dx + dw * spots[i][0], sy = dy + dh * spots[i][1], r = Math.min(W, H) * 0.022 * (0.6 + pulse * 0.5);
      star(c, sx, sy, r, r * 0.25, 4, t * 0.8 + i, '#ffffff', 0);
    }
    c.globalAlpha = 1;
    if (withLogo) drawLogo(c, W / 2, H * 0.038, Math.min(H * 0.125, W * 0.082));
    c.restore();
    return;
  }
  const P = WORLDS[0], R = seeded(77);
  c.save();
  prep(c);
  const gy = H * 0.4;
  // gökyüzü + güneş + deniz
  const sky = c.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, P.sky[0]);
  sky.addColorStop(1, P.sky[1]);
  c.fillStyle = sky;
  c.fillRect(0, 0, W, gy + 2);
  c.save();
  c.translate(W * 0.84, gy * 0.42);
  c.rotate(t * 0.12);
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(H * 0.5, -H * 0.045); c.lineTo(H * 0.5, H * 0.045); c.closePath();
    c.fillStyle = 'rgba(255,246,190,0.22)'; c.fill();
  }
  c.restore();
  circ(c, W * 0.84, gy * 0.42, H * 0.075, '#ffe36b', H * 0.008, '#f0a91c');
  c.fillStyle = '#2f8fd6';
  c.fillRect(0, gy - H * 0.07, W, H * 0.07);
  for (let i = 0; i < 26; i++) {
    const x = ((R() * W + t * 14 * (0.5 + R())) % (W + 60)) - 30, y = gy - H * 0.06 + R() * H * 0.05;
    line(c, x, y, x + H * 0.03, y, 'rgba(255,255,255,0.6)', H * 0.004);
  }
  for (let i = 0; i < 4; i++) {
    const x = ((i * W * 0.31 + t * (8 + i * 3)) % (W + H * 0.6)) - H * 0.3, y = gy * (0.14 + (i % 3) * 0.13), s = H * (0.07 + (i % 2) * 0.03);
    c.globalAlpha = 0.85;
    ell(c, x, y, s * 1.5, s * 0.55, '#ffffff', 0); ell(c, x - s * 0.5, y - s * 0.3, s * 0.7, s * 0.55, '#ffffff', 0); ell(c, x + s * 0.4, y - s * 0.42, s * 0.85, s * 0.65, '#ffffff', 0);
    c.globalAlpha = 1;
  }
  // toprak katmanları
  const bh = (H - gy) / 4;
  for (let i = 0; i < 4; i++) {
    c.fillStyle = P.strata[i];
    c.beginPath();
    c.moveTo(0, gy + i * bh);
    for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, gy + i * bh + (i ? Math.sin(x * 0.012 + i * 2) * bh * 0.07 : 0));
    c.lineTo(W + 20, H); c.lineTo(0, H); c.closePath(); c.fill();
  }
  for (let i = 0; i < 260; i++) {
    const x = R() * W, y = gy + R() * (H - gy), base = P.strata[Math.min(3, Math.floor((y - gy) / bh))];
    c.fillStyle = rgba(tone(base, R() < 0.5 ? -0.35 : 0.3), 0.4);
    c.beginPath(); c.ellipse(x, y, H * (0.004 + R() * 0.012), H * (0.003 + R() * 0.007), R() * 3, 0, TAU); c.fill();
  }
  // tünel + giriş kuyusu
  const U = Math.min(H * 0.36, W * 0.2), ty = gy + (H - gy) * 0.5;
  const px = W * 0.16, mx = W * 0.84;
  const tunnel = (lw, col) => {
    c.lineCap = 'round'; c.lineWidth = lw; c.strokeStyle = col;
    c.beginPath(); c.moveTo(px - U * 0.2, ty); c.lineTo(mx + U * 0.25, ty); c.moveTo(px - U * 0.1, gy - U * 0.2); c.lineTo(px - U * 0.1, ty); c.stroke();
  };
  tunnel(U * 1.06, P.rim);
  tunnel(U * 0.92, P.cave);
  // çim
  c.beginPath(); c.moveTo(0, gy + H * 0.03);
  for (let x = 0, i = 0; x <= W + 12; x += H * 0.016, i++) c.lineTo(x, gy - (i % 2 ? 0 : H * 0.022 + R() * H * 0.01));
  c.lineTo(W, gy + H * 0.03); c.closePath();
  c.fillStyle = P.grass; c.fill(); c.lineWidth = H * 0.005; c.strokeStyle = tone(P.grass, -0.5); c.stroke();
  // toprağın içindekiler
  const put = (x, y, s, fn, flip) => { c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); fn(); c.restore(); };
  for (const [fx, fy] of [[0.36, 0.2], [0.6, 0.86], [0.93, 0.24], [0.07, 0.6], [0.45, 0.9]]) put(W * fx, gy + (H - gy) * fy, U * 0.55, () => drawGem(c, P.gem, t + fx * 9));
  put(W * 0.72, gy + (H - gy) * 0.17, U * 0.62, () => drawRock(c, 'beach'));
  put(W * 0.3, gy + (H - gy) * 0.88, U * 0.62, () => drawGhostEyes(c, { anim: t, lx: -0.6, ly: -0.7, color: ENEMY_COLORS.worm }));
  // zıpkın, köstebek, Popeye
  const pump = (t * 1.9) % 1, r = 0.3 + 0.55 * Math.abs(Math.sin(t * 1.9 * Math.PI * 0.5));
  put(px + U * 0.42, ty + U * 0.1, U, () => drawHarpoon(c, (mx - px) / U - 0.42 - 0.5 - r * 0.12, t));
  put(mx, ty, U * 0.92, () => drawEnemy(c, 'mole', { anim: t * 0.4, r }), true);
  put(px, ty, U, () => drawPopeye(c, { view: 'side', walk: 0, moving: false, pumpT: pump * 0.6, time: t }));
  if (withLogo) drawLogo(c, W / 2, H * 0.035, Math.min(H * 0.13, W * 0.085));
  c.restore();
}

/** Uygulama ikonu: şeffaf zeminde pompalı Popeye (S piksel kare). k: figürün kareye oranı */
export function drawIcon(c, S, k = 1, bg = null) {
  c.save();
  prep(c);
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, S, S); }
  c.translate(S * 0.5 - S * k * 0.132, S * 0.5 + S * k * 0.07);
  c.scale(S * k * 1.2, S * k * 1.2);
  drawPopeye(c, { view: 'side', walk: 0, moving: false, pumpT: 9 });
  c.restore();
}
