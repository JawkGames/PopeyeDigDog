// Arayüz (HTML katmanı): ana menü, HUD, duraklatma, güç menüsü, bölüm sonu, oyun bitti, dil penceresi.
// Tüm pencereler tek "panel" kalıbından açılır; düğmeler data-act ile ACTIONS tablosuna bağlanır.

import { BOOST_SPECS, LEVEL_COUNT, STAGES_PER_WORLD, WORLDS, META, stageLabel } from './config.js';
import { LANGUAGES } from './lang/index.js';
import { ads } from './ads.js';
import { platform } from './platform.js';
import { drawBoostIcon } from './cizim/nesneler.js';
import { drawPopeyeHead } from './cizim/popeye.js';
import { drawEnemy } from './cizim/dusmanlar.js';
import { prep } from './cizim/lib.js';
import { itemURL, hasSprite } from './sprites.js';

const $ = (id) => document.getElementById(id);
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const SPK = '<path d="M3 9v6h4l5 4V5L7 9H3z"/>';
const W1 = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"';
const ICON = {
  sound: [
    svg(`${SPK}<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" ${W1}/>`),
    svg(`${SPK}<path d="M19.5 6v6.6a2 2 0 1 1-1.5-1.9V6z"/><path d="M14.5 5l8 12" ${W1}/>`),
    svg(`${SPK}<path d="M16 9l5 6M21 9l-5 6" ${W1}/>`),
  ],
  pause: svg('<rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/>'),
  full: svg(`<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" ${W1}/>`),
  bolt: svg('<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>'),
  globe: svg(`<circle cx="12" cy="12" r="9" ${W1}/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" ${W1}/>`),
  film: svg('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.2v5.6l5-2.8z" fill="#fff"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${W1}/>`),
  lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
};

const urlCache = new Map();
/** Kodla çizilen ikonu resim adresine çevirir (bir kez) */
function drawnURL(key, draw) {
  if (!urlCache.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = 112; cv.height = 112;
    const c = cv.getContext('2d');
    prep(c);
    c.translate(56, 56);
    c.scale(104, 104);
    draw(c);
    let url = '';
    try { url = cv.toDataURL(); } catch (_) { /* tuvale dış kaynaklı resim çizildiyse dışa aktarılamaz */ }
    urlCache.set(key, url);
  }
  return urlCache.get(key);
}
export const boostIconURL = (id) => itemURL(id) || drawnURL(`b:${id}`, (c) => drawBoostIcon(c, id));
const lifeURL = () => (hasSprite('popeye') ? './assets/ui/popeye_bas.webp' : drawnURL('life', (c) => drawPopeyeHead(c)));
// Resimli düşman varsa hazır dosyası kullanılır (resim çizilmiş tuval dışa aktarılamaz: 'tainted canvas')
const foeURL = () => (hasSprite('mole') ? './assets/ui/dusman_mole.webp' : drawnURL('foe', (c) => drawEnemy(c, 'mole', { anim: 0 })));

export class UI {
  constructor({ save, audio, loc, input }) {
    this.save = save;
    this.audio = audio;
    this.loc = loc;
    this.input = input;
    this.game = null;
    this.panel = null;   // açık pencerenin adı
    this.hud = {};       // HUD'da en son gösterilen değerler
    this.busy = false;   // reklam gösterilirken düğmeler kilitli
    this.t = (k, v) => this.loc.t(k, v);
  }

  bind(game) {
    this.game = game;
    $('btnPause').innerHTML = ICON.pause;
    $('btnBoost').innerHTML = ICON.bolt;
    $('boostBtn').innerHTML = ICON.bolt;
    this.applyArt();
    for (const id of ['btnFs', 'btnFsMenu']) $(id).innerHTML = ICON.full;
    $('btnLang').innerHTML = ICON.globe;
    this.refreshSound();
    $('credit').textContent = `Jawk Games · v${META.surum}`;

    const on = (id, fn) => $(id).addEventListener('click', () => { this.audio.unlock(); this.audio.play('click', 0.6); fn(); });
    on('btnPlay', () => game.startRun(1));
    on('btnContinue', () => { const cp = this.save.checkpoint; if (cp) game.startRun(cp.level, cp.score, cp.lives); });
    on('btnLevels', () => this.open('levels'));
    on('btnHowto', () => this.open('howto'));
    on('btnLang', () => this.open('lang'));
    on('btnSoundMenu', () => this.cycleSound());
    on('btnSound', () => this.cycleSound());
    on('btnFs', () => this.fullscreen());
    on('btnFsMenu', () => this.fullscreen());
    on('btnPause', () => this.pause());
    on('btnBoost', () => this.openBoosts());
    on('boostBtn', () => this.openBoosts());
    $('modal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || this.busy) return;
      this.audio.unlock();
      this.audio.play('click', 0.6);
      this.act(b.dataset.act, b.dataset.arg, b.dataset.mode);
    });
    this.input.onKey = (code) => {
      if (!game.inLevel) return false;
      // test kısayolu (yalnız tarayıcı): P sonraki, O önceki bölüm
      if ((code === 'KeyP' || code === 'KeyO') && !platform.isNativeApp()) {
        const n = game.levelNo + (code === 'KeyP' ? 1 : -1);
        if (!this.panel && n >= 1 && n <= LEVEL_COUNT) game.loadLevel(n);
        return true;
      }
      if (code === 'Escape') { if (this.panel === 'pause') this.close(); else if (!this.panel) this.pause(); return true; }
      if (code === 'KeyB' && !this.panel) { this.openBoosts(); return true; }
      return false;
    };
    document.body.classList.toggle('left-hand', Boolean(this.save.settings.leftHand));
    this.applyTexts();
  }

  /** Dokunmatik tuş görselleri: hazır resim varsa o, yoksa kodla çizilen (resimler yüklenince yeniden çağrılır) */
  applyArt() {
    const art = { pump: itemURL('btn_pump'), bolt: itemURL('btn_bolt'), base: itemURL('joy_base'), knob: itemURL('joy_knob') };
    $('pumpBtn').innerHTML = `<img alt="" src="${art.pump || boostIconURL('pump')}">`;
    $('pumpBtn').classList.toggle('art', Boolean(art.pump));
    if (art.bolt) { $('boostBtn').innerHTML = `<img alt="" src="${art.bolt}">`; $('boostBtn').classList.add('art'); }
    if (art.base) { $('joyBase').style.backgroundImage = `url(${art.base})`; $('joyBase').classList.add('art'); }
    if (art.knob) { $('joyKnob').style.backgroundImage = `url(${art.knob})`; $('joyKnob').classList.add('art'); }
  }

  applyTexts() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
  }

  // ==================== ortak ====================
  refreshSound() {
    const s = this.audio.soundState;
    $('btnSound').innerHTML = ICON.sound[s];
    $('btnSoundMenu').innerHTML = ICON.sound[s];
  }

  cycleSound() {
    this.audio.cycleSound();
    this.save.touch();
    this.refreshSound();
  }

  /** Tam ekran (yalnızca tarayıcıda görünür; yatayda kilitlemeyi dener) */
  fullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) { /* desteklenmiyor */ } }).catch(() => {});
  }

  toast(key, vars) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = this.t(key, vars);
    $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  toastBoost(id) { this.toast('got', { x: this.t(`b.${id}.0`) }); }

  banner(lines, ms) {
    const el = $('banner');
    el.innerHTML = lines.map((l, i) => `<div class="b${i}">${l}</div>`).join('');
    el.classList.remove('hidden', 'show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => el.classList.add('hidden'), ms);
  }

  // ==================== ekranlar ====================
  showMenu() {
    this.close(true);
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    $('banner').classList.add('hidden');
    $('menu').classList.remove('hidden');
    $('btnContinue').classList.toggle('hidden', !this.save.checkpoint);
    $('menuGrid').classList.toggle('single', !this.save.checkpoint);
    this.game.toMenu();
    this.audio.music('menu');
  }

  onLevelStart(g) {
    this.close(true);
    $('menu').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('touch').classList.remove('hidden');
    this.hud = {};
    const w = g.level.spec.w;
    this.banner([`${this.t('world')} ${w + 1} · ${this.t(`w.${w}`)}`, stageLabel(g.levelNo), this.t('ready')], 1500);
  }

  updateHud(g) {
    const h = this.hud;
    if (h.score !== g.score) { h.score = g.score; $('hudScore').textContent = g.score.toLocaleString('en-US'); }
    if (h.best !== this.save.hiScore) { h.best = this.save.hiScore; $('hudBest').textContent = `${this.t('best')} ${this.save.hiScore.toLocaleString('en-US')}`; }
    if (h.lives !== g.lives) {
      h.lives = g.lives;
      $('hudLives').innerHTML = `<img alt="" src="${lifeURL()}">`.repeat(Math.max(0, g.lives));
    }
    if (h.stage !== g.levelNo) { h.stage = g.levelNo; $('hudStage').textContent = stageLabel(g.levelNo); }
    const left = g.enemies.length;
    if (h.left !== left) { h.left = left; $('hudLeft').innerHTML = `<img alt="" src="${foeURL()}">${left}`; }
    const list = g.boosts.list();
    const sig = list.map((b) => `${b.id}${b.tier}${b.stage ? 's' : Math.ceil(b.timer)}${b.charges}`).join('|');
    if (h.boosts !== sig) {
      h.boosts = sig;
      $('hudBoosts').innerHTML = list.map((b) => `<div class="chip"><img alt="" src="${boostIconURL(b.id)}"><span>${b.stage ? '∞' : Math.ceil(b.timer)}${b.charges > 1 ? ` ×${b.charges}` : ''}</span></div>`).join('');
    }
  }

  // ==================== pencereler ====================
  open(name, html) {
    this.panel = name;
    const body = html || this[`_${name}`]();
    $('panel').className = `panel p-${name}`;
    $('panel').innerHTML = body;
    $('modal').classList.remove('hidden');
    if (this.game.inLevel) this.game.paused = true;
  }

  close(silent) {
    if (!this.panel && silent) return;
    this.panel = null;
    $('modal').classList.add('hidden');
    $('panel').innerHTML = '';
    if (this.game && this.game.inLevel) this.game.paused = false;
  }

  pause() {
    const g = this.game;
    if (!g.inLevel || this.panel || (g.state !== 'play' && g.state !== 'intro')) return;
    this.open('pause');
  }

  openBoosts() {
    const g = this.game;
    if (!g.inLevel || this.panel || (g.state !== 'play' && g.state !== 'intro')) return;
    this.open('boosts');
  }

  _head(title, closable = true) {
    return `<div class="head"><h2>${title}</h2>${closable ? `<button class="ico x" data-act="close">${ICON.close}</button>` : ''}</div>`;
  }

  _pause() {
    const t = this.t;
    return `${this._head(t('paused'), false)}
      <div class="stack">
        <button class="btn big" data-act="close">${t('resume')}</button>
        <button class="btn" data-act="restart">${t('restart')}</button>
        <button class="btn" data-act="menu">${t('menu')}</button>
        <button class="btn ghost" data-act="left">${this.save.settings.leftHand ? '☑' : '☐'} ${t('leftHand')}</button>
      </div>`;
  }

  _boosts() {
    const t = this.t, g = this.game;
    const active = new Map(g.boosts.list().map((b) => [b.id, b]));
    const cards = Object.keys(BOOST_SPECS).map((id) => {
      const spec = BOOST_SPECS[id], a = active.get(id);
      const state = a ? `<span class="on">${t('active')} · ${a.stage ? t('forStage') : t('secs', { n: Math.ceil(a.timer) })}</span>` : '';
      const btns = spec.instant
        ? `<button class="btn ad" data-act="boost" data-arg="${id}" data-mode="long">${ICON.film}<span>+1</span></button>`
        : `<button class="btn ad" data-act="boost" data-arg="${id}" data-mode="long">${ICON.film}<span>${t('forStage')}</span></button>
           <button class="btn ad short" data-act="boost" data-arg="${id}" data-mode="short">${ICON.play}<span>${t('secs', { n: spec.short })}</span></button>`;
      return `<div class="card${a ? ' active' : ''}"><img alt="" src="${boostIconURL(id)}">
        <div class="info"><b>${t(`b.${id}.0`)}</b><p>${t(`b.${id}.1`)}</p>${state}</div><div class="acts">${btns}</div></div>`;
    }).join('');
    return `${this._head(t('boosts'))}<p class="hint">${ICON.film} ${t('adLong')} · ${ICON.play} ${t('adShort')} — ${t('boostHint')}</p><div class="cards">${cards}</div>`;
  }

  _levels() {
    const t = this.t, un = this.save.unlocked;
    let html = this._head(t('levels'));
    html += '<div class="worlds">';
    WORLDS.forEach((W, w) => {
      html += `<div class="wrow"><div class="wname" style="background:${W.strata[1]}">${w + 1} · ${t(`w.${w}`)}</div><div class="wst">`;
      for (let s = 0; s < STAGES_PER_WORLD; s++) {
        const n = w * STAGES_PER_WORLD + s + 1, locked = n > un;
        html += locked ? `<button class="lv locked" disabled>${ICON.lock}</button>` : `<button class="lv" data-act="level" data-arg="${n}">${stageLabel(n)}</button>`;
      }
      html += '</div></div>';
    });
    return `${html}</div>`;
  }

  _howto() {
    const t = this.t;
    const pics = ['dig', 'pump', 'helmet', 'slow', 'score2', 'shield'];
    return `${this._head(t('howto'))}<ol class="how">${pics.map((p, i) => `<li><img alt="" src="${boostIconURL(p)}"><span>${t(`h.${i}`)}</span></li>`).join('')}</ol>`;
  }

  _lang() {
    const cur = this.loc.lang;
    return `${this._head(this.t('language'))}<div class="langs">${LANGUAGES.map((l) => `<button class="lang${l.code === cur ? ' cur' : ''}" data-act="lang" data-arg="${l.code}"><i>${l.flag}</i>${l.name}</button>`).join('')}</div>`;
  }

  showClear(g) {
    const t = this.t, w = g.level.spec.w;
    const rows = () => `<div class="rows"><div><span>${t('stageScore')}</span><b>${(g.score - g.levelStartScore).toLocaleString('en-US')}</b></div>
      <div><span>${t('total')}</span><b>${g.score.toLocaleString('en-US')}</b></div></div>`;
    this.open('clear', `${this._head(t('clear'), false)}<div class="sub">${t('world')} ${w + 1} · ${t(`w.${w}`)} · ${stageLabel(g.levelNo)}</div>
      <div id="clrRows">${rows()}</div>
      <div class="stack">
        ${g.score > g.levelStartScore ? `<button class="btn ad" data-act="x2">${ICON.film}<span>${t('x2')}</span><small>${t('adLong')}</small></button>` : ''}
        <button class="btn big" data-act="next">${g.levelNo >= LEVEL_COUNT ? '★' : t('next')}</button>
      </div>`);
    this._rows = rows;
  }

  showGameOver(g) {
    const t = this.t;
    this.open('over', `${this._head(t('gameover'), false)}<div class="sub">${t('score')} ${g.score.toLocaleString('en-US')} · ${t('stage')} ${stageLabel(g.levelNo)}</div>
      <div class="stack">
        <button class="btn ad big" data-act="here">${ICON.film}<span>${t('contHere')}</span><small>${t('adLong')}</small></button>
        <button class="btn ad short" data-act="stage">${ICON.play}<span>${t('contStage')}</span><small>${t('adShort')}</small></button>
        <button class="btn" data-act="world"><span>${t('contWorld')}</span><small>${t('noAd')}</small></button>
        <button class="btn ghost" data-act="menu">${t('menu')}</button>
      </div>`);
  }

  showVictory(g) {
    const t = this.t;
    this.open('victory', `${this._head(t('victory'), false)}<div class="sub">${t('victorySub')}</div>
      <div class="rows"><div><span>${t('total')}</span><b>${g.score.toLocaleString('en-US')}</b></div></div>
      <div class="stack"><button class="btn big" data-act="again">${t('playAgain')}</button><button class="btn" data-act="menu">${t('menu')}</button></div>`);
  }

  // ==================== düğme eylemleri ====================
  /** Ödüllü reklam gösterir; ödül kazanıldıysa true */
  async reward(long) {
    this.busy = true;
    $('modal').classList.add('busy');
    const ok = await (long ? ads.showRewarded() : ads.showRewardedInterstitial());
    this.busy = false;
    $('modal').classList.remove('busy');
    if (!ok) this.toast('adFail');
    return ok;
  }

  async act(name, arg, mode) {
    const g = this.game;
    switch (name) {
      case 'close': this.close(); break;
      case 'menu': this.showMenu(); break;
      case 'restart': this.close(); g.score = g.levelStartScore; g.loadLevel(g.levelNo); break;
      case 'left':
        this.save.settings.leftHand = !this.save.settings.leftHand;
        this.save.touch();
        document.body.classList.toggle('left-hand', this.save.settings.leftHand);
        this.open('pause');
        break;
      case 'level': g.startRun(Number(arg)); break;
      case 'again': g.startRun(1); break;
      case 'lang':
        if (await this.loc.setLanguage(arg)) { this.save.settings.lang = arg; this.save.touch(); this.applyTexts(); this.hud = {}; }
        this.close();
        break;
      case 'boost':
        if (await this.reward(mode === 'long')) { g.grantAdBoost(arg, mode === 'long'); this.toastBoost(arg); }
        if (this.panel === 'boosts') this.open('boosts');
        break;
      case 'x2':
        if (await this.reward(true)) { g.doubleStageScore(); const b = $('panel').querySelector('[data-act="x2"]'); if (b) b.remove(); $('clrRows').innerHTML = this._rows(); }
        break;
      case 'next':
        this.busy = true;
        await ads.maybeInterstitial();
        this.busy = false;
        this.close(true);
        g.nextLevel();
        break;
      case 'here': if (await this.reward(true)) { this.close(true); g.reviveHere(); } break;
      case 'stage': if (await this.reward(false)) { this.close(true); g.restartStage(); } break;
      case 'world': this.close(true); g.restartWorld(); break;
      default: break;
    }
  }
}

