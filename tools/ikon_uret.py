#!/usr/bin/env python3
"""Uygulama ikonlarını kodla çizilen Popeye'den üretir (şeffaf zeminli).
Çalıştırma (depo kökünde):  python3 -m http.server 8765 &  ;  python3 tools/ikon_uret.py
Çıktı: assets/icons/ (favicon, icon-192, icon-512) ve android-res/ (mipmap-*)."""
import asyncio, base64, os
from playwright.async_api import async_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DPI = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'], executable_path=os.environ.get('CHROME') or None)
        pg = await b.new_page()
        await pg.goto('http://localhost:8765/tools/ikon.html')
        await pg.wait_for_function('window.hazir === true')
        async def yaz(yol, boy, oran):
            veri = await pg.evaluate('([s, k]) => window.ikon(s, k)', [boy, oran])
            tam = os.path.join(KOK, yol)
            os.makedirs(os.path.dirname(tam), exist_ok=True)
            open(tam, 'wb').write(base64.b64decode(veri.split(',')[1]))
        await yaz('assets/icons/favicon.png', 64, 1)
        await yaz('assets/icons/icon-192.png', 192, 1)
        await yaz('assets/icons/icon-512.png', 512, 1)
        for ad, boy in DPI.items():
            await yaz(f'android-res/mipmap-{ad}/ic_launcher.png', boy, 1)
            await yaz(f'android-res/mipmap-{ad}/ic_launcher_round.png', boy, 1)
            # uyarlanabilir ikonun ön katmanı: 108dp tuvalin ortadaki güvenli bölgesi
            await yaz(f'android-res/mipmap-{ad}/ic_launcher_foreground.png', boy * 108 // 48, 0.6)
        await b.close()
    os.makedirs(os.path.join(KOK, 'android-res/values'), exist_ok=True)
    open(os.path.join(KOK, 'android-res/values/ic_launcher_background.xml'), 'w').write(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#00000000</color>\n</resources>\n')
    print('ikonlar hazır')

asyncio.run(main())
