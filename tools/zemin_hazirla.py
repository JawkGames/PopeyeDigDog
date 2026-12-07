#!/usr/bin/env python3
"""Zemin, süs ve gökyüzü sayfalarını oyuna hazırlar (Codex çıktıları, tools/kaynak/*_ham.png).
Kullanım:  python3 tools/zemin_hazirla.py
  zemin_ham.png : 8 sütun (dünya) x 6 satır — 1-4 toprak katmanları, 5 çim şeridi, 6 tünel içi
  susler_ham.png: 8 sütun (dünya) x 6 satır yeryüzü süsleri (saydam), taban hücrenin altında
  gok_ham.png   : 2 x 4 gökyüzü paneli (dünya sırasıyla, ufuk alt kenarda)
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
    im = Image.open(K('tools/kaynak/susler_ham.png')).convert('RGBA').resize((8 * H, 6 * H), Image.LANCZOS)
    kutular = [list(kutu(im.crop((c * H, r * H, c * H + H, r * H + H))) or (0, 0, H, H)) for r in range(6) for c in range(8)]
    im.save(K('assets/sprites/susler.webp'), 'WEBP', quality=90, method=6)
    return {'file': 'susler.webp', 'cols': 8, 'rows': 6, 'boxes': kutular}

def gok():
    im = Image.open(K('tools/kaynak/gok_ham.png')).convert('RGBA')
    im.putalpha(255)
    im.save(K('assets/sprites/gok.webp'), 'WEBP', quality=88, method=6)
    return {'file': 'gok.webp', 'cols': 2, 'rows': 4}

yol = K('assets/sprites/sprites.json')
tum = json.load(open(yol))
tum['_terrain'], tum['_deco'], tum['_sky'] = zemin(), susler(), gok()
json.dump(tum, open(yol, 'w'), indent=1)
print('zemin / süs / gök hazır')
