// Zemin ve gökyüzü dokuları (bölüm başında bir kez üretilir, sonra resim olarak basılır).
// Yeni dünya süsü = UNDER (toprak altı) ve DECO (yeryüzü) tablolarına birer çizici.

import { ROWS, LAYER_OF_ROW, STAGES_PER_WORLD } from '../config.js';
import { KIND } from '../world.js';
import { INK, LW, TAU, fs, ell, circ, rr, poly, blob, line, limb, shine, star, tone, rgba, seeded, prep } from './lib.js';
import { drawStone, drawFlag } from './nesneler.js';
import { atlasCell } from '../sprites.js';

/**
 * Bir doku hücresinden, k kare genişliğinde tekrar eden desen. Dikiş izi kalmasın diye hücre aynalanarak 2x2 dizilir
 * (kenarlar hep kendisiyle buluşur) ve hücre kenarındaki 3 piksellik taşma atılır. unit: tuval kare biriminde çiziliyorsa.
 */
function cellPattern(ctx, cell, T, k, unit) {
  const px = Math.max(8, Math.round(T * k)), cut = 3;
  const cv = document.createElement('canvas');
  cv.width = px * 2; cv.height = px * 2;
  const g = cv.getContext('2d');
  for (const [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    g.save();
    g.translate(fx > 0 ? 0 : px * 2, fy > 0 ? 0 : px * 2);
    g.scale(fx, fy);
    g.drawImage(cell.img, cell.sx + cut, cell.sy + cut, cell.sw - cut * 2, cell.sh - cut * 2, 0, 0, px, px);
    g.restore();
  }
  const p = ctx.createPattern(cv, 'repeat');
  if (unit && p.setTransform) p.setTransform(new DOMMatrix().scale(1 / T)); // kare biriminde çizilen tuval için
  return p;
}

const BOUNDS = [0.5, 2.5, 4.5, 6.5, ROWS - 0.5]; // katman sınırları (satır birimi)

// ---------- toprak altı süsleri ----------
const UNDER = {
  beach(c, R, base) { // deniz kabuğu / denizyıldızı fosili
    if (R() < 0.5) star(c, 0, 0, 0.11, 0.05, 5, R() * 3, tone(base, 0.35), 0.014, tone(base, -0.35));
    else { c.beginPath(); c.arc(0, 0.04, 0.1, Math.PI, TAU); c.closePath(); fs(c, tone(base, 0.4), 0.014, tone(base, -0.35)); for (let i = -1; i <= 1; i++) line(c, 0, 0.04, i * 0.06, -0.05, tone(base, -0.3), 0.01); }
  },
  forest(c, R, base) { // kök
    c.beginPath(); c.moveTo(-0.2, -0.2); c.bezierCurveTo(-0.05, -0.1, 0.05, 0.05, -0.02, 0.22); c.moveTo(-0.03, 0.0); c.quadraticCurveTo(0.1, 0.05, 0.2, 0.16);
    c.lineWidth = 0.035; c.strokeStyle = tone(base, -0.42); c.stroke();
  },
  clay(c, R, base) { // kemik
    c.save(); c.rotate(R() * 3); line(c, -0.12, 0, 0.12, 0, tone(base, 0.55), 0.045);
    for (const s of [-1, 1]) { circ(c, s * 0.13, -0.03, 0.035, tone(base, 0.55), 0); circ(c, s * 0.13, 0.03, 0.035, tone(base, 0.55), 0); }
    c.restore();
  },
  ice(c, R) { // çatlak + buz pırıltısı
    line(c, -0.18, -0.1, 0.0, 0.02, 'rgba(255,255,255,0.7)', 0.018); line(c, 0.0, 0.02, 0.16, -0.06, 'rgba(255,255,255,0.7)', 0.018); line(c, 0.0, 0.02, 0.04, 0.2, 'rgba(255,255,255,0.7)', 0.018);
    star(c, -0.1, 0.14, 0.06, 0.02, 4, 0, 'rgba(255,255,255,0.85)', 0);
  },
  mushroom(c, R) { // parlayan sporlar
    for (let i = 0; i < 4; i++) circ(c, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 0.02 + R() * 0.025, i % 2 ? 'rgba(134,255,190,0.75)' : 'rgba(255,170,240,0.75)', 0);
  },
  lava(c, R) { // kor damarı
    c.beginPath(); c.moveTo(-0.22, -0.1); c.quadraticCurveTo(-0.05, 0.12, 0.04, -0.02); c.quadraticCurveTo(0.12, -0.12, 0.22, 0.08);
    c.lineWidth = 0.05; c.strokeStyle = 'rgba(255,90,20,0.55)'; c.stroke(); c.lineWidth = 0.02; c.strokeStyle = 'rgba(255,210,90,0.8)'; c.stroke();
  },
  crystal(c, R) { // küçük kristal
    const col = ['#9dfcff', '#c9a6ff', '#ffa6e6'][Math.floor(R() * 3)];
    c.save(); c.rotate((R() - 0.5) * 1.2);
    poly(c, [[-0.05, 0.12], [-0.07, -0.06], [0, -0.18], [0.07, -0.06], [0.05, 0.12]], rgba(col, 0.85), 0.014, '#0e1730');
    line(c, 0, -0.18, 0, 0.12, 'rgba(255,255,255,0.6)', 0.012); c.restore();
  },
  gold(c, R) { // altın külçeleri
    for (let i = 0; i < 3; i++) { const x = (R() - 0.5) * 0.36, y = (R() - 0.5) * 0.3; ell(c, x, y, 0.045, 0.035, '#ffd84a', 0.012, R() * 3, '#8a5a12'); shine(c, x - 0.01, y - 0.012, 0.015, 0.008, 0.9); }
  },
};

/** Toprak dokusu. Tuval: cols*T × (ROWS-0.5)*T; sol üst köşe dünya (-0.5, 0) noktasıdır. */
export function makeDirt(level, T) {
  const { cols, world, spec } = level, W = spec.world;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(cols * T);
  cv.height = Math.ceil((ROWS - 0.5) * T);
  const c = cv.getContext('2d');
  prep(c);
  c.setTransform(T, 0, 0, T, 0.5 * T, 0);
  const R = seeded(level.n * 977 + 5);
  const x0 = -0.5, x1 = cols - 0.5;
  const art = Boolean(atlasCell('_terrain', 0, 0));
  for (let L = 0; L < 4; L++) {
    c.fillStyle = art ? cellPattern(c, atlasCell('_terrain', spec.w, L), T, 2, true) : W.strata[L];
    c.beginPath();
    if (L === 0) c.rect(x0, BOUNDS[0] - 0.1, cols, 2.4);
    else {
      c.moveTo(x0, BOUNDS[L]);
      for (let x = x0; x <= x1 + 0.3; x += 0.25) c.lineTo(x, BOUNDS[L] + Math.sin(x * 2.1 + L * 1.7) * 0.07 + Math.sin(x * 5.3 + L) * 0.03);
      c.lineTo(x1 + 0.3, BOUNDS[L + 1] + 0.3);
      c.lineTo(x0, BOUNDS[L + 1] + 0.3);
      c.closePath();
    }
    c.fill();
  }
  // benekler, çakıllar, dünyaya özgü süsler (resimli dokuda zaten var)
  const under = UNDER[W.id];
  for (let cy = 1; cy < ROWS && !art; cy++) for (let cx = 0; cx < cols; cx++) {
    const base = W.strata[LAYER_OF_ROW[cy]];
    for (let i = 0; i < 7; i++) {
      c.fillStyle = rgba(tone(base, R() < 0.5 ? -0.35 : 0.32), 0.38);
      c.beginPath();
      c.ellipse(cx - 0.5 + R(), cy - 0.5 + R(), 0.02 + R() * 0.05, 0.015 + R() * 0.03, R() * 3, 0, TAU);
      c.fill();
    }
    if (world.kind[world.idx(cx, cy)] === KIND.STONE) continue;
    if (R() < 0.55) {
      const x = cx - 0.35 + R() * 0.7, y = cy - 0.35 + R() * 0.7, r = 0.04 + R() * 0.05;
      ell(c, x, y, r * 1.25, r, tone(base, -0.26), 0.016, R() * 3, tone(base, -0.5));
      shine(c, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.22, 0.28);
    }
    if (under && R() < 0.17) { c.save(); c.translate(cx + (R() - 0.5) * 0.3, cy + (R() - 0.5) * 0.3); under(c, R, base); c.restore(); }
  }
  // derinlik gölgesi
  const g = c.createLinearGradient(0, 5.5, 0, ROWS - 0.5);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${art ? 0.1 : 0.22})`);
  c.fillStyle = g;
  c.fillRect(x0, 5.5, cols, ROWS - 6);
  // kazılamayan taşlar
  const stoneCol = tone(W.strata[3], -0.25);
  for (let cy = 1; cy < ROWS; cy++) for (let cx = 0; cx < cols; cx++) {
    if (world.kind[world.idx(cx, cy)] !== KIND.STONE) continue;
    c.save(); c.translate(cx, cy); drawStone(c, mixGrey(stoneCol)); c.restore();
  }
  // çim / kar / kül örtüsü
  const grass = atlasCell('_terrain', spec.w, 4);
  if (grass) {
    const [bx0, by0, bx1, by1] = grass.box, bw = bx1 - bx0, bh = by1 - by0;
    const w = 1.6, h = (bh / bw) * w, top = 0.56 - h * 0.62; // şeridin üst üçte ikisi yer çizgisinin üstünde
    // her ikinci şerit aynalanır: kenarlar hep kendisiyle buluşur, dikiş izi kalmaz (kenardaki 3 px taşma atılır)
    let flip = false;
    for (let x = x0 - (R() * w); x < x1; x += w, flip = !flip) {
      c.save();
      c.translate(x + (flip ? w : 0), 0);
      c.scale(flip ? -1 : 1, 1);
      c.drawImage(grass.img, grass.sx + bx0 + 3, grass.sy + by0, bw - 6, bh, -0.005, top, w + 0.01, h);
      c.restore();
    }
    return cv;
  }
  c.beginPath();
  c.moveTo(x0, 0.6);
  let i = 0;
  for (let x = x0; x <= x1 + 0.12; x += 0.11, i++) c.lineTo(x, i % 2 ? 0.46 : 0.33 + R() * 0.06);
  c.lineTo(x1, 0.6);
  c.closePath();
  fs(c, W.grass, 0.03, tone(W.grass, -0.5));
  c.fillStyle = tone(W.grass, -0.28);
  c.fillRect(x0, 0.53, cols, 0.07);
  return cv;
}

function mixGrey(hex) { // taş rengi: dünyanın tonuna yakın gri
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, m = (r + g + b) / 3;
  const h = (v) => Math.round(v * 0.45 + m * 0.3 + 45).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Tünel içi (mağara) deseni */
export function makeCavePattern(ctx, color, T, w = -1) {
  const art = w >= 0 && atlasCell('_terrain', w, 5);
  if (art) return cellPattern(ctx, art, T, 2, false);
  const s = Math.max(16, Math.round(T * 2));
  const cv = document.createElement('canvas');
  cv.width = s; cv.height = s;
  const c = cv.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0, 0, s, s);
  const R = seeded(31);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = rgba(tone(color, i % 2 ? 0.12 : -0.3), 0.5);
    c.beginPath();
    c.ellipse(R() * s, R() * s, s * (0.03 + R() * 0.06), s * (0.02 + R() * 0.04), R() * 3, 0, TAU);
    c.fill();
  }
  return ctx.createPattern(cv, 'repeat');
}

// ---------- yeryüzü süsleri (taban 0,0; yukarı doğru büyür) ----------
const DECO = {
  palm(c) {
    c.beginPath(); c.moveTo(-0.06, 0); c.quadraticCurveTo(0.1, -0.5, 0.0, -1.0); c.lineTo(0.1, -1.0); c.quadraticCurveTo(0.2, -0.5, 0.08, 0); c.closePath(); fs(c, '#a8743a');
    for (const [a, l] of [[-2.6, 0.55], [-2.0, 0.6], [-1.2, 0.6], [-0.5, 0.55], [0.1, 0.45], [3.3, 0.45]]) {
      c.save(); c.translate(0.05, -1.0); c.rotate(a);
      blob(c, [[0, -0.05], [l * 0.6, -0.16], [l, 0.06], [l * 0.5, 0.05]], '#3fae4a'); c.restore();
    }
    circ(c, 0.0, -0.96, 0.06, '#7a4a22', LW * 0.8); circ(c, 0.1, -0.94, 0.06, '#7a4a22', LW * 0.8);
  },
  pine(c) {
    rr(c, -0.05, -0.2, 0.1, 0.2, 0.01, '#7a4a22');
    for (let i = 0; i < 3; i++) poly(c, [[-0.34 + i * 0.07, -0.18 - i * 0.28], [0, -0.66 - i * 0.26], [0.34 - i * 0.07, -0.18 - i * 0.28]], i % 2 ? '#3f9a3a' : '#2f8232');
  },
  cactus(c) {
    limb(c, -0.2, -0.3, -0.2, -0.55, 0.1, '#4fae56'); limb(c, -0.2, -0.3, 0, -0.3, 0.1, '#4fae56');
    limb(c, 0.2, -0.45, 0.2, -0.7, 0.1, '#4fae56'); limb(c, 0.2, -0.45, 0, -0.45, 0.1, '#4fae56');
    rr(c, -0.09, -0.95, 0.18, 0.95, 0.09, '#4fae56');
    circ(c, 0, -0.97, 0.05, '#ff6fa3', LW * 0.7);
    for (let i = 0; i < 4; i++) line(c, 0, -0.8 + i * 0.2, 0, -0.72 + i * 0.2, '#2f7d38', 0.015);
  },
  snowpine(c) {
    rr(c, -0.05, -0.2, 0.1, 0.2, 0.01, '#5a3a22');
    for (let i = 0; i < 3; i++) {
      poly(c, [[-0.34 + i * 0.07, -0.18 - i * 0.28], [0, -0.66 - i * 0.26], [0.34 - i * 0.07, -0.18 - i * 0.28]], '#2c6e63');
      poly(c, [[-0.16 + i * 0.03, -0.44 - i * 0.27], [0, -0.66 - i * 0.26], [0.16 - i * 0.03, -0.44 - i * 0.27], [0.06, -0.4 - i * 0.27], [-0.05, -0.42 - i * 0.27]], '#f4fbff', LW * 0.6);
    }
  },
  mushroom(c, R) {
    const col = ['#e8438c', '#ff9a3c', '#7ad7f0'][Math.floor(R() * 3)];
    rr(c, -0.1, -0.5, 0.2, 0.5, 0.08, '#f6ecd6');
    c.beginPath(); c.ellipse(0, -0.46, 0.42, 0.4, 0, Math.PI, TAU); c.closePath(); fs(c, col);
    for (const [x, y, r] of [[-0.2, -0.62, 0.06], [0.12, -0.7, 0.07], [0.26, -0.55, 0.04], [-0.02, -0.78, 0.035]]) circ(c, x, y, r, '#fffbe6', 0);
  },
  volcano(c) {
    poly(c, [[-0.7, 0], [-0.18, -0.85], [0.18, -0.85], [0.7, 0]], '#4b3030');
    poly(c, [[-0.18, -0.85], [-0.08, -0.62], [0.02, -0.74], [0.1, -0.6], [0.18, -0.85]], '#ff7a1a', LW * 0.7);
    for (let i = 0; i < 3; i++) circ(c, -0.06 + i * 0.07, -0.98 - i * 0.12, 0.07 + i * 0.03, 'rgba(90,70,70,0.6)', 0);
  },
  crystal(c, R) {
    const col = ['#9dfcff', '#c9a6ff', '#ffa6e6'][Math.floor(R() * 3)];
    for (const [x, h, w, a] of [[-0.16, 0.5, 0.11, -0.25], [0.0, 0.85, 0.14, 0.0], [0.18, 0.45, 0.1, 0.3]]) {
      c.save(); c.translate(x, 0); c.rotate(a);
      poly(c, [[-w, 0], [-w, -h * 0.75], [0, -h], [w, -h * 0.75], [w, 0]], col);
      poly(c, [[-w, -h * 0.75], [0, -h], [0, 0], [-w, 0]], tone(col, 0.4), 0); c.restore();
    }
  },
  temple(c) {
    rr(c, -0.5, -0.12, 1.0, 0.12, 0.02, '#e9d9a6');
    for (let i = 0; i < 3; i++) rr(c, -0.4 + i * 0.32, -0.75, 0.16, 0.64, 0.03, i === 1 ? '#f6e9bd' : '#e9d9a6');
    poly(c, [[-0.55, -0.75], [0, -1.08], [0.55, -0.75]], '#ffd84a');
    circ(c, 0, -0.86, 0.06, '#ff5c7a', LW * 0.7);
  },
};

function cloudPath(c, s) {
  ell(c, 0, 0, 0.5 * s, 0.2 * s, '#ffffff', 0);
  ell(c, -0.2 * s, -0.12 * s, 0.24 * s, 0.2 * s, '#ffffff', 0);
  ell(c, 0.14 * s, -0.16 * s, 0.3 * s, 0.24 * s, '#ffffff', 0);
}

/** Canlı çizilen bulutlar (kare biriminde; y yukarı negatif) */
export function drawClouds(c, t, widthTiles, top, night) {
  c.save();
  c.globalAlpha = night ? 0.16 : 0.82;
  for (let i = 0; i < 4; i++) {
    const span = widthTiles + 4;
    const x = ((i * 7.3 + t * (0.25 + i * 0.07)) % span) - 2;
    c.save();
    c.translate(x, top + 0.25 + (i % 3) * 0.2);
    cloudPath(c, 1.1 + (i % 2) * 0.5);
    c.restore();
  }
  c.restore();
}

/**
 * Gökyüzü + yeryüzü süsleri (sabit kısım). Tuval ekran genişliğinde, yer çizgisine kadar.
 * groundPx: yer çizgisinin piksel yüksekliği; ox: alanın sol kenarı; T: kare boyu.
 */
export function makeSky(level, widthPx, groundPx, T, ox) {
  const W = level.spec.world, R = seeded(level.spec.w * 131 + 9);
  const cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.ceil(widthPx));
  cv.height = Math.max(2, Math.ceil(groundPx));
  const c = cv.getContext('2d');
  prep(c);
  const sky = atlasCell('_sky', level.spec.w % 2, Math.floor(level.spec.w / 2));
  if (sky) {
    // panel: ekranı kaplayacak kadar büyütülür, ufku yer çizgisine oturur
    const k = Math.max(widthPx / sky.sw, groundPx / sky.sh), dw = sky.sw * k, dh = sky.sh * k;
    c.drawImage(sky.img, sky.sx, sky.sy, sky.sw, sky.sh, (widthPx - dw) / 2, groundPx - dh, dw, dh);
    cv.art = true;
    c.setTransform(T, 0, 0, T, 0, groundPx);
    drawDecoArt(c, level, widthPx / T, R);
    flags(c, level, ox, T);
    return cv;
  }
  const g = c.createLinearGradient(0, 0, 0, groundPx);
  g.addColorStop(0, W.sky[0]);
  g.addColorStop(1, W.sky[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, cv.width, cv.height);
  // kare birimine geç: (0,0) = yer çizgisinin sol ucu, y yukarı negatif
  c.setTransform(T, 0, 0, T, 0, groundPx);
  const wt = widthPx / T, ht = groundPx / T;
  if (W.night) {
    for (let i = 0; i < 60; i++) circ(c, R() * wt, -R() * ht, 0.012 + R() * 0.02, `rgba(255,255,255,${0.4 + R() * 0.6})`, 0);
    circ(c, wt * 0.82, -ht * 0.62, 0.32, '#fff6cf', 0);
    circ(c, wt * 0.82 + 0.12, -ht * 0.62 - 0.06, 0.27, W.sky[0], 0);
  } else {
    c.globalAlpha = 0.35; circ(c, wt * 0.82, -ht * 0.6, 0.6, '#fff6cf', 0); c.globalAlpha = 1;
    circ(c, wt * 0.82, -ht * 0.6, 0.36, '#ffe36b', 0);
  }
  // uzak siluet: deniz / tepeler
  if (W.deco === 'palm') {
    c.fillStyle = '#2f8fd6'; c.fillRect(0, -0.42, wt, 0.42);
    for (let x = 0; x < wt; x += 0.5) line(c, x + R() * 0.2, -0.3 + R() * 0.2, x + 0.22 + R() * 0.2, -0.3 + R() * 0.2, 'rgba(255,255,255,0.55)', 0.02);
    blob(c, [[wt * 0.18, -0.4], [wt * 0.22, -0.62], [wt * 0.28, -0.4]], '#e3c77a', 0);
  } else {
    c.fillStyle = rgba(tone(W.sky[1], -0.3), 0.6);
    c.beginPath(); c.moveTo(0, 0);
    for (let x = 0; x <= wt + 0.5; x += 0.5) c.lineTo(x, -0.3 - Math.abs(Math.sin(x * 0.55 + W.sky[0].length)) * 0.5 - Math.sin(x * 1.7) * 0.08);
    c.lineTo(wt + 0.5, 0); c.closePath(); c.fill();
  }
  // süsler: alanın iki yanına dağılmış
  const deco = DECO[W.deco];
  const n = Math.max(4, Math.round(wt / 4));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.2 + R() * 0.6) / n) * wt;
    const s = 0.8 + R() * 0.45;
    c.save(); c.translate(x, 0); c.scale(s, s); c.globalAlpha = 0.95; deco(c, R); c.restore();
  }
  flags(c, level, ox, T);
  return cv;
}

/** Bölüm bayrakları (dünyadaki kaçıncı bölüm), yeryüzünün sağında */
function flags(c, level, ox, T) {
  const right = ox / T + level.cols - 0.45;
  for (let i = 0; i <= level.spec.s && i < STAGES_PER_WORLD; i++) {
    c.save(); c.translate(right - i * 0.42, 0); drawFlag(c, i === level.spec.s ? '#e8433c' : '#ffd34d', i === level.spec.s); c.restore();
  }
}

// Resimli süsler: satır -> boy (kare). 0 büyük simge, 1 küçüğü, 2 çalı, 3 kaya, 4 küçük ayrıntı, 5 tabela / direk
const DECO_H = [1.75, 1.25, 0.7, 0.75, 0.6, 0.95];
const DECO_MIX = [0, 2, 4, 1, 3, 0, 5, 2, 1, 4, 3, 0]; // soldan sağa dizilim sırası

function drawDecoArt(c, level, wt, R) {
  const w = level.spec.w, gap = 2.6, start = R() * 1.5;
  for (let i = 0, x = start; x < wt - 2.2; i++, x += gap * (0.8 + R() * 0.5)) {
    const row = DECO_MIX[(i + level.spec.s) % DECO_MIX.length], cell = atlasCell('_deco', w, row);
    if (!cell) return;
    const [bx0, by0, bx1, by1] = cell.box, bw = bx1 - bx0, bh = by1 - by0;
    const h = DECO_H[row] * (0.9 + R() * 0.2), dw = (bw / bh) * h;
    c.save();
    c.translate(x, 0.12); // taban çimin içinde kalsın
    if (R() < 0.5) c.scale(-1, 1);
    c.drawImage(cell.img, cell.sx + bx0, cell.sy + by0, bw, bh, -dw / 2, -h, dw, h);
    c.restore();
  }
}
