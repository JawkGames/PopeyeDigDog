// Hazır çizilmiş (resim) kare sayfaları. assets/sprites/sprites.json içinde kaydı olan düşman resimden çizilir,
// olmayan kodla çizilir (cizim/dusmanlar.js). Yeni resim eklemek: tools/gorsel_hazirla.py.
// Sayfa satırları: 0 yürüme, 1 ateş (ağız açılır), 2 şişme. Her satırda `cols` kare, figür sağa bakar.

const sheets = new Map();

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
    img.onload = () => { sheets.set(type, { ...m, img, cw: img.width / m.cols, ch: img.height / m.rows }); done(); };
    img.onerror = done;
    img.src = `./assets/sprites/${m.file}`;
  })));
}

export const hasSprite = (type) => sheets.has(type);

/** o: { anim, r (şişme 0..1), charge (ateş hazırlığı 0..1) }. Çizdiyse true. */
export function drawSprite(c, type, o) {
  const s = sheets.get(type);
  if (!s) return false;
  let row = 0, f = Math.floor(o.anim * 8) % s.cols;
  if (o.r > 0 && s.rows > 2) { row = 2; f = Math.min(s.cols - 1, Math.floor(o.r * s.cols)); }
  else if (o.charge > 0 && s.rows > 1) { row = 1; f = Math.min(s.cols - 1, Math.floor(o.charge * (s.cols - 1))); }
  c.drawImage(s.img, f * s.cw, row * s.ch, s.cw, s.ch, s.x, s.y, s.size, s.size);
  return true;
}
