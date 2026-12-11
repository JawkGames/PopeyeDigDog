// Hazır çizilmiş (resim) kare sayfaları. assets/sprites/sprites.json içinde kaydı olan karakter/düşman resimden çizilir,
// olmayan kodla çizilir (cizim/dusmanlar.js). Yeni görsel paketleme: tools/hepsini_hazirla.py.
// dir4 düşman sayfaları (9x1): 0-1 sağa yürü, 2-3 aşağı (ön), 4-5 yukarı (arka), 6 kızgın/ateş/kazma, 7-8 şişme.

const sheets = new Map();
let items = null; // sabit nesne sayfası: { img, cw, ch, index: ad -> hücre no, ui: Set }
const atlases = new Map(); // _deco, _sky gibi ızgara sayfaları
let coverImg = null;

/** Kapak resmini önceden yükler (yükleme ekranı için ilk açılışta çağrılır) */
export function preloadCover() {
  if (coverImg) return Promise.resolve(coverImg);
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => { coverImg = img; done(img); };
    img.onerror = () => done(null);
    img.src = './assets/ui/cover.webp';
  });
}

export const coverArt = () => coverImg;

const uiPreload = [];

/** Kayıtlı tüm sayfaları indirir (inemeyen olursa o düşman kodla çizilmeye devam eder) */
export async function loadSprites() {
  let manifest;
  try {
    const res = await fetch('./assets/sprites/sprites.json');
    if (!res.ok) return;
    manifest = await res.json();
  } catch (_) { return; }
  const uiFiles = ['popeye_bas', 'dusman_mole', ...(manifest._items && manifest._items.ui ? manifest._items.ui : [])];
  await Promise.all([
    preloadCover(),
    ...uiFiles.map((name) => new Promise((done) => {
      const img = new Image();
      img.onload = img.onerror = () => { uiPreload.push(img); done(); };
      img.src = `./assets/ui/${name}.webp`;
    })),
    ...Object.entries(manifest).map(([type, m]) => new Promise((done) => {
      const img = new Image();
      img.onload = () => {
        const sheet = { ...m, img, cw: img.width / m.cols, ch: img.height / m.rows };
        if (type === '_items') items = { ...sheet, index: new Map(m.names.map((n, i) => [n, i])), ui: new Set(m.ui || []) };
        else if (type.startsWith('_')) atlases.set(type, sheet);
        else sheets.set(type, sheet);
        done();
      };
      img.onerror = done;
      img.src = `./assets/sprites/${m.file}`;
    })),
  ]);
}

export const hasSprite = (type) => sheets.has(type);
/** Sayfanın yerleşim bilgisi { size, x, y } (yoksa undefined) */
export const spriteInfo = (type) => sheets.get(type);

/** Şişerken oyunun resmi ne kadar büyüteceği (gövdesi resimde zaten şişen sayfalarda az) */
export function inflateScale(type, r) {
  const s = sheets.get(type);
  if (s && s.dir4) return 1 + r * 0.16;
  return 1 + r * (s && s.selfInflate ? 0.1 : 0.5);
}

/** o: { anim, view ('side'|'front'|'back'), r (şişme 0..1), charge (ateş hazırlığı 0..1), digging, angry }. Çizdiyse true. */
export function drawSprite(c, type, o) {
  const s = sheets.get(type);
  if (!s) return false;
  if (s.dir4) {
    const step = Math.floor(o.anim * 7) % 2;
    let col = step;
    if (o.r > 0) col = o.r < 0.62 ? 7 : 8;
    else if (o.charge > 0) col = 6;
    else if (o.view === 'front') col = 2 + step;
    else if (o.view === 'back') col = 4 + step;
    else if ((o.digging || o.angry) && type !== 'salamander') col = step ? 6 : 0;
    c.drawImage(s.img, col * s.cw, 0, s.cw, s.ch, s.x, s.y, s.size, s.size);
    return true;
  }
  let row = 0, f = Math.floor(o.anim * 8) % s.cols;
  if (o.r > 0 && s.rows > 2) { row = 2; f = Math.min(s.cols - 1, Math.floor(o.r * s.cols)); }
  else if (o.charge > 0 && s.rows > 1) { row = 1; f = Math.min(s.cols - 1, Math.floor(o.charge * (s.cols - 1))); }
  else if ((o.digging || o.angry) && s.rows > 1 && type !== 'salamander') row = 1; // 2. satır: kızgın / kazma
  c.drawImage(s.img, f * s.cw, row * s.ch, s.cw, s.ch, s.x, s.y, s.size, s.size);
  return true;
}

// ---------- sabit nesneler (kaya, elmas, TNT, ödüller, güç ikonları...) ----------
export const hasItem = (name) => Boolean(items && items.index.has(name));

/** Arayüzde (HTML) kullanılacak tek dosya adresi; yoksa null */
export const itemURL = (name) => (items && items.ui.has(name) ? `./assets/ui/${name}.webp` : null);

/** Nesneyi (0,0) ortalı, w x h kare biriminde çizer. sx/sw: hücrenin yatay kırpması (0..1). Çizdiyse true. */
export function drawItem(c, name, w = 1, h = w, x = -w / 2, y = -h / 2) {
  if (!items) return false;
  const i = items.index.get(name);
  if (i === undefined) return false;
  c.drawImage(items.img, (i % items.cols) * items.cw, Math.floor(i / items.cols) * items.ch, items.cw, items.ch, x, y, w, h);
  return true;
}

// ---------- ızgara sayfaları (zemin dokuları, süsler, gökyüzü) ----------
/** Sayfanın c. sütun, r. satırdaki hücresi: { img, sx, sy, sw, sh, box } (box: hücre içi görünür kutu, kaynak pikselinde) */
export function atlasCell(name, c, r) {
  const a = atlases.get(name);
  if (!a || c >= a.cols || r >= a.rows) return null;
  const i = r * a.cols + c, k = a.cw / 160;
  const b = a.boxes ? a.boxes[i].map((v) => v * k) : [0, 0, a.cw, a.ch];
  return { img: a.img, sx: c * a.cw, sy: r * a.ch, sw: a.cw, sh: a.ch, box: b, base: a.bases ? a.bases[i] : [0, 1] };
}

/** Bir sayfanın tek hücresi: (row, col) -> sayfadaki konumu kare birimine yerleştirir. Çizdiyse true. */
export function drawCell(c, type, row, col) {
  const s = sheets.get(type);
  if (!s) return false;
  c.drawImage(s.img, col * s.cw, row * s.ch, s.cw, s.ch, s.x, s.y, s.size, s.size);
  return true;
}
