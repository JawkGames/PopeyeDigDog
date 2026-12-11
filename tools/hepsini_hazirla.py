#!/usr/bin/env python3
"""Popeye Dig Dog — Tüm yenilenen görselleri işler, temiz alfa (despill) uygular, hizalar ve oyuna paketler."""
import json
import os
import shutil
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/efca727a-b2f2-49c8-84a7-c09b9faa2bd0'
SCRATCH = os.path.join(ART, 'scratch')
os.makedirs(SCRATCH, exist_ok=True)
K = lambda *p: os.path.join(KOK, *p)

SRC = {
    'popeye_orig': os.path.join(ART, 'popeye_master_sheet_1797001310044.jpg'),
    'popeye_fix':  os.path.join(ART, 'popeye_master_fixed_1797001345433.jpg'),
    'enemies1':    os.path.join(ART, 'enemies_sheet1_1797001398753.jpg'),
    'enemies2':    os.path.join(ART, 'enemies_sheet2_1797001397227.jpg'),
    'items1':      os.path.join(ART, 'items_sheet1_1797001452679.jpg'),
    'items2':      os.path.join(ART, 'items_sheet2_1797001457450.jpg'),
    'deco1':       os.path.join(ART, 'deco_sheet1_1797001509142.jpg'),
    'deco2':       os.path.join(ART, 'deco_sheet2_1797001515301.jpg'),
    'sky1':        os.path.join(ART, 'sky_sheet1_1797001516508.jpg'),
    'sky2':        os.path.join(ART, 'sky_sheet2_1797001514903.jpg'),
    'cover':       os.path.join(ART, 'cover_art_1797001556611.jpg'),
    'icon':        os.path.join(ART, 'popeye_app_icon_1797001561445.jpg'),
}


def chroma_extract(im_rgb, mode='green', bg_thresh=36, hole_thresh=145, keep_all_interior=False):
    """Düz chroma-key (green=#00FF00 veya magenta=#FF00FF) arka planı haloesuz kaldırır."""
    arr = np.array(im_rgb.convert('RGB'), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    if mode == 'green':
        excess = g - np.maximum(r, b)
    else:
        excess = np.minimum(r, b) - g

    # 1) Kenardan flood-fill ile dış arka planı bul
    bg_cand = excess > bg_thresh
    labeled, _ = ndimage.label(bg_cand)
    border_labels = set(np.unique(np.concatenate([
        labeled[0, :], labeled[-1, :], labeled[:, 0], labeled[:, -1]
    ]))) - {0}
    bg_mask = np.isin(labeled, list(border_labels))

    # 2) İçeride kalan saf chroma adaları (bacak arası, kol-gövde arası, joystick halkası, kemer boşlukları)
    if not keep_all_interior:
        pure_holes = (excess > hole_thresh) & (~bg_mask)
        hl, hn = ndimage.label(pure_holes)
        for i in range(1, hn + 1):
            comp = hl == i
            if comp.sum() >= 10:
                bg_mask |= comp

    # 3) Kenar bandı (1-2 px): yumuşak anti-alias + renk sızıntısını (despill) temizle
    edge_band = ndimage.binary_dilation(bg_mask, iterations=2) & (~bg_mask)
    outer_rim = ndimage.binary_dilation(bg_mask, iterations=1) & (~bg_mask)

    alpha = np.where(bg_mask, 0.0, 255.0)
    # Kenar piksellerinde chroma fazlalığına göre yumuşak şeffaflık
    soft_hi = max(48.0, bg_thresh + 12.0)
    soft = np.clip((soft_hi - excess) / 38.0, 0.0, 1.0) * 255.0
    alpha = np.where(outer_rim & (excess > min(10.0, bg_thresh * 0.3)), np.minimum(alpha, soft), alpha)
    alpha = np.where(edge_band & (excess > min(24.0, bg_thresh * 0.65)), np.minimum(alpha, soft), alpha)

    # Despill: kenar bandındaki yeşil/pembe sızıntıyı bastır
    out_r, out_g, out_b = r.copy(), g.copy(), b.copy()
    if mode == 'green':
        sp = edge_band & (excess > 4)
        out_g = np.where(sp, np.minimum(out_g, np.maximum(out_r, out_b) * 0.96), out_g)
        semi = (alpha > 0) & (alpha < 210) & (excess > 12)
        out_r = np.where(semi, out_r * 0.55 + 30 * 0.45, out_r)
        out_g = np.where(semi, out_g * 0.45 + 18 * 0.55, out_g)
        out_b = np.where(semi, out_b * 0.55 + 12 * 0.45, out_b)
    else:
        sp = edge_band & (excess > 4)
        cap = out_g * 1.04 + 8.0
        f = np.clip(excess / 60.0, 0.0, 1.0)
        out_r = np.where(sp, out_r * (1 - 0.55 * f) + np.minimum(out_r, cap) * (0.55 * f), out_r)
        out_b = np.where(sp, out_b * (1 - 0.65 * f) + np.minimum(out_b, cap) * (0.65 * f), out_b)
        semi = (alpha > 0) & (alpha < 210) & (excess > 12)
        out_r = np.where(semi, out_r * 0.5 + 30 * 0.5, out_r)
        out_g = np.where(semi, out_g * 0.6 + 18 * 0.4, out_g)
        out_b = np.where(semi, out_b * 0.45 + 12 * 0.55, out_b)

    # Çok küçük kopuk gürültü parçacıklarını sil
    fg = alpha > 40
    fl, fn = ndimage.label(fg)
    if fn > 1:
        sizes = ndimage.sum(fg, fl, range(1, fn + 1))
        for i, sz in enumerate(sizes, 1):
            if sz < 8:
                alpha = np.where(fl == i, 0.0, alpha)

    rgba = np.dstack([
        np.clip(out_r, 0, 255),
        np.clip(out_g, 0, 255),
        np.clip(out_b, 0, 255),
        np.clip(alpha, 0, 255),
    ]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def extract_row_components(row_rgba, expected=9):
    """Bir satırdaki N ayrı sprite'ı sabit ızgara kesimi yerine bağlı bileşenlere göre eksiksiz ayırır.
    Küçük kopuk efekt parçaları (kıvılcım, damla, hareket çizgisi) en yakın ana gövdeye eklenir."""
    arr = np.array(row_rgba)
    fg = arr[..., 3] > 35
    lab, n = ndimage.label(fg, structure=np.ones((3, 3)))
    comps = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        ys, xs = sl
        area = int((lab[sl] == i).sum())
        if area < 10:
            continue
        comps.append([i, xs.start, ys.start, xs.stop, ys.stop, area])

    # En büyük `expected` bileşen = ana gövdeler
    comps.sort(key=lambda p: -p[5])
    mains = comps[:expected]
    extras = comps[expected:]
    groups = [[m] for m in mains]

    for ex in extras:
        def dist(g):
            q = g[0]
            dx = max(q[1] - ex[3], ex[1] - q[3], 0)
            dy = max(q[2] - ex[4], ex[2] - q[4], 0)
            return dx * 2 + dy
        min(groups, key=dist).append(ex)

    # Soldan sağa ana gövde merkezine göre sırala
    groups.sort(key=lambda g: (g[0][1] + g[0][3]) / 2.0)

    sprites = []
    for g in groups:
        x0 = min(p[1] for p in g)
        y0 = min(p[2] for p in g)
        x1 = max(p[3] for p in g)
        y1 = max(p[4] for p in g)
        mask = np.isin(lab[y0:y1, x0:x1], [p[0] for p in g])
        sub = arr[y0:y1, x0:x1].copy()
        sub[..., 3] = np.where(mask, sub[..., 3], 0)
        sprites.append(Image.fromarray(sub, 'RGBA'))
    return sprites


def slice_grid(im, cols, rows, pad=0):
    """Görüntüyü cols x rows hücreye böler."""
    w, h = im.size
    cw, ch = w / cols, h / rows
    cells = []
    for r in range(rows):
        row = []
        for c in range(cols):
            x0 = max(0, int(round(c * cw)) - pad)
            y0 = max(0, int(round(r * ch)) - pad)
            x1 = min(w, int(round((c + 1) * cw)) + pad)
            y1 = min(h, int(round((r + 1) * ch)) + pad)
            row.append(im.crop((x0, y0, x1, y1)))
        cells.append(row)
    return cells


def bbox_alpha(im, thresh=50):
    a = np.array(im.getchannel('A')) > thresh
    ys = np.where(a.any(axis=1))[0]
    xs = np.where(a.any(axis=0))[0]
    if not len(ys) or not len(xs):
        return None
    return (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1)


def trim_cell(im, thresh=50):
    b = bbox_alpha(im, thresh)
    if not b:
        return im
    return im.crop(b)


def place_in_cell(sprite, cell_size, scale, anchor='bottom', margin=6):
    """Sprite'ı hedef hücreye (cell_size x cell_size) verilen ölçekle yerleştirir."""
    nw = max(1, int(round(sprite.width * scale)))
    nh = max(1, int(round(sprite.height * scale)))
    max_s = min((cell_size - margin * 2) / nw, (cell_size - margin * 2) / nh, 1.0)
    if max_s < 1.0:
        nw = max(1, int(round(nw * max_s)))
        nh = max(1, int(round(nh * max_s)))
    resized = sprite.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGBA', (cell_size, cell_size), (0, 0, 0, 0))
    px = (cell_size - nw) // 2
    if anchor == 'bottom':
        py = cell_size - margin - nh
    else:
        py = (cell_size - nh) // 2
    cell.paste(resized, (px, py), resized)
    return cell


def fit_in_cell(sprite, cell_size, margin=10, anchor='center', stretch_x=False):
    """Sprite'ı hücreye orantılı (veya yatayda tam genişlik) sığdırır."""
    if stretch_x:
        nw = cell_size
        nh = max(1, min(cell_size - margin * 2, int(round(sprite.height * cell_size / sprite.width))))
    else:
        s = min((cell_size - margin * 2) / sprite.width, (cell_size - margin * 2) / sprite.height)
        nw = max(1, int(round(sprite.width * s)))
        nh = max(1, int(round(sprite.height * s)))
    resized = sprite.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGBA', (cell_size, cell_size), (0, 0, 0, 0))
    px = 0 if stretch_x else (cell_size - nw) // 2
    py = (cell_size - margin - nh) if anchor == 'bottom' else (cell_size - nh) // 2
    cell.paste(resized, (px, py), resized)
    return cell


def build_popeye():
    """Popeye 6x4 ana sayfası: Satır 1'deki pipoyu ilk üretimden alıp kusursuz birleştirir."""
    im_fix = Image.open(SRC['popeye_fix']).convert('RGB')
    im_orig = Image.open(SRC['popeye_orig']).convert('RGB')
    if im_orig.size != im_fix.size:
        im_orig = im_orig.resize(im_fix.size, Image.LANCZOS)

    arr_fix = np.array(im_fix)
    arr_orig = np.array(im_orig)
    w, h = im_fix.size
    cw, ch = w / 6, h / 4
    for col in range(4):
        x0, x1 = int(round(col * cw)), int(round((col + 1) * cw))
        y0, y1 = 0, int(round(ch))
        px0 = x0 + int((x1 - x0) * 0.60)
        px1 = x0 + int((x1 - x0) * 0.96)
        py0 = y0 + int((y1 - y0) * 0.16)
        py1 = y0 + int((y1 - y0) * 0.50)
        patch_o = arr_orig[py0:py1, px0:px1]
        patch_f = arr_fix[py0:py1, px0:px1]
        g_exc_o = patch_o[..., 1].astype(int) - np.maximum(patch_o[..., 0], patch_o[..., 2]).astype(int)
        g_exc_f = patch_f[..., 1].astype(int) - np.maximum(patch_f[..., 0], patch_f[..., 2]).astype(int)
        pipe_mask = (g_exc_o < 80) & (g_exc_f > 60)
        pipe_mask = ndimage.binary_dilation(pipe_mask, iterations=1)
        arr_fix[py0:py1, px0:px1] = np.where(pipe_mask[..., None], patch_o, patch_f)

    merged = Image.fromarray(arr_fix, 'RGB')
    merged.save(K('tools/kaynak/popeye_yeni_ham.png'))

    cells = slice_grid(merged, 6, 4)
    extracted = [[trim_cell(chroma_extract(cells[r][c], mode='green', hole_thresh=140)) for c in range(6)] for r in range(4)]

    walk_heights = [extracted[r][c].height for r in range(3) for c in range(4)]
    ref_h = float(np.median(walk_heights))
    C = 256
    TARGET_H = 224.0
    base_scale = TARGET_H / ref_h

    sheet = Image.new('RGBA', (6 * C, 4 * C), (0, 0, 0, 0))
    for r in range(4):
        for c in range(6):
            sp = extracted[r][c]
            anchor = 'center' if (r == 3 and c == 1) else 'bottom'
            cell = place_in_cell(sp, C, base_scale, anchor=anchor, margin=8)
            sheet.paste(cell, (c * C, r * C))

    sheet.save(K('assets/sprites/popeye.webp'), 'WEBP', quality=92, method=6)

    olcek = 1.15
    kayit = {
        'file': 'popeye.webp',
        'cols': 6,
        'rows': 4,
        'size': round(olcek, 4),
        'x': round(-0.5 * olcek, 4),
        'y': round(0.46 - (248 / C) * olcek, 4),
        'selfInflate': False,
        'unified': True,
    }
    print('Popeye hazır:', kayit)
    return kayit, sheet


def build_enemies():
    """8 düşmanı (2 sayfa, 4 satır x 9 sprite) bağlı bileşen yöntemiyle eksiksiz ayırıp 9x1 webp üretir."""
    specs = [
        (SRC['enemies1'], 'green',   ['mole', 'salamander', 'worm', 'bat'],     'enemies1_yeni_ham.png'),
        (SRC['enemies2'], 'magenta', ['beetle', 'slime', 'crab', 'phantom'],    'enemies2_yeni_ham.png'),
    ]
    C = 256
    records = {}
    previews = []

    HEIGHT_TARGET = {
        'mole': 0.90,
        'salamander': 0.92,
        'worm': 0.82,
        'bat': 0.86,
        'beetle': 0.86,
        'slime': 0.82,
        'crab': 0.84,
        'phantom': 0.92,
    }

    for src_path, mode, names, arch_name in specs:
        im = Image.open(src_path).convert('RGB')
        im.save(K('tools/kaynak', arch_name))
        w, h = im.size
        rh = h / 4.0
        for r, name in enumerate(names):
            y0 = int(round(r * rh))
            y1 = int(round((r + 1) * rh))
            row_crop = im.crop((0, y0, w, y1))
            keep_int = name in ('slime', 'worm')
            row_rgba = chroma_extract(row_crop, mode=mode, hole_thresh=150, keep_all_interior=keep_int)
            sprites = extract_row_components(row_rgba, expected=9)
            assert len(sprites) == 9, f'{name} sprite count={len(sprites)}'

            walk_h = float(np.median([sprites[c].height for c in range(6)]))
            walk_w = float(np.median([sprites[c].width for c in range(6)]))
            max_inf_dim = max(sprites[7].width, sprites[7].height, sprites[8].width, sprites[8].height)

            scale = min(192.0 / walk_h, 200.0 / walk_w, 244.0 / max_inf_dim)

            out = Image.new('RGBA', (9 * C, C), (0, 0, 0, 0))
            anchor = 'center' if name in ('bat', 'phantom') else 'bottom'
            for c, sp in enumerate(sprites):
                cell = place_in_cell(sp, C, scale, anchor=anchor, margin=6)
                out.paste(cell, (c * C, 0))

            out.save(K('assets/sprites', f'{name}.webp'), 'WEBP', quality=92, method=6)
            previews.append((name, out))

            ui_icon = fit_in_cell(sprites[2], 160, margin=8, anchor='center')
            ui_icon.save(K('assets/ui', f'dusman_{name}.webp'), 'WEBP', quality=92, method=6)

            walk_h_in_cell = (walk_h * scale) / C
            walk_w_in_cell = (walk_w * scale) / C
            olcek = min(HEIGHT_TARGET[name] / walk_h_in_cell, 0.96 / walk_w_in_cell)
            if anchor == 'bottom':
                y_off = 0.45 - ((C - 6) / C) * olcek
            else:
                y_off = -0.5 * olcek

            records[name] = {
                'file': f'{name}.webp',
                'cols': 9,
                'rows': 1,
                'size': round(olcek, 4),
                'x': round(-0.5 * olcek, 4),
                'y': round(y_off, 4),
                'selfInflate': True,
                'dir4': True,
            }
            print(f'Düşman {name}:', records[name])

    return records, previews


def build_items():
    """48 nesne + UI ikonunu 8x6 nesneler.webp ve assets/ui/*.webp olarak üretir."""
    AD = [
        'rock_grey', 'rock_ice', 'rock_lava', 'rock_crystal', 'rock_gold', 'rock_purple', 'stone', 'rock_break',
        'gem_cyan', 'gem_green', 'gem_yellow', 'gem_pink', 'gem_orange', 'gem_ice', 'gem_red', 'tnt',
        'tnt_lit', 'pipe', 'lava', 'flame1', 'flame2', 'flame3', 'tip', 'hose',
        'fish', 'carrot', 'apple', 'cheese', 'shroom', 'pepper', 'pearl', 'crown',
        'magnet', 'speed', 'dig', 'range', 'pump', 'score2', 'slow', 'helmet',
        'shield', 'twin', 'life', 'joy_base', 'joy_knob', 'btn_pump', 'btn_bolt', 'star',
    ]
    ARAYUZ = AD[32:]

    im1 = Image.open(SRC['items1']).convert('RGB')
    im2 = Image.open(SRC['items2']).convert('RGB')
    im1.save(K('tools/kaynak/nesneler1_yeni_ham.png'))
    im2.save(K('tools/kaynak/nesneler2_yeni_ham.png'))

    g1 = slice_grid(im1, 6, 4)
    g2 = slice_grid(im2, 6, 4)
    raw_cells = [g1[r][c] for r in range(4) for c in range(6)] + [g2[r][c] for r in range(4) for c in range(6)]

    COLS, ROWS, C = 8, 6, 192
    out = Image.new('RGBA', (COLS * C, ROWS * C), (0, 0, 0, 0))

    for i, name in enumerate(AD):
        mode = 'magenta' if i < 24 else 'green'
        allow_holes = name in ('joy_base', 'pump', 'magnet', 'dig', 'slow', 'rock_break', 'tnt', 'tnt_lit')
        # Pembe elmasın rose-pink yüzeyleri korunması için magenta eşiği yüksek tutulur
        bg_th = 135 if name == 'gem_pink' else 36
        sp = trim_cell(chroma_extract(raw_cells[i], mode=mode, bg_thresh=bg_th, hole_thresh=120, keep_all_interior=(not allow_holes)))

        if name in ('flame1', 'flame2', 'flame3', 'hose'):
            cell = fit_in_cell(sp, C, margin=6, anchor='center', stretch_x=True)
        elif name in ('stone', 'rock_grey', 'rock_ice', 'rock_lava', 'rock_crystal', 'rock_gold', 'rock_purple'):
            cell = fit_in_cell(sp, C, margin=4, anchor='center')
        else:
            cell = fit_in_cell(sp, C, margin=10, anchor='center')

        cx, cy = (i % COLS) * C, (i // COLS) * C
        out.paste(cell, (cx, cy))
        if name in ARAYUZ:
            cell.save(K('assets/ui', f'{name}.webp'), 'WEBP', quality=92, method=6)

    out.save(K('assets/sprites/nesneler.webp'), 'WEBP', quality=92, method=6)
    rec = {'file': 'nesneler.webp', 'cols': COLS, 'rows': ROWS, 'names': AD, 'ui': ARAYUZ}
    print('Nesneler hazır:', len(AD))
    return rec, out


def taban_hesapla(im):
    a = np.array(im.getchannel('A')) > 60
    kol = np.where(a[int(a.shape[0] * 0.88):].any(axis=0))[0]
    if not len(kol):
        return [0.0, 1.0]
    return [round(float(kol[0]) / a.shape[1], 3), round(float(kol[-1] + 1) / a.shape[1], 3)]


def build_decos():
    """8 dünya x 6 yeryüzü süsünü (8 sütun = dünya, 6 satır = tür) susler.webp olarak üretir."""
    im1 = Image.open(SRC['deco1']).convert('RGB')
    im2 = Image.open(SRC['deco2']).convert('RGB')
    im1.save(K('tools/kaynak/susler1_yeni_ham.png'))
    im2.save(K('tools/kaynak/susler2_yeni_ham.png'))

    g1 = slice_grid(im1, 6, 4)  # worlds 0..3 x 6 types
    g2 = slice_grid(im2, 6, 4)  # worlds 4..7 x 6 types

    C = 256
    out = Image.new('RGBA', (8 * C, 6 * C), (0, 0, 0, 0))
    boxes = [[0, 0, 160, 160]] * 48
    bases = [[0.0, 1.0]] * 48

    for w in range(8):
        mode = 'magenta' if w < 4 else 'green'
        row_src = g1[w] if w < 4 else g2[w - 4]
        for t in range(6):
            sp = trim_cell(chroma_extract(row_src[t], mode=mode, hole_thresh=135, keep_all_interior=False))
            k = min((C - 12) / sp.width, (C - 12) / sp.height)
            nw, nh = max(1, int(round(sp.width * k))), max(1, int(round(sp.height * k)))
            rs = sp.resize((nw, nh), Image.LANCZOS)
            px = (C - nw) // 2
            py = C - 4 - nh
            out.paste(rs, (w * C + px, t * C + py), rs)
            idx = t * 8 + w
            f = 160.0 / C
            boxes[idx] = [round(px * f, 2), round(py * f, 2), round((px + nw) * f, 2), round((py + nh) * f, 2)]
            bases[idx] = taban_hesapla(rs)

    out.save(K('assets/sprites/susler.webp'), 'WEBP', quality=90, method=6)
    rec = {'file': 'susler.webp', 'cols': 8, 'rows': 6, 'boxes': boxes, 'bases': bases}
    print('Süsler hazır: 48')
    return rec, out


def build_skies():
    """8 dünya gökyüzünü gok.webp (2 sütun x 4 satır) olarak üretir."""
    im1 = Image.open(SRC['sky1']).convert('RGB')
    im2 = Image.open(SRC['sky2']).convert('RGB')
    im1.save(K('tools/kaynak/gok1_yeni_ham.png'))
    im2.save(K('tools/kaynak/gok2_yeni_ham.png'))

    PW, PH = 1280, 427
    out = Image.new('RGB', (2 * PW, 4 * PH))
    panels = []
    for im in (im1, im2):
        w, h = im.size
        bh = h / 4.0
        for j in range(4):
            # Komşu şerit kenarından 3 px kırp ki sızıntı olmasın
            y0 = int(round(j * bh)) + (3 if j > 0 else 0)
            y1 = int(round((j + 1) * bh)) - (3 if j < 3 else 0)
            panels.append(im.crop((0, y0, w, y1)).resize((PW, PH), Image.LANCZOS))

    for w, panel in enumerate(panels):
        out.paste(panel, ((w % 2) * PW, (w // 2) * PH))

    out.save(K('assets/sprites/gok.webp'), 'WEBP', quality=90, method=6)
    print('Gökyüzleri hazır: 8')
    return {'file': 'gok.webp', 'cols': 2, 'rows': 4}


def build_cover_and_icons():
    """Kapak resmi, HUD Popeye baş ikonu ve tüm Web/Android uygulama ikonlarını üretir."""
    # Kapak
    cov = Image.open(SRC['cover']).convert('RGB')
    cov.save(K('tools/kaynak/kapak_yeni_ham.png'))
    cov.resize((1600, 900), Image.LANCZOS).save(K('assets/ui/cover.webp'), 'WEBP', quality=90, method=6)

    # Popeye ikon & HUD baş ikonu
    icon_raw = Image.open(SRC['icon']).convert('RGB')
    icon_raw.save(K('tools/kaynak/popeye_ikon_yeni_ham.png'))
    icon_rgba = trim_cell(chroma_extract(icon_raw, mode='green', hole_thresh=140, keep_all_interior=False))

    # HUD can ikonu (popeye_bas.webp): sadece başı + kaskı + piposu (yaka üstündeki en büyük bağlı parça — yan el/pompa ucu düşer)
    iw, ih = icon_rgba.size
    head_crop = icon_rgba.crop((int(iw * 0.16), 0, int(iw * 0.86), int(ih * 0.455)))
    harr = np.array(head_crop)
    ch, cw = harr.shape[:2]
    harr[int(ch * 0.68):, :int(cw * 0.28), 3] = 0
    hlab, hn = ndimage.label(harr[..., 3] > 30, structure=np.ones((3, 3)))
    if hn > 1:
        hsizes = ndimage.sum(harr[..., 3] > 30, hlab, range(1, hn + 1))
        main_id = 1 + int(np.argmax(hsizes))
        harr[..., 3] = np.where(hlab == main_id, harr[..., 3], 0)
    head = trim_cell(Image.fromarray(harr, 'RGBA'))
    head_sq = fit_in_cell(head, 160, margin=8, anchor='center')
    head_sq.save(K('assets/ui/popeye_bas.webp'), 'WEBP', quality=92, method=6)

    # Web & Android uygulama ikonları (tam Popeye amblemi, şeffaf zeminli)
    def save_icon(path, size, fill_ratio=0.92):
        margin = int(round(size * (1.0 - fill_ratio) / 2.0))
        img = fit_in_cell(icon_rgba, size, margin=max(1, margin), anchor='center')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        img.save(path, 'PNG')

    save_icon(K('assets/icons/favicon.png'), 64, 0.94)
    save_icon(K('assets/icons/icon-192.png'), 192, 0.94)
    save_icon(K('assets/icons/icon-512.png'), 512, 0.94)

    dpi = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
    for name, sz in dpi.items():
        save_icon(K(f'android-res/mipmap-{name}/ic_launcher.png'), sz, 0.92)
        save_icon(K(f'android-res/mipmap-{name}/ic_launcher_round.png'), sz, 0.90)
        save_icon(K(f'android-res/mipmap-{name}/ic_launcher_foreground.png'), sz * 108 // 48, 0.62)

    print('Kapak, HUD baş ve uygulama ikonları hazır!')
    return head_sq, icon_rgba


def make_preview(pop_sheet, enemy_previews, items_sheet, deco_sheet):
    """Tüm çıkarılan şeffaf sprite'ları koyu mağara zemininde görsel kalite kontrolüne hazırlar."""
    bg = (43, 24, 16)  # oyun tüneli rengi #2b1810
    # 1) Popeye + Düşmanlar kontrol görseli
    pw, ph = 1440, 1280
    cv = Image.new('RGB', (pw, ph), bg)
    # Popeye üstte (720x480)
    p_small = pop_sheet.resize((720, 480), Image.LANCZOS)
    cv.paste(p_small, (20, 10), p_small)
    # Düşmanlar (8 satır)
    y = 500
    for name, es in enemy_previews:
        es_small = es.resize((864, 96), Image.LANCZOS)
        cv.paste(es_small, (20, y), es_small)
        y += 96
    # Items sağ üstte
    it_small = items_sheet.resize((640, 480), Image.LANCZOS)
    cv.paste(it_small, (770, 10), it_small)
    # Decos sağ altta
    dc_small = deco_sheet.resize((540, 405), Image.LANCZOS)
    cv.paste(dc_small, (890, 520), dc_small)
    out_p = os.path.join(SCRATCH, 'extracted_qa_preview.png')
    cv.save(out_p)
    print('QA önizleme kaydedildi:', out_p)


def main():
    os.makedirs(K('assets/sprites'), exist_ok=True)
    os.makedirs(K('assets/ui'), exist_ok=True)
    os.makedirs(K('tools/kaynak'), exist_ok=True)

    manifest = {}
    manifest['popeye'], pop_sheet = build_popeye()
    en_recs, en_previews = build_enemies()
    manifest.update(en_recs)
    manifest['_items'], items_sheet = build_items()
    manifest['_deco'], deco_sheet = build_decos()
    manifest['_sky'] = build_skies()
    build_cover_and_icons()

    # Eski kullanılmayan Popeye parçalı dosyalarını temizle
    for old in ['popeye_yuru.webp', 'popeye_on.webp', 'popeye_arka.webp', 'popeye_pompa.webp', 'popeye_pompa_arka.webp', 'popeye_eylem.webp']:
        p = K('assets/sprites', old)
        if os.path.exists(p):
            os.remove(p)
    for old_ui in ['dusman_popeye.webp', 'dusman_popeye_eylem.webp']:
        p = K('assets/ui', old_ui)
        if os.path.exists(p):
            os.remove(p)

    with open(K('assets/sprites/sprites.json'), 'w') as f:
        json.dump(manifest, f, indent=1)
    print('sprites.json güncellendi!')

    make_preview(pop_sheet, en_previews, items_sheet, deco_sheet)


if __name__ == '__main__':
    main()
