// Gökyüzü ve yeryüzü süsleri: iki ayrı katman (bölüm başında bir kez üretilir, sonra resim olarak basılır).
// Toprak, üst örtü ve tünel içi: cizim/toprak.js.

import { INK, LW, TAU, fs, ell, circ, rr, poly, blob, line, limb, shine, star, tone, rgba, seeded, prep } from './lib.js';
import { atlasCell } from '../sprites.js';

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

/** Boş tuval; kare birimine geçmek için: c.setTransform(T, 0, 0, T, 0, groundPx) → (0,0) yer çizgisinin sol ucu, y yukarı negatif */
function canvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.ceil(w));
  cv.height = Math.max(2, Math.ceil(h));
  const c = cv.getContext('2d');
  prep(c);
  return [cv, c];
}

/** Gökyüzü (sabit arka plan). Tuval ekran genişliğinde, yer çizgisine kadar. groundPx: yer çizgisinin piksel yüksekliği; T: kare boyu. */
export function makeSky(level, widthPx, groundPx, T) {
  const W = level.spec.world, R = seeded(level.spec.w * 131 + 9);
  const [cv, c] = canvas(widthPx, groundPx);
  const sky = atlasCell('_sky', level.spec.w % 2, Math.floor(level.spec.w / 2));
  if (sky) {
    // panel: ekranı kaplayacak kadar büyütülür, ufku yer çizgisine oturur
    const k = Math.max(widthPx / sky.sw, groundPx / sky.sh), dw = sky.sw * k, dh = sky.sh * k;
    c.drawImage(sky.img, sky.sx, sky.sy, sky.sw, sky.sh, (widthPx - dw) / 2, groundPx - dh, dw, dh);
    cv.art = true;
    return cv;
  }
  const g = c.createLinearGradient(0, 0, 0, groundPx);
  g.addColorStop(0, W.sky[0]);
  g.addColorStop(1, W.sky[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, cv.width, cv.height);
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
  return cv;
}

const DECO_SINK = 0.03;  // süs tabanı üst bandın renk dönüşü çizgisine oturur (yer çizgisine göre, kare; artı = aşağı)
const DECO_FALL = 0.4;   // altı kazılan süsün kaybolma süresi (sn)

// Resimli süsler: satır -> boy (kare). 0 büyük simge, 1 küçüğü, 2 çalı, 3 kaya, 4 küçük ayrıntı, 5 tabela / direk
const DECO_H = [1.75, 1.25, 0.7, 0.75, 0.6, 0.95];
const DECO_MIX = [0, 2, 4, 1, 3, 0, 5, 2, 1, 4, 3, 0]; // soldan sağa dizilim sırası

/**
 * Yeryüzü süslerinin yerleşimi (ağaç, kaya, tabela…). Her süs: x (ekranın solundan, kare), paint(c) (taban 0,0),
 * span [a, b] (yere değen aralık, ekranın solundan, kare), gone (kaybolmaya başladığı an; yoksa null).
 * wt: ekran genişliği (kare).
 */
export function layoutDeco(level, wt) {
  const W = level.spec.world, w = level.spec.w, R = seeded(w * 131 + 9), list = [];
  const add = (x, half0, half1, paint) => list.push({ x, span: [x + half0, x + half1], paint, gone: null });
  if (atlasCell('_deco', w, 0)) {
    for (let i = 0, x = R() * 1.5; x < wt - 2.2; i++, x += 2.6 * (0.8 + R() * 0.5)) {
      const row = DECO_MIX[(i + level.spec.s) % DECO_MIX.length], cell = atlasCell('_deco', w, row);
      if (!cell) break;
      const [bx0, by0, bx1, by1] = cell.box, bw = bx1 - bx0, bh = by1 - by0;
      const h = DECO_H[row] * (0.9 + R() * 0.2), dw = (bw / bh) * h, flip = R() < 0.5 ? -1 : 1;
      const [f0, f1] = cell.base, s0 = (f0 - 0.5) * dw * flip, s1 = (f1 - 0.5) * dw * flip;
      add(x, Math.min(s0, s1), Math.max(s0, s1), (c) => {
        c.scale(flip, 1);
        c.drawImage(cell.img, cell.sx + bx0, cell.sy + by0, bw, bh, -dw / 2, -h, dw, h);
      });
    }
    return list;
  }
  const deco = DECO[W.deco], n = Math.max(4, Math.round(wt / 4));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.2 + R() * 0.6) / n) * wt, s = 0.8 + R() * 0.45, seed = Math.floor(R() * 1e6);
    add(x, -0.25 * s, 0.25 * s, (c) => { c.scale(s, s); deco(c, seeded(seed)); });
  }
  return list;
}

/** Süsleri çizer; c kare biriminde, (0,0) yer çizgisinin sol ucu. time: oyun saati. Kaybolan süs çöker ve solar. */
export function drawDeco(c, list, time) {
  for (const d of list) {
    const k = d.gone === null ? 0 : (time - d.gone) / DECO_FALL;
    if (k >= 1) continue;
    c.save();
    c.translate(d.x, DECO_SINK + k * k * 0.5);
    c.globalAlpha = 1 - k;
    d.paint(c);
    c.restore();
  }
}
