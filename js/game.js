// Oyun mantığı: bölüm kurulumu, puan, çarpışmalar, güç düşürme, ölüm / devam kuralları.

import {
  DX, DY, PLAYER, ROCK, HURRY, LAYER_OF_ROW, POP_SCORES, ROCK_SCORES, TNT_SCORE, EXTRA_LIFE_FIRST, EXTRA_LIFE_EVERY,
  LEVEL_COUNT, STAGES_PER_WORLD, AD_TIER, BOOST_SPECS, ENEMY_SPECS,
} from './config.js';
import { generateLevel } from './levelgen.js';
import { Player } from './player.js';
import { Enemy } from './enemy.js';
import { Rock } from './rock.js';
import { BoostManager } from './boosts.js';
import { KIND, isInt, EPS } from './world.js';
import { ENEMY_COLORS } from './cizim/dusmanlar.js';

const INF = 9999;

export class Game {
  constructor(deps) {
    Object.assign(this, deps); // save, audio, input, render, ui
    this.rand = Math.random;
    this.boosts = new BoostManager();
    this.player = new Player(this);
    this.state = 'menu'; // menu | intro | play | dying | clear | over | victory
    this.paused = false;
    this.time = 0;
    this.score = 0;
    this.lives = PLAYER.lives;
    this.levelNo = 1;
    this.level = null;
    this.world = null;
    this.enemies = [];
    this.rocks = [];
    this.fuses = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.treat = null;
    this.shake = 0;
  }

  get inLevel() { return this.state !== 'menu' && this.level !== null; }

  // ==================== bölüm ====================
  startRun(levelNo, score = 0, lives = PLAYER.lives) {
    this.score = score;
    this.lives = lives;
    this.nextLife = score < EXTRA_LIFE_FIRST ? EXTRA_LIFE_FIRST
      : EXTRA_LIFE_FIRST + Math.ceil((score - EXTRA_LIFE_FIRST + 1) / EXTRA_LIFE_EVERY) * EXTRA_LIFE_EVERY;
    this.boosts.clear();
    this.loadLevel(levelNo);
  }

  loadLevel(n) {
    const L = generateLevel(n, this.render.viewCols());
    this.level = L;
    this.levelNo = n;
    this.world = L.world;
    const cells = L.world.cols * L.world.rows;
    this.pdist = new Int16Array(cells);
    this.sdist = new Int16Array(cells).fill(INF);
    this.queue = new Int16Array(cells);
    this.enemies = L.enemies.map((e) => new Enemy(this, e.type, e.cx, e.cy, e.dir));
    this.rocks = L.rocks.map((r) => new Rock(this, r.cx, r.cy));
    this.fuses = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.treat = null;
    this.totalEnemies = this.enemies.length;
    this.kills = 0;
    this.dropAt = 1 + Math.floor(this.rand() * Math.min(3, this.totalEnemies));
    this.dropDone = false;
    this.rocksDropped = 0;
    this.treatDone = false;
    this.gemsTotal = L.world.gem.reduce((a, b) => a + b, 0);
    this.gemsLeft = this.gemsTotal;
    this.levelTime = 0;
    this.hurryStep = 0;
    this.fieldT = 0;
    this.magnetT = 0;
    this.dustT = 0;
    this.levelStartScore = this.score;
    this.doubled = false;
    this.clearShown = false;
    this.paused = false;
    this.player.reset(L.start.cx, L.start.cy);
    this.boosts.onStageStart(n);
    this.render.setLevel(L);
    this.computeFields();
    this.state = 'intro';
    this.stateT = 0;
    this.save.setCheckpoint({ level: n, score: this.score, lives: this.lives });
    this.audio.music(`world${L.spec.w % 4}`, 1 + L.spec.w * 0.015);
    this.ui.onLevelStart(this);
  }

  enemySpeedMul() {
    const h = this.hurryStep > 0 ? HURRY[this.hurryStep - 1].mul : 1;
    return this.level.spec.speedMul * h * this.boosts.val('slow');
  }

  aliveEnemies() { return this.enemies.filter((e) => e.alive); }

  // ==================== güncelleme ====================
  update(dt) {
    this.time += dt;
    if (!this.inLevel || this.paused) return;
    this.shake = Math.max(0, this.shake - dt);
    this.stateT += dt;
    if (this.state === 'intro') {
      if (this.stateT > 1.4) this.state = 'play';
    } else if (this.state === 'play') {
      this.playStep(dt);
    } else if (this.state === 'dying') {
      this.player.update(dt, this.input);
      for (const r of this.rocks) r.update(dt);
      if (this.stateT > 1.5) this.afterDeath();
    } else if (this.state === 'clear') {
      if (this.stateT > 1.5 && !this.clearShown) { this.clearShown = true; this.ui.showClear(this); }
    }
    this.updateFx(dt);
  }

  playStep(dt) {
    const p = this.player, w = this.world;
    this.levelTime += dt;
    this.boosts.tick(dt);
    if (this.hurryStep < HURRY.length && this.levelTime >= HURRY[this.hurryStep].at) {
      this.hurryStep++;
      if (this.hurryStep === 1) this.ui.toast('hurry');
    }

    p.update(dt, this.input);
    this.fieldT -= dt;
    if (this.fieldT <= 0) { this.fieldT = 0.18; this.computeFields(); }
    for (const e of this.enemies) if (e.alive) e.update(dt);
    for (const r of this.rocks) r.update(dt);
    this.rocks = this.rocks.filter((r) => r.alive);
    for (let i = this.fuses.length - 1; i >= 0; i--) {
      const f = this.fuses[i];
      f.t -= dt;
      if (f.t <= 0) { this.fuses.splice(i, 1); this.explode(f.cx, f.cy); }
    }

    // --- Popeye'ye dokunanlar ---
    if (!p.dead) {
      const helmet = this.boosts.val('helmet');
      for (const e of this.enemies) {
        if (!e.harmful) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < PLAYER.hit * (e.spec.small ? 0.85 : 1)) { this.killPlayer('enemy'); break; }
        const len = e.flameLen();
        if (len > 0) {
          const s = e.fireDir === 1 ? 1 : -1;
          const rel = (p.x - e.x) * s;
          if (helmet < 2 && rel > 0.2 && rel < 0.5 + len && Math.abs(p.y - e.y) < 0.55) { this.killPlayer('fire'); break; }
          for (let k = 1; k <= Math.ceil(len); k++) {
            const fx = Math.round(e.x) + s * k, fy = Math.round(e.y);
            if (w.kindAt(fx, fy) === KIND.TNT && w.inside(fx, fy)) this.igniteTNT(fx, fy, 0.6);
          }
        }
      }
      const pcx = Math.round(p.x), pcy = Math.round(p.y);
      if (!p.dead && w.kindAt(pcx, pcy) === KIND.LAVA && helmet < 3 && Math.hypot(p.x - pcx, p.y - pcy) < 0.55) this.killPlayer('lava');
    }

    // --- toplananlar ---
    if (!p.dead) {
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const k = this.pickups[i];
        k.t += dt;
        if (Math.hypot(k.x - p.x, k.y - p.y) < 0.62) { this.pickups.splice(i, 1); this.takePickup(k); }
      }
      if (this.treat) {
        this.treat.t -= dt;
        if (Math.hypot(this.treat.x - p.x, this.treat.y - p.y) < 0.62) {
          this.addScore(this.level.spec.treat.score, this.treat.x, this.treat.y, '#ffe36b');
          this.audio.play('treat');
          this.burst(this.treat.x, this.treat.y, '#ffe36b', 12, 3);
          this.treat = null;
        } else if (this.treat.t <= 0) this.treat = null;
      }
      const mag = this.boosts.val('magnet');
      this.magnetT -= dt;
      if (mag > 0 && this.gemsLeft > 0 && this.magnetT <= 0) {
        this.magnetT = 0.12;
        for (let cy = 1; cy < w.rows; cy++) for (let cx = 0; cx < w.cols; cx++) {
          if (w.gem[w.idx(cx, cy)] && Math.hypot(cx - p.x, cy - p.y) <= mag) { this.collectGem(cx, cy); cy = w.rows; break; }
        }
      }
    }

    // --- bölüm sonu / son düşman kaçışı ---
    this.enemies = this.enemies.filter((e) => e.alive);
    if (this.state !== 'play') return;
    if (!this.enemies.length) { this.winLevel(); return; }
    if (this.enemies.length === 1 && this.totalEnemies > 1) {
      const e = this.enemies[0];
      if (!e.flee && e.state !== 'squash') { e.flee = true; e.ghostCd = Math.min(e.ghostCd, 2); this.computeFields(); this.ui.toast('lastOne'); }
    }
  }

  /** Tünel ağında oyuncuya (pdist) ve yeryüzüne (sdist) uzaklık alanları */
  computeFields() {
    const w = this.world, p = this.player, q = this.queue;
    const run = (field, sources) => {
      field.fill(INF);
      let head = 0, tail = 0;
      for (const s of sources) { if (field[s] !== 0) { field[s] = 0; q[tail++] = s; } }
      while (head < tail) {
        const i = q[head++], cx = i % w.cols, cy = (i / w.cols) | 0, v = field[i] + 1;
        for (let d = 0; d < 4; d++) {
          if (!w.edgeOpen(cx, cy, d)) continue;
          const j = w.idx(cx + DX[d], cy + DY[d]);
          if (field[j] <= v || w.kind[j] === KIND.LAVA) continue;
          field[j] = v;
          q[tail++] = j;
        }
      }
    };
    const src = [];
    const xi = isInt(p.x), yi = isInt(p.y);
    if (xi && yi) src.push(w.idx(Math.round(p.x), Math.round(p.y)));
    else {
      const d = yi ? 1 : 2;
      const cx = yi ? Math.floor(p.x) : Math.round(p.x), cy = yi ? Math.round(p.y) : Math.floor(p.y);
      const t = yi ? p.x - cx : p.y - cy;
      const a = w.idx(cx, cy), b = w.idx(cx + DX[d], cy + DY[d]);
      if (t <= w.stub[a * 4 + d] + EPS) src.push(a);
      if (1 - t <= w.stub[b * 4 + (d === 1 ? 3 : 0)] + EPS) src.push(b);
    }
    run(this.pdist, src);
    if (this.enemies.some((e) => e.flee)) {
      const top = [];
      for (let x = 0; x < w.cols; x++) top.push(x);
      run(this.sdist, top);
    }
  }

  // ==================== puan ====================
  addScore(points, x, y, color = '#ffffff') {
    const pts = Math.round((points * this.boosts.val('scoreMul')) / 10) * 10;
    this.score += pts;
    if (x !== undefined) this.popups.push({ x, y, text: String(pts), t: 0, color });
    while (this.score >= this.nextLife) {
      this.nextLife += EXTRA_LIFE_EVERY;
      this.gainLife();
    }
    this.save.setHiScore(this.score);
  }

  gainLife() {
    if (this.lives >= PLAYER.maxLives) return;
    this.lives++;
    this.audio.play('life');
    this.ui.toast('extraLife');
  }

  // ==================== düşman ====================
  enemyAt(x, y, r) {
    let best = null, bd = r;
    for (const e of this.enemies) {
      if (!e.pumpable) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  pumpEnemy(e, power) {
    if (!e || !e.pumpable) return;
    if (e.state !== 'inflated') { e.prev = e.state === 'fire' ? 'walk' : e.state; e.state = 'inflated'; }
    e.inf += power;
    e.infHold = 0;
    this.audio.play('pump', 0.85, 0.85 + 0.6 * Math.min(1, e.inf / e.spec.need));
    if (e.inf >= e.spec.need) this.popEnemy(e);
  }

  popEnemy(e) {
    const p = this.player;
    const row = Math.max(0, Math.min(LAYER_OF_ROW.length - 1, Math.round(e.y)));
    let pts = POP_SCORES[LAYER_OF_ROW[row]] * e.spec.score;
    if (e.spec.fire && Math.abs(p.y - e.y) < 0.5) pts *= 2; // ateş püskürteni yandan patlatmak 2 kat
    this.audio.play('pop');
    this.killEnemy(e, pts, 'pop');
  }

  killEnemy(e, pts, how) {
    if (!e.alive) return;
    e.alive = false;
    this.kills++;
    this.addScore(pts, e.x, e.y - 0.3, '#fff3a8');
    this.burst(e.x, e.y, ENEMY_COLORS[e.type] || '#ffffff', how === 'pop' ? 16 : 10, 4);
    const c = this.nearestOpenCell(e.x, e.y);
    if (how === 'pop' && e.spec.split && ENEMY_SPECS[e.spec.split]) {
      for (const dir of [1, 3]) {
        const k = new Enemy(this, e.spec.split, c.cx, c.cy, dir);
        k.state = 'inflated';
        k.prev = 'walk';
        k.inf = 1;
        this.enemies.push(k);
      }
      this.totalEnemies += 2;
    }
    if (!this.dropDone && this.kills >= this.dropAt) {
      this.dropDone = true;
      this.pickups.push({ x: c.cx, y: c.cy, id: this.level.spec.drop.id, tier: this.level.spec.drop.tier, t: 0 });
    }
  }

  enemyEscaped(e) {
    e.alive = false;
  }

  nearestOpenCell(x, y) {
    const w = this.world;
    const cand = [[Math.round(x), Math.round(y)], [Math.floor(x), Math.floor(y)], [Math.ceil(x), Math.ceil(y)], [Math.floor(x), Math.ceil(y)], [Math.ceil(x), Math.floor(y)]];
    for (const [cx, cy] of cand) if (w.isDug(cx, cy) && w.kindAt(cx, cy) !== KIND.LAVA) return { cx, cy };
    return this.level.start;
  }

  // ==================== kaya / TNT ====================
  rockLanded(rock) {
    const n = rock.carried.length;
    this.audio.play('crash');
    this.shake = 0.25;
    this.burst(rock.x, rock.y + 0.2, '#9aa0a8', 12, 3.5);
    if (n) {
      const pts = ROCK_SCORES[Math.min(n, ROCK_SCORES.length - 1)];
      rock.carried.forEach((e, i) => this.killEnemy(e, i === 0 ? pts : 0, 'rock'));
    }
    this.rocksDropped++;
    if (!this.treatDone && this.rocksDropped >= ROCK.treatAfter) {
      this.treatDone = true;
      this.treat = { x: this.level.start.cx, y: this.level.start.cy, t: ROCK.treatTime };
      this.audio.play('pickup', 0.6);
    }
  }

  harpoonBlocked(tx, ty, dir) {
    const cx = Math.round(tx + DX[dir] * 0.4), cy = Math.round(ty + DY[dir] * 0.4);
    if (this.world.inside(cx, cy) && this.world.kindAt(cx, cy) === KIND.TNT) this.igniteTNT(cx, cy, 1.1);
  }

  igniteTNT(cx, cy, delay) {
    if (this.fuses.some((f) => f.cx === cx && f.cy === cy)) return;
    this.fuses.push({ cx, cy, t: delay, max: delay });
    if (delay > 0.5) this.audio.play('fuse', 0.5, 2.6);
  }

  explode(cx, cy) {
    const w = this.world;
    w.kind[w.idx(cx, cy)] = KIND.DIRT;
    const hit = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy;
      if (!w.inside(x, y) || y < 1) continue;
      const j = w.idx(x, y);
      if (w.kind[j] === KIND.STONE) continue;
      if (w.rock[j]) { const r = this.rocks.find((k) => k.cx === x && k.cy === y && k.state !== 'fall'); if (r) r.destroy(); }
      if (w.kind[j] === KIND.TNT) { this.igniteTNT(x, y, 0.25); continue; }
      if (w.gem[j]) this.collectGem(x, y);
      w.dug[j] = 1;
      hit.push(j);
    }
    for (const j of hit) {
      const x = j % w.cols, y = (j / w.cols) | 0;
      if (hit.includes(j + 1) && x + 1 < w.cols) w.openEdge(x, y, 1);
      if (hit.includes(j + w.cols)) w.openEdge(x, y, 2);
    }
    this.render.rebuild();
    this.audio.play('boom');
    this.shake = 0.45;
    this.burst(cx, cy, '#ffb347', 26, 7);
    this.burst(cx, cy, '#5b4636', 18, 5);
    this.flash = { x: cx, y: cy, t: 0 };
    for (const e of this.enemies) {
      if (e.alive && Math.abs(e.x - cx) < 1.5 && Math.abs(e.y - cy) < 1.5) this.killEnemy(e, TNT_SCORE * e.spec.score, 'tnt');
    }
    const p = this.player;
    if (Math.abs(p.x - cx) < 1.45 && Math.abs(p.y - cy) < 1.45) this.killPlayer('tnt');
    this.computeFields();
  }

  // ==================== Popeye olayları ====================
  onPlayerCell(cx, cy) {
    const w = this.world, i = w.idx(cx, cy), p = this.player;
    if (w.gem[i]) this.collectGem(cx, cy);
    if (w.kind[i] === KIND.PIPE && w.pipeTo[i] >= 0) {
      if (!p.warped) {
        const j = w.pipeTo[i];
        this.burst(cx, cy, '#9be8ff', 10, 3);
        p.x = j % w.cols;
        p.y = (j / w.cols) | 0;
        p.warped = true;
        p.invuln = Math.max(p.invuln, 0.6);
        this.burst(p.x, p.y, '#9be8ff', 10, 3);
        this.audio.play('warp');
      }
    } else p.warped = false;
  }

  onDig(x, y) {
    if (this.time - this.dustT < 0.07) return;
    this.dustT = this.time;
    const row = Math.max(1, Math.min(LAYER_OF_ROW.length - 1, Math.round(y)));
    const c = this.level.spec.world.strata[LAYER_OF_ROW[row]];
    this.particles.push({ x: x + (this.rand() - 0.5) * 0.4, y: y + 0.2, vx: (this.rand() - 0.5) * 2, vy: -1 - this.rand() * 1.5, t: 0, max: 0.45, color: c, size: 0.07 + this.rand() * 0.05, grav: 7 });
  }

  onEnemyDug() { /* yengeç kazdıkça alanlar bir sonraki hesapta güncellenir */ }

  collectGem(cx, cy) {
    const w = this.world, i = w.idx(cx, cy);
    if (!w.gem[i]) return;
    w.gem[i] = 0;
    this.gemsLeft--;
    this.addScore(100 + 50 * this.level.spec.w, cx, cy, this.level.spec.world.gem);
    this.audio.play('gem', 0.7, 1 + (this.gemsTotal - this.gemsLeft) * 0.04);
    this.burst(cx, cy, this.level.spec.world.gem, 8, 3);
    if (this.gemsLeft === 0 && this.gemsTotal > 0) { this.addScore(1000, this.player.x, this.player.y - 0.6, '#ffe36b'); this.ui.toast('allGems'); }
  }

  takePickup(k) {
    this.audio.play('pickup');
    this.burst(k.x, k.y, '#ffe36b', 16, 4);
    if (BOOST_SPECS[k.id].instant) this.gainLife();
    else this.boosts.grant(k.id, 'stage', this.levelNo, k.tier);
    this.ui.toastBoost(k.id);
  }

  /** Reklamla alınan güç. long = uzun ödüllü (bölüm boyunca), değilse kısa süreli */
  grantAdBoost(id, long) {
    if (BOOST_SPECS[id].instant) this.gainLife();
    else this.boosts.grant(id, long ? 'stage' : 'short', this.levelNo, AD_TIER);
    this.audio.play('pickup');
  }

  killPlayer(cause) {
    const p = this.player;
    if (this.state !== 'play' || p.dead || p.invuln > 0) return false;
    if (this.boosts.useShield()) {
      p.invuln = 1.6;
      this.audio.play('shield');
      this.burst(p.x, p.y, '#9be8ff', 14, 4);
      return false;
    }
    p.dead = true;
    p.deadT = 0;
    p.squashed = cause === 'rock';
    p.burnt = cause === 'fire' || cause === 'lava' || cause === 'tnt';
    p.release();
    this.state = 'dying';
    this.stateT = 0;
    this.audio.setMoving(false);
    this.audio.play('die');
    return true;
  }

  afterDeath() {
    this.lives--;
    if (this.lives <= 0) {
      this.state = 'over';
      this.save.clearCheckpoint();
      this.audio.stopMusic();
      this.audio.play('gameover');
      this.ui.showGameOver(this);
    } else this.respawn();
  }

  respawn() {
    const s = this.level.start;
    this.player.reset(s.cx, s.cy);
    for (const e of this.enemies) if (e.alive && e.state !== 'squash') { const flee = e.flee; e.toHome(); e.flee = flee; }
    this.state = 'intro';
    this.stateT = 0.5;
  }

  // ---- oyun bitti seçenekleri ----
  /** Uzun reklam: öldüğün yerden aynen devam */
  reviveHere() {
    const p = this.player, w = this.world;
    this.lives = 1;
    p.dead = false;
    p.squashed = false;
    p.burnt = false;
    p.harpoons.length = 0;
    p.invuln = 3.2;
    if (w.kindAt(Math.round(p.x), Math.round(p.y)) === KIND.LAVA) { const s = this.level.start; p.x = s.cx; p.y = s.cy; }
    this.state = 'play';
    this.save.setCheckpoint({ level: this.levelNo, score: this.levelStartScore, lives: 1 });
    this.audio.music(`world${this.level.spec.w % 4}`, 1 + this.level.spec.w * 0.015);
  }

  /** Kısa reklam: bölümün başından, 1 canla */
  restartStage() {
    this.score = this.levelStartScore;
    this.lives = 1;
    this.loadLevel(this.levelNo);
  }

  /** Reklamsız: ulaşılan dünyanın ilk bölümünden, sıfırdan */
  restartWorld() {
    const first = Math.floor((this.levelNo - 1) / STAGES_PER_WORLD) * STAGES_PER_WORLD + 1;
    this.startRun(first);
  }

  // ---- bölüm sonu ----
  winLevel() {
    this.state = 'clear';
    this.stateT = 0;
    this.player.release();
    this.audio.setMoving(false);
    this.audio.stopMusic();
    this.audio.play('clear');
    this.save.levelDone(this.levelNo, this.score - this.levelStartScore);
    if (this.levelNo < LEVEL_COUNT) this.save.setCheckpoint({ level: this.levelNo + 1, score: this.score, lives: this.lives });
    else this.save.clearCheckpoint();
  }

  /** Bölüm puanını ikiye katlar (uzun reklam ödülü) */
  doubleStageScore() {
    if (this.doubled) return;
    this.doubled = true;
    this.score += this.score - this.levelStartScore;
    this.save.setHiScore(this.score);
    this.save.levelDone(this.levelNo, this.score - this.levelStartScore);
    if (this.levelNo < LEVEL_COUNT) this.save.setCheckpoint({ level: this.levelNo + 1, score: this.score, lives: this.lives });
  }

  nextLevel() {
    if (this.levelNo >= LEVEL_COUNT) {
      this.state = 'victory';
      this.audio.play('victory');
      this.ui.showVictory(this);
    } else this.loadLevel(this.levelNo + 1);
  }

  toMenu() {
    this.state = 'menu';
    this.level = null;
    this.audio.setMoving(false);
  }

  // ==================== efektler ====================
  burst(x, y, color, count, power) {
    for (let i = 0; i < count; i++) {
      const a = this.rand() * Math.PI * 2, s = power * (0.35 + this.rand() * 0.65);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, t: 0, max: 0.45 + this.rand() * 0.4, color, size: 0.06 + this.rand() * 0.08, grav: 9 });
    }
  }

  updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.t += dt;
      if (q.t >= q.max) { this.particles.splice(i, 1); continue; }
      q.vy += q.grav * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const q = this.popups[i];
      q.t += dt;
      if (q.t >= 1.1) this.popups.splice(i, 1);
    }
    if (this.flash) { this.flash.t += dt; if (this.flash.t > 0.3) this.flash = null; }
  }
}
