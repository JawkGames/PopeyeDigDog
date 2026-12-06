// Popeye (1929 çizgi roman görünümü): beyaz denizci kepi, kısık göz, koca çene, mısır koçanı pipo,
// çapa dövmeli iri ön kollar. Üç bakış: yan (sağa bakar; sola için ayna), ön (aşağı), arka (yukarı).

import { INK, LW, TAU, ell, circ, rr, poly, blob, line, limb, shine, tone } from './lib.js';

const SKIN = '#f3bd8f', SKIN_D = '#e3a274', NAVY = '#2a3963', BLUE = '#4279c4', BOOT = '#6d4020';
const WHITE = '#f8f8f3', RED = '#d8362c', COB = '#d99e42', STEEL = '#a9b6c4', GUN = '#cf3a2e', TATTOO = '#2b4c8c';

/** o: { view:'side'|'front'|'back', walk, moving, pumpT, helmet, time, dead, cheer } */
export function drawPopeye(c, o) {
  c.save();
  if (o.view === 'front') front(c, o);
  else if (o.view === 'back') back(c, o);
  else side(c, o);
  c.restore();
}

const kick = (t) => (t < 0.18 ? Math.sin((t / 0.18) * Math.PI) : 0); // pompalama anındaki geri tepme

function leg(c, hx, hy, fx, fy, far) {
  limb(c, hx, hy, fx, fy, 0.105, far ? tone(BLUE, -0.25) : BLUE);
  ell(c, fx + 0.035, fy + 0.035, 0.088, 0.047, far ? tone(BOOT, -0.2) : BOOT, LW);
}

function anchor(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.lineWidth = 0.018 * s;
  c.strokeStyle = TATTOO;
  c.beginPath();
  c.moveTo(0, -0.035 * s);
  c.lineTo(0, 0.035 * s);
  c.moveTo(-0.02 * s, -0.018 * s);
  c.lineTo(0.02 * s, -0.018 * s);
  c.stroke();
  c.beginPath();
  c.arc(0, 0.005 * s, 0.03 * s, 0.15, Math.PI - 0.15);
  c.stroke();
  c.restore();
}

function cap(c, o, x, y, rot, w = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  if (o.helmet) {
    c.beginPath();
    c.ellipse(0, 0.02, 0.15 * w, 0.12, 0, Math.PI, TAU);
    c.closePath();
    c.fillStyle = STEEL; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    rr(c, -0.17 * w, 0.0, 0.34 * w, 0.045, 0.02, tone(STEEL, -0.2));
    shine(c, -0.05 * w, -0.06, 0.05, 0.025, 0.6, -0.4);
  } else {
    ell(c, 0, -0.03, 0.115 * w, 0.078, WHITE);
    rr(c, -0.15 * w, -0.012, 0.3 * w, 0.052, 0.026, WHITE);
    line(c, -0.11 * w, 0.014, 0.11 * w, 0.014, '#c9d2dc', 0.012);
  }
  c.restore();
}

function gun(c, x, y, rot, k) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  line(c, -0.09 - k * 0.04, 0, -0.02, 0, '#6b7785', 0.03);          // piston kolu
  rr(c, -0.14 - k * 0.04, -0.035, 0.035, 0.07, 0.012, '#4a5560');   // tutamak
  rr(c, -0.03, -0.04, 0.2, 0.08, 0.025, GUN);                        // gövde
  shine(c, 0.06, -0.018, 0.07, 0.012, 0.5);
  rr(c, 0.165, -0.022, 0.06, 0.044, 0.012, STEEL);                   // ağız
  c.restore();
}

function side(c, o) {
  const sw = o.moving ? Math.sin(o.walk * TAU) : 0;
  const bob = o.moving ? Math.abs(Math.cos(o.walk * TAU)) * 0.022 : Math.sin((o.time || 0) * 3) * 0.006;
  const k = kick(o.pumpT ?? 9);
  // arka kol
  limb(c, -0.08, 0.04 - bob, -0.16 - sw * 0.05, 0.15 - bob, 0.08, SKIN_D);
  circ(c, -0.17 - sw * 0.05, 0.185 - bob, 0.052, SKIN_D, LW);
  leg(c, -0.03, 0.24, -0.04 - sw * 0.11, 0.4, true);
  leg(c, 0.0, 0.24, 0.0 + sw * 0.11, 0.4, false);
  c.translate(0, -bob);
  // gövde
  blob(c, [[-0.18, -0.01], [0.0, -0.07], [0.15, 0.0], [0.17, 0.2], [0.02, 0.31], [-0.17, 0.26]], NAVY);
  shine(c, -0.06, 0.08, 0.05, 0.09, 0.12, 0.2);
  poly(c, [[-0.03, -0.045], [0.13, -0.005], [0.06, 0.075]], RED, LW * 0.7);
  circ(c, 0.1, 0.14, 0.018, '#ffd34d', 0);
  circ(c, 0.1, 0.21, 0.018, '#ffd34d', 0);
  // baş: kafa + çıkık çene tek kütle (çizgi film oranı: iri baş)
  c.save(); c.translate(0.01, -0.08); c.scale(1.15, 1.15); c.translate(0, 0.08);
  circ(c, -0.105, -0.185, 0.036, SKIN_D, LW);
  c.lineWidth = LW * 2; c.strokeStyle = INK;
  c.beginPath(); c.arc(0.005, -0.21, 0.152, 0, TAU); c.stroke();
  c.beginPath(); c.ellipse(0.085, -0.115, 0.118, 0.078, -0.15, 0, TAU); c.stroke();
  c.fillStyle = SKIN;
  c.beginPath(); c.arc(0.005, -0.21, 0.152, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0.085, -0.115, 0.118, 0.078, -0.15, 0, TAU); c.fill();
  shine(c, -0.04, -0.24, 0.05, 0.07, 0.2, 0.3);
  // pipo (ağzın arkasından çıkar)
  line(c, 0.15, -0.11, 0.3, -0.135, '#4f3218', 0.04);
  rr(c, 0.275, -0.215, 0.075, 0.09, 0.016, COB);
  line(c, 0.285, -0.185, 0.34, -0.185, tone(COB, -0.3), 0.012);
  if (o.time !== undefined && !o.dead) {
    for (let i = 0; i < 2; i++) {
      const t = (o.time * 0.7 + i * 0.5) % 1;
      c.globalAlpha = 0.55 * (1 - t);
      circ(c, 0.315 + Math.sin(t * 5 + i) * 0.025, -0.25 - t * 0.17, 0.022 + t * 0.025, '#ffffff', 0);
      c.globalAlpha = 1;
    }
  }
  // burun, göz, kaş, ağız
  ell(c, 0.17, -0.205, 0.058, 0.047, '#efa57c', LW);
  if (o.dead) {
    line(c, 0.05, -0.27, 0.1, -0.22, INK, 0.028);
    line(c, 0.1, -0.27, 0.05, -0.22, INK, 0.028);
  } else {
    circ(c, 0.078, -0.245, 0.025, INK, 0);
    line(c, 0.03, -0.3, 0.125, -0.285, INK, 0.032);
  }
  line(c, 0.085, -0.1, 0.17, -0.118, INK, 0.026);
  c.beginPath(); c.arc(0.07, -0.12, 0.045, 0.6, 2.0); c.lineWidth = 0.02; c.stroke();
  circ(c, 0.04, -0.14, 0.03, 'rgba(240,120,110,0.45)', 0);
  cap(c, o, -0.012, -0.335, -0.13);
  c.restore();
  // ön kol + pompa tabancası
  limb(c, 0.02, 0.035, 0.055, 0.13, 0.085, NAVY);
  gun(c, 0.22 - k * 0.03, 0.115, 0, k);
  ell(c, 0.125 - k * 0.02, 0.16, 0.128, 0.094, SKIN, LW, -0.12);
  shine(c, 0.1 - k * 0.02, 0.125, 0.05, 0.02, 0.3, -0.12);
  anchor(c, 0.12 - k * 0.02, 0.16, 1);
  circ(c, 0.245 - k * 0.03, 0.15, 0.068, SKIN, LW);
  line(c, 0.2 - k * 0.03, 0.14, 0.255 - k * 0.03, 0.14, tone(SKIN, -0.3), 0.014);
}

function front(c, o) {
  const sw = o.moving ? Math.sin(o.walk * TAU) : 0;
  const bob = o.moving ? Math.abs(Math.cos(o.walk * TAU)) * 0.022 : Math.sin((o.time || 0) * 3) * 0.006;
  const k = kick(o.pumpT ?? 9);
  leg(c, -0.07, 0.24, -0.08, 0.4 - Math.max(0, sw) * 0.06, false);
  c.save(); c.scale(-1, 1); leg(c, -0.07, 0.24, -0.08, 0.4 - Math.max(0, -sw) * 0.06, false); c.restore();
  c.translate(0, -bob);
  blob(c, [[-0.18, 0.0], [0.0, -0.07], [0.18, 0.0], [0.17, 0.24], [0.0, 0.31], [-0.17, 0.24]], NAVY);
  poly(c, [[-0.09, -0.04], [0.09, -0.04], [0.0, 0.08]], RED, LW * 0.7);
  circ(c, 0, 0.15, 0.018, '#ffd34d', 0);
  circ(c, 0, 0.22, 0.018, '#ffd34d', 0);
  if (!o.cheer) gun(c, 0.03, 0.26 + k * 0.03, Math.PI / 2, k);
  // kollar
  for (const s of [-1, 1]) {
    const ay = o.cheer ? -0.06 : 0.13, fy = o.cheer ? -0.2 - Math.abs(Math.sin((o.time || 0) * 10)) * 0.04 : 0.235 + (s > 0 ? k * 0.02 : 0);
    limb(c, s * 0.15, 0.03, s * 0.2, o.cheer ? 0.0 : 0.09, 0.08, NAVY);
    ell(c, s * 0.225, ay, 0.085, 0.115, SKIN, LW, s * 0.12);
    if (s < 0) anchor(c, s * 0.215, ay, 1);
    circ(c, s * (o.cheer ? 0.23 : 0.19), fy, 0.058, SKIN, LW);
  }
  // baş
  c.save(); c.translate(0, -0.08); c.scale(1.15, 1.15); c.translate(0, 0.08);
  circ(c, -0.155, -0.19, 0.036, SKIN_D, LW);
  circ(c, 0.155, -0.19, 0.036, SKIN_D, LW);
  c.lineWidth = LW * 2; c.strokeStyle = INK;
  c.beginPath(); c.arc(0, -0.21, 0.155, 0, TAU); c.stroke();
  c.beginPath(); c.ellipse(0.01, -0.105, 0.135, 0.082, 0, 0, TAU); c.stroke();
  c.fillStyle = SKIN;
  c.beginPath(); c.arc(0, -0.21, 0.155, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0.01, -0.105, 0.135, 0.082, 0, 0, TAU); c.fill();
  shine(c, -0.07, -0.25, 0.04, 0.06, 0.2, 0.3);
  // pipo ağzın sağ köşesinde
  line(c, 0.06, -0.085, 0.19, -0.06, '#4f3218', 0.04);
  rr(c, 0.165, -0.14, 0.072, 0.086, 0.016, COB);
  if (o.dead) {
    for (const s of [-1, 1]) {
      line(c, s * 0.07 - 0.025, -0.265, s * 0.07 + 0.025, -0.215, INK, 0.028);
      line(c, s * 0.07 + 0.025, -0.265, s * 0.07 - 0.025, -0.215, INK, 0.028);
    }
    ell(c, -0.01, -0.09, 0.03, 0.035, INK, 0);
  } else {
    circ(c, -0.065, -0.24, 0.027, INK, 0);                 // açık göz
    line(c, 0.04, -0.235, 0.105, -0.245, INK, 0.03);       // kısık göz
    line(c, -0.11, -0.295, -0.025, -0.285, INK, 0.03);
    line(c, 0.03, -0.285, 0.115, -0.3, INK, 0.03);
    c.beginPath();
    c.arc(-0.01, -0.13, 0.085, 0.35, 1.9);                 // çarpık sırıtış
    c.lineWidth = 0.026; c.strokeStyle = INK; c.stroke();
  }
  ell(c, 0.005, -0.185, 0.05, 0.045, '#efa57c', LW);
  cap(c, o, 0, -0.335, -0.06, 1.05);
  c.restore();
}

function back(c, o) {
  const sw = o.moving ? Math.sin(o.walk * TAU) : 0;
  const bob = o.moving ? Math.abs(Math.cos(o.walk * TAU)) * 0.022 : 0;
  const k = kick(o.pumpT ?? 9);
  leg(c, -0.07, 0.24, -0.08, 0.4 - Math.max(0, sw) * 0.06, false);
  c.save(); c.scale(-1, 1); leg(c, -0.07, 0.24, -0.08, 0.4 - Math.max(0, -sw) * 0.06, false); c.restore();
  c.translate(0, -bob);
  gun(c, 0.21, -0.02 - k * 0.03, -Math.PI / 2, k);
  blob(c, [[-0.18, 0.0], [0.0, -0.07], [0.18, 0.0], [0.17, 0.24], [0.0, 0.31], [-0.17, 0.24]], NAVY);
  // denizci yakası
  rr(c, -0.115, -0.055, 0.23, 0.13, 0.02, '#e9eef5', LW * 0.8);
  line(c, -0.09, 0.045, 0.09, 0.045, RED, 0.016);
  for (const s of [-1, 1]) {
    limb(c, s * 0.15, 0.03, s * 0.2, 0.09, 0.08, NAVY);
    ell(c, s * 0.215, 0.13, 0.075, 0.105, SKIN, LW, s * 0.12);
    circ(c, s * 0.2, s > 0 ? 0.06 - k * 0.03 : 0.235, 0.058, SKIN, LW);
  }
  c.save(); c.translate(0, -0.08); c.scale(1.15, 1.15); c.translate(0, 0.08);
  circ(c, -0.155, -0.19, 0.036, SKIN_D, LW);
  circ(c, 0.155, -0.19, 0.036, SKIN_D, LW);
  circ(c, 0, -0.2, 0.158, SKIN, LW);
  line(c, -0.07, -0.1, 0.07, -0.1, tone(SKIN, -0.25), 0.016);
  cap(c, o, 0, -0.31, 0.04, 1.1);
  c.restore();
}

/** Can göstergesi için küçük baş (ön bakış) */
export function drawPopeyeHead(c) {
  c.save();
  c.translate(0, 0.42);
  c.scale(1.9, 1.9);
  circ(c, 0, -0.21, 0.155, SKIN, LW);
  ell(c, 0.01, -0.105, 0.135, 0.082, SKIN, LW);
  circ(c, 0, -0.2, 0.15, SKIN, 0);
  line(c, 0.06, -0.085, 0.19, -0.06, '#4f3218', 0.04);
  rr(c, 0.165, -0.14, 0.072, 0.086, 0.016, COB);
  circ(c, -0.065, -0.24, 0.027, INK, 0);
  line(c, 0.04, -0.235, 0.105, -0.245, INK, 0.03);
  ell(c, 0.005, -0.185, 0.05, 0.045, '#efa57c', LW);
  cap(c, {}, 0, -0.335, -0.06, 1.05);
  c.restore();
}
