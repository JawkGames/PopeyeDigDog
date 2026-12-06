// AdMob reklam modülü (@capacitor-community/admob).
// - Uygulamada (Capacitor): gerçek geçiş / ödüllü / ödüllü geçiş reklamları.
// - Tarayıcıda: kısa bir "TEST REKLAMI" perdesiyle simüle edilir (akış denenebilsin diye).
// Tüm kimlikler config.js -> AD_CONFIG içinde tek merkezde.

import { AD_CONFIG } from './config.js';
import { platform } from './platform.js';

const KINDS = {
  interstitial: { prepare: 'prepareInterstitial', show: 'showInterstitial', idKey: 'interstitialId', rewarded: false, simSecs: 1.4 },
  rewarded: { prepare: 'prepareRewardVideoAd', show: 'showRewardVideoAd', idKey: 'rewardedId', rewarded: true, simSecs: 2.6 },
  rewardedInterstitial: { prepare: 'prepareRewardInterstitialAd', show: 'showRewardInterstitialAd', idKey: 'rewardedInterstitialId', rewarded: true, simSecs: 1.6 },
};

class AdsManager {
  constructor() {
    this.initialized = false;
    this.ready = { interstitial: false, rewarded: false, rewardedInterstitial: false };
    this.busy = false;
    this.lastInterstitialAt = 0;
    this.lastRewardAt = 0;
    this.audio = null;
  }

  _plugin() {
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob)
      || (window.capacitorAdMob && window.capacitorAdMob.AdMob)
      || (window.capacitorStripe && window.capacitorStripe.AdMob) // eklentinin IIFE paketi bu adı kullanıyor
      || null;
  }

  async init(audio) {
    if (this.initialized) return;
    this.initialized = true;
    this.audio = audio || null;
    this.lastInterstitialAt = performance.now(); // açılışta hemen geçiş reklamı çıkmasın
    if (!platform.isNativeApp()) return;
    const AdMob = this._plugin();
    if (!AdMob) return;
    try {
      await AdMob.initialize({ initializeForTesting: AD_CONFIG.isTestMode });
      try {
        const info = await AdMob.requestConsentInfo();
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
      } catch (_) { /* izin formu gerekmiyor */ }
      Object.keys(KINDS).forEach((k) => this._prepare(k));
    } catch (err) {
      console.warn('[ads] AdMob başlatılamadı:', err);
    }
  }

  async _prepare(kind) {
    const AdMob = this._plugin();
    if (!AdMob) return;
    const k = KINDS[kind];
    try {
      await AdMob[k.prepare]({ adId: AD_CONFIG[k.idKey], isTesting: AD_CONFIG.isTestMode });
      this.ready[kind] = true;
    } catch (_) {
      this.ready[kind] = false;
    }
  }

  _muteGame(on) {
    const ctx = this.audio && this.audio.ctx;
    if (!ctx) return;
    try { on ? ctx.suspend() : ctx.resume(); } catch (_) {}
  }

  /** Tarayıcı testi için reklam perdesi */
  _simulate(kind) {
    const k = KINDS[kind];
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'sim-ad';
      const label = kind === 'interstitial' ? 'GEÇİŞ REKLAMI' : (kind === 'rewarded' ? 'ÖDÜLLÜ REKLAM (UZUN)' : 'ÖDÜLLÜ GEÇİŞ (KISA)');
      el.innerHTML = `<div class="sim-ad-box"><small>TEST</small><strong>${label}</strong><div class="sim-ad-bar"><i></i></div></div>`;
      document.body.appendChild(el);
      const bar = el.querySelector('i');
      bar.style.transition = `width ${k.simSecs}s linear`;
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = '100%'; }));
      setTimeout(() => { el.remove(); resolve(true); }, k.simSecs * 1000 + 120);
    });
  }

  async _show(kind) {
    if (this.busy) return false;
    this.busy = true;
    this._muteGame(true);
    const k = KINDS[kind];
    let ok = false;
    try {
      if (!platform.isNativeApp()) {
        ok = await this._simulate(kind);
      } else {
        const AdMob = this._plugin();
        if (AdMob) {
          if (!this.ready[kind]) await this._prepare(kind);
          if (this.ready[kind]) {
            const res = await AdMob[k.show]();
            ok = k.rewarded ? Boolean(res) : true;
          }
        }
      }
    } catch (_) {
      ok = false; // kapatıldı / gösterilemedi -> ödül yok
    } finally {
      this.ready[kind] = false;
      if (platform.isNativeApp()) this._prepare(kind);
      this._muteGame(false);
      this.busy = false;
    }
    if (ok && k.rewarded) this.lastRewardAt = performance.now();
    return ok;
  }

  /** Bölüm sonu geçiş reklamı (bekleme süresine uyar). Gösterildiyse true. */
  async maybeInterstitial() {
    const now = performance.now();
    if (now - this.lastInterstitialAt < AD_CONFIG.interstitialCooldown * 1000) return false;
    if (now - this.lastRewardAt < AD_CONFIG.afterRewardQuiet * 1000) return false;
    const shown = await this._show('interstitial');
    if (shown) this.lastInterstitialAt = performance.now();
    return shown;
  }

  /** Uzun ödüllü reklam. Ödül kazanıldıysa true. */
  showRewarded() { return this._show('rewarded'); }

  /** Kısa ödüllü geçiş reklamı. Ödül kazanıldıysa true. */
  showRewardedInterstitial() { return this._show('rewardedInterstitial'); }
}

export const ads = new AdsManager();
