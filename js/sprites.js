// Hazır çizilmiş (resim) kare sayfaları. assets/sprites/sprites.json içinde kaydı olan düşman resimden çizilir,
// olmayan kodla çizilir (cizim/dusmanlar.js). Yeni resim eklemek: tools/gorsel_hazirla.py.
// Sayfa satırları: 0 yürüme, 1 ateş (ağız açılır), 2 şişme. Her satırda `cols` kare, figür sağa bakar.

const sheets = new Map();
let items = null; // sabit nesne sayfası: { img, cw, ch, index: ad -> hücre no, ui: Set }
const atlases = new Map(); // _terrain, _deco, _sky gibi ızgara sayfaları

/** Kayıtlı tüm sayfaları indirir (inemeyen olursa o düşman kodla çizilmeye devam eder) */
export async function loadSprites() {
  let manifest;
  try {
    const res = await fetch('./assets/sprites/sprites.json');
    if (!res.ok) return;
    manifest = await res.json();
  } catch (_) { return; }
  await Promise.all(Object.entries(manifest).map(([type, m]) => new Promise((done) => {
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
  })));
}

export const hasSprite = (type) => sheets.has(type);
/** Sayfanın yerleşim bilgisi { size, x, y } (yoksa undefined) */
export const spriteInfo = (type) => sheets.get(type);

/** Şişerken oyunun resmi ne kadar büyüteceği (gövdesi resimde zaten şişen sayfalarda az) */
export function inflateScale(type, r) {
  const s = sheets.get(type);
  return 1 + r * (s && s.selfInflate ? 0.1 : 0.5);
}

/** o: { anim, r (şişme 0..1), charge (ateş hazırlığı 0..1), digging, angry }. Çizdiyse true. */
export function drawSprite(c, type, o) {
  const s = sheets.get(type);
  if (!s) return false;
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
