"""Popeye yan yürüyüş sayfası: düz arka planlı GIF'ten (tools/kaynak/popeye_yuru_ham.gif) bir tam yürüyüş döngüsünü
(ilk 14 kare) alır, arka planı / ayak gölgesini / pipo dumanını siler, popeye.webp ile aynı ölçü ve ayak hizasında
7x2'lik sayfaya dizer (assets/sprites/popeye_yuru.webp) ve kayda ekler. Sola yürüyüş oyunda aynalanır.
Kullanım: python3 tools/yuruyus_hazirla.py"""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = lambda p: os.path.join(KOK, p)
KARE, SUTUN, C = 14, 7, 256          # döngüdeki kare sayısı, sayfa sütunu, hücre boyu
BOY, TABAN = 240, 247                # popeye.webp ile aynı: karakter boyu ve ayak tabanı (hücre içi piksel)
BG = np.array([229, 225, 217])

im = Image.open(K('tools/kaynak/popeye_yuru_ham.gif'))
kareler = []
for i in range(KARE):
    im.seek(i)
    rgb = np.array(im.convert('RGB')).astype(int)
    acik = (rgb.max(2) - rgb.min(2) < 22) & (rgb.mean(2) > 150)          # arka plan + gölge: doygunluğu düşük açık gri-bej
    lab, _ = ndimage.label(acik)
    kenar = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    on = ~np.isin(lab, list(kenar))
    l2, n2 = ndimage.label(on)
    govde = ndimage.binary_fill_holes(l2 == 1 + int(np.argmax(ndimage.sum(on, l2, range(1, n2 + 1)))))  # en büyük parça
    # gövdenin içinde kalan arka plan adaları (kol-gövde arası, hortum halkası); baş bölgesine (şapka) dokunulmaz
    l3, n3 = ndimage.label((np.abs(rgb - BG).max(2) <= 9) & govde)
    for j in range(1, n3 + 1):
        ada = l3 == j
        if ada.sum() >= 35 and np.where(ada.any(1))[0].mean() > 140: govde &= ~ndimage.binary_dilation(ada)
    a = np.array(Image.fromarray((govde * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))).astype(float)
    a = np.clip((a - 90) / 165 * 255 * 1.25, 0, 255)                      # kenarı hafif içeri al
    kareler.append((Image.fromarray(np.dstack([rgb, a]).astype('uint8'), 'RGBA'), govde))

ust = min(np.where(k.any(1))[0][0] for _, k in kareler); alt = max(np.where(k.any(1))[0][-1] for _, k in kareler)
x0 = min(np.where(k.any(0))[0][0] for _, k in kareler); x1 = max(np.where(k.any(0))[0][-1] for _, k in kareler)
s = BOY / (alt - ust + 1)
ox, oy = round(C / 2 - (x0 + x1) / 2 * s) + 4, round(TABAN - alt * s)
sayfa = Image.new('RGBA', (SUTUN * C, -(-KARE // SUTUN) * C), (0, 0, 0, 0))
for i, (f, _) in enumerate(kareler):
    g = f.resize((round(f.width * s), round(f.height * s)), Image.LANCZOS)
    hucre = Image.new('RGBA', (C, C), (0, 0, 0, 0))
    hucre.paste(g, (ox, oy))
    sayfa.paste(hucre, ((i % SUTUN) * C, (i // SUTUN) * C))
sayfa.save(K('assets/sprites/popeye_yuru.webp'), 'WEBP', quality=92, method=6)

yol = K('assets/sprites/sprites.json')
tum = json.load(open(yol))
tum['popeye_yuru'] = {**tum['popeye'], 'file': 'popeye_yuru.webp', 'cols': SUTUN, 'rows': -(-KARE // SUTUN)}
json.dump(tum, open(yol, 'w'), indent=1)
print('yürüyüş sayfası hazır')
