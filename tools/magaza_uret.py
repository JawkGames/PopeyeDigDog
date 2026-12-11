#!/usr/bin/env python3
"""Play mağaza görselleri + Android ikon zemini.
Çıktı: magaza/play_ikon_512.png, magaza/tanitim_1024x500.png,
android-res/mipmap-*/ic_launcher*.png (+ ic_launcher_background), mipmap-anydpi-v26/*.xml
Çalıştırma (depo kökünde): python3 tools/magaza_uret.py"""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *p: os.path.join(KOK, *p)
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
INK = (36, 20, 10)
POP = Image.open(J('assets/icons/icon-512.png')).convert('RGBA')  # şeffaf zeminli Popeye

def zemin(S):
    """Güneş ışınlı sıcak zemin + altta toprak tepesi (oyunun kumsal paleti)."""
    k = 4; B = S * k
    im = Image.new('RGB', (B, B))
    d = ImageDraw.Draw(im)
    cx, cy = B / 2, B * 0.42
    R = B * 0.95
    for r in range(int(R), 0, -4):  # radyal gradyan
        t = r / R
        col = tuple(int(a + (b - a) * t) for a, b in zip((255, 226, 92), (236, 104, 22)))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    ray = Image.new('L', (B, B), 0); rd = ImageDraw.Draw(ray)
    n = 16
    for i in range(n):  # güneş ışınları
        a0 = (i / n) * 2 * math.pi; a1 = a0 + math.pi / n
        rd.polygon([(cx, cy), (cx + math.cos(a0) * B * 2, cy + math.sin(a0) * B * 2),
                    (cx + math.cos(a1) * B * 2, cy + math.sin(a1) * B * 2)], fill=60)
    im = Image.composite(Image.new('RGB', (B, B), (255, 244, 170)), im, ray)
    d = ImageDraw.Draw(im)
    y = B * 0.78  # toprak tepesi
    d.ellipse([-B * 0.4, y, B * 1.4, y + B * 1.2], fill=INK)
    d.ellipse([-B * 0.4, y + B * 0.018, B * 1.4, y + B * 1.2], fill=(196, 128, 62))
    d.ellipse([-B * 0.4, y + B * 0.07, B * 1.4, y + B * 1.2], fill=(150, 88, 42))
    d.ellipse([-B * 0.4, y + B * 0.14, B * 1.4, y + B * 1.2], fill=(112, 62, 30))
    for (px, py, pr) in [(0.12, 0.9, 0.022), (0.86, 0.88, 0.018), (0.3, 0.96, 0.015), (0.7, 0.97, 0.02)]:
        d.ellipse([B * (px - pr), B * (py - pr * 0.7), B * (px + pr), B * (py + pr * 0.7)], fill=(86, 46, 22))
    return im.resize((S, S), Image.LANCZOS)

def popeyeKoy(im, olcek, dy=0.0):
    S = im.size[0]
    p = POP.resize((int(S * olcek), int(S * olcek)), Image.LANCZOS)
    x = (S - p.size[0]) // 2; y = (S - p.size[1]) // 2 + int(S * dy)
    gol = Image.new('RGBA', im.size, (0, 0, 0, 0))
    a = p.split()[3].point(lambda v: int(v * 0.45))
    sh = Image.new('RGBA', p.size, (40, 16, 4, 255)); sh.putalpha(a)
    gol.paste(sh, (x + int(S * 0.012), y + int(S * 0.022)), sh)
    gol = gol.filter(ImageFilter.GaussianBlur(S * 0.012))
    out = im.convert('RGBA'); out.alpha_composite(gol); out.alpha_composite(p, (x, y))
    return out

def maske(S, tur):
    m = Image.new('L', (S * 4, S * 4), 0); d = ImageDraw.Draw(m)
    if tur == 'yuvarlak': d.ellipse([0, 0, S * 4 - 1, S * 4 - 1], fill=255)
    else: d.rounded_rectangle([0, 0, S * 4 - 1, S * 4 - 1], radius=S * 4 * 0.18, fill=255)
    return m.resize((S, S), Image.LANCZOS)

def logo(c, cx, top, size):
    def satir(txt, y, s, c1, c2, rot):
        f = ImageFont.truetype(FONT, int(s))
        w = int(s * len(txt) * 1.0); h = int(s * 2.2)
        L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        bb = d.textbbox((0, 0), txt, font=f, anchor='mm')
        o = (w / 2, h / 2)
        g = Image.new('RGBA', (w, h), (0, 0, 0, 0))  # gölge
        ImageDraw.Draw(g).text((o[0], o[1] + s * 0.12), txt, font=f, anchor='mm', fill=(20, 10, 4, 120),
                               stroke_width=int(s * 0.15), stroke_fill=(20, 10, 4, 120))
        L.alpha_composite(g.filter(ImageFilter.GaussianBlur(s * 0.08)))
        d.text((o[0], o[1] + s * 0.055), txt, font=f, anchor='mm', fill=INK, stroke_width=int(s * 0.15), stroke_fill=INK)
        d.text(o, txt, font=f, anchor='mm', fill=(255, 249, 230), stroke_width=int(s * 0.08), stroke_fill=(255, 249, 230))
        msk = Image.new('L', (w, h), 0); ImageDraw.Draw(msk).text(o, txt, font=f, anchor='mm', fill=255)
        gr = Image.new('RGBA', (w, h))
        gd = ImageDraw.Draw(gr)
        y0, y1 = o[1] - s * 0.48, o[1] + s * 0.48
        for yy in range(h):
            t = min(1, max(0, (yy - y0) / (y1 - y0)))
            gd.line([(0, yy), (w, yy)], fill=tuple(int(a + (b - a) * t) for a, b in zip(c1, c2)) + (255,))
        L.paste(gr, (0, 0), msk)
        L = L.rotate(-math.degrees(rot), resample=Image.BICUBIC, expand=False)
        c.alpha_composite(L, (int(cx - w / 2), int(y - h / 2)))
    satir('POPEYE', top + size * 0.55, size, (255, 115, 79), (201, 35, 26), -0.032)
    satir('DIG DOG', top + size * 1.72, size * 1.24, (255, 240, 122), (240, 137, 16), 0.02)

def main():
    os.makedirs(J('magaza'), exist_ok=True)
    # Play ikonu: tam kare (köşeleri Play yuvarlar)
    popeyeKoy(zemin(512), 0.9, 0.0).convert('RGB').save(J('magaza/play_ikon_512.png'))
    # Tanıtım görseli 1024x500: kapak + logo
    kap = Image.open(J('assets/ui/cover.webp')).convert('RGBA')
    kap = kap.resize((1024, 576), Image.LANCZOS).crop((0, 60, 1024, 560))
    logo(kap, 512, 6, 62)
    kap.convert('RGB').save(J('magaza/tanitim_1024x500.png'))
    # Android: uyarlanabilir ikon zemini + eski tip (kare/yuvarlak) ikonlar
    for ad, boy in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
        dz = J('android-res', f'mipmap-{ad}')
        zemin(boy * 108 // 48).save(os.path.join(dz, 'ic_launcher_background.png'))
        tam = popeyeKoy(zemin(boy), 0.86, 0.03)
        for dosya, tur in (('ic_launcher.png', 'kare'), ('ic_launcher_round.png', 'yuvarlak')):
            o = tam.copy(); o.putalpha(maske(boy, tur)); o.save(os.path.join(dz, dosya))
    os.makedirs(J('android-res/mipmap-anydpi-v26'), exist_ok=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@mipmap/ic_launcher_background"/>\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
    for f in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        open(J('android-res/mipmap-anydpi-v26', f), 'w').write(xml)
    print('mağaza görselleri hazır')

main()
