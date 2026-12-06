// Girdi: klavye (oklar / WASD + boşluk) ve dokunmatik (iki parçalı joystick + pompa düğmesi).
// Joystick: ilk basılan yer sabit taban olur, içteki top parmakla kayar; baskın eksene göre yön verir.
// Dokunmatik tuşlar bilgisayarda / tarayıcıda da görünür ve fareyle de çalışır.

const KEY_DIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const KEY_PUMP = new Set(['Space', 'KeyJ', 'KeyZ', 'KeyX', 'Enter']);
const DEAD = 0.28; // joystick ölü bölgesi (taban yarıçapına oran)

export class Input {
  constructor() {
    this.pumpHeld = false;
    this.pumpPressed = false;
    this.held = [];      // basılı yön tuşları (son basılan geçerli)
    this.joyDir = -1;
    this.joyId = null;
    this.pumpIds = new Set();
    this.onKey = null;   // (code) => bool : oyun dışı kısayollar (duraklat, güç menüsü)
    window.addEventListener('keydown', (e) => this._key(e, true));
    window.addEventListener('keyup', (e) => this._key(e, false));
    window.addEventListener('blur', () => this.reset());
  }

  get dir() {
    if (this.joyDir >= 0) return this.joyDir;
    return this.held.length ? this.held[this.held.length - 1] : -1;
  }

  reset() {
    this.held.length = 0;
    this.pumpHeld = false;
    this.pumpPressed = false;
    this.pumpIds.clear();
    this._joyEnd();
  }

  endFrame() { this.pumpPressed = false; }

  _key(e, down) {
    if (e.code in KEY_DIR) {
      const d = KEY_DIR[e.code];
      this.held = this.held.filter((x) => x !== d);
      if (down) this.held.push(d);
      e.preventDefault();
    } else if (KEY_PUMP.has(e.code)) {
      if (e.target && /BUTTON|INPUT/.test(e.target.tagName) && e.code === 'Enter') return;
      if (down && !e.repeat) this.pumpPressed = true;
      this.pumpHeld = down;
      e.preventDefault();
    } else if (down && !e.repeat && this.onKey && this.onKey(e.code)) e.preventDefault();
  }

  /** Dokunmatik öğeleri bağlar */
  attach({ zone, base, knob, pump }) {
    this.zone = zone;
    this.base = base;
    this.knob = knob;
    const opt = { passive: false };
    zone.addEventListener('pointerdown', (e) => {
      if (this.joyId !== null) return;
      e.preventDefault();
      this.joyId = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch (_) { /* yok say */ }
      const r = zone.getBoundingClientRect(), br = base.offsetWidth / 2;
      this.cx = Math.max(br, Math.min(r.width - br, e.clientX - r.left));
      this.cy = Math.max(br, Math.min(r.height - br, e.clientY - r.top));
      base.style.left = `${this.cx}px`;
      base.style.top = `${this.cy}px`;
      base.classList.add('on');
      this._joyMove(e);
    }, opt);
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.joyId) { e.preventDefault(); this._joyMove(e); } }, opt);
    const end = (e) => { if (e.pointerId === this.joyId) this._joyEnd(); };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);

    pump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.pumpIds.add(e.pointerId);
      try { pump.setPointerCapture(e.pointerId); } catch (_) { /* yok say */ }
      this.pumpPressed = true;
      this.pumpHeld = true;
      pump.classList.add('on');
    }, opt);
    const up = (e) => {
      this.pumpIds.delete(e.pointerId);
      if (!this.pumpIds.size) { this.pumpHeld = false; pump.classList.remove('on'); }
    };
    pump.addEventListener('pointerup', up);
    pump.addEventListener('pointercancel', up);
    pump.addEventListener('contextmenu', (e) => e.preventDefault());
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _joyMove(e) {
    const r = this.zone.getBoundingClientRect(), br = this.base.offsetWidth / 2;
    let dx = e.clientX - r.left - this.cx, dy = e.clientY - r.top - this.cy;
    const l = Math.hypot(dx, dy);
    if (l > br) { dx = (dx / l) * br; dy = (dy / l) * br; }
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (l < br * DEAD) this.joyDir = -1;
    else this.joyDir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  }

  _joyEnd() {
    this.joyId = null;
    this.joyDir = -1;
    if (this.base) {
      this.base.classList.remove('on');
      this.base.style.left = '';
      this.base.style.top = '';
      this.knob.style.transform = '';
    }
  }
}
