// Çizim: gökyüzü, toprak (kazıldıkça oyulan tuval), nesneler, karakterler, efektler.
// Her şey "kare birimi"nde çizilir; tuval kare boyuna (T piksel) ölçeklenir.

import { ROWS, VIEW_ROWS, MIN_COLS, MAX_COLS, TUNNEL_R, MAX_TILE_PX, DX, DY, FIRE, ROCK, GHOST } from './config.js';
import { KIND } from './world.js';
import { INK, prep, TAU, circ, text, tone } from './cizim/lib.js';
import { drawPopeye } from './cizim/popeye.js';
import { drawEnemy, drawGhostEyes, ENEMY_COLORS } from './cizim/dusmanlar.js';
import { drawRock, drawGem, drawTNT, drawPipe, drawLava, drawFlame, drawHarpoon, drawTreat, drawPickup } from './cizim/nesneler.js';
import { makeSky, layoutDeco, drawDeco, drawClouds } from './cizim/zemin.js';
import { makeDirt, makeCavePattern } from './cizim/toprak.js';
import { drawCover } from './cizim/sahne.js';
import { hasSprite, drawCell, drawItem, spriteInfo } from './sprites.js';

const RIM = 0.075;                                   // tünel kenarındaki koyu şerit
const ROT = [-Math.PI / 2, 0, Math.PI / 2, Math.PI]; // yön -> açı
const DARK_RES = 16;                                 // karanlık katmanı: kare başına piksel
// Resimli Popeye'da hortumun çıktığı yer (pompalama karesinde ayak pompası; hücre içi 0..1, yan bakış sağa).
// Zıpkın Popeye'ın altına çizildiği için gövdenin arkasından çıkar.
const MUZZLE_CELL = { side: [0.64, 0.78], front: [0.5, 0.85], back: [0.5, 0.34] };
const muzzle = (view) => { const s = spriteInfo('popeye'), [fx, fy] = MUZZLE_CELL[view]; return [s.x + fx * s.size, s.y + fy * s.size]; };

/** Resimli Popeye'ın o anki karesi: [sayfa, satır, sütun] */
const WALK_SHEET = { side: 'popeye_yuru', front: 'popeye_on', back: 'popeye_arka' };
const PUMP_SHEET = { side: 'popeye_pompa', front: 'popeye_pompa', back: 'popeye_pompa_arka' };
const PUMP_TIME = 0.28;
const WALK_FRAMES = 5;

function popeyeFrame(p, view, cheer, t) {
  const info = spriteInfo('popeye');
  if (info && info.unified) {
    if (p.dead) {
      if (p.squashed) return ['popeye', 3, 2];
      if (p.burnt) return ['popeye', 3, 3];
      return ['popeye', 3, p.deadT < 0.55 ? 0 : 1];
    }
    if (cheer) return ['popeye', 3, 4 + (Math.floor(t * 4) % 2)];
    const row = view === 'front' ? 1 : view === 'back' ? 2 : 0;
    const pumping = p.harpoons.length || p.pumpT < PUMP_TIME;
    if (pumping) return ['popeye', row, p.pumpT < PUMP_TIME * 0.55 ? 5 : 4];
    return ['popeye', row, p.moving ? Math.floor(p.walkT * 3.6) % 4 : 1];
  }
  if (p.dead) {
    if (p.squashed) return ['popeye_eylem', 1, 2];
    if (p.burnt) return ['popeye_eylem', 1, 3];
    return ['popeye_eylem', 1, p.deadT < 0.6 ? 0 : 1];
  }
  if (cheer) return ['popeye_eylem', 2, Math.floor(t * 3) % 4];
  const pumping = p.harpoons.length || p.pumpT < PUMP_TIME, pump = PUMP_SHEET[view];
  if (pumping && hasSprite(pump)) {
    const w = spriteInfo(pump), f = p.pumpT < PUMP_TIME ? Math.min(w.frames - 1, Math.floor((p.pumpT / PUMP_TIME) * w.frames)) : 0;
    return [pump, Math.floor(f / w.cols), f % w.cols];
  }
  if (view === 'side' && pumping) {
    const hit = p.harpoons.some((h) => h.state === 'hit');
    return ['popeye_eylem', 0, p.pumpT < 0.15 ? (hit ? 3 : 1) : hit ? 2 : 0];
  }
  const walk = WALK_SHEET[view];
  if (hasSprite(walk)) {
    const w = spriteInfo(walk), f = p.moving ? Math.floor(p.walkT * WALK_FRAMES) % w.frames : w.idle;
    return [walk, Math.floor(f / w.cols), f % w.cols];
  }
  return ['popeye', view === 'side' ? 0 : view === 'front' ? 1 : 2, p.moving ? Math.floor(p.walkT * 4) % 4 : 0];
}

/** Süsün oturduğu [a, b] aralığının (dünya sütunu) altında yüzeye değen kazı var mı: yüzeyden inen kuyu ya da ilk sıradaki tünel */
function undermined(w, a, b) {
  const r = TUNNEL_R, hit = (lo, hi) => lo < b && hi > a;
  for (let cx = Math.max(0, Math.floor(a - r)); cx <= Math.min(w.cols - 1, Math.ceil(b + r)); cx++) {
    const top = w.idx(cx, 0) * 4, i = w.idx(cx, 1), s = i * 4;
    if ((w.stub[top + 2] > 0 || w.stub[s] > 0) && hit(cx - r, cx + r)) return true;
    if (w.dug[i] && hit(cx - r - w.stub[s + 3], cx + r + w.stub[s + 1])) return true;
  }
  return false;
}

export class Render {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.level = null;
    this.W = 0;
    this.H = 0;
    this.T = 48;
    this.ox = 0;
    this.oy = 0;
    this.resize();
  }

  /** Tuvali ekran boyuna / yoğunluğuna uydurur. Değiştiyse true. */
  resize() {
    const cw = this.cv.clientWidth || window.innerWidth, ch = this.cv.clientHeight || window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 3, MAX_TILE_PX / (ch / VIEW_ROWS));
    const W = Math.max(2, Math.round(cw * pr)), H = Math.max(2, Math.round(ch * pr));
    if (W === this.W && H === this.H) return false;
    this.cv.width = W;
    this.cv.height = H;
    this.W = W;
    this.H = H;
    if (this.level) this.layout();
    return true;
  }

  /** Bu ekrana sığan sütun sayısı (yükseklik sabit, genişlik ekran oranına göre) */
  viewCols() {
    const t = this.H / VIEW_ROWS;
    return Math.max(MIN_COLS, Math.min(MAX_COLS, Math.ceil(this.W / t - 0.05)));
  }

  setLevel(level) {
    this.level = level;
    this.layout();
  }

  layout() {
    const L = this.level;
    const T = Math.min(this.W / L.cols, this.H / VIEW_ROWS);
    this.T = T;
    this.ox = (this.W - L.cols * T) / 2;
    this.oy = this.H - ROWS * T;
    // yeryüzü süsleri: yerleşim bir kez; toprak üstü otları süslerin oturduğu yerde çıkmaz
    const left = this.ox / T + 0.5; // ekran karesi -> dünya sütunu farkı
    this.decos = layoutDeco(L, this.W / T);
    for (const d of this.decos) d.cols = [d.span[0] - left, d.span[1] - left];
    this.decoFresh = true;
    this.dirt = makeDirt(L, T, this.decos.map((d) => d.cols));
    this.terrain = document.createElement('canvas');
    this.terrain.width = this.dirt.width;
    this.terrain.height = this.dirt.height;
    this.tctx = this.terrain.getContext('2d');
    this.sky = makeSky(L, this.W, this.oy + T, T);
    this.cave = makeCavePattern(this.ctx, L.spec.world.cave, T);
    this.rim = tone(L.spec.world.rim, 0);
    if (L.spec.dark) {
      this.dark = document.createElement('canvas');
      this.dark.width = L.cols * DARK_RES;
      this.dark.height = (ROWS - 1) * DARK_RES;
      this.dctx = this.dark.getContext('2d');
    } else this.dark = null;
    this.rebuild();
  }

  // ---------- toprak ----------
  _stroke(c) {
    c.globalCompositeOperation = 'source-atop';
    c.lineWidth = 2 * (TUNNEL_R + RIM);
    c.strokeStyle = this.rim;
    c.stroke();
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = 2 * TUNNEL_R;
    c.strokeStyle = '#000';
    c.stroke();
    c.globalCompositeOperation = 'source-over';
  }

  /** Toprağı modelden baştan çizer (bölüm başı, patlama, ekran boyu değişimi) */
  rebuild() {
    const c = this.tctx, w = this.level.world, T = this.T;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, this.terrain.width, this.terrain.height);
    c.drawImage(this.dirt, 0, 0);
    c.setTransform(T, 0, 0, T, 0.5 * T, 0);
    prep(c);
    c.beginPath();
    for (let cy = 0; cy < w.rows; cy++) for (let cx = 0; cx < w.cols; cx++) {
      const i = w.idx(cx, cy);
      if (!w.dug[i]) continue;
      if (cy > 0) { c.moveTo(cx, cy); c.lineTo(cx + 0.001, cy); }
      for (let d = 0; d < 4; d++) {
        const s = w.stub[i * 4 + d];
        if (s <= 0 || (cy === 0 && d !== 2)) continue;
        c.moveTo(cx, cy);
        c.lineTo(cx + DX[d] * s, cy + DY[d] * s);
      }
    }
    this._stroke(c);
  }

  /** (x0,y0) -> (x1,y1) arasını oyar (kazarken her karede çağrılır) */
  carve(x0, y0, x1, y1) {
    const c = this.tctx;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1 + (x0 === x1 && y0 === y1 ? 0.001 : 0), y1);
    this._stroke(c);
  }

  // ---------- menü ----------
  drawMenu(t) {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    prep(c);
    drawCover(c, this.W, this.H, t, true);
  }

  // ---------- oyun ----------
  draw(g) {
    const c = this.ctx, T = this.T, L = this.level;
    if (!L) return;
    const W = L.spec.world, w = g.world, t = g.time, p = g.player;
    const sx = g.shake > 0 ? (Math.random() - 0.5) * g.shake * T * 0.3 : 0;
    const sy = g.shake > 0 ? (Math.random() - 0.5) * g.shake * T * 0.3 : 0;
    const ground = this.oy + T;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    prep(c);
    c.drawImage(this.sky, 0, 0);
    c.setTransform(T, 0, 0, T, 0, ground);
    if (!this.sky.art) drawClouds(c, t, this.W / T, -ground / T, W.night); // resimli gökyüzünde bulutlar zaten var
    c.setTransform(1, 0, 0, 1, sx, sy);
    c.fillStyle = this.cave;
    c.fillRect(this.ox, ground, L.cols * T, this.H - ground + 8);
    c.drawImage(this.terrain, this.ox, this.oy + 0.5 * T);
    if (this.ox > 0.5) { // alan ekrandan darsa yanları kaya duvarı
      c.fillStyle = tone(W.strata[3], -0.4);
      c.fillRect(-8, ground, this.ox + 8, this.H);
      c.fillRect(this.ox + L.cols * T, ground, this.ox + 8, this.H);
    }
    // ağaç, kaya, tabela: çimin önünde, karakterlerin arkasında; altı kazılan kaybolur
    for (const d of this.decos) if (d.gone === null && undermined(w, d.cols[0], d.cols[1])) d.gone = this.decoFresh ? -1e9 : t;
    this.decoFresh = false;
    c.setTransform(T, 0, 0, T, sx, ground + sy);
    drawDeco(c, this.decos, t);
    c.setTransform(T, 0, 0, T, this.ox + 0.5 * T + sx, this.oy + 0.5 * T + sy);
    const at = (x, y, fn, s = 1) => { c.save(); c.translate(x, y); if (s !== 1) c.scale(s, s); fn(); c.restore(); };

    // kare nesneleri
    for (let cy = 1; cy < w.rows; cy++) for (let cx = 0; cx < w.cols; cx++) {
      const i = w.idx(cx, cy), k = w.kind[i];
      if (k === KIND.LAVA) at(cx, cy, () => drawLava(c, t, i));
      else if (k === KIND.PIPE) at(cx, cy, () => drawPipe(c, t));
      else if (k === KIND.TNT) { const f = g.fuses.find((q) => q.cx === cx && q.cy === cy); at(cx, cy, () => drawTNT(c, f ? 1 : 0, t), f ? 1 + Math.sin(t * 30) * 0.04 : 1); }
      if (w.gem[i]) at(cx, cy, () => drawGem(c, W.gem, t + i), 0.95);
    }
    if (g.treat && (g.treat.t > 3 || Math.floor(t * 8) % 2)) at(g.treat.x, g.treat.y, () => drawTreat(c, L.spec.treat.id, t), 0.9);
    for (const k of g.pickups) at(k.x, k.y, () => drawPickup(c, k.id, k.t, k.tier), 0.95);
    for (const r of g.rocks) {
      at(r.x, r.y, () => drawRock(c, W.id, r.state === 'break' ? { breakT: Math.min(1, r.t / ROCK.breakTime) } : r.state === 'wobble' ? { wob: r.t } : {}));
    }

    // düşmanlar (hayalet olmayanlar)
    for (const e of g.enemies) {
      if (!e.alive || e.state === 'ghost') continue;
      c.save();
      c.translate(e.x, e.y);
      if (e.wait > GHOST.wait / 2) c.globalAlpha = 0.3; // ortaya çıkınca tek sönüp yanma
      const eview = (e.state === 'fire' || e.state === 'inflated') ? 'side' : e.face === 0 ? 'back' : e.face === 2 ? 'front' : 'side';
      if (eview === 'side' && e.lookX < 0) c.scale(-1, 1);
      drawEnemy(c, e.type, {
        anim: e.anim * (e.state === 'inflated' ? 0.35 : 1),
        view: eview,
        r: e.state === 'inflated' ? Math.min(1, e.inf / e.spec.need) : 0,
        squash: e.state === 'squash',
        charge: e.state === 'fire' ? Math.min(1, e.fireT / FIRE.charge) : 0,
        buried: e.spec.phase && !w.isDug(Math.round(e.x), Math.round(e.y)),
        digging: e.digging,
        angry: !e.flee && Math.hypot(e.x - p.x, e.y - p.y) < 3.2, // Popeye yakınken kızgın kareler
      });
      c.restore();
    }

    // zıpkınlar
    const art = hasSprite('popeye');
    const pview = p.face === 0 ? 'back' : p.face === 2 ? 'front' : 'side';
    for (const h of p.harpoons) {
      c.save();
      if (art && h.dir === p.face) { // resimli Popeye: pompanın ağzından
        const [mx, my] = muzzle(pview), sx = pview === 'side' && p.lookX < 0 ? -1 : 1;
        c.translate(p.x + mx * sx, p.y + my);
        c.rotate(ROT[h.dir]);
        drawHarpoon(c, Math.max(0.02, h.len - Math.abs(pview === 'side' ? mx : my) - 0.14), t);
      } else {
        c.translate(p.x + DX[h.dir] * 0.3, p.y + DY[h.dir] * 0.3 + (h.dir === 1 || h.dir === 3 ? 0.1 : 0));
        c.rotate(ROT[h.dir]);
        drawHarpoon(c, Math.max(0.02, h.len - 0.44), t);
      }
      c.restore();
    }

    // Popeye
    c.save();
    c.translate(p.x, p.y);
    let view = p.face === 0 ? 'back' : p.face === 2 ? 'front' : 'side';
    const cheer = g.state === 'clear';
    if (art) {
      // resimli Popeye: ölüm / sevinç kareleri sayfada; yalnızca yan görünüşte ayna, yanıp sönme ve sönerek kaybolma
      const [sheet, row, col] = popeyeFrame(p, view, cheer, t);
      const info = spriteInfo('popeye');
      if (p.dead) c.globalAlpha = Math.max(0, 1 - Math.max(0, (p.deadT - 1.05) / 0.4));
      else if (!cheer && p.invuln > 0 && Math.floor(t * 14) % 2) c.globalAlpha = 0.45;
      const flip = info && info.unified ? (row === 0 && p.lookX < 0) : ((sheet === 'popeye_eylem' ? row < 2 : view === 'side') && p.lookX < 0);
      if (flip) c.scale(-1, 1);
      drawCell(c, sheet, row, col);
      if (!p.dead && !cheer && g.boosts.has('helmet')) drawItem(c, 'helmet', 0.52, 0.42, -0.26, -0.60);
    } else if (p.dead) {
      view = 'front';
      if (p.squashed) { c.translate(0, 0.36); c.scale(1.3, 0.24); }
      else { const k = Math.min(1, p.deadT / 1.2); c.rotate(Math.sin(p.deadT * 14) * 0.3 * (1 - k)); c.scale(1 - k * 0.2, 1 - k * 0.2); }
      c.globalAlpha = Math.max(0, 1 - Math.max(0, (p.deadT - 1.05) / 0.4));
    } else if (cheer) { view = 'front'; c.translate(0, -Math.abs(Math.sin(t * 9)) * 0.08); }
    else if (p.invuln > 0 && Math.floor(t * 14) % 2) c.globalAlpha = 0.45;
    if (!art) {
      if (view === 'side' && p.lookX < 0) c.scale(-1, 1);
      c.scale(1.12, 1.12);
      drawPopeye(c, { view, walk: p.walkT, moving: p.moving, pumpT: p.pumpT, helmet: g.boosts.has('helmet'), time: t, dead: p.dead, cheer });
    }
    c.restore();
    if (!p.dead && g.boosts.has('shield')) {
      c.save();
      c.globalAlpha = 0.28 + Math.sin(t * 6) * 0.06;
      circ(c, p.x, p.y, 0.56, '#7be0ff', 0);
      c.globalAlpha = 0.9;
      circ(c, p.x, p.y, 0.56, null, 0.03, '#d6f6ff');
      c.restore();
    }

    // ateş
    for (const e of g.enemies) {
      const len = e.alive ? e.flameLen() : 0;
      if (len <= 0) continue;
      c.save();
      c.translate(e.x, e.y);
      c.scale(e.fireDir === 1 ? 1 : -1, 1);
      c.translate(0.36, 0.04);
      drawFlame(c, len, t);
      c.restore();
    }

    // parçacıklar
    for (const q of g.particles) {
      c.globalAlpha = Math.max(0, 1 - q.t / q.max);
      circ(c, q.x, q.y, q.size, q.color, 0);
    }
    c.globalAlpha = 1;
    if (g.flash) { c.globalAlpha = 1 - g.flash.t / 0.3; circ(c, g.flash.x, g.flash.y, 1.2 + g.flash.t * 3, '#fff3c2', 0); c.globalAlpha = 1; }

    // karanlık bölüm: fener ışığı
    if (this.dark) this.drawDark(g, c);

    // toprağın içinden geçen gözler (karanlıkta da görünür)
    for (const e of g.enemies) {
      if (!e.alive || e.state !== 'ghost') continue;
      const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1;
      at(e.x, e.y, () => drawGhostEyes(c, { anim: e.anim, lx: dx / l, ly: dy / l, color: ENEMY_COLORS[e.type] }));
    }

    // puan yazıları
    for (const q of g.popups) {
      c.globalAlpha = Math.min(1, (1.1 - q.t) * 3);
      text(c, q.text, q.x, q.y - 0.45 - q.t * 0.7, 0.3, q.color, { stroke: INK, lw: 0.08 });
    }
    c.globalAlpha = 1;
  }

  drawDark(g, c) {
    const d = this.dctx, s = DARK_RES, L = this.level, w = g.world, p = g.player;
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, this.dark.width, this.dark.height);
    d.fillStyle = 'rgba(3,5,14,0.95)';
    d.fillRect(0, 0, this.dark.width, this.dark.height);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => {
      const px = (x + 0.5) * s, py = (y - 0.5) * s;
      const gr = d.createRadialGradient(px, py, r * s * 0.2, px, py, r * s);
      gr.addColorStop(0, `rgba(0,0,0,${a})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr;
      d.fillRect(px - r * s, py - r * s, r * s * 2, r * s * 2);
    };
    hole(p.x, p.y, 3.0);
    hole(p.x, p.y, 1.6);
    for (const k of g.pickups) hole(k.x, k.y, 1);
    if (g.treat) hole(g.treat.x, g.treat.y, 1);
    for (const f of g.fuses) hole(f.cx, f.cy, 1.3);
    for (const e of g.enemies) if (e.alive && (e.state === 'fire' || e.type === 'phantom')) hole(e.x, e.y, e.state === 'fire' ? 2.2 : 1.1, 0.8);
    for (let i = 0; i < w.kind.length; i++) {
      if (w.kind[i] === KIND.LAVA) hole(i % w.cols, (i / w.cols) | 0, 1.2, 0.8);
      else if (w.gem[i]) hole(i % w.cols, (i / w.cols) | 0, 0.55, 0.5);
    }
    c.drawImage(this.dark, -0.5, 0.5, L.cols, ROWS - 1);
  }
}
