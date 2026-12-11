// Düşman çizimleri. Yeni düşman = DRAW tablosuna bir çizici + ENEMY_COLORS'a renk.
// Şişme, ezilme, küçük boy gibi ortak hâller drawEnemy içinde tek yerde uygulanır.

import { drawSprite, inflateScale } from '../sprites.js';
import { INK, LW, TAU, fs, ell, circ, rr, poly, blob, line, limb, shine, eye, tone, vol, pEll, pBlob } from './lib.js';

export const ENEMY_COLORS = {
  mole: '#7a5a48', salamander: '#f0642c', worm: '#f29bb5', beetle: '#5b7fa6', bat: '#7b4bb3',
  slime: '#62d65c', slimelet: '#62d65c', crab: '#e24a3b', phantom: '#a5f2e4',
};

const DRAW = {
  // Madenci köstebek: armut gövde, sivri pembe burun, kürek gibi pençeler, boncuk göz, baret
  mole(c, o, e) {
    const w = Math.sin(o.anim * 9), col = '#7a5a48';
    blob(c, [[-0.3, 0.26], [-0.44, 0.24 + w * 0.02], [-0.47, 0.16 + w * 0.02], [-0.32, 0.16]], '#eba79c', LW * 0.8);
    ell(c, -0.17, 0.37 + w * 0.02, 0.12, 0.055, '#eba79c', LW);
    for (let i = 0; i < 3; i++) line(c, -0.11 + i * 0.03, 0.36 + w * 0.02, -0.07 + i * 0.03, 0.4 + w * 0.02, '#ffffff', 0.018);
    vol(c, pBlob([[-0.35, 0.2], [-0.31, -0.12], [-0.07, -0.31], [0.2, -0.21], [0.31, 0.05], [0.27, 0.31], [0, 0.41], [-0.27, 0.39]]), col, { x: -0.03, y: 0.04, r: 0.3 });
    ell(c, 0.03, 0.21, 0.17, 0.15, '#dcb998', 0);
    for (let i = 0; i < 3; i++) line(c, -0.2 + i * 0.03, -0.02 + i * 0.07, -0.26 + i * 0.03, 0.02 + i * 0.07, tone(col, -0.3), 0.014);
    vol(c, pBlob([[0.1, -0.11], [0.33, -0.09], [0.47, 0.02], [0.34, 0.13], [0.12, 0.13]]), '#c8a087', { x: 0.28, y: 0.01, r: 0.13 });
    rr(c, 0.27, 0.105, 0.05, 0.065, 0.01, '#ffffff', LW * 0.6);
    circ(c, 0.445, 0.01, 0.056, '#ff7f9d', LW * 0.8);
    circ(c, 0.43, -0.01, 0.016, '#ffffff', 0);
    for (let i = 0; i < 3; i++) line(c, 0.3, 0.03 + i * 0.03, 0.16, -0.01 + i * 0.05, INK, 0.011);
    circ(c, 0.15, -0.1, 0.04 * e, INK, 0);
    circ(c, 0.14, -0.115, 0.014 * e, '#ffffff', 0);
    line(c, 0.09, -0.17, 0.2, -0.155, INK, 0.026);
    c.beginPath(); c.ellipse(-0.04, -0.13, 0.225, 0.18, -0.12, Math.PI, TAU); c.closePath(); fs(c, '#f6c531');
    shine(c, -0.1, -0.24, 0.07, 0.03, 0.5, -0.4);
    line(c, -0.28, -0.1, 0.21, -0.16, '#d9a218', 0.05);
    line(c, -0.2, -0.2, 0.12, -0.27, '#e8433c', 0.03);
    circ(c, 0.09, -0.25, 0.05, '#fff7c2', LW * 0.8);
    circ(c, 0.08, -0.26, 0.018, '#ffffff', 0);
    for (let i = 0; i < 3; i++) line(c, -0.24 + i * 0.05, 0.0 + i * 0.01, -0.3 + i * 0.05, 0.05 + i * 0.01, tone(col, 0.25), 0.012);
    // kürek gibi ön pençe: pembe el + dört iri beyaz tırnak
    c.save(); c.translate(0.19, 0.3 - w * 0.03); c.rotate(-0.2 + w * 0.14);
    for (let i = 0; i < 4; i++) {
      const a = -0.55 + i * 0.36;
      c.save(); c.rotate(a);
      blob(c, [[0.07, -0.028], [0.2, -0.012], [0.215, 0.004], [0.07, 0.028]], '#ffffff', LW * 0.7);
      c.restore();
    }
    vol(c, pEll(0, 0, 0.11, 0.08), '#eba79c', { x: 0, y: 0, r: 0.09 });
    c.restore();
  },

  // Ateş püskürten lav semenderi: kıvrık kuyruk, patlak göz, sırtta alev yelesi
  salamander(c, o, e) {
    const w = Math.sin(o.anim * 10), ch = o.charge || 0;
    const col = tone(ENEMY_COLORS.salamander, ch * 0.3);
    vol(c, pBlob([[-0.18, 0.24], [-0.42, 0.2], [-0.5, -0.02 + w * 0.03], [-0.42, -0.22 + w * 0.03], [-0.3, -0.2 + w * 0.03], [-0.36, -0.04], [-0.3, 0.06], [-0.16, 0.04]]), col, { x: -0.36, y: 0.0, r: 0.14 });
    for (const [x, ph] of [[-0.16, 1], [0.08, -1]]) {
      limb(c, x, 0.24, x + 0.03 + ph * w * 0.03, 0.34, 0.07, tone(col, -0.15));
      ell(c, x + 0.07 + ph * w * 0.03, 0.365, 0.085, 0.04, tone(col, -0.15), LW);
      for (let i = 0; i < 3; i++) circ(c, x + 0.1 + i * 0.03 + ph * w * 0.03, 0.375, 0.016, '#ffd86a', LW * 0.5);
    }
    for (let i = 0; i < 4; i++) blob(c, [[-0.24 + i * 0.1, -0.02], [-0.22 + i * 0.1, -0.2 - (i % 2) * 0.04], [-0.12 + i * 0.1, -0.03]], i % 2 ? '#ffd23f' : '#ff9a1f', LW * 0.8);
    vol(c, pEll(-0.05, 0.12, 0.27, 0.19), col, { x: -0.05, y: 0.12, r: 0.2 });
    ell(c, -0.04, 0.22, 0.19, 0.08, '#ffd86a', 0);
    for (let i = 0; i < 4; i++) line(c, -0.16 + i * 0.08, 0.17, -0.16 + i * 0.08, 0.27, '#e9b03a', 0.012);
    for (let i = 0; i < 3; i++) line(c, -0.46 + i * 0.045, 0.1 - i * 0.02, -0.38 + i * 0.03, 0.16 - i * 0.005, tone(col, -0.3), 0.022);
    for (const [x, y, r] of [[-0.14, 0.04, 0.03], [0.02, 0.0, 0.022], [-0.24, 0.12, 0.02]]) circ(c, x, y, r, tone(col, -0.28), 0);
    vol(c, pBlob([[0.04, -0.16], [0.28, -0.2], [0.47, -0.06], [0.46, 0.09], [0.22, 0.16], [0.05, 0.1]]), col, { x: 0.25, y: -0.03, r: 0.18 });
    if (ch > 0) {
      ell(c, 0.36, 0.06, 0.08, 0.03 + ch * 0.05, '#7a1c10', LW * 0.8);
      ell(c, 0.4, 0.06, 0.03 + ch * 0.035, 0.015 + ch * 0.03, '#ffd34d', 0);
    } else {
      c.beginPath(); c.moveTo(0.2, 0.06); c.quadraticCurveTo(0.34, 0.12, 0.45, 0.04); c.lineWidth = 0.024; c.strokeStyle = INK; c.stroke();
      poly(c, [[0.3, 0.09], [0.325, 0.14], [0.35, 0.085]], '#ffffff', LW * 0.5);
    }
    circ(c, 0.42, -0.06, 0.013, INK, 0);
    eye(c, 0.2, -0.16, 0.085 * e, 0.5, 0.1, 0.4, '#fff6c9');
    line(c, 0.1, -0.26, 0.27, -0.22, INK, 0.034);
  },

  // Toprak solucanı: boğumlu gövde, kocaman gözler
  worm(c, o, e) {
    const col = ENEMY_COLORS.worm;
    for (let i = 0; i < 4; i++) {
      const y = 0.17 + Math.sin(o.anim * 8 + i * 1.1) * 0.06, x = -0.31 + i * 0.13, r = 0.115 + i * 0.012;
      vol(c, pEll(x, y, r, r), i % 2 ? col : tone(col, -0.14), { x, y, r });
      c.beginPath(); c.arc(x, y, r * 0.72, 3.5, 5.2); c.lineWidth = 0.016; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
    }
    const hy = 0.02 + Math.sin(o.anim * 8 + 4.4) * 0.04;
    vol(c, pEll(0.2, hy, 0.22, 0.215), col, { x: 0.2, y: hy, r: 0.22 });
    circ(c, 0.08, hy + 0.09, 0.042, 'rgba(255,90,130,0.6)', 0);
    eye(c, 0.15, hy - 0.06, 0.08 * e, 0.5, 0.15, 0.5);
    eye(c, 0.31, hy - 0.05, 0.072 * e, 0.5, 0.15, 0.5);
    c.beginPath(); c.arc(0.25, hy + 0.07, 0.065, 0.2, 2.6); c.lineWidth = 0.026; c.strokeStyle = INK; c.stroke();
    rr(c, 0.25, hy + 0.125, 0.035, 0.04, 0.006, '#ffffff', LW * 0.5);
    line(c, 0.1, hy - 0.15, 0.2, hy - 0.13, INK, 0.022);
    line(c, 0.27, hy - 0.125, 0.36, hy - 0.13, INK, 0.022);
    for (const [x, a] of [[0.13, -0.5], [0.24, 0.2]]) { line(c, x, hy - 0.2, x + a * 0.1, hy - 0.31, INK, 0.02); circ(c, x + a * 0.1, hy - 0.32, 0.022, '#ffd23f', LW * 0.6); }
  },

  // Zırhlı gergedan böceği (çok pompa ister)
  beetle(c, o, e) {
    const w = Math.sin(o.anim * 8), col = ENEMY_COLORS.beetle;
    for (let i = 0; i < 3; i++) {
      const x = -0.2 + i * 0.17, k = (i % 2 ? w : -w) * 0.04;
      line(c, x, 0.2, x - 0.03 + k, 0.3, INK, 0.05);
      line(c, x - 0.03 + k, 0.3, x + 0.03 + k, 0.39, INK, 0.045);
    }
    vol(c, pEll(0.27, 0.13, 0.14, 0.14), '#33445c', { x: 0.27, y: 0.13, r: 0.14 });
    blob(c, [[0.3, 0.04], [0.4, -0.06], [0.44, -0.24], [0.5, -0.2], [0.48, -0.02], [0.4, 0.1]], '#e6ecf2', LW);
    const dome = (q) => { q.beginPath(); q.ellipse(-0.04, 0.23, 0.34, 0.45, 0, Math.PI, TAU); q.closePath(); };
    vol(c, dome, col, { x: -0.04, y: 0.02, r: 0.3 });
    c.save(); dome(c); c.clip();
    line(c, -0.04, -0.24, -0.04, 0.23, tone(col, -0.38), 0.024);
    c.beginPath(); c.arc(-0.04, 0.23, 0.22, Math.PI, TAU); c.lineWidth = 0.018; c.strokeStyle = tone(col, -0.3); c.stroke();
    ell(c, 0.2, 0.2, 0.12, 0.3, tone(col, -0.3), 0);
    c.restore();
    for (const [x, y] of [[-0.22, 0.06], [0.1, 0.06], [-0.04, -0.14]]) circ(c, x, y, 0.024, tone(col, 0.5), 0);
    eye(c, 0.3, 0.1, 0.058 * e, 0.5, 0, 0.5);
    line(c, 0.22, 0.02, 0.36, 0.06, INK, 0.032);
    for (const dy of [0, 0.045]) line(c, 0.36, 0.19 + dy, 0.45, 0.2 + dy * 1.6, INK, 0.026);
    c.beginPath(); c.moveTo(0.22, 0.02); c.quadraticCurveTo(0.2, -0.12, 0.3, -0.16); c.lineWidth = 0.018; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(-0.14, 0.2, 0.3, 3.5, 4.3); c.lineWidth = 0.02; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.stroke();
  },

  // Mağara yarasası (hızlı, kararsız)
  bat(c, o, e) {
    const f = Math.sin(o.anim * 16), col = ENEMY_COLORS.bat, wing = '#57328c';
    for (const s of [-1, 1]) {
      const tip = [s * 0.47, -0.2 - f * 0.14];
      poly(c, [[s * 0.1, -0.04], tip, [s * 0.42, 0.04 - f * 0.05], [s * 0.32, 0.0], [s * 0.28, 0.14 - f * 0.02], [s * 0.18, 0.07], [s * 0.1, 0.16]], wing);
      line(c, s * 0.1, -0.02, s * 0.32, 0.0, tone(wing, -0.4), 0.014);
      line(c, s * 0.1, -0.02, s * 0.18, 0.07, tone(wing, -0.4), 0.014);
      line(c, s * 0.1, -0.02, tip[0], tip[1], tone(wing, 0.3), 0.022);
      poly(c, [[s * 0.13, 0.0], [s * 0.4, -0.13 - f * 0.1], [s * 0.3, -0.01]], tone(wing, 0.18), 0);
      limb(c, s * 0.07, 0.23, s * 0.08, 0.29, 0.03, col, 0.02);
      poly(c, [[s * 0.15, -0.1], [s * 0.19, -0.33], [s * 0.03, -0.17]], col);
      poly(c, [[s * 0.14, -0.14], [s * 0.17, -0.26], [s * 0.07, -0.17]], '#ff9ac0', 0);
    }
    vol(c, pEll(0, 0.04, 0.185, 0.215), col, { x: 0, y: 0.04, r: 0.2 });
    ell(c, 0, 0.14, 0.1, 0.09, tone(col, 0.32), 0);
    for (let i = -1; i <= 1; i++) line(c, i * 0.04, -0.17, i * 0.06, -0.24, tone(col, -0.3), 0.022);
    eye(c, -0.08, -0.03, 0.062 * e, 0.3, 0.2, 0.45, '#ffe45c');
    eye(c, 0.08, -0.03, 0.062 * e, -0.3, 0.2, 0.45, '#ffe45c');
    circ(c, 0, 0.04, 0.02, '#3a1d5c', 0);
    line(c, -0.09, 0.085, 0.09, 0.085, INK, 0.022);
    poly(c, [[-0.065, 0.09], [-0.04, 0.16], [-0.015, 0.09]], '#ffffff', LW * 0.6);
    poly(c, [[0.015, 0.09], [0.04, 0.16], [0.065, 0.09]], '#ffffff', LW * 0.6);
  },

  // Balçık (patlayınca ikiye bölünür)
  slime(c, o, e) {
    const wob = Math.sin(o.anim * 6) * 0.03, col = ENEMY_COLORS.slime;
    c.save();
    c.globalAlpha *= 0.94;
    vol(c, pBlob([[-0.34, 0.38], [-0.37, 0.0 - wob], [-0.15, -0.3 + wob], [0.15, -0.3 + wob], [0.37, 0.0 - wob], [0.34, 0.38]]), col, { x: 0, y: 0.04, r: 0.32 });
    c.restore();
    for (const [x, y, r] of [[-0.22, 0.16, 0.032], [0.24, 0.1, 0.024], [0.16, 0.24, 0.018]]) circ(c, x, y, r, tone(col, 0.45), 0);
    eye(c, -0.1, -0.04, 0.085 * e, 0.3, 0.2, 0.5);
    eye(c, 0.1, -0.04, 0.085 * e, 0.3, 0.2, 0.5);
    c.beginPath(); c.arc(0, 0.09, 0.08, 0.2, Math.PI - 0.2); c.closePath(); c.fillStyle = '#1f5a26'; c.fill(); c.lineWidth = 0.022; c.strokeStyle = INK; c.stroke();
    ell(c, 0, 0.135, 0.04, 0.022, '#ff8fa3', 0);
    shine(c, -0.16, -0.17, 0.09, 0.04, 0.6, -0.6);
    c.save(); c.globalAlpha *= 0.5; c.rotate(-0.25); rr(c, 0.12, -0.17, 0.05, 0.1, 0.02, '#ffffff', 0); c.restore();
    c.save(); c.globalAlpha *= 0.55; c.translate(0.02, 0.27); c.rotate(0.5); line(c, -0.06, 0, 0.06, 0, '#f4f4e6', 0.03); for (const s of [-1, 1]) { circ(c, s * 0.07, -0.018, 0.02, '#f4f4e6', 0); circ(c, s * 0.07, 0.018, 0.02, '#f4f4e6', 0); } c.restore();
  },

  // Kıskaçlı yengeç (kendi tünelini kazar)
  crab(c, o, e) {
    const w = Math.sin(o.anim * 10), col = ENEMY_COLORS.crab;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) limb(c, s * (0.12 + i * 0.05), 0.2, s * (0.2 + i * 0.08), 0.36 + (i % 2 ? w : -w) * 0.02, 0.035, '#b5352a', 0.022);
      const cx = s * 0.33, cy = -0.04 + s * w * 0.02, open = 0.04 + (o.digging ? Math.abs(w) * 0.07 : 0.02);
      limb(c, s * 0.2, 0.08, cx, cy + 0.07, 0.06, col);
      vol(c, pEll(cx, cy, 0.135, 0.13), col, { x: cx, y: cy, r: 0.13 });
      poly(c, [[cx - s * 0.04, cy - 0.01], [cx + s * 0.115, cy - 0.035 - open], [cx + s * 0.125, cy + 0.01]], '#5e150f', 0);
      limb(c, s * 0.08, 0.0, s * 0.1, -0.16, 0.038, col, 0.025);
      eye(c, s * 0.1, -0.21, 0.068 * e, s * 0.2, 0.2, 0.5);
    }
    vol(c, pEll(0, 0.13, 0.275, 0.2), col, { x: 0, y: 0.13, r: 0.22 });
    ell(c, 0, 0.22, 0.19, 0.075, tone(col, 0.32), 0);
    for (const [x, y, r] of [[-0.15, 0.06, 0.028], [0.15, 0.06, 0.028], [0, 0.0, 0.022], [-0.07, 0.03, 0.016], [0.07, 0.03, 0.016]]) circ(c, x, y, r, tone(col, 0.3), 0);
    for (const s of [-1, 1]) circ(c, s * 0.2, 0.2, 0.014, 'rgba(255,255,255,0.7)', 0);
    c.beginPath(); c.arc(0, 0.1, 0.07, 0.3, Math.PI - 0.3); c.lineWidth = 0.026; c.strokeStyle = INK; c.stroke();
  },

  // Maden hayaleti (toprağın içinden süzülür)
  phantom(c, o, e) {
    const wv = o.anim * 5, col = ENEMY_COLORS.phantom;
    c.save();
    c.globalAlpha *= o.buried ? 0.5 : 0.92;
    c.translate(0, Math.sin(o.anim * 3) * 0.03);
    vol(c, pBlob([[-0.29, 0.31 + Math.sin(wv) * 0.03], [-0.32, -0.05], [-0.16, -0.33], [0.16, -0.33], [0.32, -0.05], [0.29, 0.31 + Math.sin(wv + 2) * 0.03],
      [0.14, 0.2], [0.0, 0.33 + Math.sin(wv + 1) * 0.03], [-0.14, 0.2]]), col, { x: 0, y: -0.02, r: 0.3 });
    ell(c, -0.1, -0.07, 0.055 * e, 0.08 * e, '#17323a', 0);
    ell(c, 0.1, -0.07, 0.055 * e, 0.08 * e, '#17323a', 0);
    circ(c, -0.085, -0.095, 0.02, '#ffffff', 0);
    circ(c, 0.115, -0.095, 0.02, '#ffffff', 0);
    ell(c, 0, 0.1, 0.045, 0.058, '#17323a', 0);
    line(c, -0.17, -0.17, -0.05, -0.15, '#17323a', 0.024);
    line(c, 0.17, -0.17, 0.05, -0.15, '#17323a', 0.024);
    c.beginPath(); c.ellipse(0, -0.24, 0.2, 0.12, 0, Math.PI, TAU); c.closePath(); fs(c, '#8d98a6', LW * 0.8);
    line(c, -0.23, -0.24, 0.23, -0.24, '#6b7785', 0.04);
    circ(c, -0.2, 0.04, 0.035, 'rgba(120,200,255,0.5)', 0);
    line(c, 0.24, 0.0, 0.31, 0.09, INK, 0.022);
    c.globalAlpha *= 0.35;
    circ(c, 0.31, 0.15, 0.14, '#ffe36b', 0);
    c.restore();
    c.save();
    c.globalAlpha *= o.buried ? 0.6 : 1;
    rr(c, 0.262, 0.09, 0.095, 0.12, 0.02, '#ffe36b', LW * 0.8);
    line(c, 0.262, 0.09, 0.357, 0.09, '#6b4a2b', 0.03);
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
    const s = inflateScale(type === 'slimelet' ? 'slime' : type, r);
    c.translate(r > 0.7 ? Math.sin(o.anim * 60) * 0.015 : 0, -r * 0.06);
    c.scale(s * (1 + 0.04 * Math.sin(o.anim * 25)), s);
  }
  if (o.buried) c.globalAlpha *= 0.68;
  if (drawSprite(c, type === 'slimelet' ? 'slime' : type, o)) { c.restore(); return; } // resmi varsa resimden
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
