#!/usr/bin/env python3
"""Zemin, süs ve gökyüzü sayfalarını oyuna hazırlar (Codex çıktıları, tools/kaynak/*_ham.png).
Kullanım:  python3 tools/zemin_hazirla.py
  zemin_ham.png : 8 sütun (dünya) x 6 satır — 1-4 toprak katmanları, 5 çim şeridi, 6 tünel içi
  susler_ham.png: 8 sütun (dünya) x 6 satır yeryüzü süsleri (saydam), taban hücrenin altında
  gok1..4_ham.png: her biri üst üste 2 gökyüzü paneli (dünya sırasıyla, ufuk alt kenarda)
Çıktı: assets/sprites/{zemin,susler,gok}.webp + sprites.json içinde _terrain / _deco / _sky (hücre kutularıyla)."""
import json, os
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = lambda *p: os.path.join(KOK, *p)
H = 160

def kutu(hucre, esik=40, oran=0.0):
    """Görünür içeriğin kutusu. oran > 0 ise yalnızca en az bu oranda dolu satırlar sayılır (tek tük kırıntılar atlanır)."""
    a = hucre.getchannel('A').point(lambda v: 255 if v > esik else 0)
    b = a.getbbox()
    if not b or oran <= 0: return b
    w, h = a.size
    dolu = [j for j in range(h) if sum(1 for i in range(0, w, 2) if a.getpixel((i, j))) > oran * w / 2]
    return (b[0], dolu[0], b[2], dolu[-1] + 1) if dolu else b

def zemin():
    im = Image.open(K('tools/kaynak/zemin_ham.png')).convert('RGBA').resize((8 * H, 6 * H), Image.LANCZOS)
    kutular = []
    for r in range(6):
        for c in range(8):
            x, y = c * H, r * H
            cell = im.crop((x, y, x + H, y + H))
            if r != 4:  # dokular tam opak
                cell.putalpha(255)
            else:       # çim şeridi: kenarlara bağlı açık gri / beyaz sahte zemini sil
                px = cell.load()
                bos = lambda p: min(p[:3]) > 228 and max(p[:3]) - min(p[:3]) < 10
                yigin = [(i, j) for i in range(H) for j in (0, H - 1)]
                gor = set()
                while yigin:
                    i, j = yigin.pop()
                    if (i, j) in gor or not (0 <= i < H and 0 <= j < H): continue
                    gor.add((i, j))
                    if not bos(px[i, j]): continue
                    px[i, j] = (0, 0, 0, 0)
                    yigin += [(i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)]
                # şeridin altındaki sahte dama zemini: ortadan aşağı ilk "çoğu nötr gri" satırdan kes
                for j in range(H // 2 + 5, H):
                    notr = sum(1 for i in range(H) if px[i, j][3] > 0 and max(px[i, j][:3]) - min(px[i, j][:3]) < 14 and min(px[i, j][:3]) > 170)
                    if notr > H * 0.6:
                        for jj in range(j, H):
                            for i in range(H): px[i, jj] = (0, 0, 0, 0)
                        break
            im.paste(cell, (x, y))
            kutular.append(list(kutu(cell, 40, 0.05 if r == 4 else 0) or (0, 0, H, H)))
    im.save(K('assets/sprites/zemin.webp'), 'WEBP', quality=90, method=6)
    return {'file': 'zemin.webp', 'cols': 8, 'rows': 6, 'boxes': kutular}

def susler():
    """Süsler ızgaraya göre değil, görünür parçalara (bağlı bölgeler) göre ayrılır: hücre sınırını aşan bir süs
    bölünmez, komşu hücreye taşan parça yanlış hücreye girmez. Her parça ağırlık merkezinin düştüğü hücreye aittir;
    hücrenin parçaları birleştirilip yeni sayfada kendi hücresine (alta oturtulmuş) yerleştirilir."""
    import numpy as np
    from scipy import ndimage
    src = Image.open(K('tools/kaynak/susler_ham.png')).convert('RGBA')
    W0, H0 = src.size
    cw, ch = W0 / 8, H0 / 6
    alfa = np.array(src.getchannel('A')) > 40
    etiket, n = ndimage.label(alfa, structure=np.ones((3, 3)))
    # Codex satırları tam hücre ızgarasına oturtmuyor: her sütunda en büyük 6 parça birer süs sayılır,
    # kalan küçük parçalar (duman, kıvılcım, yaprak) en yakın süse eklenir, süsler yukarıdan aşağı sıralanıp satıra atanır.
    sutun = {}
    for i, dilim in enumerate(ndimage.find_objects(etiket), start=1):
        ys, xs = dilim
        alan = int((etiket[dilim] == i).sum())
        if alan < 60: continue  # kırıntı
        sutun.setdefault(min(7, int(((xs.start + xs.stop) / 2) // cw)), []).append([i, xs.start, ys.start, xs.stop, ys.stop, alan])
    hucre = {}
    for c, parcalar in sutun.items():
        parcalar.sort(key=lambda p: -p[5])
        ana, kalan = parcalar[:6], parcalar[6:]
        gruplar = [[p] for p in ana]
        for p in kalan:
            def uzak(g):
                q = g[0]
                dx = max(q[1] - p[3], p[1] - q[3], 0); dy = max(q[2] - p[4], p[2] - q[4], 0)
                return dx + dy
            min(gruplar, key=uzak).append(p)
        gruplar.sort(key=lambda g: (g[0][2] + g[0][4]) / 2)
        for r, g in enumerate(gruplar): hucre[(r, c)] = g
    C = 256
    out = Image.new('RGBA', (8 * C, 6 * C), (0, 0, 0, 0))
    kutular = []
    for r in range(6):
        for c in range(8):
            parca = hucre.get((r, c), [])
            if not parca:
                kutular.append([0, 0, 1, 1]); continue
            x0 = min(p[1] for p in parca); y0 = min(p[2] for p in parca); x1 = max(p[3] for p in parca); y1 = max(p[4] for p in parca)
            maske = np.isin(etiket[y0:y1, x0:x1], [p[0] for p in parca])
            parcaim = src.crop((x0, y0, x1, y1))
            a = np.array(parcaim); a[..., 3] = np.where(maske, a[..., 3], 0)
            parcaim = Image.fromarray(a)
            k = min((C - 8) / parcaim.width, (C - 8) / parcaim.height, 1.4)
            parcaim = parcaim.resize((max(1, round(parcaim.width * k)), max(1, round(parcaim.height * k))), Image.LANCZOS)
            px, py = c * C + (C - parcaim.width) // 2, r * C + C - 4 - parcaim.height
            out.paste(parcaim, (px, py), parcaim)
            # kutu hücre içi koordinatta, 160'lık ölçekte (atlasCell 160'a göre çevirir)
            f = 160 / C
            kutular.append([round((px - c * C) * f, 2), round((py - r * C) * f, 2), round((px - c * C + parcaim.width) * f, 2), round((py - r * C + parcaim.height) * f, 2)])
    out.save(K('assets/sprites/susler.webp'), 'WEBP', quality=90, method=6)
    return {'file': 'susler.webp', 'cols': 8, 'rows': 6, 'boxes': kutular}

def gok():
    """gok1..gok4_ham.png: her resimde üst üste 2 panel (sırayla dünya 1-2, 3-4, 5-6, 7-8). Panelin alt kenarı ufuk."""
    PW, PH = 1280, 427
    out = Image.new('RGBA', (2 * PW, 4 * PH))
    for k in range(4):
        im = Image.open(K(f'tools/kaynak/gok{k + 1}_ham.png')).convert('RGBA')
        im.putalpha(255)
        for j in range(2):
            w = k * 2 + j
            panel = im.crop((0, j * im.height // 2, im.width, (j + 1) * im.height // 2)).resize((PW, PH), Image.LANCZOS)
            out.paste(panel, ((w % 2) * PW, (w // 2) * PH))
    out.save(K('assets/sprites/gok.webp'), 'WEBP', quality=88, method=6)
    return {'file': 'gok.webp', 'cols': 2, 'rows': 4}

yol = K('assets/sprites/sprites.json')
tum = json.load(open(yol))
tum['_terrain'], tum['_deco'], tum['_sky'] = zemin(), susler(), gok()
json.dump(tum, open(yol, 'w'), indent=1)
print('zemin / süs / gök hazır')
