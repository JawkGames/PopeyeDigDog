// Toprak modeli. Her karenin ortası (dug) ve dört yöne uzanan kolları (stub 0..1) tutulur:
// iki komşu karenin karşılıklı kolları birleşince (toplam >= 1) aradaki geçit açıktır.
// Böylece yan yana iki tünel arasında ince duvar kalabilir ve yarım kazılmış tüneller korunur.

import { DX, DY, OPP, ROWS } from './config.js';

export const KIND = { DIRT: 0, STONE: 1, LAVA: 2, TNT: 3, PIPE: 4 };
export const EPS = 1e-4;
const CAP = 0.42; // tünel ucunun yuvarlak başı (zıpkın için görünen boşluk; TUNNEL_R'den biraz küçük)
export const isInt = (v) => Math.abs(v - Math.round(v)) < EPS;

/** Izgara çizgisindeki (x,y) noktası d yönüne giderken: çıkılan kare ve o kenarda kat edilen oran (0..1) */
export function edgeFrom(x, y, d) {
  let cx = Math.round(x), cy = Math.round(y), t = 0;
  if (d === 1) { cx = Math.floor(x + EPS); t = x - cx; }
  else if (d === 3) { cx = Math.ceil(x - EPS); t = cx - x; }
  else if (d === 2) { cy = Math.floor(y + EPS); t = y - cy; }
  else { cy = Math.ceil(y - EPS); t = cy - y; }
  return { cx, cy, t: t < 0 ? 0 : t };
}

export class World {
  constructor(cols, rows = ROWS) {
    this.cols = cols;
    this.rows = rows;
    const n = cols * rows;
    this.dug = new Uint8Array(n);
    this.stub = new Float32Array(n * 4);
    this.kind = new Uint8Array(n);
    this.gem = new Uint8Array(n);
    this.rock = new Uint8Array(n);
    this.pipeTo = new Int16Array(n).fill(-1);
    // Yeryüzü satırı baştan açık
    for (let x = 0; x < cols; x++) {
      this.dug[x] = 1;
      if (x > 0) this.stub[x * 4 + 3] = 1;
      if (x < cols - 1) this.stub[x * 4 + 1] = 1;
    }
  }

  idx(cx, cy) { return cy * this.cols + cx; }
  inside(cx, cy) { return cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows; }
  isDug(cx, cy) { return this.inside(cx, cy) && this.dug[cy * this.cols + cx] === 1; }
  kindAt(cx, cy) { return this.inside(cx, cy) ? this.kind[cy * this.cols + cx] : KIND.STONE; }

  /** Girilemeyen / kazılamayan kare (taş, TNT sandığı, duran kaya, alan dışı) */
  solid(cx, cy) {
    if (!this.inside(cx, cy)) return true;
    const i = cy * this.cols + cx;
    return this.kind[i] === KIND.STONE || this.kind[i] === KIND.TNT || this.rock[i] === 1;
  }

  /** (cx,cy) ile d yönündeki komşusu arasındaki geçit tamamen açık mı */
  edgeOpen(cx, cy, d) {
    const nx = cx + DX[d], ny = cy + DY[d];
    if (!this.inside(cx, cy) || !this.inside(nx, ny)) return false;
    return this.stub[(cy * this.cols + cx) * 4 + d] + this.stub[(ny * this.cols + nx) * 4 + OPP[d]] >= 1 - EPS;
  }

  /** (cx,cy)'den d yönüne t kadar ilerideki nokta kazılmış mı */
  openAt(cx, cy, d, t) {
    if (!this.inside(cx, cy)) return false;
    const i = cy * this.cols + cx;
    if (t <= EPS) return this.dug[i] === 1;
    const nx = cx + DX[d], ny = cy + DY[d];
    if (!this.inside(nx, ny)) return false;
    return t <= this.stub[i * 4 + d] + EPS || 1 - t <= this.stub[(ny * this.cols + nx) * 4 + OPP[d]] + EPS;
  }

  /** Izgara çizgisi üzerindeki herhangi bir nokta kazılmış mı (çizgi dışı nokta = toprak) */
  pointOpen(x, y) {
    const xi = isInt(x), yi = isInt(y);
    if (xi && yi) return this.isDug(Math.round(x), Math.round(y));
    if (yi) { const cx = Math.floor(x); return this.openAt(cx, Math.round(y), 1, x - cx); }
    if (xi) { const cy = Math.floor(y); return this.openAt(Math.round(x), cy, 2, y - cy); }
    return false;
  }

  /**
   * Zıpkın için: ızgara çizgisindeki nokta ekranda görünen boşlukta mı? Yürüme kuralından farkı, tünel uçlarının
   * yuvarlak başlarını da saymasıdır: iki tünel görünürde birleştiği anda (yarılınca) zıpkın aradan geçer,
   * hiç kazılmamış ince duvar ise (ortada toprak kalır) geçirmez.
   */
  lineClear(x, y) {
    const xi = isInt(x), yi = isInt(y);
    if (xi && yi) return this.isDug(Math.round(x), Math.round(y));
    if (!xi && !yi) return false;
    const d = yi ? 1 : 2;
    const cx = yi ? Math.floor(x) : Math.round(x), cy = yi ? Math.round(y) : Math.floor(y);
    const nx = cx + DX[d], ny = cy + DY[d];
    if (!this.inside(cx, cy) || !this.inside(nx, ny)) return false;
    const i = cy * this.cols + cx, j = ny * this.cols + nx, t = yi ? x - cx : y - cy;
    return (this.dug[i] === 1 && t <= this.stub[i * 4 + d] + CAP) || (this.dug[j] === 1 && 1 - t <= this.stub[j * 4 + OPP[d]] + CAP);
  }

  /** (cx,cy)'den d yönüne t noktasına kadar kazar; geçit tamamen açıldıysa true */
  digEdge(cx, cy, d, t) {
    const a = (cy * this.cols + cx) * 4 + d;
    const b = ((cy + DY[d]) * this.cols + cx + DX[d]) * 4 + OPP[d];
    const s = this.stub;
    if (s[a] + s[b] < 1 - EPS) {
      const da = t - s[a], db = 1 - t - s[b];
      if (da > 0 && db > 0) { if (da <= db) s[a] = t; else s[b] = 1 - t; }
    }
    if (s[a] + s[b] >= 1 - EPS) { s[a] = 1; s[b] = 1; return true; }
    return false;
  }

  /** Geçidi tamamen açar, iki kareyi de kazılmış sayar */
  openEdge(cx, cy, d) {
    const i = cy * this.cols + cx, j = (cy + DY[d]) * this.cols + cx + DX[d];
    this.stub[i * 4 + d] = 1;
    this.stub[j * 4 + OPP[d]] = 1;
    this.dug[i] = 1;
    this.dug[j] = 1;
  }

  /** Kaydetmek için düz kopya */
  snapshot() {
    return {
      cols: this.cols, dug: Array.from(this.dug), stub: Array.from(this.stub, (v) => Math.round(v * 100) / 100),
      kind: Array.from(this.kind), gem: Array.from(this.gem),
    };
  }
}
