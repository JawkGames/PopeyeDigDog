#!/usr/bin/env python3
"""Sabit nesne + arayüz sayfasını (8x6 hücre, saydam zemin) oyuna hazırlar.
Kullanım:  python3 tools/nesne_hazirla.py tools/kaynak/nesneler_ham.png
  - assets/sprites/nesneler.webp (hücre 160 px) + sprites.json içine "_items" kaydı (hücre adları AD listesindeki sırayla)
  - arayüzde (HTML) kullanılanlar ayrıca assets/ui/<ad>.webp olarak tek tek yazılır."""
import json, os, sys
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COLS, ROWS, HUCRE = 8, 6, 160
AD = ['rock_grey', 'rock_ice', 'rock_lava', 'rock_crystal', 'rock_gold', 'rock_purple', 'stone', 'rock_break',
      'gem_cyan', 'gem_green', 'gem_yellow', 'gem_pink', 'gem_orange', 'gem_ice', 'gem_red', 'tnt',
      'tnt_lit', 'pipe', 'lava', 'flame1', 'flame2', 'flame3', 'tip', 'hose',
      'fish', 'carrot', 'apple', 'cheese', 'shroom', 'pepper', 'pearl', 'crown',
      'magnet', 'speed', 'dig', 'range', 'pump', 'score2', 'slow', 'helmet',
      'shield', 'twin', 'life', 'joy_base', 'joy_knob', 'btn_pump', 'btn_bolt', 'star']
ARAYUZ = AD[32:]  # güç ikonları + joystick + düğmeler

im = Image.open(sys.argv[1]).convert('RGBA').resize((COLS * HUCRE, ROWS * HUCRE), Image.LANCZOS)
# Alev: oyunda 'flame3' hücresi ağızdan ileri doğru gerilerek çizilir. Kaynaktaki büyük alev hücre kenarında kesik
# olduğu için orta alevin (flame2) tamamı alınır, yatay çevrilir (kalın parlak ucu ağızda, sivri dilleri ileride)
# ve hücreyi enine dolduracak şekilde 'flame3' yerine konur.
def hucre(ad):
    i = AD.index(ad)
    return ((i % COLS) * HUCRE, (i // COLS) * HUCRE)
fx, fy = hucre('flame2')
alev = im.crop((fx, fy, fx + HUCRE - 8, fy + HUCRE))  # sağ kenardaki komşu (büyük alev) taşması alınmaz
kutu = alev.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
alev = alev.crop(kutu).transpose(Image.FLIP_LEFT_RIGHT)
alev = alev.resize((HUCRE, max(1, round(alev.height * HUCRE / alev.width))), Image.LANCZOS)
tx, ty = hucre('flame3')
im.paste(Image.new('RGBA', (HUCRE, HUCRE), (0, 0, 0, 0)), (tx, ty))
im.paste(alev, (tx, ty + (HUCRE - alev.height) // 2))
os.makedirs(os.path.join(KOK, 'assets/sprites'), exist_ok=True)
os.makedirs(os.path.join(KOK, 'assets/ui'), exist_ok=True)
im.save(os.path.join(KOK, 'assets/sprites/nesneler.webp'), 'WEBP', quality=92, method=6)
for i, ad in enumerate(AD):
    if ad in ARAYUZ:
        x, y = (i % COLS) * HUCRE, (i // COLS) * HUCRE
        im.crop((x, y, x + HUCRE, y + HUCRE)).save(os.path.join(KOK, f'assets/ui/{ad}.webp'), 'WEBP', quality=92, method=6)
yol = os.path.join(KOK, 'assets/sprites/sprites.json')
tum = json.load(open(yol)) if os.path.exists(yol) else {}
tum['_items'] = {'file': 'nesneler.webp', 'cols': COLS, 'rows': ROWS, 'names': AD, 'ui': ARAYUZ}
json.dump(tum, open(yol, 'w'), indent=1)
print('nesneler hazır:', len(AD))
