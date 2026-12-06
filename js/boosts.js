// Güçler: süre / bölüm takibi ve etki değeri. Hangi gücün ne yaptığı config.js -> BOOST_SPECS tablosunda.

import { BOOST_SPECS } from './config.js';

// Etkisi olmayan durumdaki değerler (çarpanlar 1, eklemeler 0)
const NEUTRAL = { scoreMul: 1, slow: 1, pump: 1 };

export class BoostManager {
  constructor() {
    this.active = new Map(); // id -> { tier, stage, stageKey, timer, charges }
  }

  clear() { this.active.clear(); }

  /** Yeni bölüme geçince "bölüm boyunca" güçler biter; aynı bölüm yeniden başlarsa kalır */
  onStageStart(stageKey) {
    for (const [id, b] of this.active) if (b.stage && b.stageKey !== stageKey) this.active.delete(id);
  }

  /** mode: 'stage' (bölüm boyunca) | 'short' (BOOST_SPECS.short saniye) */
  grant(id, mode, stageKey, tier) {
    const spec = BOOST_SPECS[id];
    if (!spec || spec.instant) return;
    const cur = this.active.get(id);
    const t = Math.max(tier, cur ? cur.tier : 0);
    const charges = spec.mods.shield ? spec.mods.shield[t - 1] : 0;
    if (mode === 'stage') this.active.set(id, { tier: t, stage: true, stageKey, timer: Infinity, charges });
    else if (cur && cur.stage) this.active.set(id, { ...cur, tier: t, charges: Math.max(cur.charges, charges) });
    else this.active.set(id, { tier: t, stage: false, stageKey, timer: (cur ? cur.timer : 0) + spec.short, charges });
  }

  tick(dt) {
    for (const [id, b] of this.active) {
      if (b.stage) continue;
      b.timer -= dt;
      if (b.timer <= 0) this.active.delete(id);
    }
  }

  has(id) { return this.active.has(id); }

  /** Bir etkinin şu anki değeri (etkin güç yoksa nötr değer) */
  val(mod) {
    let v = null;
    for (const [id, b] of this.active) {
      const m = BOOST_SPECS[id].mods[mod];
      if (!m) continue;
      const x = m[b.tier - 1];
      v = v === null ? x : mod === 'slow' ? Math.min(v, x) : Math.max(v, x);
    }
    return v === null ? (NEUTRAL[mod] ?? 0) : v;
  }

  /** Kalkan varsa bir hakkını harcar */
  useShield() {
    const b = this.active.get('shield');
    if (!b || b.charges <= 0) return false;
    b.charges--;
    if (b.charges <= 0) this.active.delete('shield');
    return true;
  }

  list() {
    return [...this.active.entries()].map(([id, b]) => ({ id, tier: b.tier, stage: b.stage, timer: b.timer, charges: b.charges }));
  }

  snapshot() { return this.list(); }
}
