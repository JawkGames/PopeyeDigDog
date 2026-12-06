// Kaya: altı kazılınca sallanır, düşer, yolundaki düşmanları (ve Popeye'yi) ezer, yere çarpınca parçalanır.

import { ROCK } from './config.js';
import { KIND, EPS } from './world.js';

export class Rock {
  constructor(game, cx, cy) {
    this.game = game;
    this.cx = cx;
    this.cy = cy;
    this.x = cx;
    this.y = cy;
    this.state = 'rest'; // rest -> wobble -> fall -> break
    this.t = 0;
    this.alive = true;
    this.carried = [];
  }

  update(dt) {
    const g = this.game, w = g.world;
    if (this.state === 'rest') {
      if (w.isDug(this.cx, this.cy + 1)) {
        const p = g.player;
        const under = !p.dead && Math.abs(p.x - this.cx) < 0.6 && Math.abs(p.y - (this.cy + 1)) < 0.6;
        if (!under) { this.state = 'wobble'; this.t = 0; g.audio.play('wobble', 0.8); }
      }
    } else if (this.state === 'wobble') {
      this.t += dt;
      if (this.t >= ROCK.wobble) { this.state = 'fall'; this.t = 0; w.rock[w.idx(this.cx, this.cy)] = 0; }
    } else if (this.state === 'fall') {
      this.t += dt;
      let ny = this.y + ROCK.fall * dt;
      for (;;) {
        const next = Math.floor(this.y + EPS) + 1;
        if (ny < next) break;
        // bir alt karenin ortasına vardı: yolunu tünel yapar
        w.openEdge(this.cx, next - 1, 2);
        g.render.carve(this.cx, next - 1, this.cx, next);
        if (w.gem[w.idx(this.cx, next)]) g.collectGem(this.cx, next);
        this.y = next;
        const below = next + 1;
        if (!w.inside(this.cx, below) || !w.dug[w.idx(this.cx, below)] || w.solid(this.cx, below) || w.kindAt(this.cx, below) === KIND.LAVA) {
          if (w.kindAt(this.cx, below) === KIND.TNT) g.igniteTNT(this.cx, below, 0.15);
          this.land();
          return;
        }
      }
      this.y = ny;
      this.crush();
      for (const e of this.carried) { e.x += (this.cx - e.x) * 0.3; e.y = this.y + 0.42; }
    } else {
      this.t += dt;
      if (this.t >= ROCK.breakTime) this.alive = false;
    }
  }

  crush() {
    const g = this.game;
    for (const e of g.enemies) {
      if (!e.alive || e.state === 'squash') continue;
      if (Math.abs(e.x - this.cx) < 0.62 && e.y > this.y - 0.2 && e.y < this.y + 0.8) {
        e.state = 'squash';
        this.carried.push(e);
        g.audio.play('squash', 0.9);
      }
    }
    const p = g.player;
    if (!p.dead && Math.abs(p.x - this.cx) < 0.55 && p.y > this.y - 0.2 && p.y < this.y + 0.75) {
      if (g.boosts.val('helmet') >= 1) { g.audio.play('shield'); this.land(); } // kask: kaya kafasında parçalanır
      else if (g.killPlayer('rock')) this.playerUnder = true;
    }
  }

  land() {
    if (this.state === 'break') return;
    this.state = 'break';
    this.t = 0;
    this.game.rockLanded(this);
  }

  /** Patlama gibi nedenlerle yerinde parçalanır */
  destroy() {
    const w = this.game.world;
    w.rock[w.idx(this.cx, this.cy)] = 0;
    if (this.state === 'break') return;
    this.state = 'break';
    this.t = 0;
    this.game.burst(this.x, this.y, '#9aa0a8', 10, 3);
  }
}
