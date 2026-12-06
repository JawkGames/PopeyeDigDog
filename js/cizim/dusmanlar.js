// Düşman çizimleri. Yeni düşman = DRAW tablosuna bir çizici + ENEMY_COLORS'a renk.
// Şişme, ezilme, küçük boy gibi ortak hâller drawEnemy içinde tek yerde uygulanır.

import { INK, LW, TAU, fs, ell, circ, rr, poly, blob, line, limb, shine, eye, tone } from './lib.js';

export const ENEMY_COLORS = {
  mole: '#8a5a3c', salamander: '#f0642c', worm: '#f29bb5', beetle: '#5b7fa6', bat: '#7b4bb3',
  slime: '#62d65c', slimelet: '#62d65c', crab: '#e24a3b', phantom: '#a5f2e4',
};

const DRAW = {
  // Madenci köstebek
  mole(c, o, e) {
    const w = Math.sin(o.anim * 9), col = ENEMY_COLORS.mole;
    ell(c, -0.14, 0.33 + w * 0.02, 0.095, 0.05, '#e8a9a0', LW);
    blob(c, [[-0.31, 0.12], [-0.27, -0.14], [0, -0.24], [0.24, -0.12], [0.3, 0.12], [0.2, 0.34], [-0.19, 0.35]], col);
    ell(c, 0.03, 0.18, 0.17, 0.125, '#cfa075', 0);
    ell(c, 0.25, 0.03, 0.13, 0.095, '#b98360', LW);
    rr(c, 0.25, 0.09, 0.045, 0.055, 0.008, '#ffffff', LW * 0.6);
    circ(c, 0.365, 0.0, 0.047, '#ff8fa3', LW * 0.8);
    line(c, 0.2, 0.05, 0.08, 0.02, INK, 0.012);
    line(c, 0.2, 0.08, 0.09, 0.09, INK, 0.012);
    eye(c, 0.14, -0.07, 0.058 * e, 0.6, 0.1, e > 1 ? 0.3 : 0.5);
    c.beginPath();
    c.ellipse(-0.03, -0.11, 0.215, 0.17, -0.12, Math.PI, TAU);
    c.closePath();
    fs(c, '#f6c531');
    line(c, -0.26, -0.085, 0.2, -0.14, '#d9a218', 0.045);
    circ(c, 0.1, -0.23, 0.047, '#fff7c2', LW * 0.8);
    ell(c, 0.17, 0.31 - w * 0.02, 0.105, 0.055, '#e8a9a0', LW);
    for (let i = 0; i < 3; i++) line(c, 0.2 + i * 0.035, 0.3 - w * 0.02, 0.23 + i * 0.04, 0.35 - w * 0.02, '#ffffff', 0.016);
  },

  // Ateş püskürten lav semenderi
  salamander(c, o, e) {
    const w = Math.sin(o.anim * 10), ch = o.charge || 0;
    const col = tone(ENEMY_COLORS.salamander, ch * 0.3);
    blob(c, [[-0.2, 0.22], [-0.42, 0.14], [-0.48, -0.08 + w * 0.03], [-0.38, -0.17 + w * 0.03], [-0.33, 0.0], [-0.2, 0.02]], col);
    ell(c, -0.15, 0.31 + w * 0.02, 0.075, 0.05, tone(col, -0.18), LW);
    ell(c, 0.1, 0.31 - w * 0.02, 0.075, 0.05, tone(col, -0.18), LW);
    for (let i = 0; i < 3; i++) poly(c, [[-0.2 + i * 0.12, 0.0], [-0.14 + i * 0.12, -0.15], [-0.08 + i * 0.12, -0.02]], '#ffcf40', LW * 0.8);
    ell(c, -0.04, 0.12, 0.26, 0.185, col);
    ell(c, -0.03, 0.21, 0.18, 0.075, '#ffd25e', 0);
    ell(c, 0.2, -0.02, 0.2, 0.168, col);
    circ(c, 0.08, 0.1, 0.022, tone(col, -0.25), 0);
    circ(c, -0.1, 0.05, 0.028, tone(col, -0.25), 0);
    if (ch > 0) {
      ell(c, 0.33, 0.045, 0.065, 0.03 + ch * 0.045, '#7a1c10', LW * 0.8);
      ell(c, 0.36, 0.045, 0.03 + ch * 0.03, 0.015 + ch * 0.03, '#ffd34d', 0);
    } else line(c, 0.25, 0.065, 0.39, 0.035, INK, 0.024);
    circ(c, 0.365, -0.05, 0.012, INK, 0);
    eye(c, 0.2, -0.085, 0.066 * e, 0.5, 0, 0.42, '#fff6c9');
    line(c, 0.12, -0.175, 0.27, -0.125, INK, 0.032);
  },

  // Toprak solucanı
  worm(c, o, e) {
    const col = ENEMY_COLORS.worm;
    for (let i = 0; i < 4; i++) {
      const y = 0.16 + Math.sin(o.anim * 8 + i * 1.1) * 0.06;
      circ(c, -0.3 + i * 0.13, y, 0.115 + i * 0.012, i % 2 ? col : tone(col, -0.16), LW);
    }
    const hy = 0.02 + Math.sin(o.anim * 8 + 4.4) * 0.04;
    circ(c, 0.2, hy, 0.215, col);
    shine(c, 0.12, hy - 0.11, 0.07, 0.04, 0.35, -0.4);
    circ(c, 0.1, hy + 0.08, 0.04, '#ff7d9c', 0);
    eye(c, 0.15, hy - 0.05, 0.072 * e, 0.5, 0.1, 0.5);
    eye(c, 0.3, hy - 0.04, 0.066 * e, 0.5, 0.1, 0.5);
    c.beginPath();
    c.arc(0.25, hy + 0.06, 0.06, 0.2, 2.6);
    c.lineWidth = 0.024; c.strokeStyle = INK; c.stroke();
    line(c, 0.14, hy - 0.2, 0.1, hy - 0.28, INK, 0.02);
    line(c, 0.22, hy - 0.21, 0.24, hy - 0.3, INK, 0.02);
  },

  // Zırhlı böcek (çok pompa ister)
  beetle(c, o, e) {
    const w = Math.sin(o.anim * 8), col = ENEMY_COLORS.beetle;
    for (let i = 0; i < 3; i++) line(c, -0.2 + i * 0.17, 0.2, -0.24 + i * 0.17 + (i % 2 ? w : -w) * 0.04, 0.37, INK, 0.05);
    circ(c, 0.27, 0.13, 0.135, '#2e3c50');
    poly(c, [[0.29, 0.03], [0.47, -0.17], [0.4, 0.07]], '#e3e9ef');
    c.beginPath();
    c.ellipse(-0.03, 0.22, 0.33, 0.43, 0, Math.PI, TAU);
    c.closePath();
    fs(c, col);
    c.save();
    c.beginPath();
    c.ellipse(-0.03, 0.22, 0.33, 0.43, 0, Math.PI, TAU);
    c.clip();
    ell(c, -0.03, 0.3, 0.33, 0.14, tone(col, -0.22), 0);
    line(c, -0.03, -0.22, -0.03, 0.22, tone(col, -0.35), 0.022);
    c.beginPath(); c.arc(-0.03, 0.22, 0.2, Math.PI, TAU); c.lineWidth = 0.018; c.strokeStyle = tone(col, -0.3); c.stroke();
    c.restore();
    for (const [x, y] of [[-0.2, 0.05], [0.13, 0.05], [-0.03, -0.13]]) circ(c, x, y, 0.022, tone(col, 0.45), 0);
    shine(c, -0.14, -0.08, 0.09, 0.04, 0.4, -0.6);
    eye(c, 0.3, 0.09, 0.052 * e, 0.5, 0, 0.5);
    line(c, 0.23, 0.01, 0.35, 0.05, INK, 0.03);
  },

  // Mağara yarasası (hızlı, kararsız)
  bat(c, o, e) {
    const f = Math.sin(o.anim * 16), col = ENEMY_COLORS.bat, wing = '#5a3490';
    for (const s of [-1, 1]) {
      poly(c, [[s * 0.1, -0.02], [s * 0.46, -0.2 - f * 0.14], [s * 0.41, 0.03 - f * 0.05], [s * 0.31, 0.0], [s * 0.27, 0.13 - f * 0.02], [s * 0.17, 0.07], [s * 0.1, 0.15]], wing);
      poly(c, [[s * 0.14, -0.1], [s * 0.17, -0.31], [s * 0.03, -0.16]], col);
      poly(c, [[s * 0.13, -0.13], [s * 0.155, -0.25], [s * 0.07, -0.16]], '#ff9ac0', 0);
    }
    ell(c, 0, 0.04, 0.175, 0.205, col);
    ell(c, 0, 0.12, 0.09, 0.09, tone(col, 0.3), 0);
    eye(c, -0.075, -0.03, 0.056 * e, 0, 0.2, 0.45, '#ffe45c');
    eye(c, 0.075, -0.03, 0.056 * e, 0, 0.2, 0.45, '#ffe45c');
    poly(c, [[-0.06, 0.08], [-0.035, 0.15], [-0.01, 0.08]], '#ffffff', LW * 0.6);
    poly(c, [[0.01, 0.08], [0.035, 0.15], [0.06, 0.08]], '#ffffff', LW * 0.6);
    line(c, -0.08, 0.075, 0.08, 0.075, INK, 0.022);
  },

  // Balçık (patlayınca ikiye bölünür)
  slime(c, o, e) {
    const wob = Math.sin(o.anim * 6) * 0.03, col = ENEMY_COLORS.slime;
    c.save();
    c.globalAlpha *= 0.93;
    blob(c, [[-0.33, 0.36], [-0.36, 0.0 - wob], [-0.15, -0.28 + wob], [0.15, -0.28 + wob], [0.36, 0.0 - wob], [0.33, 0.36]], col);
    c.restore();
    ell(c, 0, 0.26, 0.25, 0.07, tone(col, -0.2), 0);
    circ(c, -0.2, 0.14, 0.03, tone(col, 0.4), 0);
    circ(c, 0.22, 0.08, 0.022, tone(col, 0.4), 0);
    eye(c, -0.1, -0.03, 0.078 * e, 0.3, 0.2, 0.5);
    eye(c, 0.1, -0.03, 0.078 * e, 0.3, 0.2, 0.5);
    c.beginPath();
    c.arc(0, 0.09, 0.07, 0.25, Math.PI - 0.25);
    c.lineWidth = 0.026; c.strokeStyle = INK; c.stroke();
    shine(c, -0.14, -0.14, 0.08, 0.04, 0.5, -0.6);
  },

  // Kıskaçlı yengeç (kendi tünelini kazar)
  crab(c, o, e) {
    const w = Math.sin(o.anim * 10), col = ENEMY_COLORS.crab;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) limb(c, s * (0.12 + i * 0.05), 0.2, s * (0.2 + i * 0.08), 0.35 + (i % 2 ? w : -w) * 0.02, 0.03, '#b5352a', 0.02);
      const cx = s * 0.33, cy = -0.03 + s * w * 0.02, open = 0.04 + (o.digging ? Math.abs(w) * 0.06 : 0.02);
      limb(c, s * 0.2, 0.08, cx, cy + 0.07, 0.055, col);
      circ(c, cx, cy, 0.128, col);
      poly(c, [[cx - s * 0.03, cy - 0.01], [cx + s * 0.14, cy - 0.07 - open], [cx + s * 0.14, cy + 0.0]], '#6e1a13', 0);
      shine(c, cx - s * 0.03, cy - 0.06, 0.04, 0.02, 0.4, -0.3);
      limb(c, s * 0.08, 0.0, s * 0.1, -0.15, 0.035, col, 0.025);
      eye(c, s * 0.1, -0.2, 0.062 * e, s * 0.2, 0.2, 0.5);
    }
    ell(c, 0, 0.13, 0.265, 0.19, col);
    ell(c, 0, 0.2, 0.19, 0.08, tone(col, 0.3), 0);
    shine(c, -0.1, 0.03, 0.08, 0.035, 0.35, -0.3);
    c.beginPath();
    c.arc(0, 0.1, 0.06, 0.3, Math.PI - 0.3);
    c.lineWidth = 0.024; c.strokeStyle = INK; c.stroke();
  },

  // Maden hayaleti (toprağın içinden süzülür)
  phantom(c, o, e) {
    const wv = o.anim * 5, col = ENEMY_COLORS.phantom;
    c.save();
    c.globalAlpha *= o.buried ? 0.5 : 0.9;
    c.translate(0, Math.sin(o.anim * 3) * 0.03);
    blob(c, [[-0.28, 0.3 + Math.sin(wv) * 0.03], [-0.31, -0.05], [-0.16, -0.31], [0.16, -0.31], [0.31, -0.05], [0.28, 0.3 + Math.sin(wv + 2) * 0.03],
      [0.14, 0.2], [0.0, 0.32 + Math.sin(wv + 1) * 0.03], [-0.14, 0.2]], col);
    ell(c, -0.1, -0.06, 0.05 * e, 0.072 * e, '#17323a', 0);
    ell(c, 0.1, -0.06, 0.05 * e, 0.072 * e, '#17323a', 0);
    circ(c, -0.09, -0.08, 0.016, '#ffffff', 0);
    circ(c, 0.11, -0.08, 0.016, '#ffffff', 0);
    ell(c, 0, 0.1, 0.04, 0.052, '#17323a', 0);
    shine(c, -0.14, -0.2, 0.07, 0.035, 0.5, -0.6);
    line(c, 0.24, 0.0, 0.31, 0.09, INK, 0.022);
    c.globalAlpha *= 0.35;
    circ(c, 0.31, 0.15, 0.13, '#ffe36b', 0);
    c.restore();
    c.save();
    c.globalAlpha *= o.buried ? 0.6 : 1;
    rr(c, 0.265, 0.09, 0.09, 0.115, 0.02, '#ffe36b', LW * 0.8);
    c.restore();
  },
};

/** o: { anim, r (şişme 0..1), squash, charge (ateş hazırlığı 0..1), buried, digging } */
export function drawEnemy(c, type, o) {
  const r = o.r || 0;
  c.save();
  if (o.squash) { c.translate(0, 0.32); c.scale(1.35, 0.3); }
  if (type === 'slimelet') { c.translate(0, 0.14); c.scale(0.64, 0.64); }
  if (r > 0) {
    const s = 1 + r * 0.5;
    c.translate(r > 0.7 ? Math.sin(o.anim * 60) * 0.015 : 0, -r * 0.06);
    c.scale(s * (1 + 0.04 * Math.sin(o.anim * 25)), s);
  }
  (DRAW[type] || DRAW[type === 'slimelet' ? 'slime' : 'mole'])(c, o, 1 + r * 0.55);
  if (r > 0) shine(c, -0.13, -0.17, 0.11, 0.06, 0.22 + r * 0.3, -0.5);
  c.restore();
}

/** Toprağın içinden geçerken yalnızca gözler görünür */
export function drawGhostEyes(c, o) {
  c.save();
  c.globalAlpha = 0.3 + Math.sin(o.anim * 8) * 0.08;
  circ(c, 0, 0, 0.31, o.color, 0);
  c.globalAlpha = 1;
  eye(c, -0.11, 0, 0.1, o.lx, o.ly, 0.5);
  eye(c, 0.11, 0, 0.1, o.lx, o.ly, 0.5);
  line(c, -0.2, -0.13, -0.05, -0.08, INK, 0.035);
  line(c, 0.2, -0.13, 0.05, -0.08, INK, 0.035);
  c.restore();
}
