// Kodla çizimin ortak yardımcıları. Tüm figürler "kare birimi"nde çizilir (1 = bir oyun karesi, merkez 0,0);
// çağıran taraf tuvali kare boyuna ölçekler. Böylece her çözünürlükte keskin çıkar.

export const INK = '#1c1512';
export const LW = 0.04;
export const TAU = Math.PI * 2;

export function fs(c, fill, lw = LW, stroke = INK) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
}

export function ell(c, x, y, rx, ry, fill, lw, rot = 0, stroke) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU);
  fs(c, fill, lw, stroke);
}

export const circ = (c, x, y, r, fill, lw, stroke) => ell(c, x, y, r, r, fill, lw, 0, stroke);

export function rrPath(c, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

export function rr(c, x, y, w, h, r, fill, lw, stroke) {
  rrPath(c, x, y, w, h, r);
  fs(c, fill, lw, stroke);
}

export function poly(c, pts, fill, lw, stroke, closed = true) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (closed) c.closePath();
  fs(c, fill, lw, stroke);
}

/** Noktalardan geçen yumuşak kapalı şekil */
export function blobPath(c, pts) {
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.beginPath();
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  c.closePath();
}

export function blob(c, pts, fill, lw, stroke) {
  blobPath(c, pts);
  fs(c, fill, lw, stroke);
}

/** Düz çizgi */
export function line(c, x1, y1, x2, y2, color = INK, lw = LW) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.lineWidth = lw;
  c.strokeStyle = color;
  c.stroke();
}

/** Kenar çizgili kalın uzuv (kol / bacak) */
export function limb(c, x1, y1, x2, y2, w, fill, lw = LW) {
  line(c, x1, y1, x2, y2, INK, w + lw * 2);
  line(c, x1, y1, x2, y2, fill, w);
}

/** Yumuşak parlama (kenarsız) */
export function shine(c, x, y, rx, ry, a = 0.35, rot = 0, color = '#ffffff') {
  c.save();
  c.globalAlpha *= a;
  ell(c, x, y, rx, ry, color, 0, rot);
  c.restore();
}

/** Göz: beyaz + göz bebeği (lx,ly bakış kayması) */
export function eye(c, x, y, r, lx = 0, ly = 0, pupil = 0.5, white = '#ffffff') {
  circ(c, x, y, r, white, LW * 0.8);
  circ(c, x + lx * r * 0.4, y + ly * r * 0.4, r * pupil, INK, 0);
  circ(c, x + lx * r * 0.4 - r * 0.15, y + ly * r * 0.4 - r * 0.18, r * 0.16, '#ffffff', 0);
}

/** Yıldız (parıltı / patlama) */
export function star(c, x, y, r1, r2, n, rot, fill, lw, stroke) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, r = i % 2 ? r2 : r1;
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
  fs(c, fill, lw, stroke);
}

/** Kare biriminde yazı (küçük punto sorunlarına karşı 100 kat büyütülmüş uzayda çizer) */
export function text(c, str, x, y, size, fill, opts = {}) {
  c.save();
  c.translate(x, y);
  c.scale(0.01, 0.01);
  c.font = `${opts.weight || 900} ${size * 100}px ${FONT}`;
  c.textAlign = opts.align || 'center';
  c.textBaseline = opts.base || 'middle';
  c.lineJoin = 'round';
  if (opts.stroke) { c.lineWidth = (opts.lw || 0.05) * 100; c.strokeStyle = opts.stroke; c.strokeText(str, 0, 0); }
  c.fillStyle = fill;
  c.fillText(str, 0, 0);
  c.restore();
}

export const FONT = '"Arial Black", "Roboto Black", "Segoe UI Black", "Trebuchet MS", system-ui, sans-serif';

// ---------- renk ----------
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');

/** f > 0 açar, f < 0 koyulaştırır (-1..1) */
export function tone(hex, f) {
  const [r, g, b] = rgb(hex);
  const t = f >= 0 ? 255 : 0, k = Math.abs(f);
  return `#${hex2(r + (t - r) * k)}${hex2(g + (t - g) * k)}${hex2(b + (t - b) * k)}`;
}

export function rgba(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Tohumlu rastgele (dokular hep aynı çıksın diye) */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function prep(c) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
}

/**
 * Hacimli kütle: dolgu + alt gölge + üst parlama + kenar çizgisi. pathFn(c) yolu kurar (beginPath dahil).
 * o: { x, y, r } kütlenin ortası ve yaklaşık yarıçapı (gölge / parlama buna göre yerleşir).
 */
export function vol(c, pathFn, col, o = {}) {
  const x = o.x || 0, y = o.y || 0, r = o.r || 0.3;
  pathFn(c);
  c.fillStyle = col;
  c.fill();
  c.save();
  pathFn(c);
  c.clip();
  c.fillStyle = tone(col, -0.2);
  c.beginPath(); c.ellipse(x + r * 0.25, y + r * 1.05, r * 1.6, r * 0.75, -0.15, 0, TAU); c.fill();
  c.globalAlpha *= 0.33;
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.55, r * 0.5, r * 0.24, -0.5, 0, TAU); c.fill();
  c.restore();
  if (o.lw !== 0) { pathFn(c); c.lineWidth = o.lw || LW; c.strokeStyle = INK; c.stroke(); }
}
export const pEll = (x, y, rx, ry, rot = 0) => (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
export const pBlob = (pts) => (c) => blobPath(c, pts);
