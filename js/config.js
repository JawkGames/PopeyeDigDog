// Popeye Dig Dog — tüm sabitler tek merkezde.
// Yeni düşman = ENEMY_SPECS'e kayıt (+ cizim/dusmanlar.js çizici), yeni güç = BOOST_SPECS'e kayıt,
// yeni dünya = WORLDS'e kayıt. Oyun mantığı bu tabloları okur; başka yerde sayı değiştirmek gerekmez.

import { deviceLanguage } from './lang/index.js';

// Oyun sürümü (her değişiklikte artırılır; Android sürüm adı da buradan okunur)
export const META = { surum: '1.6.0', ad: 'Popeye Dig Dog' };

// ==================== REKLAM (AdMob) ====================
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~9540256044',
  interstitialId: 'ca-app-pub-7983529419004158/9435093070',          // geçiş
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/6475109008',  // ödüllü geçiş (kısa)
  rewardedId: 'ca-app-pub-7983529419004158/6836849890',              // düz ödüllü (uzun)
  isTestMode: false,
  interstitialCooldown: 60, // iki geçiş reklamı arası en az (sn)
  afterRewardQuiet: 45,     // ödüllü reklamdan sonra geçiş reklamı çıkmayan süre (sn)
};

// ==================== ALAN ====================
export const ROWS = 9;             // 0 = yeryüzü, 1..8 toprak
export const SKY = 1.0;            // yeryüzü satırının üstünde görünen gökyüzü (kare)
export const VIEW_ROWS = ROWS + SKY;
export const MIN_COLS = 16;
export const MAX_COLS = 30;
export const TUNNEL_R = 0.43;      // tünel yarıçapı (kare)
export const MAX_TILE_PX = 96;     // bir karenin en fazla kaç piksel çizileceği
export const FIXED_DT = 1 / 60;

export const DX = [0, 1, 0, -1];   // yön: 0 yukarı, 1 sağ, 2 aşağı, 3 sol
export const DY = [-1, 0, 1, 0];
export const OPP = [2, 3, 0, 1];

// Satır -> toprak katmanı (derine indikçe puan artar)
export const LAYER_OF_ROW = [0, 0, 0, 1, 1, 2, 2, 3, 3];
export const POP_SCORES = [200, 300, 400, 500];
export const ROCK_SCORES = [0, 1000, 2500, 4000, 6000, 8000, 10000, 12000, 15000];
export const TNT_SCORE = 600;
export const EXTRA_LIFE_FIRST = 20000;
export const EXTRA_LIFE_EVERY = 50000;

export const PLAYER = {
  lives: 3,
  maxLives: 6,
  walk: 4.3,            // kare/sn (açık tünelde)
  dig: 2.7,             // kare/sn (kazarken)
  range: 3,             // zıpkın menzili (kare)
  harpoonSpeed: 15,
  pumpInterval: 0.34,   // tuş basılı tutulunca pompalama aralığı (sn)
  pumpMinGap: 0.12,     // art arda dokunuşlar arası en az süre
  deflateDelay: 0.65,   // pompalanmayınca sönmeye başlama süresi
  deflateRate: 1.6,     // saniyede sönen kademe
  invuln: 2.4,          // doğunca dokunulmazlık (sn)
  hit: 0.58,            // düşmana çarpma mesafesi
  turnBack: 0.28,       // köşe payı: merkezi bu kadar geçmişse geri dönüp sapar
};

export const ROCK = { wobble: 0.75, fall: 8.5, breakTime: 0.45, treatAfter: 2, treatTime: 11 };
export const HURRY = [{ at: 55, mul: 1.12 }, { at: 95, mul: 1.28 }]; // bölüm uzadıkça düşmanlar hızlanır

// ==================== DÜŞMANLAR ====================
// speed: tünelde kare/sn · need: patlaması için pompa sayısı · aggr: oyuncuyu kovalama isteği (0..1)
// ghost: [en az, en çok] sn'de bir toprağın içinden geçer · ghostSpeed: hayaletken hız
// fire: yatay ateş püskürtür · split: patlayınca ikiye bölündüğü tür · digger: kendi tünelini kazar
// phase: hep toprağın içinden süzülür · score: puan çarpanı
export const ENEMY_SPECS = {
  mole:       { speed: 2.25, need: 4, aggr: 0.55, ghost: [12, 20], ghostSpeed: 1.2, score: 1 },
  salamander: { speed: 2.15, need: 4, aggr: 0.6, ghost: [13, 21], ghostSpeed: 1.2, fire: true, score: 1 },
  worm:       { speed: 2.45, need: 3, aggr: 0.5, ghost: [7, 12], ghostSpeed: 1.7, score: 1.2 },
  bat:        { speed: 3.4, need: 3, aggr: 0.3, ghost: [16, 26], ghostSpeed: 1.4, score: 1.5 },
  beetle:     { speed: 1.7, need: 7, aggr: 0.8, ghost: [14, 22], ghostSpeed: 1.0, score: 2 },
  slime:      { speed: 2.0, need: 4, aggr: 0.5, ghost: [13, 21], ghostSpeed: 1.2, split: 'slimelet', score: 1 },
  slimelet:   { speed: 2.9, need: 2, aggr: 0.6, ghost: [10, 16], ghostSpeed: 1.5, score: 0.5, small: true },
  crab:       { speed: 2.3, need: 5, aggr: 0.75, digger: true, digSpeed: 1.25, score: 2 },
  phantom:    { speed: 1.45, need: 4, aggr: 1, phase: true, score: 2.5 },
};
// Toprağın içinden geçiş: gözler zararsızdır; oyuncudan en az minDist kare uzaktaki bir tünelde ortaya çıkar,
// çıkınca wait saniye (tek bir sönüp yanma) bekler. first: bölüm başında ilk geçişten önceki ek süre.
// minTravel: göz olarak en az bu kadar kare yol alır (ince duvarın hemen öbür yanına atlamaz).
export const GHOST = { minDist: 2.6, wait: 0.3, first: 6, minTravel: 2.5 };
export const FIRE = { range: 4.5, charge: 0.55, extend: 0.3, hold: 0.5, len: 2.1, cooldown: [3.5, 7] };

// ==================== GÜÇLER ====================
// mods: [1. kademe, 2. kademe, 3. kademe]. Reklamla alınan güç AD_TIER kademesindedir;
// bölümde düşmandan düşen güç bölüm ilerledikçe 1'den 3'e yükselir (dropFor).
// short: kısa reklamla (ödüllü geçiş) kaç saniye; uzun reklam (ödüllü) = bölüm boyunca.
export const AD_TIER = 2;
export const BOOST_SPECS = {
  magnet: { short: 70, mods: { magnet: [2.2, 3.0, 4.0] } },      // elmasları uzaktan çeker
  speed:  { short: 60, mods: { speed: [0.14, 0.24, 0.36] } },    // daha hızlı yürüme
  dig:    { short: 60, mods: { dig: [0.3, 0.55, 0.9] } },        // daha hızlı kazma
  range:  { short: 60, mods: { range: [1, 1.75, 2.75] } },       // daha uzağa zıpkın
  pump:   { short: 60, mods: { pump: [1.4, 2, 3] } },            // daha hızlı şişirme
  score2: { short: 75, mods: { scoreMul: [1.5, 2, 3] } },        // puan çarpanı
  slow:   { short: 45, mods: { slow: [0.85, 0.72, 0.6] } },      // düşmanlar yavaşlar
  helmet: { short: 50, mods: { helmet: [1, 2, 3] } },            // 1 kaya · 2 +ateş · 3 +lav geçirmez
  shield: { short: 60, mods: { shield: [1, 2, 3] } },            // çarpmayı karşılayan balon kalkan
  twin:   { short: 45, mods: { twin: [2, 2, 4] } },              // 2 (ya da 4) yöne birden zıpkın
  life:   { instant: true, mods: {} },                           // +1 can (yalnızca uzun reklam)
};
// Bölümde düşen güçlerin sırası: az iyiden çok iyiye
export const DROP_ORDER = ['magnet', 'speed', 'dig', 'range', 'pump', 'score2', 'slow', 'helmet', 'shield', 'twin', 'life'];

// ==================== DÜNYALAR ====================
export const STAGES_PER_WORLD = 8;
// sky: [üst, alt] · strata: 4 toprak katmanı · rim: tünel kenarı · cave: tünel içi · deco: yeryüzü süsü
// pool: düşman türü -> ağırlık · fresh: o dünyada tanıtılan tür
export const WORLDS = [
  { id: 'beach', sky: ['#58bdf0', '#cdefff'], strata: ['#e3b45e', '#d09042', '#b66c31', '#8f4c27'], rim: '#5a2f16', cave: '#2b1810', grass: '#58bb47', deco: 'palm', gem: '#3fe0ff',
    pool: { mole: 4, salamander: 2 }, fresh: 'salamander', freshFrom: 2 },
  { id: 'forest', sky: ['#7fcbe6', '#e4f6d0'], strata: ['#b98a4e', '#97693a', '#76502e', '#583b24'], rim: '#33200f', cave: '#1e140c', grass: '#3f9a3a', deco: 'pine', gem: '#7dff6b',
    pool: { mole: 3, salamander: 2, worm: 3 }, fresh: 'worm', stones: 1 },
  { id: 'clay', sky: ['#f29a52', '#fde4b6'], strata: ['#da784b', '#c05b3b', '#9c4331', '#753028'], rim: '#471a14', cave: '#25110e', grass: '#d2a941', deco: 'cactus', gem: '#ffd54a',
    pool: { mole: 2, salamander: 2, worm: 2, bat: 3 }, fresh: 'bat', stones: 1, tnt: 1 },
  { id: 'ice', sky: ['#1d2c57', '#6688c8'], strata: ['#d2ecf8', '#a6d3ee', '#7ab3dd', '#4f88c0'], rim: '#2b5488', cave: '#0f1d33', grass: '#f4fbff', deco: 'snowpine', gem: '#ff7ad9', night: true,
    pool: { mole: 1, salamander: 2, worm: 2, bat: 2, beetle: 3 }, fresh: 'beetle', stones: 2, tnt: 1 },
  { id: 'mushroom', sky: ['#57358a', '#cfa2df'], strata: ['#9b70c1', '#7d54a7', '#603e89', '#462c6a'], rim: '#2a1745', cave: '#170c26', grass: '#86dd6e', deco: 'mushroom', gem: '#ffe45c',
    pool: { salamander: 2, worm: 2, bat: 2, beetle: 2, slime: 3 }, fresh: 'slime', stones: 1, tnt: 1, pipes: 1 },
  { id: 'lava', sky: ['#35110e', '#c9492b'], strata: ['#77504a', '#5d3834', '#492826', '#341a1b'], rim: '#1c0b0b', cave: '#130707', grass: '#4a3636', deco: 'volcano', gem: '#ff9a3c', night: true,
    pool: { salamander: 3, bat: 2, beetle: 2, slime: 2, crab: 3 }, fresh: 'crab', stones: 2, tnt: 2, lava: 1 },
  { id: 'crystal', sky: ['#090d2a', '#2a3d78'], strata: ['#40607f', '#334c6c', '#283b5b', '#1d2b48'], rim: '#0e1730', cave: '#070b18', grass: '#4cc3c9', deco: 'crystal', gem: '#9dfcff', night: true,
    pool: { worm: 2, bat: 2, beetle: 2, slime: 2, crab: 2, phantom: 3 }, fresh: 'phantom', stones: 2, tnt: 1, pipes: 1, dark: 1, gems: 5 },
  { id: 'gold', sky: ['#f4c94f', '#fff3c6'], strata: ['#cba53b', '#aa7c2d', '#8b5c26', '#603b1f'], rim: '#3a2110', cave: '#201309', grass: '#ecd04e', deco: 'temple', gem: '#ff5c7a',
    pool: { mole: 1, salamander: 2, worm: 2, bat: 2, beetle: 2, slime: 2, crab: 2, phantom: 2 }, fresh: 'phantom', stones: 2, tnt: 2, pipes: 2, lava: 1, dark: 2, gems: 3 },
];
export const LEVEL_COUNT = WORLDS.length * STAGES_PER_WORLD; // 64

// İki kaya düşürünce çıkan ödül (dünyaya göre)
export const TREATS = [
  { id: 'fish', score: 400 }, { id: 'carrot', score: 600 }, { id: 'apple', score: 800 }, { id: 'cheese', score: 1000 },
  { id: 'shroom', score: 2000 }, { id: 'pepper', score: 3000 }, { id: 'pearl', score: 5000 }, { id: 'crown', score: 8000 },
];

/** Bölümde düşen güç: bölümler ilerledikçe sıradaki daha iyi güce geçer */
export function dropFor(n) {
  const pos = ((n - 1) * DROP_ORDER.length) / LEVEL_COUNT;
  const i = Math.min(DROP_ORDER.length - 1, Math.floor(pos));
  return { id: DROP_ORDER[i], tier: 1 + Math.min(2, Math.floor((pos - i) * 3)) }; // her güç kendi içinde 1 -> 3 kademe
}

/** n. bölümün (1..64) ayarları — her şey buradan türetilir */
export function levelSpec(n) {
  const w = Math.floor((n - 1) / STAGES_PER_WORLD);
  const s = (n - 1) % STAGES_PER_WORLD;
  const W = WORLDS[w];
  return {
    n, w, s, world: W,
    count: Math.min(9, 3 + Math.floor((s + 1) / 2) + Math.floor(w / 2)),
    rocks: 3 + (s % 3) + (w > 3 ? 1 : 0),
    gems: 3 + Math.floor(w / 2) + (s % 2) + (W.gems || 0),
    stones: W.stones ? W.stones * (2 + Math.floor(s / 2)) : 0,
    tnt: W.tnt ? W.tnt + (s % 2) : 0,
    lava: W.lava ? W.lava * (2 + Math.floor(s / 3)) : 0,
    pipes: W.pipes ? (W.pipes > 1 || s % 2 === 1 ? Math.min(2, W.pipes) : 1) : 0,
    dark: W.dark === 1 ? true : W.dark === 2 ? s % 2 === 1 : false,
    speedMul: 1 + 0.035 * w + 0.012 * s,
    treat: TREATS[w],
    drop: dropFor(n),
  };
}

export const stageLabel = (n) => `${Math.floor((n - 1) / STAGES_PER_WORLD) + 1}-${((n - 1) % STAGES_PER_WORLD) + 1}`;

export const DEFAULT_SETTINGS = { lang: deviceLanguage(), musicOff: false, muted: false, leftHand: false };
