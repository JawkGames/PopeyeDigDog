// Popeye: ızgara çizgilerinde yürür, yürüdüğü yeri kazar, zıpkınlı pompasıyla düşmanları şişirir.

import { DX, DY, OPP, PLAYER } from './config.js';
import { edgeFrom, isInt } from './world.js';

export class Player {
  constructor(game) {
    this.game = game;
    this.harpoons = [];
    this.reset(0, 0);
  }

  reset(cx, cy) {
    this.x = cx;
    this.y = cy;
    this.face = 1;       // son yürünen yön (zıpkın bu yöne atılır)
    this.lookX = 1;      // çizimde baktığı taraf (1 sağ, -1 sol)
    this.moving = false;
    this.wasMoving = false;
    this.digging = false;
    this.walkT = 0;
    this.pumpT = 9;      // son pompadan beri geçen süre (animasyon)
    this.lastPump = 9;
    this.moveLock = false;
    this.warped = false;
    this.invuln = PLAYER.invuln;
    this.dead = false;
    this.deadT = 0;
    this.squashed = false;
    this.harpoons.length = 0;
  }

  get busy() { return this.harpoons.some((h) => h.state !== 'back'); }

  update(dt, input) {
    if (this.dead) { this.deadT += dt; return; }
    const g = this.game;
    this.invuln = Math.max(0, this.invuln - dt);
    this.pumpT += dt;
    this.lastPump += dt;

    // --- pompa ---
    const attached = this.harpoons.filter((h) => h.state === 'hit');
    if (input.pumpPressed) {
      if (attached.length) { if (this.lastPump >= PLAYER.pumpMinGap) this.pump(attached); }
      else if (!this.harpoons.length) this.fire();
    } else if (input.pumpHeld && attached.length && this.lastPump >= PLAYER.pumpInterval) this.pump(attached);

    // --- hareket ---
    const want = input.dir;
    if (want < 0) this.moveLock = false;
    this.wasMoving = this.moving;
    this.moving = false;
    this.digging = false;
    if (want >= 0 && !(this.moveLock && this.harpoons.length)) {
      if (this.busy && !this.harpoons.some((h) => h.state === 'out')) this.release();
      if (!this.busy) this.move(dt, want);
    }
    if (this.moving) this.walkT += dt * (this.digging ? 1.5 : 2.4);
    this.updateHarpoons(dt);
    g.audio.setMoving(this.moving);
  }

  /** Köşe payı: çizgi dışındayken sapmak için hangi yöne hizalanacağı */
  _align(v, neg, pos) {
    const frac = v - Math.floor(v);
    if (this.wasMoving && (this.face === neg || this.face === pos)) {
      const passed = this.face === pos ? frac : 1 - frac;
      return passed < PLAYER.turnBack ? OPP[this.face] : this.face;
    }
    return frac < 0.5 ? neg : pos;
  }

  move(dt, want) {
    const g = this.game, w = g.world;
    const sp = g.boosts.val('speed');
    const walk = PLAYER.walk * (1 + sp);
    const dig = PLAYER.dig * (1 + sp * 0.5 + g.boosts.val('dig'));
    let time = dt;
    for (let guard = 0; time > 1e-5 && guard < 8; guard++) {
      const xi = isInt(this.x), yi = isInt(this.y);
      let d = want;
      if ((d === 1 || d === 3) && !yi) d = this._align(this.y, 0, 2);
      else if ((d === 0 || d === 2) && !xi) d = this._align(this.x, 3, 1);
      const { cx, cy, t } = edgeFrom(this.x, this.y, d);
      const nx = cx + DX[d], ny = cy + DY[d];
      if (t < 1e-4 && (!w.inside(nx, ny) || w.solid(nx, ny))) { this.setFace(d); break; }
      const open = w.openAt(cx, cy, d, Math.min(1, t + 0.02));
      const v = open ? walk : dig;
      let step = Math.min(v * time, 1 - t);
      if (open) { // açık kısım bitiyorsa oraya kadar yürü, kalanını kazarak devam eder
        const sa = w.stub[w.idx(cx, cy) * 4 + d];
        if (sa < 1 && t < sa - 1e-4) step = Math.min(step, sa - t);
      }
      const ox = this.x, oy = this.y, nt = t + step;
      if (nt >= 1 - 1e-4) {
        const fresh = !w.edgeOpen(cx, cy, d);
        this.x = nx;
        this.y = ny;
        w.openEdge(cx, cy, d);
        g.onPlayerCell(nx, ny, fresh);
      } else {
        this.x = cx + DX[d] * nt;
        this.y = cy + DY[d] * nt;
        if (!open && w.digEdge(cx, cy, d, nt)) g.render.carve(cx, cy, nx, ny); // duvar delindi: geçidin tamamı açılır
      }
      if (!open) { g.render.carve(ox, oy, this.x, this.y); this.digging = true; g.onDig(this.x, this.y); }
      time -= step / v;
      this.setFace(d);
      this.moving = true;
      if (this.dead) break;
    }
  }

  setFace(d) {
    this.face = d;
    if (d === 1) this.lookX = 1;
    else if (d === 3) this.lookX = -1;
  }

  // ---------- zıpkın / pompa ----------
  fire() {
    const g = this.game;
    const twin = g.boosts.val('twin');
    const dirs = twin === 4 ? [0, 1, 2, 3] : twin === 2 ? [this.face, OPP[this.face]] : [this.face];
    for (const dir of dirs) this.harpoons.push({ dir, len: 0.25, state: 'out', target: null });
    this.moveLock = true;
    this.pumpT = 0;
    g.audio.play('harpoon');
  }

  pump(attached) {
    const g = this.game;
    this.lastPump = 0;
    this.pumpT = 0;
    for (const h of attached) g.pumpEnemy(h.target, g.boosts.val('pump'));
  }

  release() {
    for (const h of this.harpoons) { h.state = 'back'; h.target = null; }
  }

  updateHarpoons(dt) {
    const g = this.game, w = g.world;
    const range = PLAYER.range + g.boosts.val('range');
    for (let i = this.harpoons.length - 1; i >= 0; i--) {
      const h = this.harpoons[i];
      if (h.state === 'out') {
        let adv = PLAYER.harpoonSpeed * dt;
        while (adv > 0 && h.state === 'out') {
          const st = Math.min(0.12, adv);
          adv -= st;
          const nl = h.len + st;
          const tx = this.x + DX[h.dir] * nl, ty = this.y + DY[h.dir] * nl;
          if (nl > range) { h.state = 'back'; break; }
          if (!w.lineClear(tx, ty)) { g.harpoonBlocked(tx, ty, h.dir); h.state = 'back'; break; }
          h.len = nl;
          const e = g.enemyAt(tx, ty, 0.5);
          if (e) { h.state = 'hit'; h.target = e; this.lastPump = 0; g.pumpEnemy(e, g.boosts.val('pump')); }
        }
      } else if (h.state === 'hit') {
        const e = h.target;
        if (!e || !e.alive || e.state !== 'inflated') { h.state = 'back'; h.target = null; }
        else h.len = Math.max(0.3, Math.abs(e.x - this.x) + Math.abs(e.y - this.y));
      } else {
        h.len -= 24 * dt;
        if (h.len <= 0.25) this.harpoons.splice(i, 1);
      }
    }
  }
}
