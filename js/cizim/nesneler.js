// Nesne çizimleri: kaya, taş, elmas, TNT, boru, lav, ödül yiyecekleri, güç ikonları, ateş, zıpkın.
// Yeni güç ikonu = BOOST_ICONS'a, yeni ödül = TREATS_DRAW'a bir çizici.

import { drawItem } from '../sprites.js';
import { INK, LW, TAU, fs, ell, circ, rr, poly, blob, line, limb, shine, star, text, tone, rgba } from './lib.js';

// ---------- kaya ----------
const ROCK_ITEM = { ice: 'rock_ice', lava: 'rock_lava', crystal: 'rock_crystal', gold: 'rock_gold', mushroom: 'rock_purple' };
const GEM_ITEM = { '#3fe0ff': 'gem_cyan', '#7dff6b': 'gem_green', '#ffd54a': 'gem_yellow', '#ff7ad9': 'gem_pink', '#ffe45c': 'gem_yellow', '#ff9a3c': 'gem_orange', '#9dfcff': 'gem_ice', '#ff5c7a': 'gem_red' };
const ROCK_TINT = { ice: '#bfe3f2', lava: '#5a4a52', crystal: '#7786bd', gold: '#cdb574', mushroom: '#a394c4' };

export function drawRock(c, worldId, o = {}) {
  const col = ROCK_TINT[worldId] || '#959ba5';
  if (o.breakT !== undefined) { // parçalanma
    const k = o.breakT;
    c.save(); c.globalAlpha *= 1 - k;
    const done = drawItem(c, 'rock_break', 0.9 + k * 0.5);
    c.restore();
    if (done) return;
    c.save();
    c.globalAlpha = 1 - k;
    for (const [dx, dy, r] of [[-1, -0.6, 0.17], [1, -0.7, 0.15], [-0.6, 0.5, 0.14], [0.8, 0.4, 0.16], [0, -1, 0.12]]) {
      blob(c, [[dx * k * 0.5 - r, dy * k * 0.4], [dx * k * 0.5, dy * k * 0.4 - r], [dx * k * 0.5 + r, dy * k * 0.4 + r * 0.3], [dx * k * 0.5, dy * k * 0.4 + r]], col);
    }
    c.restore();
    return;
  }
  c.save();
  if (o.wob) c.rotate(Math.sin(o.wob * 38) * 0.09);
  if (drawItem(c, ROCK_ITEM[worldId] || 'rock_grey', 1.0)) { c.restore(); return; }
  blob(c, [[-0.4, 0.32], [-0.44, -0.04], [-0.24, -0.38], [0.14, -0.42], [0.42, -0.16], [0.42, 0.22], [0.2, 0.42], [-0.2, 0.43]], col);
  c.save();
  blobClip(c);
  ell(c, 0.12, 0.3, 0.42, 0.2, tone(col, -0.25), 0);
  ell(c, -0.16, -0.24, 0.2, 0.1, tone(col, 0.35), 0, -0.5);
  c.restore();
  line(c, -0.08, -0.3, 0.0, -0.08, tone(col, -0.45), 0.022);
  line(c, 0.0, -0.08, -0.1, 0.06, tone(col, -0.45), 0.022);
  line(c, 0.0, -0.08, 0.16, 0.0, tone(col, -0.45), 0.022);
  line(c, 0.22, 0.2, 0.3, 0.06, tone(col, -0.45), 0.02);
  c.restore();
}

function blobClip(c) {
  const pts = [[-0.4, 0.32], [-0.44, -0.04], [-0.24, -0.38], [0.14, -0.42], [0.42, -0.16], [0.42, 0.22], [0.2, 0.42], [-0.2, 0.43]];
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(pts[n - 1], pts[0]);
  c.beginPath();
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  c.clip();
}

/** Kazılamayan taş blok (toprak dokusuna gömülür) */
export function drawStone(c, col = '#666b78') {
  if (drawItem(c, 'stone', 1.0)) return;
  rr(c, -0.46, -0.46, 0.92, 0.92, 0.12, col);
  rr(c, -0.38, -0.38, 0.76, 0.76, 0.08, tone(col, 0.12), 0);
  line(c, -0.38, -0.02, 0.38, -0.02, tone(col, -0.3), 0.025);
  line(c, -0.05, -0.38, -0.05, -0.02, tone(col, -0.3), 0.025);
  line(c, 0.14, -0.02, 0.14, 0.38, tone(col, -0.3), 0.025);
  shine(c, -0.22, -0.26, 0.1, 0.04, 0.3, -0.2);
  for (const [x, y] of [[-0.25, 0.2], [0.27, -0.2]]) circ(c, x, y, 0.025, tone(col, -0.35), 0);
}

// ---------- elmas ----------
export function drawGem(c, col, t = 0) {
  c.save();
  c.translate(0, Math.sin(t * 3) * 0.02);
  if (drawItem(c, GEM_ITEM[col] || 'gem_cyan', 0.56)) {
    c.globalAlpha = Math.sin(((t * 0.9) % 1) * Math.PI);
    star(c, 0.14, -0.15, 0.09, 0.025, 4, t, '#ffffff', 0);
    c.restore();
    return;
  }
  poly(c, [[-0.2, -0.06], [-0.1, -0.2], [0.1, -0.2], [0.2, -0.06], [0, 0.22]], col);
  poly(c, [[-0.2, -0.06], [-0.1, -0.2], [0.1, -0.2], [0.2, -0.06]], tone(col, 0.45), LW * 0.6);
  poly(c, [[-0.07, -0.06], [0.07, -0.06], [0, 0.22]], tone(col, 0.25), 0);
  line(c, -0.2, -0.06, 0.2, -0.06, INK, LW * 0.6);
  const k = (t * 0.9) % 1;
  c.globalAlpha = Math.sin(k * Math.PI);
  star(c, 0.13, -0.17, 0.09, 0.025, 4, t, '#ffffff', 0);
  c.restore();
}

// ---------- TNT ----------
export function drawTNT(c, fuse = 0, t = 0) {
  c.save();
  const lit = fuse > 0 && Math.sin(t * 30) > 0;
  if (drawItem(c, fuse > 0 ? 'tnt_lit' : 'tnt', 1.0)) { c.restore(); return; }
  rr(c, -0.4, -0.36, 0.8, 0.76, 0.07, lit ? '#ffd9a0' : '#d6402f');
  rr(c, -0.4, -0.12, 0.8, 0.26, 0.0, '#f4e3bd', LW * 0.7);
  line(c, -0.2, -0.36, -0.2, -0.12, tone('#d6402f', -0.3), 0.02);
  line(c, 0.2, -0.36, 0.2, -0.12, tone('#d6402f', -0.3), 0.02);
  line(c, -0.2, 0.14, -0.2, 0.4, tone('#d6402f', -0.3), 0.02);
  line(c, 0.2, 0.14, 0.2, 0.4, tone('#d6402f', -0.3), 0.02);
  text(c, 'TNT', 0, 0.02, 0.2, '#b3251b');
  line(c, 0.1, -0.36, 0.2, -0.46, '#5a4630', 0.03);
  if (fuse > 0) star(c, 0.22, -0.48, 0.1, 0.04, 5, t * 20, '#ffe36b', LW * 0.5, '#ff8a1f');
  c.restore();
}

// ---------- ışınlanma borusu ----------
export function drawPipe(c, t = 0) {
  if (drawItem(c, 'pipe', 0.96 + Math.sin(t * 4) * 0.02)) return;
  circ(c, 0, 0, 0.42, '#3fae5a');
  circ(c, 0, 0, 0.34, tone('#3fae5a', 0.3), 0);
  circ(c, 0, 0, 0.27, '#0c2a22', LW);
  c.save();
  c.rotate(t * 2.2);
  for (let i = 0; i < 3; i++) {
    c.rotate(TAU / 3);
    c.beginPath();
    c.arc(0, 0, 0.17, 0, 1.3);
    c.lineWidth = 0.05; c.strokeStyle = '#7dffd0'; c.stroke();
  }
  c.restore();
  shine(c, -0.22, -0.26, 0.1, 0.04, 0.5, -0.7);
}

// ---------- lav ----------
export function drawLava(c, t = 0, seed = 0) {
  if (drawItem(c, 'lava', 1.02 + Math.sin(t * 3 + seed) * 0.04)) return;
  circ(c, 0, 0, 0.46, '#c73a10', 0);
  circ(c, 0, 0, 0.4, '#ff7a1a', 0);
  for (let i = 0; i < 4; i++) {
    const a = seed + i * 1.7, k = (t * 0.6 + i * 0.27) % 1;
    c.globalAlpha = 1 - k;
    circ(c, Math.cos(a) * 0.22, Math.sin(a * 1.3) * 0.2 - k * 0.1, 0.04 + k * 0.07, '#ffd34d', 0);
  }
  c.globalAlpha = 1;
  ell(c, Math.sin(t * 1.3 + seed) * 0.08, 0.05, 0.2, 0.09, rgba('#ffe36b', 0.55), 0);
}

// ---------- ateş (sağa doğru uzanır) ----------
export function drawFlame(c, len, t) {
  if (len <= 0) return;
  const fh = 0.8 + Math.sin(t * 40) * 0.06;
  if (drawItem(c, 'flame3', len + 0.15, fh, -0.05, -fh / 2)) return;
  for (const [col, w, k] of [['#e8421a', 0.34, 1], ['#ff9a1f', 0.24, 0.9], ['#ffe36b', 0.13, 0.75]]) {
    const L = len * k, f = Math.sin(t * 40 + k * 7) * 0.03;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(L * 0.3, -w - f, L * 0.75, -w * 0.7 + f);
    c.quadraticCurveTo(L + 0.12, 0, L * 0.75, w * 0.7 - f);
    c.quadraticCurveTo(L * 0.3, w + f, 0, 0);
    c.fillStyle = col;
    c.fill();
  }
}

// ---------- zıpkın (sağa doğru): hortum + çapa uç ----------
export function drawHarpoon(c, len, t) {
  if (drawItem(c, 'hose', len, 0.42, 0, -0.21) && drawItem(c, 'tip', 0.4, 0.4, len - 0.14, -0.2)) return;
  c.beginPath();
  c.moveTo(0, 0);
  const n = Math.max(2, Math.ceil(len * 6));
  for (let i = 1; i <= n; i++) c.lineTo((len * i) / n, Math.sin(i * 1.6 + t * 30) * 0.025 * (i < n ? 1 : 0));
  c.lineWidth = 0.075; c.strokeStyle = INK; c.stroke();
  c.lineWidth = 0.04; c.strokeStyle = '#f2d16b'; c.stroke();
  c.save();
  c.translate(len, 0);
  poly(c, [[0.14, 0], [-0.02, -0.11], [0.0, -0.035], [-0.07, -0.035], [-0.07, 0.035], [0.0, 0.035], [-0.02, 0.11]], '#c9d3de');
  c.restore();
}

// ---------- ödül yiyecekleri ----------
const TREATS_DRAW = {
  fish(c) {
    poly(c, [[-0.2, 0], [-0.38, -0.16], [-0.38, 0.16]], '#5aa9e6');
    ell(c, 0.02, 0, 0.27, 0.17, '#6ec1f5');
    ell(c, 0.04, 0.06, 0.2, 0.08, '#d7f0ff', 0);
    circ(c, 0.16, -0.04, 0.035, '#ffffff', LW * 0.6); circ(c, 0.17, -0.04, 0.015, INK, 0);
    line(c, -0.02, -0.1, -0.02, 0.1, tone('#6ec1f5', -0.3), 0.02);
  },
  carrot(c) {
    poly(c, [[-0.05, -0.2], [0.05, -0.36], [0.0, -0.2]], '#4fb84a'); poly(c, [[0.0, -0.2], [0.14, -0.33], [0.06, -0.18]], '#4fb84a');
    blob(c, [[-0.16, -0.2], [0.16, -0.2], [0.06, 0.2], [0, 0.38], [-0.06, 0.2]], '#ff8a2b');
    line(c, -0.08, -0.05, 0.02, -0.05, tone('#ff8a2b', -0.3), 0.02); line(c, -0.02, 0.1, 0.06, 0.1, tone('#ff8a2b', -0.3), 0.02);
  },
  apple(c) {
    blob(c, [[-0.28, -0.1], [-0.12, -0.26], [0, -0.18], [0.12, -0.26], [0.28, -0.1], [0.22, 0.24], [0, 0.32], [-0.22, 0.24]], '#e83c3c');
    line(c, 0, -0.2, 0.04, -0.34, '#5a3a1c', 0.035); ell(c, 0.13, -0.3, 0.09, 0.045, '#4fb84a', LW * 0.7, -0.5);
    shine(c, -0.12, -0.06, 0.06, 0.1, 0.4, 0.3);
  },
  cheese(c) {
    poly(c, [[-0.32, 0.2], [0.3, 0.2], [0.3, -0.06], [-0.1, -0.24]], '#ffd34d');
    poly(c, [[-0.32, 0.2], [-0.1, -0.24], [0.3, -0.06]], tone('#ffd34d', 0.3), LW);
    for (const [x, y, r] of [[-0.05, 0.08, 0.05], [0.16, 0.1, 0.035], [0.08, -0.03, 0.028]]) circ(c, x, y, r, '#e0a91c', 0);
  },
  shroom(c) {
    rr(c, -0.09, 0.0, 0.18, 0.3, 0.07, '#f6ecd6');
    c.beginPath(); c.ellipse(0, 0.04, 0.33, 0.3, 0, Math.PI, TAU); c.closePath(); fs(c, '#e8438c');
    for (const [x, y, r] of [[-0.15, -0.1, 0.05], [0.1, -0.14, 0.06], [0.2, -0.02, 0.035], [-0.02, -0.2, 0.03]]) circ(c, x, y, r, '#ffffff', 0);
  },
  pepper(c) {
    blob(c, [[-0.2, -0.16], [0.02, -0.26], [0.24, -0.12], [0.2, 0.12], [0.02, 0.36], [-0.1, 0.16]], '#e02f2f');
    line(c, 0.0, -0.24, -0.06, -0.38, '#3f9a3a', 0.05); shine(c, -0.06, -0.06, 0.04, 0.1, 0.4, 0.4);
  },
  pearl(c) {
    c.beginPath(); c.ellipse(0, 0.06, 0.34, 0.26, 0, 0, Math.PI); c.closePath(); fs(c, '#f3c6d8');
    c.beginPath(); c.ellipse(0, 0.0, 0.34, 0.3, 0, Math.PI, TAU); c.closePath(); fs(c, '#ffe1ec');
    for (let i = -2; i <= 2; i++) line(c, i * 0.06, -0.02, i * 0.13, -0.24, tone('#f3c6d8', -0.2), 0.016);
    circ(c, 0, 0.06, 0.1, '#ffffff', LW * 0.7); shine(c, -0.03, 0.03, 0.03, 0.02, 0.9);
  },
  crown(c) {
    poly(c, [[-0.3, 0.2], [-0.34, -0.2], [-0.16, 0.0], [0, -0.3], [0.16, 0.0], [0.34, -0.2], [0.3, 0.2]], '#ffcf33');
    rr(c, -0.31, 0.14, 0.62, 0.1, 0.03, '#f0a91c');
    circ(c, 0, 0.19, 0.035, '#e83c3c', LW * 0.5); circ(c, -0.18, 0.19, 0.028, '#3fa8ff', LW * 0.5); circ(c, 0.18, 0.19, 0.028, '#4fd65a', LW * 0.5);
    for (const [x, y] of [[-0.34, -0.2], [0, -0.3], [0.34, -0.2]]) circ(c, x, y, 0.04, '#fff3a8', LW * 0.6);
  },
};

export function drawTreat(c, id, t = 0) {
  c.save();
  c.translate(0, Math.sin(t * 5) * 0.03);
  c.globalAlpha = 0.35;
  circ(c, 0, 0, 0.42 + Math.sin(t * 6) * 0.03, '#fff3a8', 0);
  c.globalAlpha = 1;
  if (!drawItem(c, id, 0.84)) (TREATS_DRAW[id] || TREATS_DRAW.apple)(c);
  c.restore();
}

// ---------- güç ikonları (±0.5 kutuya sığar) ----------
export const BOOST_COLORS = {
  magnet: '#e8433c', speed: '#3fa8ff', dig: '#c98d3a', range: '#f2c94c', pump: '#ff7a59', score2: '#ffcf33',
  slow: '#7ad7f0', helmet: '#a9b6c4', shield: '#7be0ff', twin: '#b06cf0', life: '#ff4f7b',
};

const BOOST_ICONS = {
  magnet(c) {
    c.beginPath(); c.arc(0, 0.02, 0.26, Math.PI, TAU); c.lineTo(0.26, 0.26); c.lineTo(0.1, 0.26); c.lineTo(0.1, 0.02);
    c.arc(0, 0.02, 0.1, 0, Math.PI, true); c.lineTo(-0.1, 0.26); c.lineTo(-0.26, 0.26); c.closePath(); fs(c, '#e8433c');
    rr(c, -0.26, 0.16, 0.16, 0.1, 0.01, '#f2f2f2', LW * 0.8); rr(c, 0.1, 0.16, 0.16, 0.1, 0.01, '#f2f2f2', LW * 0.8);
  },
  speed(c) {
    blob(c, [[-0.2, -0.26], [0.02, -0.26], [0.04, 0.02], [0.3, 0.1], [0.3, 0.26], [-0.2, 0.26]], '#7a4a22');
    rr(c, -0.22, 0.2, 0.54, 0.08, 0.03, '#3a2413', LW * 0.8);
    for (let i = 0; i < 3; i++) line(c, -0.42, -0.14 + i * 0.14, -0.27, -0.14 + i * 0.14, '#ffffff', 0.04);
  },
  dig(c) {
    c.save(); c.rotate(-0.7);
    limb(c, 0, -0.34, 0, 0.08, 0.06, '#a8743a');
    rr(c, -0.08, -0.4, 0.16, 0.07, 0.02, '#a8743a');
    blob(c, [[-0.16, 0.04], [0.16, 0.04], [0.15, 0.24], [0, 0.4], [-0.15, 0.24]], '#c9d3de');
    c.restore();
  },
  range(c) {
    line(c, -0.36, 0.1, 0.16, 0.1, INK, 0.1); line(c, -0.36, 0.1, 0.16, 0.1, '#f2d16b', 0.055);
    poly(c, [[0.4, 0.1], [0.14, -0.1], [0.18, 0.1], [0.14, 0.3]], '#c9d3de');
    line(c, -0.3, -0.16, -0.12, -0.16, '#ffffff', 0.04); line(c, -0.04, -0.16, 0.14, -0.16, '#ffffff', 0.04);
  },
  pump(c) {
    rr(c, -0.14, -0.08, 0.28, 0.36, 0.05, '#cf3a2e');
    line(c, 0, -0.08, 0, -0.26, '#6b7785', 0.05); rr(c, -0.16, -0.34, 0.32, 0.08, 0.03, '#4a5560');
    line(c, 0.14, 0.18, 0.32, 0.18, '#f2d16b', 0.05);
    star(c, 0.3, -0.14, 0.13, 0.05, 4, 0, '#ffe36b', LW * 0.6);
  },
  score2(c) {
    circ(c, 0, 0, 0.34, '#ffcf33'); circ(c, 0, 0, 0.26, '#ffe36b', LW * 0.6);
    text(c, '×2', 0, 0.02, 0.3, '#a85d00');
  },
  slow(c) {
    poly(c, [[-0.2, -0.32], [0.2, -0.32], [0.03, 0], [0.2, 0.32], [-0.2, 0.32], [-0.03, 0]], '#d9f4fb');
    poly(c, [[-0.13, 0.3], [0.13, 0.3], [0, 0.12]], '#3fa8ff', 0);
    poly(c, [[-0.09, -0.16], [0.09, -0.16], [0, -0.02]], '#3fa8ff', 0);
    rr(c, -0.25, -0.38, 0.5, 0.07, 0.02, '#8a5a3c'); rr(c, -0.25, 0.31, 0.5, 0.07, 0.02, '#8a5a3c');
  },
  helmet(c) {
    c.beginPath(); c.ellipse(0, 0.1, 0.32, 0.36, 0, Math.PI, TAU); c.closePath(); fs(c, '#a9b6c4');
    rr(c, -0.38, 0.08, 0.76, 0.1, 0.04, '#7d8b9a'); rr(c, -0.05, -0.3, 0.1, 0.38, 0.03, '#c9d3de', LW * 0.7);
    shine(c, -0.15, -0.1, 0.07, 0.04, 0.6, -0.5);
  },
  shield(c) {
    c.save(); c.globalAlpha = 0.85; circ(c, 0, 0, 0.36, '#7be0ff'); c.restore();
    circ(c, 0, 0, 0.36, null, LW);
    shine(c, -0.14, -0.16, 0.1, 0.05, 0.8, -0.6); circ(c, 0.14, 0.14, 0.04, '#ffffff', 0);
  },
  twin(c) {
    line(c, -0.12, 0, 0.12, 0, INK, 0.1); line(c, -0.12, 0, 0.12, 0, '#f2d16b', 0.055);
    poly(c, [[0.4, 0], [0.12, -0.2], [0.17, 0], [0.12, 0.2]], '#c9d3de');
    poly(c, [[-0.4, 0], [-0.12, -0.2], [-0.17, 0], [-0.12, 0.2]], '#c9d3de');
  },
  life(c) {
    c.beginPath(); c.moveTo(0, 0.32);
    c.bezierCurveTo(-0.5, 0.0, -0.3, -0.4, 0, -0.14); c.bezierCurveTo(0.3, -0.4, 0.5, 0.0, 0, 0.32); c.closePath(); fs(c, '#ff4f7b');
    shine(c, -0.14, -0.1, 0.07, 0.04, 0.6, -0.6);
  },
};

export function drawBoostIcon(c, id) {
  if (drawItem(c, id, 0.98)) return;
  (BOOST_ICONS[id] || BOOST_ICONS.life)(c);
}

/** Yerde bekleyen güç: parlayan hale + ikon */
export function drawPickup(c, id, t = 0, tier = 1) {
  c.save();
  c.translate(0, Math.sin(t * 4) * 0.04);
  c.save();
  c.rotate(t * 1.5);
  c.globalAlpha = 0.5;
  star(c, 0, 0, 0.5, 0.3, 8, 0, BOOST_COLORS[id] || '#ffe36b', 0);
  c.restore();
  circ(c, 0, 0, 0.37, '#fffbe6', LW);
  c.scale(0.72, 0.72);
  drawBoostIcon(c, id);
  c.restore();
  for (let i = 0; i < tier; i++) star(c, (i - (tier - 1) / 2) * 0.17, 0.42, 0.075, 0.035, 5, -Math.PI / 2, '#ffe36b', LW * 0.5);
}

/** Bölüm bayrağı (yeryüzünde, kaçıncı bölüm olduğunu gösterir) */
export function drawFlag(c, col, big) {
  line(c, 0, 0, 0, big ? -0.62 : -0.44, '#5a3a1c', 0.04);
  poly(c, big ? [[0, -0.62], [0.3, -0.52], [0, -0.4]] : [[0, -0.44], [0.2, -0.37], [0, -0.3]], col, LW * 0.7);
}
