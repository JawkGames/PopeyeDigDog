// Popeye (1929 çizgi roman görünümü): beyaz denizci kepi, kısık göz, yarık koca çene, soğan burun,
// mısır koçanı pipo, ince üst kol + çapa dövmeli dev ön kol, koyu gömlek, kırmızı yaka, paçası bol pantolon.
// Üç bakış: yan (sağa bakar; sola için ayna), ön (aşağı), arka (yukarı). Parçalar ortak işlevlerden kurulur.

import { INK, LW, TAU, fs, ell, circ, rr, poly, blob, line, limb, shine, tone, vol, pBlob, pEll } from './lib.js';

const SKIN = '#f6c198', SKIN_D = '#e2a479', NOSE = '#f2a37e', NAVY = '#27325a', BLUE = '#4a82cf', BOOT = '#7a4623';
const WHITE = '#fbfbf6', RED = '#dc3a2f', GOLD = '#ffd34d', COB = '#dba244', STEEL = '#a9b6c4', GUN = '#cf3a2e', TATTOO = '#2b4c8c';
const THIN = LW * 0.6;

/** o: { view:'side'|'front'|'back', walk, moving, pumpT, helmet, time, dead, cheer } */
export function drawPopeye(c, o) {
  c.save();
  c.translate(0, 0.02);
  c.scale(0.96, 0.96);
  if (o.view === 'front') front(c, o);
  else if (o.view === 'back') back(c, o);
  else side(c, o);
  c.restore();
}

const kick = (t) => (t < 0.18 ? Math.sin((t / 0.18) * Math.PI) : 0); // pompalama anındaki geri tepme
const stride = (o) => (o.moving ? Math.sin(o.walk * TAU) : 0);
const bobOf = (o) => (o.moving ? Math.abs(Math.cos(o.walk * TAU)) * 0.022 : Math.sin((o.time || 0) * 3) * 0.006);

// ---------- ortak parçalar ----------
function shoeSide(c, x, y, far) {
  const col = far ? tone(BOOT, -0.22) : BOOT;
  blob(c, [[x - 0.075, y - 0.035], [x + 0.02, y - 0.07], [x + 0.14, y - 0.02], [x + 0.15, y + 0.04], [x - 0.075, y + 0.04]], col);
  line(c, x - 0.07, y + 0.042, x + 0.145, y + 0.042, '#2a180c', 0.032);
  shine(c, x + 0.075, y - 0.02, 0.035, 0.013, 0.45, 0.2);
}

function legSide(c, hx, hy, fx, fy, far) {
  const col = far ? tone(BLUE, -0.25) : BLUE;
  poly(c, [[hx - 0.065, hy], [hx + 0.065, hy], [fx + 0.085, fy], [fx - 0.085, fy]], col);
  line(c, fx - 0.075, fy - 0.035, fx + 0.075, fy - 0.035, tone(col, -0.35), 0.014);
  if (!far) line(c, (hx + fx) / 2 - 0.02, hy + 0.03, fx - 0.03, fy - 0.05, tone(col, 0.3), 0.014);
  shoeSide(c, fx - 0.01, fy + 0.03, far);
}

function legFront(c, s, lift) {
  const fy = 0.38 - lift;
  poly(c, [[s * 0.015, 0.24], [s * 0.135, 0.24], [s * 0.165, fy], [s * 0.02, fy]], BLUE);
  line(c, s * 0.03, fy - 0.035, s * 0.155, fy - 0.035, tone(BLUE, -0.35), 0.014);
  ell(c, s * 0.095, fy + 0.035, 0.085, 0.05, BOOT, LW);
  shine(c, s * 0.095, fy + 0.015, 0.04, 0.013, 0.4);
}

function anchor(c, x, y, s, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.lineWidth = 0.02 * s;
  c.strokeStyle = TATTOO;
  c.beginPath();
  c.moveTo(0, -0.04 * s); c.lineTo(0, 0.04 * s);
  c.moveTo(-0.022 * s, -0.02 * s); c.lineTo(0.022 * s, -0.02 * s);
  c.stroke();
  c.beginPath(); c.arc(0, 0.005 * s, 0.034 * s, 0.1, Math.PI - 0.1); c.stroke();
  c.beginPath(); c.arc(0, -0.05 * s, 0.012 * s, 0, TAU); c.stroke();
  c.restore();
}

/** Dev ön kol + yumruk: dirsekten (ex,ey) bileğe (wx,wy). tat: dövme, far: arkadaki kol */
function forearm(c, ex, ey, wx, wy, tat, far) {
  const L = Math.hypot(wx - ex, wy - ey), a = Math.atan2(wy - ey, wx - ex), col = far ? SKIN_D : SKIN;
  c.save();
  c.translate(ex, ey);
  c.rotate(a);
  vol(c, pBlob([[-0.02, -0.045], [L * 0.45, -0.115], [L, -0.09], [L + 0.035, 0], [L, 0.09], [L * 0.45, 0.115], [-0.02, 0.045]]), col, { x: L * 0.55, y: 0, r: 0.1 });
  line(c, L * 0.98, -0.07, L * 0.98, 0.07, tone(col, -0.3), 0.014);
  if (tat) anchor(c, L * 0.52, 0.005, 1, -a);
  vol(c, pEll(L + 0.085, 0, 0.078, 0.074), col, { x: L + 0.085, y: 0, r: 0.075 });
  for (let i = 0; i < 3; i++) line(c, L + 0.1 + i * 0.012, -0.04 + i * 0.03, L + 0.14 - i * 0.004, -0.035 + i * 0.03, tone(col, -0.35), 0.012);
  c.restore();
}

function gun(c, x, y, rot, k) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  line(c, -0.1 - k * 0.04, 0, -0.02, 0, '#6b7785', 0.032);
  rr(c, -0.15 - k * 0.04, -0.04, 0.04, 0.08, 0.014, '#4a5560');
  rr(c, -0.03, -0.045, 0.2, 0.09, 0.028, GUN);
  line(c, 0.02, -0.045, 0.02, 0.045, GOLD, 0.02);
  line(c, 0.12, -0.045, 0.12, 0.045, GOLD, 0.02);
  shine(c, 0.07, -0.022, 0.07, 0.011, 0.55);
  rr(c, 0.165, -0.026, 0.065, 0.052, 0.012, STEEL);
  c.restore();
}

function cap(c, o, x, y, rot, w = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  if (o.helmet) {
    c.beginPath(); c.ellipse(0, 0.02, 0.17 * w, 0.15, 0, Math.PI, TAU); c.closePath(); fs(c, STEEL);
    rr(c, -0.2 * w, 0.0, 0.4 * w, 0.05, 0.022, tone(STEEL, -0.2));
    rr(c, -0.025, -0.13, 0.05, 0.14, 0.02, tone(STEEL, 0.3), THIN);
    shine(c, -0.07 * w, -0.07, 0.05, 0.022, 0.6, -0.4);
  } else {
    // "dixie cup" denizci kepi: tepe + yukarı kıvrık siper
    vol(c, pBlob([[-0.13 * w, -0.02], [-0.1 * w, -0.15], [0.09 * w, -0.16], [0.13 * w, -0.02]]), WHITE, { x: 0, y: -0.08, r: 0.1 });
    vol(c, pBlob([[-0.19 * w, 0.03], [-0.18 * w, -0.05], [0, -0.075], [0.18 * w, -0.05], [0.19 * w, 0.03], [0, 0.055]]), WHITE, { x: 0, y: -0.01, r: 0.12 });
    line(c, -0.14 * w, 0.0, 0.14 * w, 0.0, '#c3ccd8', 0.013);
  }
  c.restore();
}

function pipe(c, x, y, a, o) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  line(c, 0, 0, 0.14, 0, '#4f3218', 0.042);
  rr(c, 0.11, -0.085, 0.08, 0.1, 0.018, COB);
  line(c, 0.115, -0.05, 0.185, -0.05, tone(COB, -0.3), 0.012);
  line(c, 0.115, -0.02, 0.185, -0.02, tone(COB, -0.3), 0.012);
  rr(c, 0.105, -0.1, 0.09, 0.025, 0.01, tone(COB, -0.35), THIN);
  c.restore();
  if (o.time !== undefined && !o.dead) {
    const px = x + Math.cos(a) * 0.15 + Math.sin(a) * 0.1, py = y + Math.sin(a) * 0.15 - Math.cos(a) * 0.1;
    for (let i = 0; i < 2; i++) {
      const t = (o.time * 0.7 + i * 0.5) % 1;
      c.globalAlpha = 0.55 * (1 - t);
      circ(c, px + Math.sin(t * 5 + i) * 0.025, py - 0.03 - t * 0.16, 0.02 + t * 0.026, '#ffffff', 0);
      c.globalAlpha = 1;
    }
  }
}

function torso(c, pts, cx) {
  vol(c, pBlob(pts), NAVY, { x: cx, y: 0.12, r: 0.17 });
}

function xEye(c, x, y) {
  line(c, x - 0.03, y - 0.03, x + 0.03, y + 0.03, INK, 0.03);
  line(c, x + 0.03, y - 0.03, x - 0.03, y + 0.03, INK, 0.03);
}

// ---------- yan ----------
function headSide(c, o) {
  // kulak
  circ(c, -0.075, -0.17, 0.045, SKIN_D, LW);
  c.beginPath(); c.arc(-0.07, -0.17, 0.02, 0.6, 4); c.lineWidth = 0.012; c.strokeStyle = tone(SKIN_D, -0.35); c.stroke();
  // kafa + öne çıkık çene tek kütle
  vol(c, pBlob([[-0.17, -0.2], [-0.13, -0.35], [0.02, -0.39], [0.14, -0.33], [0.17, -0.23], [0.2, -0.14], [0.285, -0.075], [0.25, 0.03], [0.12, 0.05], [-0.03, 0.0], [-0.14, -0.08]]), SKIN, { x: 0.03, y: -0.17, r: 0.2 });
  circ(c, 0.05, -0.12, 0.035, 'rgba(240,120,105,0.4)', 0);
  // pipo ağzın köşesinde
  pipe(c, 0.2, -0.075, -0.22, o);
  // ağız + çene yarığı
  c.beginPath(); c.moveTo(0.1, -0.055); c.quadraticCurveTo(0.17, -0.03, 0.235, -0.085); c.lineWidth = 0.028; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(0.085, -0.07, 0.04, 0.7, 2.2); c.lineWidth = 0.018; c.stroke();
  c.beginPath(); c.arc(0.245, -0.005, 0.028, 2.2, 4.2); c.lineWidth = 0.016; c.strokeStyle = tone(SKIN, -0.35); c.stroke();
  // soğan burun
  vol(c, pEll(0.215, -0.2, 0.07, 0.06), NOSE, { x: 0.215, y: -0.2, r: 0.065 });
  // göz + kaş
  if (o.dead) xEye(c, 0.09, -0.245);
  else {
    ell(c, 0.092, -0.245, 0.04, 0.05, '#ffffff', THIN);
    circ(c, 0.105, -0.24, 0.022, INK, 0);
    circ(c, 0.098, -0.25, 0.008, '#ffffff', 0);
    line(c, 0.03, -0.31, 0.15, -0.295, INK, 0.036);
  }
  cap(c, o, -0.015, -0.345, -0.16);
}

function side(c, o) {
  const sw = stride(o), bob = bobOf(o), k = kick(o.pumpT ?? 9);
  // arkadaki kol
  limb(c, -0.07, 0.04 - bob, -0.13 - sw * 0.03, 0.12 - bob, 0.065, tone(NAVY, -0.2));
  c.save(); c.translate(0, -bob); c.scale(0.82, 0.82);
  forearm(c, -0.16 - sw * 0.04, 0.14, -0.2 - sw * 0.08, 0.26, false, true);
  c.restore();
  legSide(c, -0.03, 0.24, -0.04 - sw * 0.12, 0.38, true);
  legSide(c, 0.0, 0.24, 0.01 + sw * 0.12, 0.38, false);
  c.translate(0, -bob);
  torso(c, [[-0.17, -0.02], [0.0, -0.06], [0.14, 0.0], [0.16, 0.2], [0.02, 0.3], [-0.16, 0.27]], -0.01);
  // kemer + toka
  line(c, -0.15, 0.245, 0.13, 0.235, '#141a30', 0.035);
  rr(c, 0.05, 0.215, 0.05, 0.045, 0.008, GOLD, THIN);
  // kırmızı denizci yakası + düğmeler
  poly(c, [[-0.06, -0.045], [0.13, -0.01], [0.07, 0.085], [-0.02, 0.02]], RED, LW * 0.8);
  line(c, -0.03, 0.005, 0.07, 0.065, GOLD, 0.012);
  circ(c, 0.1, 0.13, 0.019, GOLD, THIN);
  circ(c, 0.1, 0.19, 0.019, GOLD, THIN);
  headSide(c, o);
  // öndeki kol: ince üst kol, pompa tabancası, dev ön kol
  limb(c, 0.0, 0.04, 0.03, 0.13, 0.07, NAVY);
  gun(c, 0.3 - k * 0.03, 0.14, 0, k);
  forearm(c, 0.03 - k * 0.02, 0.155, 0.185 - k * 0.03, 0.15, true, false);
}

// ---------- ön ----------
function headFront(c, o) {
  for (const s of [-1, 1]) {
    circ(c, s * 0.175, -0.19, 0.045, SKIN_D, LW);
    c.beginPath(); c.arc(s * 0.175, -0.19, 0.02, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.3); c.lineWidth = 0.012; c.strokeStyle = tone(SKIN_D, -0.35); c.stroke();
  }
  // çene kafadan geniş
  vol(c, pBlob([[-0.165, -0.24], [-0.12, -0.38], [0, -0.4], [0.12, -0.38], [0.165, -0.24], [0.2, -0.1], [0.13, 0.04], [0, 0.07], [-0.13, 0.04], [-0.2, -0.1]]), SKIN, { x: 0, y: -0.15, r: 0.2 });
  for (const s of [-1, 1]) circ(c, s * 0.12, -0.13, 0.035, 'rgba(240,120,105,0.4)', 0);
  pipe(c, 0.075, -0.045, 0.2, o);
  if (o.dead) {
    xEye(c, -0.085, -0.26); xEye(c, 0.085, -0.26);
    ell(c, -0.01, -0.05, 0.035, 0.04, INK, 0);
  } else {
    // sol göz açık, sağ göz kısık
    ell(c, -0.085, -0.26, 0.042, 0.05, '#ffffff', THIN);
    circ(c, -0.08, -0.255, 0.023, INK, 0);
    circ(c, -0.088, -0.265, 0.008, '#ffffff', 0);
    c.beginPath(); c.arc(0.085, -0.275, 0.04, 0.35, Math.PI - 0.35); c.lineWidth = 0.028; c.strokeStyle = INK; c.stroke();
    line(c, -0.14, -0.325, -0.035, -0.31, INK, 0.034);
    line(c, 0.035, -0.3, 0.14, -0.325, INK, 0.034);
    // çarpık sırıtış
    c.beginPath(); c.moveTo(-0.09, -0.06); c.quadraticCurveTo(0.0, -0.005, 0.1, -0.055); c.lineWidth = 0.028; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(-0.1, -0.07, 0.03, 1.0, 2.6); c.lineWidth = 0.018; c.stroke();
  }
  line(c, 0, 0.025, 0, 0.055, tone(SKIN, -0.35), 0.016);
  vol(c, pEll(0.0, -0.165, 0.062, 0.058), NOSE, { x: 0, y: -0.165, r: 0.06 });
  cap(c, o, 0, -0.355, -0.07, 1.02);
}

function bodyFront(c, o, backSide) {
  const sw = stride(o);
  legFront(c, -1, Math.max(0, sw) * 0.06);
  legFront(c, 1, Math.max(0, -sw) * 0.06);
  c.translate(0, -bobOf(o));
  torso(c, [[-0.19, 0.0], [0.0, -0.06], [0.19, 0.0], [0.17, 0.25], [0.0, 0.31], [-0.17, 0.25]], 0);
  line(c, -0.165, 0.245, 0.165, 0.245, '#141a30', 0.035);
  if (backSide) {
    rr(c, -0.125, -0.05, 0.25, 0.14, 0.02, '#e9eef5', LW * 0.8);
    line(c, -0.1, 0.055, 0.1, 0.055, RED, 0.016);
    line(c, -0.1, 0.03, 0.1, 0.03, RED, 0.012);
  } else {
    rr(c, -0.025, 0.222, 0.05, 0.045, 0.008, GOLD, THIN);
    poly(c, [[-0.1, -0.04], [0.1, -0.04], [0.0, 0.09]], RED, LW * 0.8);
    line(c, -0.07, -0.02, 0.0, 0.065, GOLD, 0.012);
    line(c, 0.07, -0.02, 0.0, 0.065, GOLD, 0.012);
    circ(c, 0, 0.14, 0.019, GOLD, THIN);
    circ(c, 0, 0.195, 0.019, GOLD, THIN);
  }
}

function front(c, o) {
  const k = kick(o.pumpT ?? 9);
  bodyFront(c, o, false);
  for (const s of [-1, 1]) {
    limb(c, s * 0.16, 0.035, s * 0.215, o.cheer ? 0.0 : 0.085, 0.07, NAVY);
    if (o.cheer) forearm(c, s * 0.225, 0.0, s * 0.25, -0.13 - Math.abs(Math.sin((o.time || 0) * 10)) * 0.03, s < 0, false);
    else {
      if (s > 0) gun(c, 0.255, 0.33 + k * 0.03, Math.PI / 2, k);
      forearm(c, s * 0.225, 0.095, s * 0.245, 0.2 + (s > 0 ? k * 0.02 : 0), s < 0, false);
    }
  }
  headFront(c, o);
}

// ---------- arka ----------
function back(c, o) {
  const k = kick(o.pumpT ?? 9);
  gun(c, 0.255, -0.13 - k * 0.03, -Math.PI / 2, k);
  bodyFront(c, o, true);
  for (const s of [-1, 1]) {
    limb(c, s * 0.16, 0.035, s * 0.215, 0.085, 0.07, NAVY);
    if (s > 0) forearm(c, 0.225, 0.08, 0.25, -0.02 - k * 0.03, false, false);
    else forearm(c, -0.225, 0.095, -0.245, 0.2, false, false);
  }
  for (const s of [-1, 1]) circ(c, s * 0.175, -0.19, 0.045, SKIN_D, LW);
  vol(c, pBlob([[-0.165, -0.24], [-0.12, -0.38], [0, -0.4], [0.12, -0.38], [0.165, -0.24], [0.17, -0.1], [0.1, 0.02], [0, 0.04], [-0.1, 0.02], [-0.17, -0.1]]), SKIN, { x: 0, y: -0.15, r: 0.2 });
  line(c, -0.07, -0.06, 0.07, -0.06, tone(SKIN, -0.28), 0.016);
  line(c, -0.05, -0.02, 0.05, -0.02, tone(SKIN, -0.28), 0.014);
  cap(c, o, 0, -0.34, 0.05, 1.05);
}

/** Can göstergesi / ikon için baş (ön bakış), ±0.5 kutuya sığar */
export function drawPopeyeHead(c) {
  c.save();
  c.translate(0, 0.33);
  c.scale(1.75, 1.75);
  headFront(c, {});
  c.restore();
}
