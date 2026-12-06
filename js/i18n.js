// Çok dilli metin sistemi. Diller js/lang/index.js listesinde, metinler js/lang/<kod>.js içinde.
// İngilizce hep yüklüdür; seçilen dil dosyası gerektiğinde indirilir. Eksik anahtar İngilizceden gösterilir.

import EN from './lang/en.js';
import { LANGUAGES, LANG_CODES } from './lang/index.js';

const cache = { en: EN };

export class Localization {
  constructor(lang = 'en') {
    this.lang = 'en';
    this._want = LANG_CODES.includes(lang) ? lang : 'en';
  }

  init() { return this.setLanguage(this._want); }

  /** Dili değiştirir (dosyası yoksa indirir). Başarılıysa true döner. */
  async setLanguage(lang) {
    if (!LANG_CODES.includes(lang)) return false;
    if (!cache[lang]) {
      try {
        cache[lang] = (await import(`./lang/${lang}.js`)).default;
      } catch (err) {
        console.warn('[PopeyeDigDog] Dil yüklenemedi:', lang, err);
        return false;
      }
    }
    this.lang = lang;
    document.documentElement.lang = lang;
    document.body.classList.toggle('rtl', Boolean(this.info().rtl));
    return true;
  }

  info(code = this.lang) { return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0]; }

  /** Metin; {n} gibi yer tutucular vars ile doldurulur */
  t(key, vars) {
    const parts = key.split('.');
    const get = (root) => parts.reduce((cur, p) => (cur && Object.prototype.hasOwnProperty.call(cur, p) ? cur[p] : undefined), root);
    let v = get(cache[this.lang]);
    if (v === undefined) v = get(EN);
    if (v === undefined) return key;
    if (vars) for (const k of Object.keys(vars)) v = v.split(`{${k}}`).join(vars[k]);
    return v;
  }
}
