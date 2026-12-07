#!/usr/bin/env python3
"""Üretilmiş (saydam zeminli) kare sayfasını oyuna hazırlar.
Kullanım:  python3 tools/gorsel_hazirla.py <tür> <ham.png> <sütun> <satır> [boy=0.88] [sisme]
  (sisme: 3. satırda gövde kendisi şişiyorsa yazılır; oyun o zaman resmi ayrıca büyütmez)
  (orta: figür hücrenin yatay ortasına göre hizalanır — elinde öne uzanan nesne olan karakterler için)
  (olcek=<tür>: ölçek ve konum başka bir kayıttan aynen alınır — aynı karakterin ikinci sayfası için)
  - sayfayı sütun x satır hücreye böler, hücreyi 256 px'e indirir, assets/sprites/<tür>.webp yazar
  - 1. satırın (yürüme) ortak kutusuna göre ölçek ve konumu hesaplar: figür `boy` kare yüksekliğinde,
    ayakları tünel tabanında, yatayda ortada durur
  - assets/sprites/sprites.json içindeki kaydı günceller (animasyon satırları js/sprites.js -> ROWS sırasındadır)."""
import json, os, sys
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tur, ham, cols, rows = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
boy = float(sys.argv[5]) if len(sys.argv) > 5 else 0.88
sisme = 'sisme' in sys.argv[6:]
orta = 'orta' in sys.argv[6:]
kopya = next((a.split('=', 1)[1] for a in sys.argv[6:] if a.startswith('olcek=')), None)
EN = 0.96  # figür en fazla bu kadar kare genişler
HUCRE = 256

im = Image.open(ham).convert('RGBA')
im = im.resize((cols * HUCRE, rows * HUCRE), Image.LANCZOS)
# 1. satırdaki karelerin ortak kutusu (hücre içi koordinat)
x0 = y0 = HUCRE; x1 = y1 = 0
for i in range(cols):
    b = im.crop((i * HUCRE, 0, (i + 1) * HUCRE, HUCRE)).getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    if b: x0, y0, x1, y1 = min(x0, b[0]), min(y0, b[1]), max(x1, b[2]), max(y1, b[3])
olcek = min(boy / ((y1 - y0) / HUCRE), EN / ((x1 - x0) / HUCRE))  # bir hücre kaç oyun karesi
kayit = {
    'file': f'{tur}.webp', 'cols': cols, 'rows': rows,
    'size': round(olcek, 4),
    # hücrenin sol üst köşesi (oyun karesi; figürün ortası x=0, ayaklar y=+0.45)
    'x': round(-(0.5 if orta else (x0 + x1) / 2 / HUCRE) * olcek, 4),
    'y': round(0.45 - (y1 / HUCRE) * olcek, 4),
    'selfInflate': sisme,
}
os.makedirs(os.path.join(KOK, 'assets/sprites'), exist_ok=True)
im.save(os.path.join(KOK, 'assets/sprites', f'{tur}.webp'), 'WEBP', quality=92, method=6)
# arayüz (HTML) için ilk kare tek dosya: tuvalden dışa aktarım (toDataURL) başka kaynaktan gelen resimde yasak
os.makedirs(os.path.join(KOK, 'assets/ui'), exist_ok=True)
im.crop((x0, y0, x1, y1)).save(os.path.join(KOK, f'assets/ui/dusman_{tur}.webp'), 'WEBP', quality=92, method=6)
yol = os.path.join(KOK, 'assets/sprites/sprites.json')
tum = json.load(open(yol)) if os.path.exists(yol) else {}
if kopya:
    for k in ('size', 'x', 'y'): kayit[k] = tum[kopya][k]
tum[tur] = kayit
json.dump(tum, open(yol, 'w'), indent=1)
print(tur, kayit)
