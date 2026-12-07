"""Popeye yürüyüş ve pompalama sayfaları: düz arka planlı GIF'lerden (tools/kaynak/popeye_<yön>_ham.gif) bir tam yürüyüş döngüsünü
alır, arka planı / ayak gölgesini / pipo dumanını siler, popeye.webp ile aynı ölçü ve ayak hizasında 7 sütunlu sayfaya
dizer (assets/sprites/popeye_<yön>.webp) ve kayda ekler (idle: ayakların en yakın olduğu duruş karesi).
Yan yürüyüş oyunda sola aynalanır. Kullanım: python3 tools/yuruyus_hazirla.py"""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = lambda p: os.path.join(KOK, p)
SUTUN, C, TABAN = 7, 256, 247   # sayfa sütunu, hücre boyu, ayak tabanı (hücre içi piksel; popeye.webp ile aynı)
# kare: döngüdeki kare sayısı · boy: şapka tepesinden tabana (hücre pikseli) · bas: tepe ölçülürken bakılan ham x aralığı
# (kaldırılmış pompa boyu şişirmesin) · orta: yatay hizalama ('kutu' = tüm kareleri saran kutunun ortası, 'bas' = baş)
# ilk: döngünün başladığı kare (GIF'in başı duruş olabilir)
YONLER = {
    'yuru': dict(ilk=8, kare=12, boy=240, bas=None, orta='bas', kay=0),
    'on':   dict(ilk=11, kare=12, boy=240, bas=None, orta='bas', kay=0),
    'arka': dict(ilk=9, kare=12, boy=226, bas=(110, 250), orta='bas', kay=0),
    # pompalama (kol yukarıdan aşağı tek basış): yan ve ön görünüş aynı sayfayı kullanır; kes = ayak tabanının altını sil (yere uzanan hortum)
    'pompa':      dict(ilk=8, kare=10, boy=240, bas=None, orta='bas', kay=0),
    'pompa_arka': dict(ilk=8, kare=10, boy=240, bas=None, orta='bas', kay=0, kes=True),
}
GENIS = 1.15  # karakter yatayda bu kadar genişletilir (boy aynı kalır); tüm sayfalarda aynı oran
ADA_TOL, ADA_ALAN = 2, 150  # gövde içinde kalan arka plan adası (hortum halkası, kol arası): rengi arka planla neredeyse aynı ve büyük olmalı (beyaz tulumda küçük benekler de tutar, onlar silinmez)

def kareler(yol, ilk, adet, kes=False):
    im = Image.open(yol)
    im.seek(0)
    BG = np.array(im.convert('RGB').getpixel((5, 5)))
    out = []
    for i in range(ilk, ilk + adet):
        im.seek(i)
        rgb = np.array(im.convert('RGB')).astype(int)
        acik = (rgb.max(2) - rgb.min(2) < 22) & (rgb.mean(2) > 150)      # arka plan + gölge: doygunluğu düşük açık gri-bej
        lab, _ = ndimage.label(acik)
        kenar = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        on = ~np.isin(lab, list(kenar))
        l2, n2 = ndimage.label(on)
        govde = ndimage.binary_fill_holes(l2 == 1 + int(np.argmax(ndimage.sum(on, l2, range(1, n2 + 1)))))  # en büyük parça
        # gövdenin içinde kalan arka plan adaları (kol-gövde arası, hortum halkası); baş bölgesine (şapka) dokunulmaz
        l3, n3 = ndimage.label((np.abs(rgb - BG).max(2) <= ADA_TOL) & govde)
        for j in range(1, n3 + 1):
            ada = l3 == j
            if ada.sum() >= ADA_ALAN: govde &= ~ndimage.binary_dilation(ada)
        if kes:  # yere uzanan hortum: ayak tabanının altı ve ayak hizasında bacakların dışına taşan kısım atılır
            ys = np.where(govde.any(1))[0]
            genis = np.where(govde.sum(1) >= 90)[0]
            govde[genis[-1] + 1:] = False
            y0, y1 = ys[0], genis[-1]
            xs = np.where(govde[int(y0 + (y1 - y0) * 0.5):int(y0 + (y1 - y0) * 0.85)].any(0))[0]
            govde[y1 - 45:, :max(0, xs[0] - 8)] = False
            govde[y1 - 45:, xs[-1] + 8:] = False
        a = np.array(Image.fromarray((govde * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))).astype(float)
        a = np.clip((a - 90) / 165 * 255 * 1.25, 0, 255)                  # kenarı hafif içeri al
        out.append((Image.fromarray(np.dstack([rgb, a]).astype('uint8'), 'RGBA'), govde))
    return out

yol = K('assets/sprites/sprites.json')
tum = json.load(open(yol))
for yon, o in YONLER.items():
    ks = kareler(K(f'tools/kaynak/popeye_{yon}_ham.gif'), o['ilk'], o['kare'], o.get('kes', False))
    dilim = slice(*o['bas']) if o['bas'] else slice(None)
    ust = min(np.where(k[:, dilim].any(1))[0][0] for _, k in ks)
    alt = max(np.where(k.any(1))[0][-1] for _, k in ks)
    s = o['boy'] / (alt - ust + 1)
    if o['orta'] == 'kutu':
        cx = (min(np.where(k.any(0))[0][0] for _, k in ks) + max(np.where(k.any(0))[0][-1] for _, k in ks)) / 2
    else:  # baş: üst %30'luk dilimin ağırlık merkezi
        bas_alt = int(ust + (alt - ust) * 0.3)
        cx = float(np.mean([np.where(k[ust:bas_alt])[1].mean() for _, k in ks]))
    ox, oy = round(C / 2 - cx * s * GENIS) + o['kay'], round(TABAN - alt * s)
    satir = -(-o['kare'] // SUTUN)
    sayfa = Image.new('RGBA', (SUTUN * C, satir * C), (0, 0, 0, 0))
    acik = []
    for i, (f, k) in enumerate(ks):
        g = f.resize((round(f.width * s * GENIS), round(f.height * s)), Image.LANCZOS)
        hucre = Image.new('RGBA', (C, C), (0, 0, 0, 0))
        hucre.paste(g, (ox, oy))
        sayfa.paste(hucre, ((i % SUTUN) * C, (i // SUTUN) * C))
        ayak = np.where(k[alt - 25:alt + 1].any(0))[0]
        acik.append(int(ayak[-1] - ayak[0]))
    sayfa.save(K(f'assets/sprites/popeye_{yon}.webp'), 'WEBP', quality=92, method=6)
    tum[f'popeye_{yon}'] = {**tum['popeye'], 'file': f'popeye_{yon}.webp', 'cols': SUTUN, 'rows': satir, 'frames': o['kare'], 'idle': int(np.argmin(acik))}
    tepe = [(np.where(k.any(1))[0][0], ) for _, k in ks]
    print(yon, 'ölçek', round(s, 3), 'kayma', ox, oy, 'duruş', int(np.argmin(acik)), 'en üst', min(t[0] for t in tepe) * s + oy)
json.dump(tum, open(yol, 'w'), indent=1)
