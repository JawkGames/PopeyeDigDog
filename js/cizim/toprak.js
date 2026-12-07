// Toprak, toprak üstü örtüsü (çim / kum / kar / kül) ve tünel içi — tamamı kodla, ekran çözünürlüğünde boyanır
// (resim karosu yok: dikiş izi, bulanıklık, kesim hatası olmaz). Bölüm başında bir kez üretilir.
// Yeni dünya = SOIL (toprak altı ayrıntıları) ve TOP (üst örtü) tablolarına birer kayıt.

import { ROWS, LAYER_OF_ROW } from '../config.js';
import { KIND } from '../world.js';
import { TAU, tone, rgba, seeded, prep } from './lib.js';
import { drawStone } from './nesneler.js';

const BOUNDS = [0.5, 2.5, 4.5, 6.5, ROWS - 0.5]; // katman sınırları (satır birimi)
const GROUND = 0.5;                               // toprağın üst çizgisi

/** L. katmanın dalgalı üst sınırı */
const edgeY = (L, x) => (L === 0 ? BOUNDS[0] : BOUNDS[L] + Math.sin(x * 1.3 + L * 1.7) * 0.09 + Math.sin(x * 3.1 + L * 0.9) * 0.04);

// ---------- küçük boyama yardımcıları ----------
function fillPath(c, color, alpha = 1) {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fill();
  c.globalAlpha = 1;
}

function strokePath(c, color, lw, alpha = 1) {
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.stroke();
  c.globalAlpha = 1;
}

/** Düzensiz yuvarlak şekil (çakıl, külçe, leke) yolu */
function lumpPath(c, x, y, rx, ry, R, n = 7, jitter = 0.22) {
  const pts = [];
  const rot = R() * TAU;
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU, k = 1 - jitter + R() * jitter * 2;
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  c.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  c.closePath();
}

/** Hacimli taş: gövde + alt gölge + üst ışık + ince kenar */
function pebble(c, x, y, r, col, R) {
  const ry = r * (0.62 + R() * 0.25);
  c.beginPath(); c.ellipse(x + r * 0.12, y + ry * 0.5, r * 1.05, ry * 0.75, 0, 0, TAU); fillPath(c, '#000000', 0.16); // yere düşen gölge
  lumpPath(c, x, y, r, ry, R);
  strokePath(c, tone(col, -0.6), r * 0.3, 0.55);
  fillPath(c, col);
  c.save();
  c.clip();
  c.beginPath(); c.ellipse(x + r * 0.2, y + ry * 0.75, r * 1.2, ry * 0.7, 0, 0, TAU); fillPath(c, tone(col, -0.28), 0.8);
  c.beginPath(); c.ellipse(x - r * 0.3, y - ry * 0.45, r * 0.55, ry * 0.32, -0.4, 0, TAU); fillPath(c, tone(col, 0.45), 0.75);
  c.restore();
}

/** Kabartmalı çatlak: koyu çizgi + hemen altında açık çizgi */
function crack(c, x, y, len, ang, bend, dark, light, lw) {
  const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
  const mx = x + dx / 2 - dy * bend, my = y + dy / 2 + dx * bend;
  c.beginPath(); c.moveTo(x, y + lw * 0.8); c.quadraticCurveTo(mx, my + lw * 0.8, x + dx, y + dy + lw * 0.8); strokePath(c, light, lw * 0.8, 0.22);
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x + dx, y + dy); strokePath(c, dark, lw, 0.3);
}

// ---------- toprak altı ayrıntıları (0,0 ortalı, yaklaşık ±0.25 kare) ----------
const SOIL = {
  beach: {
    pebble: '#c9a274', crack: 0.5,
    detail(c, R, base) {
      if (R() < 0.5) { // denizyıldızı
        const col = tone(base, 0.28), rot = R() * TAU;
        c.beginPath();
        for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, r = i % 2 ? 0.07 : 0.17; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
        c.closePath(); c.lineJoin = 'round';
        strokePath(c, tone(base, -0.42), 0.05, 0.9); fillPath(c, col); strokePath(c, col, 0.025);
        for (let i = 0; i < 5; i++) { const a = rot + (i * TAU) / 5; c.beginPath(); c.arc(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.012, 0, TAU); fillPath(c, tone(base, -0.3), 0.7); }
        c.beginPath(); c.arc(0, 0, 0.018, 0, TAU); fillPath(c, tone(base, 0.5), 0.9);
      } else { // deniz kabuğu
        const col = tone(base, 0.38);
        c.rotate((R() - 0.5) * 1.2);
        c.beginPath(); c.moveTo(-0.15, 0.06); c.quadraticCurveTo(-0.17, -0.14, 0, -0.15); c.quadraticCurveTo(0.17, -0.14, 0.15, 0.06); c.quadraticCurveTo(0, 0.13, -0.15, 0.06); c.closePath();
        strokePath(c, tone(base, -0.42), 0.04, 0.9); fillPath(c, col);
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 0.08); c.quadraticCurveTo(i * 0.05, -0.02, i * 0.062, -0.12 + Math.abs(i) * 0.02); strokePath(c, tone(base, -0.2), 0.014, 0.8); }
        c.beginPath(); c.ellipse(-0.05, -0.07, 0.04, 0.02, -0.5, 0, TAU); fillPath(c, '#ffffff', 0.5);
      }
    },
  },
  forest: {
    pebble: '#8d7a66', crack: 0.6,
    detail(c, R, base) { // dallanan kök
      const dark = tone(base, -0.45), mid = tone(base, -0.2);
      const root = (x, y, a, len, w, depth) => {
        const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, bend = (R() - 0.5) * 0.5;
        const qx = (x + ex) / 2 - Math.sin(a) * len * bend, qy = (y + ey) / 2 + Math.cos(a) * len * bend;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(qx, qy, ex, ey); c.lineCap = 'round';
        strokePath(c, dark, w + 0.022); strokePath(c, mid, w);
        if (depth > 0) { root(ex, ey, a - 0.5 - R() * 0.3, len * 0.62, w * 0.62, depth - 1); if (R() < 0.75) root(qx, qy, a + 0.6 + R() * 0.3, len * 0.55, w * 0.55, depth - 1); }
      };
      root(-0.12, -0.3, 1.2 + R() * 0.5, 0.3, 0.045, 2);
    },
  },
  clay: {
    pebble: '#b0623f', crack: 1.2,
    detail(c, R, base) { // kemik
      const col = tone(base, 0.62), dk = tone(base, -0.45);
      c.rotate(R() * TAU);
      const shape = () => {
        c.beginPath(); c.moveTo(-0.13, -0.03); c.lineTo(0.13, -0.03); c.lineTo(0.13, 0.03); c.lineTo(-0.13, 0.03); c.closePath();
        for (const s of [-1, 1]) { c.moveTo(s * 0.14 + 0.045, -0.04); c.arc(s * 0.14, -0.04, 0.045, 0, TAU); c.moveTo(s * 0.14 + 0.045, 0.04); c.arc(s * 0.14, 0.04, 0.045, 0, TAU); }
      };
      shape(); c.lineJoin = 'round'; strokePath(c, dk, 0.045, 0.85);
      shape(); fillPath(c, col);
      c.beginPath(); c.ellipse(-0.02, -0.012, 0.09, 0.012, 0, 0, TAU); fillPath(c, '#ffffff', 0.55);
    },
  },
  ice: {
    pebble: '#dff3fb', crack: 0, facets: true,
    detail(c, R) { // buz kristali pırıltısı
      const s = 0.07 + R() * 0.06;
      c.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? s * 0.28 : s; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); fillPath(c, '#ffffff', 0.85);
      c.beginPath(); c.arc(0, 0, s * 1.6, 0, TAU); fillPath(c, '#ffffff', 0.12);
    },
  },
  mushroom: {
    pebble: '#6f5a8f', crack: 0.5,
    detail(c, R, base) { // parlayan minik mantar + sporlar
      const cap = ['#ff8ad8', '#8affc8', '#ffd76a'][Math.floor(R() * 3)];
      c.beginPath(); c.arc(0, -0.02, 0.2, 0, TAU); fillPath(c, cap, 0.12);
      c.beginPath(); c.moveTo(-0.025, 0.1); c.quadraticCurveTo(-0.035, 0, -0.02, -0.03); c.lineTo(0.02, -0.03); c.quadraticCurveTo(0.035, 0, 0.025, 0.1); c.closePath();
      strokePath(c, tone(base, -0.5), 0.03, 0.9); fillPath(c, '#f3e9dc');
      c.beginPath(); c.moveTo(-0.11, -0.02); c.quadraticCurveTo(-0.1, -0.16, 0, -0.16); c.quadraticCurveTo(0.1, -0.16, 0.11, -0.02); c.closePath();
      strokePath(c, tone(base, -0.5), 0.03, 0.9); fillPath(c, cap);
      c.beginPath(); c.ellipse(-0.035, -0.11, 0.035, 0.018, -0.4, 0, TAU); fillPath(c, '#ffffff', 0.7);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((R() - 0.5) * 0.5, (R() - 0.5) * 0.45, 0.012 + R() * 0.012, 0, TAU); fillPath(c, cap, 0.85); }
    },
  },
  lava: {
    pebble: '#4a3a3c', crack: 0.7, glow: '#ff7a1a',
    detail(c, R) { // kor çatlağı
      const pts = [[-0.24, (R() - 0.5) * 0.2]];
      for (let i = 1; i <= 4; i++) pts.push([-0.24 + i * 0.12, (R() - 0.5) * 0.22]);
      const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.lineJoin = 'round'; c.lineCap = 'round'; };
      path(); strokePath(c, '#ff5a14', 0.11, 0.18);
      path(); strokePath(c, '#ff7a1a', 0.05, 0.75);
      path(); strokePath(c, '#ffe08a', 0.018, 0.95);
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc((R() - 0.5) * 0.5, (R() - 0.5) * 0.4, 0.012, 0, TAU); fillPath(c, '#ffb347', 0.9); }
    },
  },
  crystal: {
    pebble: '#3c4f6e', crack: 0.6,
    detail(c, R) { // kristal kümesi
      const col = ['#8ef3ff', '#c5a4ff', '#ff9fe6'][Math.floor(R() * 3)];
      c.beginPath(); c.arc(0, 0, 0.26, 0, TAU); fillPath(c, col, 0.1);
      for (const [x, h, w, a] of [[-0.09, 0.2, 0.05, -0.35], [0.09, 0.18, 0.045, 0.4], [0, 0.3, 0.065, 0]]) {
        c.save(); c.translate(x, 0.12); c.rotate(a);
        c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * 0.7); c.lineTo(0, -h); c.lineTo(w, -h * 0.7); c.lineTo(w, 0); c.closePath();
        c.lineJoin = 'round'; strokePath(c, '#0e1730', 0.035, 0.9); fillPath(c, col);
        c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * 0.7); c.lineTo(0, -h); c.lineTo(0, 0); c.closePath(); fillPath(c, '#ffffff', 0.4);
        c.beginPath(); c.moveTo(w * 0.35, -h * 0.1); c.lineTo(w * 0.35, -h * 0.62); strokePath(c, tone(col, -0.3), 0.012, 0.7);
        c.restore();
      }
    },
  },
  gold: {
    pebble: '#a8842f', crack: 0.6,
    detail(c, R) { // altın külçeleri
      for (let i = 0; i < 3; i++) {
        const x = (R() - 0.5) * 0.36, y = (R() - 0.5) * 0.28, r = 0.05 + R() * 0.045;
        lumpPath(c, x, y, r, r * 0.78, R, 6, 0.18);
        strokePath(c, '#7a5410', 0.035, 0.9); fillPath(c, '#ffd23a');
        c.beginPath(); c.ellipse(x + r * 0.2, y + r * 0.35, r * 0.7, r * 0.3, 0, 0, TAU); fillPath(c, '#d9951a', 0.8);
        c.beginPath(); c.ellipse(x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.2, -0.4, 0, TAU); fillPath(c, '#fff6c2', 0.95);
      }
    },
  },
};

// ---------- toprak ----------
function paintSoil(c, level, R) {
  const { cols, world, spec } = level, W = spec.world, S = SOIL[W.id] || SOIL.beach;
  const x0 = -0.5, x1 = cols - 0.5;
  const layerPath = (L) => {
    c.beginPath();
    c.moveTo(x0, edgeY(L, x0));
    for (let x = x0; x <= x1 + 0.2; x += 0.2) c.lineTo(x, edgeY(L, x));
    if (L < 3) for (let x = x1 + 0.2; x >= x0 - 0.01; x -= 0.2) c.lineTo(x, edgeY(L + 1, x) + 0.02);
    else { c.lineTo(x1 + 0.2, BOUNDS[4] + 0.1); c.lineTo(x0, BOUNDS[4] + 0.1); }
    c.closePath();
  };

  for (let L = 0; L < 4; L++) {
    const col = W.strata[L], top = BOUNDS[L] - 0.15, bot = BOUNDS[L + 1] + 0.15, rows = bot - top;
    c.save();
    layerPath(L);
    c.clip();
    // gövde: üstte açık, altta koyu
    const g = c.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, tone(col, 0.1));
    g.addColorStop(0.55, col);
    g.addColorStop(1, tone(col, -0.12));
    c.fillStyle = g;
    c.fillRect(x0, top, cols, rows);
    // iri yumuşak lekeler (boya dokusu)
    for (let i = 0; i < cols * rows * 0.9; i++) {
      lumpPath(c, x0 + R() * cols, top + R() * rows, 0.35 + R() * 0.75, 0.14 + R() * 0.26, R, 8, 0.3);
      fillPath(c, tone(col, R() < 0.5 ? -0.3 : 0.32), 0.09 + R() * 0.07);
    }
    // tortu çizgileri: katman boyunca uzanan ince dalgalı izler
    for (let i = 0; i < rows * 1.6; i++) {
      const y = top + 0.25 + R() * (rows - 0.5), ph = R() * 9, amp = 0.03 + R() * 0.04, from = x0 + R() * cols * 0.5, to = from + 2 + R() * cols * 0.6;
      c.beginPath();
      for (let x = from; x <= to; x += 0.2) c[x === from ? 'moveTo' : 'lineTo'](x, y + Math.sin(x * 1.1 + ph) * amp + Math.sin(x * 2.9 + ph) * amp * 0.4);
      c.lineCap = 'round';
      strokePath(c, tone(col, R() < 0.6 ? -0.4 : 0.4), 0.02 + R() * 0.02, 0.16);
    }
    // buz: kırık cam gibi yüzeyler
    if (S.facets) {
      for (let i = 0; i < cols * rows * 0.55; i++) {
        const x = x0 + R() * cols, y = top + R() * rows, r = 0.3 + R() * 0.5, n = 3 + Math.floor(R() * 3), rot = R() * TAU;
        c.beginPath();
        for (let k = 0; k < n; k++) { const a = rot + (k / n) * TAU + (R() - 0.5) * 0.5, rr = r * (0.6 + R() * 0.5); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); }
        c.closePath(); c.lineJoin = 'round';
        fillPath(c, R() < 0.5 ? '#ffffff' : tone(col, -0.3), 0.1 + R() * 0.07);
        strokePath(c, '#ffffff', 0.016, 0.28);
      }
    }
    // kabartmalı çatlaklar / toprak kıvrımları
    const dark = tone(col, -0.5), light = tone(col, 0.45);
    for (let i = 0; i < cols * rows * 1.5 * S.crack; i++) {
      crack(c, x0 + R() * cols, top + R() * rows, 0.18 + R() * 0.4, (R() - 0.5) * 0.9 + (R() < 0.2 ? 1.2 : 0), (R() - 0.5) * 0.5, dark, light, 0.028 + R() * 0.014);
    }
    // ince benekler
    for (let i = 0; i < cols * rows * 9; i++) {
      c.beginPath();
      c.ellipse(x0 + R() * cols, top + R() * rows, 0.012 + R() * 0.022, 0.01 + R() * 0.015, R() * 3, 0, TAU);
      fillPath(c, tone(col, R() < 0.55 ? -0.4 : 0.45), 0.35);
    }
    c.restore();
  }

  // katman sınırları: altta gölge, üstte ışık çizgisi
  for (let L = 1; L < 4; L++) {
    const col = W.strata[L];
    const run = (dy) => { c.beginPath(); for (let x = x0; x <= x1 + 0.2; x += 0.2) c[x === x0 ? 'moveTo' : 'lineTo'](x, edgeY(L, x) + dy); };
    run(0.05); strokePath(c, tone(col, -0.5), 0.09, 0.2);
    run(0.012); strokePath(c, tone(col, -0.55), 0.03, 0.4);
    run(-0.03); strokePath(c, tone(W.strata[L - 1], 0.5), 0.028, 0.35);
  }

  // çakıllar ve dünyaya özgü ayrıntılar (kare kare; taş blokların olduğu kareler atlanır)
  for (let cy = 1; cy < ROWS; cy++) for (let cx = 0; cx < cols; cx++) {
    if (world.kind[world.idx(cx, cy)] === KIND.STONE) continue;
    const base = W.strata[LAYER_OF_ROW[cy]], peb = S.pebble;
    const n = R() < 0.6 ? 1 + Math.floor(R() * 2.4) : 0;
    for (let i = 0; i < n; i++) {
      pebble(c, cx - 0.38 + R() * 0.76, cy - 0.38 + R() * 0.76, 0.035 + R() * 0.06, tone(peb, (R() - 0.5) * 0.3 - LAYER_OF_ROW[cy] * 0.07), R);
    }
    if (R() < 0.26) {
      c.save();
      c.translate(cx + (R() - 0.5) * 0.4, cy + (R() - 0.5) * 0.4);
      const k = 1.1 + R() * 0.6;
      c.scale(k, k);
      S.detail(c, R, base);
      c.restore();
      c.globalAlpha = 1;
    }
  }

  // derinlik: aşağı indikçe hafif kararır
  const d = c.createLinearGradient(0, 5, 0, ROWS - 0.5);
  d.addColorStop(0, 'rgba(0,0,0,0)');
  d.addColorStop(1, 'rgba(0,0,0,0.2)');
  c.fillStyle = d;
  c.fillRect(x0, 5, cols, ROWS - 5.5);
}

// ---------- üst örtü ----------
/** Tek ot yaprağı: tabanı (x, base), boyu h, ucu lean kadar yana yatık */
function blade(c, x, base, h, lean, w, col, edge) {
  c.beginPath();
  c.moveTo(x - w, base);
  c.quadraticCurveTo(x - w * 0.5 + lean * 0.35, base - h * 0.6, x + lean, base - h);
  c.quadraticCurveTo(x + w * 0.8 + lean * 0.5, base - h * 0.5, x + w, base);
  c.closePath();
  c.lineJoin = 'round';
  if (edge) strokePath(c, edge, 0.022, 0.9);
  fillPath(c, col);
  // gölgeli yarı (sağ taraf koyu)
  c.beginPath();
  c.moveTo(x + lean, base - h);
  c.quadraticCurveTo(x + w * 0.8 + lean * 0.5, base - h * 0.5, x + w, base);
  c.lineTo(x, base);
  c.quadraticCurveTo(x + lean * 0.45, base - h * 0.5, x + lean, base - h);
  fillPath(c, tone(col, -0.38), 0.75);
  c.beginPath(); c.moveTo(x - w * 0.2, base - h * 0.15); c.quadraticCurveTo(x + lean * 0.4, base - h * 0.6, x + lean * 0.95, base - h * 0.93);
  strokePath(c, tone(col, 0.4), w * 0.45, 0.55);
}

/** Bir öbek ot (ortası uzun, kenarları kısa ve dışa yatık) */
function tuft(c, x, base, size, n, col, edge, R) {
  if (!free(x, size * 0.6)) return;
  c.beginPath(); c.ellipse(x, base + 0.012, size * 0.62, size * 0.11, 0, 0, TAU); fillPath(c, '#000000', 0.22); // yere düşen gölge
  // dıştan içe: kenar yapraklar arkada ve koyu, orta yapraklar önde ve parlak
  const order = [];
  for (let i = 0; i < n; i++) order.push(i);
  order.sort((p, q) => Math.abs(q - (n - 1) / 2) - Math.abs(p - (n - 1) / 2));
  for (const i of order) {
    const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, a = Math.abs(t);
    blade(c, x + t * size * 0.5, base, size * (1.25 - a * 0.6) * (0.8 + R() * 0.4), t * size * 0.55 + (R() - 0.5) * size * 0.2, size * 0.15, tone(col, 0.18 - a * 0.42 + (R() - 0.5) * 0.12), edge);
  }
}

// Süslerin oturduğu aralıklar (dünya sütunu); buralarda ot öbeği ve küçük süs çıkmaz. makeDirt her çizimde belirler.
let keepOut = [];
const free = (x, m = 0.1) => !keepOut.some(([a, b]) => x > a - m && x < b + m);

/** Toprağın üstüne oturan, alt kenarı damlalı örtü bandı (çim tabanı / kum / kar / kül) */
function lip(c, x0, x1, top, depth, drop, col, R, bumps = 0) {
  const pts = [];
  for (let x = x0 - 0.1; x < x1 + 0.3;) { const w = 0.14 + R() * 0.2; pts.push([x, w, depth + R() * drop]); x += w; }
  const path = () => {
    c.beginPath();
    c.moveTo(x0 - 0.1, top + 0.05);
    if (bumps) for (let x = x0 - 0.1; x < x1 + 0.3; x += 0.3) c.quadraticCurveTo(x + 0.15, top - bumps * (0.5 + 0.5 * Math.sin(x * 2.7) * Math.sin(x * 1.3 + 2)), x + 0.3, top + 0.02);
    else c.lineTo(x1 + 0.3, top + 0.05);
    for (let i = pts.length - 1; i >= 0; i--) { const [x, w, d] = pts[i]; c.lineTo(x + w, GROUND + depth * 0.45); c.quadraticCurveTo(x + w / 2, GROUND + d * 1.5, x, GROUND + depth * 0.45); }
    c.closePath();
  };
  // toprağa düşen gölge
  c.save(); c.translate(0, 0.06); path(); fillPath(c, '#000000', 0.2); c.restore();
  path();
  c.lineJoin = 'round';
  strokePath(c, tone(col, -0.55), 0.045, 0.95);
  fillPath(c, col);
  c.save();
  path();
  c.clip();
  c.fillStyle = tone(col, -0.22);
  c.fillRect(x0 - 0.2, GROUND + depth * 0.3, x1 - x0 + 0.6, 1);
  c.fillStyle = tone(col, 0.3);
  c.globalAlpha = 0.55;
  c.fillRect(x0 - 0.2, top - 0.3, x1 - x0 + 0.6, 0.3 + 0.07);
  c.globalAlpha = 1;
  c.restore();
}

const TOP = {
  // Kumsal: açık kum bandı + seyrek kumul otu öbekleri + minik kabuklar
  beach(c, W, x0, x1, R) {
    const sand = tone(W.strata[0], 0.32);
    lip(c, x0, x1, 0.4, 0.1, 0.07, sand, R, 0.05);
    for (let x = x0; x < x1; x += 0.035) { c.beginPath(); c.arc(x + R() * 0.03, 0.43 + R() * 0.12, 0.008 + R() * 0.008, 0, TAU); fillPath(c, tone(sand, R() < 0.5 ? -0.3 : 0.5), 0.5); }
    for (let x = x0 + R() * 0.5; x < x1; x += 0.55 + R() * 0.7) tuft(c, x, 0.45, 0.2 + R() * 0.12, 5 + Math.floor(R() * 3), W.grass, tone(W.grass, -0.55), R);
    for (let x = x0 + R(); x < x1; x += 1.6 + R() * 1.8) { c.beginPath(); c.ellipse(x, 0.44, 0.05, 0.035, 0, Math.PI, TAU); c.closePath(); strokePath(c, '#8a5a3a', 0.02, 0.9); fillPath(c, '#ffe9d6'); }
  },
  // Sık yeşil çim + minik çiçekler
  lush(c, W, x0, x1, R, o = {}) {
    const col = W.grass, edge = tone(col, -0.6);
    for (let x = x0 - 0.05; x < x1 + 0.1; x += 0.055 + R() * 0.03) blade(c, x, 0.5, 0.16 + R() * 0.12, (R() - 0.5) * 0.12, 0.03, tone(col, -0.3), edge);
    lip(c, x0, x1, 0.42, 0.11, 0.09, tone(col, -0.08), R);
    for (let x = x0 - 0.05; x < x1 + 0.1; x += 0.045 + R() * 0.03) blade(c, x, 0.5, 0.08 + R() * 0.11, (R() - 0.5) * 0.1, 0.026, tone(col, 0.05 + R() * 0.2), null);
    for (let x = x0 + R() * 0.6; x < x1; x += 0.7 + R() * 1.1) tuft(c, x, 0.48, 0.15 + R() * 0.08, 5, tone(col, 0.12), edge, R);
    if (o.extra) for (let x = x0 + R(); x < x1; x += 0.6 + R() * 1.0) { if (!free(x)) continue; c.save(); c.translate(x, 0.44); o.extra(c, R); c.restore(); c.globalAlpha = 1; }
  },
  // Kuru sarı ot: seyrek, sivri, uzun öbekler
  dry(c, W, x0, x1, R) {
    const col = W.grass, edge = tone(col, -0.6);
    lip(c, x0, x1, 0.44, 0.08, 0.06, tone(W.strata[0], 0.12), R, 0.03);
    for (let x = x0 - 0.05; x < x1 + 0.1; x += 0.07 + R() * 0.05) blade(c, x, 0.5, 0.1 + R() * 0.12, (R() - 0.5) * 0.14, 0.02, tone(col, -0.12 + R() * 0.3), edge);
    for (let x = x0 + R() * 0.4; x < x1; x += 0.4 + R() * 0.6) tuft(c, x, 0.48, 0.2 + R() * 0.12, 6, col, edge, R);
  },
  // Kar: yumuşak tümsekli beyaz örtü, sarkan damlalar, buz sarkıtları, pırıltılar
  snow(c, W, x0, x1, R) {
    lip(c, x0, x1, 0.34, 0.14, 0.14, '#f6fbff', R, 0.09);
    for (let x = x0 + R() * 0.5; x < x1; x += 0.5 + R() * 0.9) { // sarkıt
      const h = 0.12 + R() * 0.16;
      c.beginPath(); c.moveTo(x - 0.03, 0.6); c.lineTo(x + 0.004, 0.6 + h); c.lineTo(x + 0.03, 0.6); c.closePath();
      c.lineJoin = 'round'; strokePath(c, '#4f88c0', 0.02, 0.9); fillPath(c, '#d6efff');
    }
    for (let x = x0; x < x1; x += 0.3 + R() * 0.4) {
      c.beginPath(); c.ellipse(x, 0.4 + R() * 0.08, 0.1 + R() * 0.08, 0.025, 0, 0, TAU); fillPath(c, '#b9dcf5', 0.45);
      const sx = x + R() * 0.3, sy = 0.36 + R() * 0.1, s = 0.025 + R() * 0.02;
      c.beginPath(); c.moveTo(sx - s, sy); c.lineTo(sx + s, sy); c.moveTo(sx, sy - s); c.lineTo(sx, sy + s); strokePath(c, '#ffffff', 0.014, 0.95);
    }
  },
  // Kül kabuğu: koyu pütürlü örtü, kor çatlakları, kömürleşmiş filizler
  ash(c, W, x0, x1, R) {
    lip(c, x0, x1, 0.42, 0.1, 0.08, '#5a4a4c', R, 0.06);
    for (let x = x0 + R() * 0.4; x < x1; x += 0.45 + R() * 0.7) {
      const pts = [[x, 0.46 + R() * 0.06]];
      for (let i = 1; i <= 3; i++) pts.push([x + i * 0.07, 0.45 + R() * 0.1]);
      const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) c.lineTo(q[0], q[1]); c.lineJoin = 'round'; c.lineCap = 'round'; };
      path(); strokePath(c, '#ff5a14', 0.07, 0.25);
      path(); strokePath(c, '#ff8a2a', 0.03, 0.9);
      path(); strokePath(c, '#ffe08a', 0.012, 1);
    }
    for (let x = x0 + R(); x < x1; x += 0.9 + R() * 1.4) tuft(c, x, 0.45, 0.14 + R() * 0.08, 3, '#2e2426', '#140d0e', R);
    for (let x = x0; x < x1; x += 0.25 + R() * 0.3) { c.beginPath(); c.arc(x, 0.3 + R() * 0.12, 0.01 + R() * 0.008, 0, TAU); fillPath(c, '#ffb347', 0.8); }
  },
};

/** Dünyanın üst örtüsü: [boyacı, lush için ek süs] */
const TOP_OF = {
  beach: ['beach'], clay: ['dry'], ice: ['snow'], lava: ['ash'],
  forest: ['lush', (c, R) => { // minik çiçek
    const col = ['#ffffff', '#ffe36b', '#ff9ac0'][Math.floor(R() * 3)];
    c.beginPath(); c.moveTo(0, 0.04); c.lineTo(0, -0.05); strokePath(c, '#2f7d38', 0.014);
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; c.beginPath(); c.arc(Math.cos(a) * 0.022, -0.07 + Math.sin(a) * 0.022, 0.016, 0, TAU); fillPath(c, col); }
    c.beginPath(); c.arc(0, -0.07, 0.012, 0, TAU); fillPath(c, '#f0a91c');
  }],
  mushroom: ['lush', (c, R) => { // minik mantar
    const col = ['#b45cf0', '#ff7ad9', '#7ad7f0'][Math.floor(R() * 3)], s = 0.8 + R() * 0.6;
    c.scale(s, s);
    c.beginPath(); c.rect(-0.012, -0.05, 0.024, 0.09); strokePath(c, '#2a1745', 0.02, 0.9); fillPath(c, '#f6ecd6');
    c.beginPath(); c.moveTo(-0.06, -0.05); c.quadraticCurveTo(-0.055, -0.13, 0, -0.13); c.quadraticCurveTo(0.055, -0.13, 0.06, -0.05); c.closePath(); strokePath(c, '#2a1745', 0.02, 0.9); fillPath(c, col);
    c.beginPath(); c.arc(-0.02, -0.095, 0.011, 0, TAU); c.arc(0.022, -0.08, 0.008, 0, TAU); fillPath(c, '#ffffff', 0.9);
  }],
  crystal: ['lush', (c, R) => { // minik kristal
    const col = ['#8ef3ff', '#c5a4ff'][Math.floor(R() * 2)], h = 0.12 + R() * 0.1;
    c.rotate((R() - 0.5) * 0.6);
    c.beginPath(); c.moveTo(-0.03, 0.05); c.lineTo(-0.03, -h * 0.7); c.lineTo(0, -h); c.lineTo(0.03, -h * 0.7); c.lineTo(0.03, 0.05); c.closePath();
    c.lineJoin = 'round'; strokePath(c, '#0e1730', 0.022, 0.9); fillPath(c, col);
    c.beginPath(); c.moveTo(-0.03, 0.05); c.lineTo(-0.03, -h * 0.7); c.lineTo(0, -h); c.lineTo(0, 0.05); c.closePath(); fillPath(c, '#ffffff', 0.45);
  }],
  gold: ['lush', (c, R) => { // pırıltı / altın para
    if (R() < 0.5) { c.beginPath(); c.ellipse(0, 0, 0.04, 0.03, 0, 0, TAU); strokePath(c, '#7a5410', 0.02, 0.9); fillPath(c, '#ffd23a'); c.beginPath(); c.ellipse(-0.01, -0.008, 0.015, 0.008, 0, 0, TAU); fillPath(c, '#fff6c2'); }
    else { const s = 0.04; c.beginPath(); c.moveTo(-s, -0.08); c.lineTo(s, -0.08); c.moveTo(0, -0.08 - s); c.lineTo(0, -0.08 + s); strokePath(c, '#ffffff', 0.014, 0.95); }
  }],
};

/** Toprak dokusu; decoSpans: yeryüzü süslerinin oturduğu [a, b] aralıkları (dünya sütunu). Tuval: cols*T × (ROWS-0.5)*T; sol üst köşe dünya (-0.5, 0) noktasıdır. */
export function makeDirt(level, T, decoSpans = []) {
  keepOut = decoSpans;
  const { cols, world, spec } = level, W = spec.world;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(cols * T);
  cv.height = Math.ceil((ROWS - 0.5) * T);
  const c = cv.getContext('2d');
  prep(c);
  c.setTransform(T, 0, 0, T, 0.5 * T, 0);
  const R = seeded(level.n * 977 + 5);
  paintSoil(c, level, R);
  // kazılamayan taş bloklar
  for (let cy = 1; cy < ROWS; cy++) for (let cx = 0; cx < cols; cx++) {
    if (world.kind[world.idx(cx, cy)] !== KIND.STONE) continue;
    c.save(); c.translate(cx, cy); drawStone(c); c.restore();
  }
  const [kind, extra] = TOP_OF[W.id] || ['lush'];
  TOP[kind](c, W, -0.5, cols - 0.5, R, { extra });
  c.globalAlpha = 1;
  return cv;
}

/** Tünel içi (mağara duvarı) deseni: koyu zemin üzerinde silik kaya kabartmaları; kenarlarda dikişsiz tekrar eder */
export function makeCavePattern(ctx, color, T) {
  const s = Math.max(32, Math.round(T * 3)), u = s / 3; // 3 karelik döşeme, u = bir kare
  const cv = document.createElement('canvas');
  cv.width = s; cv.height = s;
  const c = cv.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0, 0, s, s);
  const R = seeded(31);
  // şekil kenardan taşıyorsa karşı kenarda da çizilir (dikişsiz)
  const wrap = (x, y, r, fn) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (x + dx > -r && x + dx < s + r && y + dy > -r && y + dy < s + r) fn(x + dx, y + dy); };
  for (let i = 0; i < 16; i++) {
    const x = R() * s, y = R() * s, rx = u * (0.25 + R() * 0.4), ry = rx * (0.5 + R() * 0.3), seed = Math.floor(R() * 1e6), lit = R() < 0.5;
    wrap(x, y, rx * 1.4, (px, py) => {
      const Q = seeded(seed);
      lumpPath(c, px, py, rx, ry, Q, 7, 0.25);
      fillPath(c, lit ? tone(color, 0.14) : tone(color, -0.35), lit ? 0.35 : 0.5);
      c.beginPath(); c.ellipse(px, py + ry * 0.55, rx * 0.8, ry * 0.3, 0, 0, Math.PI);
      strokePath(c, '#000000', u * 0.03, 0.25);
      c.beginPath(); c.ellipse(px, py - ry * 0.1, rx * 0.8, ry * 0.75, 0, Math.PI * 1.1, Math.PI * 1.9);
      strokePath(c, tone(color, 0.5), u * 0.022, 0.12);
    });
  }
  for (let i = 0; i < 40; i++) {
    const x = R() * s, y = R() * s, r = u * (0.012 + R() * 0.03), lit = R() < 0.4;
    wrap(x, y, r, (px, py) => { c.beginPath(); c.arc(px, py, r, 0, TAU); fillPath(c, lit ? tone(color, 0.35) : '#000000', lit ? 0.3 : 0.35); });
  }
  return ctx.createPattern(cv, 'repeat');
}
