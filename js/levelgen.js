// Bölüm üretici. Bölüm numarası + alan genişliğinden hep aynı bölümü üretir (tohumlu rastgele).
// Ne kadar düşman / kaya / taş / TNT / lav / boru olacağı config.js -> levelSpec tablosundan gelir.

import { ROWS, levelSpec } from './config.js';
import { World, KIND } from './world.js';

/** Tohumlu rastgele sayı üreteci (mulberry32) */
export function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bölümdeki düşman türleri: havuzdan ağırlıklı seçim + o dünyada tanıtılan türden en az 1-2 tane */
function pickTypes(spec, R) {
  const W = spec.world;
  const freshOk = spec.s >= (W.freshFrom || 0);
  const pool = Object.entries(W.pool).filter(([id]) => freshOk || id !== W.fresh);
  const total = pool.reduce((t, [, w]) => t + w, 0);
  const types = [];
  if (freshOk) { types.push(W.fresh); if (spec.s >= 4) types.push(W.fresh); }
  while (types.length < spec.count) {
    let r = R() * total;
    for (const [id, w] of pool) { r -= w; if (r <= 0) { types.push(id); break; } }
  }
  return types.slice(0, spec.count);
}

export function generateLevel(n, cols) {
  const spec = levelSpec(n);
  const R = rng32(n * 7919 + cols * 131 + 17);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const world = new World(cols);
  const N = cols * ROWS;
  const used = new Uint8Array(N); // cepler için (çevresiyle birlikte) ayrılmış
  const occ = new Uint8Array(N);  // gerçekten dolu kareler
  const I = (cx, cy) => cy * cols + cx;
  const mark = (cx, cy, pad) => {
    for (let dy = -pad; dy <= pad; dy++) for (let dx = -pad; dx <= pad; dx++) if (world.inside(cx + dx, cy + dy)) used[I(cx + dx, cy + dy)] = 1;
    occ[I(cx, cy)] = 1;
  };
  const freeCell = (cx, cy) => world.inside(cx, cy) && cy >= 1 && !occ[I(cx, cy)];

  // 1) Giriş kuyusu ve orta oda
  const mid = Math.floor(cols / 2), startY = 4;
  for (let y = 0; y < startY; y++) world.openEdge(mid, y, 2);
  world.openEdge(mid - 1, startY, 1);
  world.openEdge(mid, startY, 1);
  for (let y = 1; y <= startY; y++) mark(mid, y, 1);
  mark(mid - 1, startY, 2);
  mark(mid + 1, startY, 2);

  // 2) Düşman cepleri (3-4 karelik yatay / dikey tüneller), alana yayılmış
  const types = pickTypes(spec, R);
  const enemies = [];
  const pockets = [];
  types.forEach((type, k) => {
    for (let tries = 0; tries < 320; tries++) {
      const len = tries < 220 ? ri(3, 4) : 2;
      const horiz = R() < 0.6;
      let x0 = ri(0, cols - (horiz ? len : 1));
      if (tries < 120) { // ilk denemelerde sırayla sol / sağ yarıya
        const half = k % 2 === 0 ? [0, mid - 2] : [mid + 2, cols - 1];
        x0 = ri(half[0], Math.max(half[0], half[1] - (horiz ? len - 1 : 0)));
      }
      const y0 = ri(1, ROWS - (horiz ? 1 : len));
      const cells = [];
      for (let i = 0; i < len; i++) cells.push([x0 + (horiz ? i : 0), y0 + (horiz ? 0 : i)]);
      if (!cells.every(([x, y]) => world.inside(x, y) && y >= 1 && !used[I(x, y)])) continue;
      for (let i = 0; i < len - 1; i++) world.openEdge(cells[i][0], cells[i][1], horiz ? 1 : 2);
      cells.forEach(([x, y]) => mark(x, y, 1));
      const c = cells[ri(0, len - 1)];
      enemies.push({ type, cx: c[0], cy: c[1], dir: horiz ? (R() < 0.5 ? 1 : 3) : (R() < 0.5 ? 0 : 2) });
      pockets.push(cells);
      return;
    }
    // yer kalmadıysa var olan bir cebe ortak olur
    const cells = pockets[ri(0, pockets.length - 1)];
    const c = cells[ri(0, cells.length - 1)];
    enemies.push({ type, cx: c[0], cy: c[1], dir: 1 });
  });

  // 3) Kayalar: önce ceplerin 2-3 kare üstü (ezmek için), sonra rastgele
  const rocks = [];
  const rockOk = (cx, cy) => freeCell(cx, cy) && cy <= ROWS - 3 && freeCell(cx, cy + 1) && Math.abs(cx - mid) >= 2
    && !rocks.some((r) => Math.abs(r.cx - cx) + Math.abs(r.cy - cy) <= 2);
  const addRock = (cx, cy) => { rocks.push({ cx, cy }); occ[I(cx, cy)] = 1; occ[I(cx, cy + 1)] = 1; world.rock[I(cx, cy)] = 1; };
  const pref = [];
  pockets.forEach((cells) => cells.forEach(([x, y]) => { for (let k = 2; k <= 3; k++) pref.push([x, y - k]); }));
  for (let i = pref.length - 1; i > 0; i--) { const j = ri(0, i); [pref[i], pref[j]] = [pref[j], pref[i]]; }
  for (const [x, y] of pref) { if (rocks.length >= Math.ceil(spec.rocks * 0.6)) break; if (rockOk(x, y)) addRock(x, y); }
  for (let tries = 0; tries < 400 && rocks.length < spec.rocks; tries++) {
    const x = ri(0, cols - 1), y = ri(1, ROWS - 4);
    if (rockOk(x, y)) addRock(x, y);
  }

  // 4) Taş, TNT, elmas, lav, boru
  const scatter = (count, ok, put) => {
    let done = 0;
    for (let tries = 0; tries < 500 && done < count; tries++) {
      const x = ri(0, cols - 1), y = ri(1, ROWS - 1);
      if (!freeCell(x, y) || !ok(x, y)) continue;
      put(x, y);
      occ[I(x, y)] = 1;
      done++;
    }
  };
  const farFromStart = (x, y, d) => Math.abs(x - mid) + Math.abs(y - startY) >= d;
  scatter(spec.stones, (x, y) => y >= 2 && farFromStart(x, y, 3) && Math.abs(x - mid) >= 1, (x, y) => { world.kind[I(x, y)] = KIND.STONE; });
  scatter(spec.tnt, (x, y) => y >= 2 && y <= ROWS - 2 && farFromStart(x, y, 4), (x, y) => { world.kind[I(x, y)] = KIND.TNT; });
  scatter(spec.lava, (x, y) => y >= 5 && farFromStart(x, y, 4) && !used[I(x, y)], (x, y) => { world.kind[I(x, y)] = KIND.LAVA; world.dug[I(x, y)] = 1; });
  for (let p = 0; p < spec.pipes; p++) {
    const ends = [];
    const zone = p === 0 ? [[0, Math.floor(cols / 3) - 1, 1, 4], [Math.ceil((cols * 2) / 3), cols - 1, 6, ROWS - 1]]
      : [[Math.ceil((cols * 2) / 3), cols - 1, 1, 4], [0, Math.floor(cols / 3) - 1, 6, ROWS - 1]];
    for (const [xa, xb, ya, yb] of zone) {
      for (let tries = 0; tries < 200; tries++) {
        const x = ri(xa, xb), y = ri(ya, yb);
        if (!freeCell(x, y) || used[I(x, y)]) continue;
        ends.push(I(x, y));
        occ[I(x, y)] = 1;
        break;
      }
    }
    if (ends.length === 2) {
      ends.forEach((e, i) => { world.kind[e] = KIND.PIPE; world.dug[e] = 1; world.pipeTo[e] = ends[1 - i]; });
    }
  }
  scatter(spec.gems, () => true, (x, y) => { world.gem[I(x, y)] = 1; });

  return { n, spec, cols, world, enemies, rocks, start: { cx: mid, cy: startY } };
}
