// Düşmanlar. Davranış farkları config.js -> ENEMY_SPECS bayraklarından gelir (fire, split, digger, phase...).
// Durumlar: walk (tünelde), ghost (toprağın içinden), phase (hep süzülen hayalet), fire (ateş püskürtme),
// inflated (şişirilmiş), squash (kayanın altında), run (yeryüzünden kaçış).

import { DX, DY, OPP, ENEMY_SPECS, FIRE, GHOST, PLAYER } from './config.js';
import { edgeFrom, isInt, KIND } from './world.js';

const INF = 9999;

export class Enemy {
  constructor(game, type, cx, cy, dir) {
    this.game = game;
    this.type = type;
    this.spec = ENEMY_SPECS[type];
    this.home = { cx, cy, dir };
    this.alive = true;
    this.anim = game.rand() * 10;
    this.toHome();
  }

  toHome() {
    const g = this.game;
    this.x = this.home.cx;
    this.y = this.home.cy;
    this.dir = this.home.dir;
    this.face = this.dir >= 0 ? this.dir : 1;
    this.lookX = this.dir === 3 ? -1 : 1;
    this.state = this.spec.phase ? 'phase' : 'walk';
    this.inf = 0;
    this.infHold = 0;
    this.prev = this.state;
    this.flee = false;
    this.ghostT = 0;
    this.origin = -1;
    this.phaseT = g.rand() * 2;
    this.wait = 0;
    this.ghostCd = this.spec.ghost ? GHOST.first + this.randGhost() * (0.7 + g.rand() * 0.6) : INF;
    this.fireCd = 2 + g.rand() * 3;
    this.fireT = 0;
    this.fireDir = 1;
    this.digging = false;
  }

  randGhost() {
    const [a, b] = this.spec.ghost;
    return (a + this.game.rand() * (b - a)) / (0.85 + this.game.level.spec.w * 0.05);
  }

  /** Oyuncuya zarar verebilir mi */
  get harmful() { return this.alive && this.wait <= 0 && this.state !== 'inflated' && this.state !== 'squash' && this.state !== 'ghost'; }
  /** Zıpkın tutar mı */
  get pumpable() { return this.alive && this.state !== 'ghost' && this.state !== 'squash'; }

  get speedNow() { return this.spec.speed * this.game.enemySpeedMul(); }

  /** Ateşin şu anki uzunluğu (kare) */
  flameLen() {
    if (this.state !== 'fire' || this.fireT < FIRE.charge) return 0;
    return Math.min(1, (this.fireT - FIRE.charge) / FIRE.extend) * FIRE.len;
  }

  update(dt) {
    const g = this.game;
    this.anim += dt;
    this.fireCd -= dt;
    this.digging = false;
    switch (this.state) {
      case 'inflated':
        this.infHold += dt;
        if (this.infHold > PLAYER.deflateDelay) {
          this.inf -= PLAYER.deflateRate * dt;
          if (this.inf <= 0) { this.inf = 0; this.state = this.prev || 'walk'; g.audio.play('deflate', 0.5); }
        }
        break;
      case 'walk': {
        const here = g.world.idx(Math.round(this.x), Math.round(this.y));
        const field = this.flee ? g.sdist : g.pdist;
        this.ghostCd -= dt * (field[here] >= INF ? (this.flee ? 4 : 1.2) : 1);
        if (this.wait > 0) { this.wait -= dt; break; }
        this.moveGrid(dt);
        break;
      }
      case 'ghost': this.moveGhost(dt); break;
      case 'phase': this.movePhase(dt); break;
      case 'fire':
        this.fireT += dt;
        if (this.fireT >= FIRE.charge + FIRE.extend + FIRE.hold) {
          this.state = 'walk';
          this.fireCd = FIRE.cooldown[0] + g.rand() * (FIRE.cooldown[1] - FIRE.cooldown[0]);
        }
        break;
      case 'run':
        this.face = 3;
        this.lookX = -1;
        this.x -= this.speedNow * 1.35 * dt;
        if (this.x < -1) g.enemyEscaped(this);
        break;
      default: break; // squash: kaya taşır
    }
  }

  // ---------- tünelde yürüyüş ----------
  moveGrid(dt) {
    const g = this.game, w = g.world;
    let dist = this.speedNow * dt;
    for (let guard = 0; dist > 1e-5 && guard < 6; guard++) {
      if (isInt(this.x) && isInt(this.y)) {
        if (this.atNode()) return;
        if (this.dir < 0) return;
      }
      const d = this.dir;
      const { cx, cy, t } = edgeFrom(this.x, this.y, d);
      const nx = cx + DX[d], ny = cy + DY[d];
      const open = w.openAt(cx, cy, d, Math.min(1, t + 0.02));
      let ratio = 1;
      if (!open) {
        if (this.spec.digger && w.inside(nx, ny) && ny >= 1 && !w.solid(nx, ny) && w.kindAt(nx, ny) !== KIND.LAVA) {
          ratio = this.spec.digSpeed / this.spec.speed;
          this.digging = true;
        } else { this.dir = OPP[d]; continue; }
      }
      const step = Math.min(dist * ratio, 1 - t);
      const ox = this.x, oy = this.y, nt = t + step;
      if (nt >= 1 - 1e-4) {
        this.x = nx;
        this.y = ny;
        if (!open) { w.openEdge(cx, cy, d); g.onEnemyDug(nx, ny); }
      } else {
        this.x = cx + DX[d] * nt;
        this.y = cy + DY[d] * nt;
        if (!open && w.digEdge(cx, cy, d, nt)) g.render.carve(cx, cy, nx, ny);
      }
      if (!open) g.render.carve(ox, oy, this.x, this.y);
      this.face = d;
      if (d === 1) this.lookX = 1; else if (d === 3) this.lookX = -1;
      dist -= step / ratio;
    }
  }

  /** Kare ortasında karar. true dönerse bu karede yürümez (durum değişti). */
  atNode() {
    const g = this.game;
    const cx = Math.round(this.x), cy = Math.round(this.y);
    if (this.flee && cy === 0) { this.state = 'run'; return true; }
    if (this.spec.fire && this.fireCd <= 0 && !this.flee) {
      const p = g.player, dx = p.x - this.x;
      const seen = Math.abs(p.y - this.y) < 0.6 && Math.abs(dx) <= FIRE.range && Math.abs(dx) > 0.8;
      if (seen || g.rand() < 0.04) {
        this.fireDir = seen ? (dx >= 0 ? 1 : 3) : this.lookX > 0 ? 1 : 3;
        this.face = this.fireDir;
        this.lookX = this.fireDir === 1 ? 1 : -1;
        this.state = 'fire';
        this.fireT = 0;
        g.audio.play('fire', 0.7);
        return true;
      }
    }
    if (this.spec.ghost && this.ghostCd <= 0) { this.startGhost(); return true; }
    this.dir = this.chooseDir(cx, cy);
    if (this.dir >= 0) this.face = this.dir;
    return false;
  }

  chooseDir(cx, cy) {
    const g = this.game, w = g.world;
    const field = this.flee ? g.sdist : g.pdist;
    const opts = [];
    let best = -1, bestV = INF;
    for (let d = 0; d < 4; d++) {
      if (!w.edgeOpen(cx, cy, d)) continue;
      const nx = cx + DX[d], ny = cy + DY[d], n = w.idx(nx, ny);
      if (w.kind[n] === KIND.LAVA) continue;
      const v = field[n];
      if (v < bestV) { bestV = v; best = d; }
      if (ny === 0 && !this.flee && g.rand() < 0.7) continue; // yeryüzüne pek çıkmaz
      opts.push(d);
    }
    if (this.spec.digger && (!opts.length || bestV >= INF || (!this.flee && g.rand() < 0.3))) {
      // kazarak oyuncuya (kaçarken yeryüzüne) yaklaş
      const p = g.player, ddx = this.flee ? 0 : p.x - cx, ddy = this.flee ? -cy : p.y - cy;
      const hx = ddx >= 0 ? 1 : 3, vy = ddy >= 0 ? 2 : 0;
      for (const d of Math.abs(ddx) >= Math.abs(ddy) ? [hx, vy] : [vy, hx]) {
        const nx = cx + DX[d], ny = cy + DY[d];
        if (w.inside(nx, ny) && ny >= 1 && !w.solid(nx, ny) && w.kindAt(nx, ny) !== KIND.LAVA) return d;
      }
    }
    if (!opts.length) return best;
    const aggr = this.flee ? 1 : Math.min(0.95, this.spec.aggr + g.level.spec.w * 0.035);
    if (best >= 0 && bestV < INF && g.rand() < aggr) return best;
    const fwd = opts.filter((d) => d !== OPP[this.dir]);
    const pool = fwd.length ? fwd : opts;
    if (pool.includes(this.dir) && g.rand() < 0.65) return this.dir;
    return pool[Math.floor(g.rand() * pool.length)];
  }

  // ---------- toprağın içinden geçiş ----------
  /** Çıkılacak tünel karesi: oyuncuya bağlı, ondan en az GHOST.minDist uzakta, bize en yakın olan */
  ghostTarget() {
    const g = this.game, w = g.world, p = g.player;
    if (this.flee) return { x: Math.round(this.x), y: 0 };
    let best = null, bd = 1e9, far = null, fd = 0;
    for (let cy = 1; cy < w.rows; cy++) for (let cx = 0; cx < w.cols; cx++) {
      const i = w.idx(cx, cy);
      if (!w.dug[i] || w.kind[i] === KIND.LAVA || g.pdist[i] >= INF || i === this.origin) continue;
      const dp = Math.hypot(cx - p.x, cy - p.y), de = Math.hypot(cx - this.x, cy - this.y);
      if (dp >= GHOST.minDist && de >= GHOST.minTravel && de < bd) { bd = de; best = { x: cx, y: cy }; }
      if (de >= GHOST.minTravel && dp > fd) { fd = dp; far = { x: cx, y: cy }; }
    }
    return best || far;
  }

  startGhost() {
    this.origin = this.game.world.idx(Math.round(this.x), Math.round(this.y));
    this.target = this.ghostTarget();
    if (!this.target) { this.ghostCd = this.randGhost() * 0.5; return; } // çıkacak yer yok: sonra dener
    this.state = 'ghost';
    this.ghostT = 0;
    this.game.audio.play('ghost', 0.35);
  }

  /** (tx,ty)'ye doğru serbest süzülür; vardıysa true */
  drift(tx, ty, speed, dt) {
    const g = this.game;
    const dx = tx - this.x, dy = ty - this.y, L = Math.hypot(dx, dy);
    if (L > 0.03) {
      this.x += (dx / L) * Math.min(L, speed * dt);
      this.y += (dy / L) * Math.min(L, speed * dt);
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        this.face = dy > 0 ? 2 : 0;
      } else if (Math.abs(dx) > 0.05) {
        this.lookX = dx > 0 ? 1 : -1;
        this.face = dx > 0 ? 1 : 3;
      }
    }
    this.x = Math.max(0, Math.min(g.world.cols - 1, this.x));
    this.y = Math.max(0, Math.min(g.world.rows - 1, this.y));
    return L <= 0.05;
  }

  moveGhost(dt) {
    const g = this.game, t = this.target;
    this.ghostT += dt;
    if (this.flee && t.y !== 0) { t.x = Math.round(this.x); t.y = 0; }
    if (!this.drift(t.x, t.y, this.spec.ghostSpeed * g.enemySpeedMul(), dt)) return;
    this.x = t.x;
    this.y = t.y;
    this.state = 'walk';
    this.dir = -1;
    this.wait = GHOST.wait;
    this.ghostCd = this.randGhost();
  }

  movePhase(dt) {
    this.phaseT += dt;
    if (this.flee && this.y <= 0.05) { this.y = 0; this.state = 'run'; return; }
    const p = this.game.player;
    if (this.phaseT % 3.4 < 2.6) this.drift(this.flee ? Math.round(this.x) : p.x, this.flee ? 0 : p.y, this.speedNow, dt); // biraz süzülür, biraz bekler
  }
}
