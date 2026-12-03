// S59: Ada haritasının çizimleri (svg() ile; innerHTML yok). Renkler öznitelik değil sınıftır: f → .af-<ad> (dolgu), s → .as-<ad> (çizgi);
// değerleri tokens.css --ada-* belirteçleri, kuralları cocuk.css’te (.ada-harita-svg altında). Canlı parçalar .canli + hareket sınıfı alır
// (yalnız transform/opacity; Hareketi azalt hepsini durdurur). Aynı gün her açılışta aynı çizim (tohum: gün). Görsel kaynak: docs/superpowers/specs/2026-12-03-ada-haritasi-taslak.html

import { svg, yuvarla as r1 } from '../../engine/algi.js';
import { fenerCiz } from '../../engine/fener.js';
import { ADA_TURLERI, tohumluRastgele } from './ada-veri.js';

const KISA = Object.freeze({ sw: 'stroke-width', lc: 'stroke-linecap', lj: 'stroke-linejoin', da: 'stroke-dasharray' });

/** SVG öğesi; f/s renk adları sınıfa, sw/lc/lj/da çizgi özniteliklerine çevrilir, sinif ek sınıftır. Çocuklar her derinlikte düzleşir. */
export function ciz(ad, oz = {}, ...cocuklar) {
  const o = {};
  const sinif = [];
  for (const [k, v] of Object.entries(oz)) {
    if (v == null || v === false) continue;
    if (k === 'f') sinif.push(`af-${v}`);
    else if (k === 's') sinif.push(`as-${v}`);
    else if (k === 'sinif') sinif.push(v);
    else o[KISA[k] ?? k] = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
  }
  if (sinif.length) o.class = sinif.join(' ');
  return svg(ad, o, ...cocuklar.flat(Infinity));
}
const P = (d, oz = {}) => ciz('path', { d, ...oz });
const G = (oz, ...c) => ciz('g', oz, ...c);
const daire = (cx, cy, r, oz = {}) => ciz('circle', { cx, cy, r, ...oz });
const elips = (cx, cy, rx, ry, oz = {}) => ciz('ellipse', { cx, cy, rx, ry, ...oz });
const yer = (x, y, s = 1) => `translate(${r1(x)} ${r1(y)})${s === 1 ? '' : ` scale(${r1(s * 100) / 100})`}`;
const ara = (rng, a, b) => a + rng() * (b - a);

// Canlı parçaların başlangıcı: her parça farklı anda başlasın (tohumlu; aynı çizim aynı gecikmeler)
let gecikmeR = tohumluRastgele(42);
const gecik = (en = 6) => `animation-delay:-${r1(gecikmeR() * en)}s`;
const canli = (tur, oz = {}, ...c) => G({ sinif: `canli ${tur}`, ...oz, style: [oz.style, gecik(oz.en ?? 6)].filter(Boolean).join(';'), en: null }, ...c);

/** Catmull-Rom → Bezier kapalı yumru (ada kıyısı) */
function yumru(rx, ry, rng, n = 10, j = 0.09, cy = 0) {
  const p = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const k = 1 + (rng() * 2 - 1) * j; p.push([Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n]; const p1 = p[i]; const p2 = p[(i + 1) % n]; const p3 = p[(i + 2) % n];
    d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return `${d}Z`;
}

// ================= Parçalar =================
function zemin(rng, { rx = 66, ry = 22, cim = 0, lagun = 1, dx = 0 } = {}) {
  const d = yumru(rx, ry, rng);
  const c = [
    elips(0, 16, rx + 24 * lagun, ry + 15 * lagun, { f: 'golge', opacity: 0.18 }),
    elips(0, 10, rx + 20 * lagun, ry + 13 * lagun, { f: 'sig', opacity: 0.8 }),
    elips(0, 10, rx + 20 * lagun, ry + 13 * lagun, { fill: 'none', s: 'beyaz', sw: 2, da: '7 8', lc: 'round', opacity: 0.85 }),
    P(d, { transform: 'translate(0 8)', f: 'kum-koyu' }),
    P(d, { f: 'kum' }),
    P(yumru(rx * 0.92, ry * 0.7, rng, 8, 0.05, 2), { f: 'kum-acik', opacity: 0.55 }),
  ];
  if (cim) {
    const g = yumru(rx * cim, ry * cim * 1.05, rng, 9, 0.14, -3);
    c.push(P(g, { transform: 'translate(0 4)', f: 'cim-koyu' }), P(g, { f: 'cim' }));
    for (let i = 0; i < 6; i++) {
      const x = ara(rng, -rx * cim * 0.7, rx * cim * 0.7); const y = ara(rng, -ry * cim * 0.5, ry * cim * 0.3);
      c.push(P(`M${r1(x - 3)} ${r1(y)} l2 -4 l1 4 l2 -5 l1 5`, { s: 'cim-koyu', sw: 1.2, fill: 'none' }));
    }
  }
  return G({ transform: `translate(${dx} 0)` }, c);
}

function palmiye(x, y, s = 1, egim = 0) {
  const tx = r1(x + egim * 16 * s); const ty = r1(y - 46 * s); const cx = x + egim * 3 * s; const cyy = y - 26 * s;
  const yol = `M${x} ${y} Q${r1(cx)} ${r1(cyy)} ${tx} ${ty}`;
  const o = [P(yol, { s: 'govde-koyu', sw: 6.5 * s, fill: 'none', lc: 'round' }), P(yol, { s: 'govde', sw: 4.4 * s, fill: 'none', lc: 'round' })];
  for (let k = 1; k <= 5; k++) {
    const t = k / 6; const bx = (1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * tx; const by = (1 - t) ** 2 * y + 2 * (1 - t) * t * cyy + t * t * ty;
    o.push(P(`M${r1(bx - 2.6 * s)} ${r1(by)} h${r1(5.2 * s)}`, { s: 'govde-koyu', sw: 1, opacity: 0.6 }));
  }
  const L = 27 * s;
  const yap = (a, ters, l = L) => G({ transform: `scale(${ters ? -1 : 1} 1) rotate(${a})` },
    P(`M0 0 C${r1(l * 0.35)} ${r1(-l * 0.32)} ${r1(l * 0.75)} ${r1(-l * 0.25)} ${r1(l)} ${r1(l * 0.2)} C${r1(l * 0.7)} ${r1(l * 0.03)} ${r1(l * 0.35)} ${r1(l * 0.07)} 0 0Z`, { f: 'yaprak', s: 'yaprak-koyu', sw: 1.1 }),
    P(`M2 0 C${r1(l * 0.4)} ${r1(-l * 0.18)} ${r1(l * 0.7)} ${r1(-l * 0.1)} ${r1(l * 0.92)} ${r1(l * 0.13)}`, { s: 'yaprak-koyu', sw: 0.9, fill: 'none' }));
  o.push(G({ transform: `translate(${tx} ${ty})` }, canli('yaprak', { en: 5 },
    yap(-62, false, L * 0.8), yap(-62, true, L * 0.8), yap(-18, false), yap(-18, true), yap(18, false, L * 0.9), yap(18, true, L * 0.9),
    daire(-2.5 * s, 3 * s, 2.7 * s, { f: 'hindistan' }), daire(2.8 * s, 3.6 * s, 2.7 * s, { f: 'hindistan-acik' }))));
  return o;
}

const kaya = (x, y, s = 1) => G({ transform: yer(x, y, s) },
  P('M-14 0 L-12 -10 L-3 -17 L8 -15 L15 -5 L13 1 Z', { f: 'kaya', s: 'kaya-koyu', sw: 1.4, lj: 'round' }),
  P('M-9 -9 L-3 -14 L5 -12 L-1 -8Z', { f: 'kaya-acik' }));
const agac = (x, y, s = 1) => G({ transform: yer(x, y, s) },
  ciz('rect', { x: -2.5, y: -15, width: 5, height: 15, rx: 1.5, f: 'govde' }),
  daire(0, -26, 12, { f: 'yaprak-koyu' }), daire(-7, -20, 9, { f: 'yaprak' }), daire(7, -21, 9, { f: 'yaprak' }), daire(0, -29, 8, { f: 'yaprak' }), daire(-3, -31, 4, { f: 'yaprak-acik' }));
const cam = (x, y, s = 1) => G({ transform: yer(x, y, s) },
  ciz('rect', { x: -2, y: -8, width: 4, height: 8, f: 'govde-koyu' }),
  P('M-13 -6 L0 -26 L13 -6Z', { f: 'cam-1' }), P('M-11 -16 L0 -34 L11 -16Z', { f: 'cam-2' }), P('M-8 -26 L0 -42 L8 -26Z', { f: 'cam-3' }));
function cicek(x, y, renk) {
  const c = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.push(daire(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 1.9, { f: renk })); }
  return G({ transform: yer(x, y) }, c, daire(0, 0, 1.4, { f: 'gunes' }));
}
const kabuk = (x, y, s = 1, renk = 'pembe') => G({ transform: yer(x, y, s) },
  P('M0 0 L-9 -9 Q0 -18 9 -9 Z', { f: renk, s: 'pembe-koyu', sw: 1 }),
  P('M0 0 L-4.5 -13 M0 0 L0 -14 M0 0 L4.5 -13', { s: 'pembe-koyu', sw: 0.9 }),
  elips(0, 0, 2.6, 1.6, { f: renk, s: 'pembe-koyu', sw: 0.8 }));
function denizYildizi(x, y, s = 1, renk = 'turuncu') {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 3.4 : 8.5; p += `${i ? 'L' : 'M'}${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)}`; }
  return G({ transform: yer(x, y, s) }, P(`${p}Z`, { f: renk, s: 'turuncu-koyu', sw: 1.1, lj: 'round' }), daire(-1.5, -1, 1, { f: 'beyaz', opacity: 0.7 }));
}
const kumKale = (x, y, s = 1) => G({ transform: yer(x, y, s), s: 'kale-koyu', sw: 1.2, lj: 'round' },
  P('M-17 0 V-13 H17 V0Z', { f: 'kale' }),
  P('M-19 -12 V-27 h3 v3 h3 v-3 h3 v3 h1 V-12Z', { f: 'kale-acik' }),
  P('M9 -12 V-27 h3 v3 h3 v-3 h3 v3 h1 V-12Z', { f: 'kale-acik' }),
  P('M-6 -13 V-21 h3 v2 h3 v-2 h3 v2 h3 v-2 V-13', { f: 'kale-acik' }),
  P('M-4 0 V-6 Q0 -10 4 -6 V0Z', { f: 'kapi', stroke: 'none' }),
  P('M-14 -27 V-37', { s: 'cizgi' }),
  G({ transform: 'translate(-14 -37)' }, canli('dalgalan', { en: 2 }, P('M0 0 L8 3 L0 6Z', { f: 'mercan', stroke: 'none' }))));
const kova = (x, y, s = 1) => G({ transform: yer(x, y, s) },
  P('M-7 -12 L7 -12 L5 0 L-5 0Z', { f: 'mavi', s: 'mavi-koyu', sw: 1.2 }),
  P('M-7 -12 Q0 -22 7 -12', { s: 'mavi-koyu', sw: 1.2, fill: 'none' }),
  P('M9 0 L16 -16', { s: 'mercan', sw: 2.4, lc: 'round' }),
  P('M14 -16 l5 -2 l-1 6Z', { f: 'mercan' }));
const yengec = (x, y, s = 1) => G({ transform: yer(x, y, s) }, canli('yalpa', { en: 3, s: 'yengec-koyu', sw: 1.3, lc: 'round' },
  P('M-8 -2 l-5 3 M-8 1 l-5 4 M8 -2 l5 3 M8 1 l5 4', { fill: 'none' }),
  P('M-6 -6 L-6 -12 M6 -6 L6 -12', { fill: 'none' }),
  daire(-11, -11, 3.4, { f: 'mercan' }), daire(11, -11, 3.4, { f: 'mercan' }), elips(0, -2, 9, 6, { f: 'mercan' }),
  daire(-3, -11, 2.3, { f: 'beyaz', stroke: 'none' }), daire(3, -11, 2.3, { f: 'beyaz', stroke: 'none' }),
  daire(-3, -11, 1.1, { f: 'goz', stroke: 'none' }), daire(3, -11, 1.1, { f: 'goz', stroke: 'none' }),
  P('M-3 0 Q0 2.4 3 0', { fill: 'none' })));
const mercanDal = (x, y, s = 1, renk = 'mercan') => G({ transform: yer(x, y, s) },
  P('M0 0 V-16 M0 -7 Q-6 -9 -8 -17 M0 -11 Q6 -12 7 -21 M-8 -17 L-11 -22 M7 -21 L10 -24 M0 -16 L-2 -21', { s: renk, sw: 4, lc: 'round', fill: 'none' }));
const balik = (x, y, s = 1, renk = 'gunes', ters = false) => G({ transform: `translate(${x} ${y}) scale(${ters ? -s : s} ${s})` },
  P('M-7 0 Q0 -6 7 0 Q0 6 -7 0Z M-7 0 L-12 -4 L-12 4Z', { f: renk, s: 'balik-koyu', sw: 0.8 }), daire(4, -1, 0.9, { f: 'goz' }));
const marti = (x, y, s = 1) => G({ transform: yer(x, y, s) }, canli('suzul', { en: 8 },
  P('M-7 0 Q-3.5 -5 0 0 Q3.5 -5 7 0', { sinif: 'canli kanat', style: gecik(2), s: 'marti', sw: 1.7, fill: 'none', lc: 'round' })));
const kazikMarti = (x, y) => G({ transform: yer(x, y) },
  ciz('rect', { x: -2.5, y: -16, width: 5, height: 16, f: 'govde', s: 'govde-koyu', sw: 1 }),
  elips(0, -21, 8, 5, { f: 'beyaz', s: 'gri', sw: 1 }),
  P('M-6 -22 Q0 -26 5 -21', { f: 'gri-acik', s: 'gri', sw: 0.8 }),
  daire(6, -26, 3.6, { f: 'beyaz', s: 'gri', sw: 1 }),
  P('M9 -26 l4 1 l-4 1Z', { f: 'gunes' }), daire(7, -27, 0.8, { f: 'goz' }));
const plajTopu = (x, y, s = 1) => G({ transform: yer(x, y, s) },
  daire(0, 0, 7, { f: 'beyaz', s: 'gri', sw: 1 }),
  P('M0 -7 A7 7 0 0 1 6.1 3.5 L0 0Z', { f: 'mercan' }),
  P('M0 0 L-6.1 3.5 A7 7 0 0 1 0 -7', { f: 'mavi', opacity: 0.9 }));
function cit(x, y, n = 4) {
  const o = [P(`M${x} ${y - 5} h${n * 7}`, { s: 'govde', sw: 1.6 })];
  for (let i = 0; i <= n; i++) o.push(P(`M${x + i * 7} ${y} v-9`, { s: 'cit', sw: 2, lc: 'round' }));
  return o;
}
const parilti = (x, y, s, renk = 'beyaz') => P(`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`, { f: renk });

function degirmen(x, y, s = 1) {
  const kanat = (a) => G({ transform: `rotate(${a})` }, P('M0 0 L3 -27 L-3 -27Z', { f: 'kanat' }), ciz('rect', { x: 0.5, y: -27, width: 9, height: 20, f: 'bez', s: 'bez-cizgi', sw: 1 }));
  return G({ transform: yer(x, y, s) },
    P('M-12 0 L-8 -36 L8 -36 L12 0Z', { f: 'duvar', s: 'bez-cizgi', sw: 1.4 }),
    P('M-11 -36 Q0 -50 11 -36Z', { f: 'mercan', s: 'mercan-koyu', sw: 1.2 }),
    P('M-3.5 0 V-8 Q0 -12 3.5 -8 V0Z', { f: 'kapi' }),
    daire(0, -20, 3, { f: 'cam-gok', s: 'bez-cizgi' }),
    G({ transform: 'translate(0 -38)' }, G({ sinif: 'canli pervane' }, kanat(0), kanat(90), kanat(180), kanat(270), daire(0, 0, 3.5, { f: 'cizgi' }))));
}
const hamak = () => [
  P('M-30 -24 Q0 -2 30 -24 Q0 -12 -30 -24Z', { f: 'mercan', s: 'mercan-koyu', sw: 1.2 }),
  P('M-20 -17 Q0 -6 20 -17', { s: 'gunes', sw: 2.4, fill: 'none' })];
const semsiye = (x, y) => G({ transform: yer(x, y) },
  P('M0 0 V-30', { s: 'sap', sw: 2 }),
  P('M-18 -26 Q0 -44 18 -26 Q12 -29 6 -26 Q0 -29 -6 -26 Q-12 -29 -18 -26Z', { f: 'gunes', s: 'semsiye-koyu', sw: 1 }),
  P('M-6 -26 Q-3 -38 0 -39 Q3 -38 6 -26', { f: 'mercan', opacity: 0.9 }));
const havlu = (x, y) => G({ transform: `translate(${x} ${y}) skewX(-20)` },
  ciz('rect', { x: -10, y: -5, width: 20, height: 9, rx: 1.5, f: 'mavi' }), P('M-10 -1 h20', { s: 'beyaz', sw: 1.6 }));
function evler() {
  const ev = (x, y, duvar, cati, w = 20, h = 16) => G({ transform: yer(x, y) },
    ciz('rect', { x: -w / 2, y: -h, width: w, height: h, f: duvar, s: 'cizgi', sw: 1.1 }),
    P(`M${-w / 2 - 3} ${-h} L0 ${-h - 12} L${w / 2 + 3} ${-h}Z`, { f: cati, s: 'cizgi', sw: 1.1, lj: 'round' }),
    ciz('rect', { x: -3, y: -8, width: 6, height: 8, f: 'kapi' }),
    ciz('rect', { x: w / 2 - 8, y: -h + 4, width: 5, height: 5, f: 'cam-gok', s: 'cizgi', sw: 0.7 }));
  return [ev(-50, 2, 'ev-sari', 'mercan'), ev(-26, -8, 'ev-mavi', 'teal', 22, 20), ev(-2, 0, 'ev-pembe', 'ev-cati')];
}
function bayrakDizisi(x1, y1, x2, y2) {
  const o = [P(`M${x1} ${y1} V${y1 + 34} M${x2} ${y2} V${y2 + 34}`, { s: 'govde-koyu', sw: 2.2 }), P(`M${x1} ${y1} Q${(x1 + x2) / 2} ${y1 + 16} ${x2} ${y2}`, { s: 'ip', sw: 1, fill: 'none' })];
  const renk = ['mercan', 'gunes', 'mavi', 'cim'];
  for (let i = 1; i < 8; i++) {
    const t = i / 8; const px = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2; const py = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * (y1 + 16) + t * t * y2;
    o.push(P(`M${r1(px - 3.5)} ${r1(py)} L${r1(px + 3.5)} ${r1(py)} L${r1(px)} ${r1(py + 7)}Z`, { f: renk[i % 4] }));
  }
  return o;
}
const yelkenli = (x, y, s = 1, govde = 'teal') => G({ transform: yer(x, y, s), sinif: 'ada-yelkenli' }, canli('yalpa', { en: 4 },
  P('M-14 -4 H14 L9 4 H-9Z', { f: govde, s: 'cizgi', sw: 1 }),
  P('M0 -4 V-28', { s: 'cizgi', sw: 1.4 }),
  P('M1 -27 L13 -6 H1Z', { f: 'beyaz', s: 'gri', sw: 0.8 }),
  P('M-1 -22 L-9 -6 H-1Z', { f: 'gunes' })));

// Ölçüm günleri: pusula gülü ve gözcü kulesi
function pusulaGulu(x, y) {
  const uc = (a, l, w, renk, ic) => [
    P(`M0 ${-l} L${w} ${-w} L0 0 Z`, { transform: `rotate(${a})`, f: renk, s: 'pusula-cizgi', sw: 1 }),
    P(`M0 ${-l} L${-w} ${-w} L0 0 Z`, { transform: `rotate(${a})`, f: ic, s: 'pusula-cizgi', sw: 1 })];
  const harf = (hx, hy, h) => ciz('text', { x: hx, y: hy }, h);
  return [
    G({ transform: `translate(${x} ${y}) scale(1 0.46)` },
      daire(0, 0, 34, { f: 'kum-acik', s: 'pusula-kenar', sw: 3 }), daire(0, 0, 27, { fill: 'none', s: 'pusula-kenar', sw: 1.6, da: '3 4' }),
      [45, 135, 225, 315].map((a) => uc(a, 20, 4, 'pusula-1', 'pusula-2')),
      [90, 180, 270].map((a) => uc(a, 30, 6, 'pusula-3', 'pusula-4')), uc(0, 32, 6.5, 'mercan', 'mercan-derin'),
      daire(0, 0, 3.6, { f: 'teal' })),
    G({ 'font-size': 9, 'font-weight': 800, f: 'teal', 'text-anchor': 'middle' },
      harf(x, y - 18, 'K'), harf(x, y + 25, 'G'), harf(x + 43, y + 3.5, 'D'), harf(x - 43, y + 3.5, 'B'))];
}
const tabela = (x, y) => G({ transform: yer(x, y) },
  P('M0 0 V-34', { s: 'ahsap-koyu', sw: 3, lc: 'round' }),
  P('M-2 -32 H16 L21 -28 L16 -24 H-2Z', { f: 'ahsap', s: 'ahsap-koyu', sw: 1 }),
  P('M2 -21 H-14 L-19 -17 L-14 -13 H2Z', { f: 'ahsap-acik', s: 'ahsap-koyu', sw: 1 }));
const gozcuKulesi = (x, y, s = 1) => G({ transform: yer(x, y, s), lc: 'round' },
  P('M-15 0 L-10 -46 M15 0 L10 -46 M-13.5 -14 L11.5 -32 M13.5 -14 L-11.5 -32', { s: 'ahsap-koyu', sw: 3.2, fill: 'none' }),
  P('M-15 0 L-10 -46 M15 0 L10 -46', { s: 'ahsap', sw: 2, fill: 'none' }),
  P('M-4 0 L-3 -46 M4 0 L3 -46 M-3.8 -8 h7.6 M-3.7 -16 h7.4 M-3.5 -24 h7 M-3.3 -32 h6.6 M-3.1 -40 h6.2', { s: 'kule', sw: 1.4, fill: 'none' }),
  ciz('rect', { x: -19, y: -52, width: 38, height: 6, rx: 1.5, f: 'ahsap', s: 'ahsap-koyu', sw: 1.2 }),
  P('M-17 -52 V-62 M17 -52 V-62 M-17 -60 H17 M-9 -52 V-60 M0 -52 V-60 M9 -52 V-60', { s: 'ahsap-koyu', sw: 1.6, fill: 'none' }),
  P('M-17 -62 V-70 M17 -62 V-70', { s: 'ahsap-koyu', sw: 2, fill: 'none' }),
  P('M-23 -69 L0 -84 L23 -69Z', { f: 'mercan', s: 'mercan-koyu', sw: 1.3, lj: 'round' }),
  P('M0 -84 V-96', { s: 'cizgi', sw: 1.6 }),
  G({ transform: 'translate(0 -96)' }, canli('dalgalan', { en: 2 }, P('M0 0 L12 3.5 L0 7Z', { f: 'gunes' }))),
  G({ transform: 'translate(6 -58) rotate(-28)' },
    ciz('rect', { x: -2, y: -3.2, width: 18, height: 6.4, rx: 2, f: 'teal', s: 'koyu', sw: 1 }),
    ciz('rect', { x: 14, y: -4.2, width: 5, height: 8.4, rx: 1.5, f: 'koyu' }),
    daire(19.5, 0, 2.6, { f: 'cam-gok', s: 'koyu', sw: 0.8 })),
  P('M6 -52 L8 -57 L10 -52', { s: 'koyu', sw: 1.2, fill: 'none' }));

/** Limanda Fener (fener.js tek kaynak, sevinç yüzü); 1,4 kat, ayakları iskelenin yanında */
export function fenerKarsilayici() {
  const f = fenerCiz('sevinc');
  f.setAttribute('x', '-6'); f.setAttribute('y', '-8'); f.setAttribute('width', '76'); f.setAttribute('height', '72');
  return G({ transform: 'translate(32 10) scale(1.4) translate(-32 -61)', sinif: 'ada-fener' },
    canli('sevin', { en: 1 }, f),
    canli('pirilti', { en: 4 }, parilti(10, 34, 3.4, 'gunes')),
    canli('pirilti', { en: 4 }, parilti(55, 40, 2.8, 'gunes')));
}

// ================= Ada türleri =================
const CIZIM = Object.freeze({
  palmiye: (r) => [zemin(r, { rx: 64 }), palmiye(-26, 4, 1, -0.5), palmiye(4, -6, 1.15, 0.25), palmiye(30, 6, 0.85, 0.7), plajTopu(-44, 14, 0.9), denizYildizi(42, 18, 0.8)],
  kale: (r) => [zemin(r, { rx: 64 }), palmiye(-38, 0, 0.85, -0.4), kumKale(6, 8, 1.15), kova(38, 14), kabuk(-14, 20, 0.8), kabuk(-2, 24, 0.65, 'seftali'), denizYildizi(48, 2, 0.7)],
  mercan: (r) => [zemin(r, { rx: 44, ry: 16, lagun: 1.8 }),
    mercanDal(-58, 26, 1, 'mercan'), mercanDal(52, 24, 0.9, 'mercan-pembe'), mercanDal(-30, 40, 0.8, 'mercan-turuncu'), mercanDal(26, 42, 0.85, 'mor'),
    canli('yuz', { en: 12 }, balik(80, 2, 1, 'gunes')), canli('yuz', { en: 12, style: 'animation-direction:alternate-reverse' }, balik(-60, 6, 0.9, 'turuncu', true)),
    palmiye(0, 2, 0.9, 0.3), denizYildizi(-22, 10, 0.7), kabuk(22, 12, 0.65)],
  marti: (r) => [zemin(r, { rx: 66, cim: 0.78 }),
    P('M-46 -2 Q-12 -56 30 -4 Z', { f: 'cim', s: 'cim-koyu', sw: 1.4 }), P('M-30 -14 Q-14 -40 4 -26', { s: 'cim-acik', sw: 3, fill: 'none', lc: 'round' }),
    kazikMarti(34, 6), marti(-34, -66, 1.1), marti(-10, -78, 0.85), marti(16, -60, 1), cicek(-20, 8, 'beyaz'), cicek(-6, 12, 'mercan'), cicek(10, 6, 'beyaz')],
  orman: (r) => [zemin(r, { rx: 68, cim: 0.85 }), cam(-36, 0, 1), cam(30, -4, 0.9), agac(-8, -6, 1.1), agac(14, 8, 0.85), cam(-18, 12, 0.7), cicek(-44, 14, 'mercan'), cicek(40, 12, 'beyaz'), cicek(2, 16, 'gunes')],
  kaplumbaga: (r) => {
    const yuzgec = (x, y, a) => elips(x, y, 13, 6, { transform: `rotate(${a} ${x} ${y})`, f: 'kaplumbaga', s: 'kaplumbaga-koyu', sw: 1.3 });
    const bas = G({ transform: 'translate(66 4)' }, canli('kafa', { en: 5 },
      P('M-8 -6 Q-2 -8 2 -5 L2 5 Q-2 8 -8 6Z', { f: 'kaplumbaga', s: 'kaplumbaga-koyu', sw: 1.2 }),
      G({ transform: 'translate(9 0)' },
        elips(0, 0, 12, 10, { f: 'kaplumbaga', s: 'kaplumbaga-koyu', sw: 1.3 }), daire(4, -3, 2, { f: 'goz' }), daire(4.6, -3.6, 0.7, { f: 'beyaz' }),
        P('M2 3 Q6 6 10 2', { s: 'kaplumbaga-koyu', sw: 1.3, fill: 'none', lc: 'round' }), daire(-1, 2, 2, { f: 'yanak', opacity: 0.7 }))));
    return [elips(0, 12, 92, 44, { f: 'sig', opacity: 0.6 }), yuzgec(-52, 26, 30), yuzgec(52, 26, -30), yuzgec(-56, -6, -25), yuzgec(54, -8, 25),
      P('M-74 8 l-12 4 l12 4Z', { f: 'kaplumbaga', s: 'kaplumbaga-koyu', sw: 1.2 }), bas,
      zemin(r, { rx: 62, ry: 24, cim: 0.86, lagun: 0 }),
      P('M-30 -6 l10 -8 h14 l8 8 l-8 8 h-14Z M6 -6 l10 -8 h14 l8 8 l-8 8 h-14Z', { fill: 'none', s: 'cim-koyu', sw: 1.3, opacity: 0.7 }),
      palmiye(-4, -4, 0.95, 0.3), cicek(-34, 6, 'beyaz'), cicek(30, 8, 'mercan')];
  },
  kaya: (r) => [zemin(r, { rx: 64 }),
    elips(18, 10, 16, 6, { f: 'havuz', s: 'kum-koyu', sw: 2 }), P('M10 9 q3 -2 6 0', { s: 'beyaz', sw: 1.2, fill: 'none' }),
    kaya(-30, 2, 1.6), kaya(-8, -4, 1.1), kaya(-44, 14, 0.8), kaya(44, -2, 1), palmiye(-20, -10, 0.75, -0.4), yengec(22, 24, 0.95), denizYildizi(48, 16, 0.6)],
  selale: (r) => [zemin(r, { rx: 66, cim: 0.6 }),
    P('M-36 2 L-40 -38 L-26 -66 L4 -74 L28 -60 L36 -30 L32 2 Z', { f: 'kayalik', s: 'kayalik-koyu', sw: 1.6, lj: 'round' }),
    P('M-20 -30 l8 -6 M18 -24 l-6 -8 M-28 -8 l6 -4', { s: 'kayalik-koyu', sw: 1.4 }),
    P('M-40 -40 L-26 -68 L4 -76 L28 -62 L34 -46 Q0 -38 -40 -40Z', { f: 'cim', s: 'cim-koyu', sw: 1.4, lj: 'round' }),
    P('M-7 -46 Q-5 -14 -9 30 L7 30 Q5 -14 6 -46Z', { f: 'selale' }),
    canli('dalga-kay', { en: 2, style: 'animation-duration:2.4s' }, P('M-2 -40 V-26 M2 -22 V-8 M-2 -2 V12 M2 16 V26', { s: 'beyaz', sw: 1.6, lc: 'round' })),
    daire(-10, 31, 3.5, { f: 'beyaz' }), daire(8, 32, 3, { f: 'beyaz' }), daire(0, 34, 4, { f: 'beyaz' }),
    agac(-20, -60, 0.62), cam(18, -60, 0.6), cicek(-32, -48, 'mercan'), cicek(26, -50, 'beyaz'), palmiye(-50, 12, 0.7, -0.5)],
  balina: (r) => {
    const balina = G({ transform: 'translate(-58 22)' },
      P('M-30 6 C-26 -18 18 -22 30 4 Z', { f: 'balina', s: 'balina-koyu', sw: 1.4 }),
      P('M-22 4 C-14 -2 12 -2 24 3', { s: 'balina-acik', sw: 3, fill: 'none' }),
      daire(16, -6, 1.8, { f: 'goz' }), P('M18 0 Q22 3 26 0', { s: 'balina-koyu', sw: 1.3, fill: 'none' }),
      P('M-30 2 L-42 -10 L-36 0 L-44 6Z', { f: 'balina', s: 'balina-koyu', sw: 1.2, lj: 'round' }),
      canli('fiskiye', { en: 5 },
        P('M8 -16 Q4 -30 -4 -34 M8 -16 Q10 -32 18 -36 M8 -16 Q8 -30 8 -40', { s: 'fiskiye', sw: 2.2, fill: 'none', lc: 'round' }),
        daire(-5, -36, 2, { f: 'fiskiye' }), daire(19, -38, 2, { f: 'fiskiye' })));
    return [zemin(r, { rx: 50, ry: 19, dx: 22 }), balina, palmiye(14, 2, 0.95, -0.3), palmiye(40, 4, 0.75, 0.6), kabuk(30, 18, 0.7), denizYildizi(56, 12, 0.6)];
  },
  degirmen: (r) => {
    const c = [];
    for (let i = 0; i < 9; i++) c.push(cicek(-46 + (i % 3) * 9 + (i > 5 ? 3 : 0), 4 + Math.floor(i / 3) * 6, ['mercan', 'gunes', 'mor'][i % 3]));
    return [zemin(r, { rx: 68, cim: 0.82 }), degirmen(14, 2, 1.15), c, cit(28, 18, 3), agac(48, 4, 0.7)];
  },
  hamak: (r) => [zemin(r, { rx: 66 }), palmiye(-32, 4, 1, -0.45), palmiye(32, 4, 1, 0.45), hamak(), semsiye(-52, 22), havlu(10, 20), kabuk(46, 20, 0.7), denizYildizi(-6, 28, 0.55)],
  pusula: (r) => [zemin(r, { rx: 70, ry: 24 }), palmiye(-52, 2, 0.8, -0.45), palmiye(54, 4, 0.7, 0.5), pusulaGulu(0, 6), tabela(40, -6), kabuk(-36, 22, 0.6), denizYildizi(30, 26, 0.55)],
  gozcu: (r) => [zemin(r, { rx: 66, cim: 0.75 }), agac(-42, 4, 0.8), cam(-26, -6, 0.7), gozcuKulesi(10, 8, 1), cicek(36, 10, 'mercan'), cicek(44, 2, 'beyaz'), cicek(-12, 16, 'gunes'), kaya(46, 16, 0.7)],
  liman: (r) => {
    const iskele = G({},
      P('M28 6 L92 26 L90 33 L26 13Z', { f: 'ahsap', s: 'ahsap-koyu', sw: 1.2 }),
      [36, 48, 60, 72, 84].map((x) => P(`M${x} ${r1(8 + (x - 28) * 0.31)} l-2 7`, { s: 'ahsap-koyu', sw: 1 })),
      P('M50 20 v12 M80 29 v12', { s: 'direk', sw: 3, lc: 'round' }));
    return [zemin(r, { rx: 74, ry: 25, cim: 0.66 }), iskele, evler(), bayrakDizisi(-70, -34, -2, -40), palmiye(-66, 14, 0.7, -0.5), fenerKarsilayici()];
  },
});

/** Bir adanın çizimi: merkezi (0,0) olan <g class="ada-cizim">. Aynı tür ve gün her zaman aynı çizimi verir; yazılı/yüzlü türler aynalanmaz. */
export function adaCiz(tur, gun, { ayna = true } = {}) {
  const r = tohumluRastgele(gun * 7919 + 13);
  gecikmeR = tohumluRastgele(gun * 131 + 7);
  const ters = ayna && ADA_TURLERI[tur]?.aynalanir && r() < 0.5;
  return G({ sinif: 'ada-cizim', transform: ters ? 'scale(-1 1)' : null }, (CIZIM[tur] ?? CIZIM.palmiye)(r));
}

/** Avatar işareti (konumu çağıran verir). Kayık (.ada-tekne) başta görünmez; yolculukta görünür. */
export function avatarIsareti(emoji) {
  return G({ sinif: 'ada-avatar', 'pointer-events': 'none' }, G({ sinif: 'canli sallan' },
    G({ sinif: 'ada-tekne', opacity: 0 },
      P('M-26 -4 H26 L18 10 H-18Z', { f: 'mercan', s: 'mercan-koyu', sw: 1.5 }), P('M-22 1 H22', { s: 'beyaz', sw: 2 }),
      P('M24 -4 V-46', { s: 'cizgi', sw: 2 }), P('M26 -44 L44 -8 H26Z', { f: 'beyaz', s: 'gri', sw: 1 })),
    elips(0, 2, 12, 4, { f: 'siyah', opacity: 0.2 }),
    P('M-9 -22 L0 -2 L9 -22Z', { f: 'beyaz', s: 'gunes', sw: 2.5, lj: 'round' }),
    daire(0, -30, 20, { f: 'beyaz', s: 'gunes', sw: 3.5 }),
    ciz('text', { x: 0, y: -29, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 23 }, emoji)));
}

/** Tamamlanan adanın bayrağı (✓ çizgisiyle; durum yalnız renkle gösterilmez) */
export const tamamBayragi = (bx) => G({ transform: `translate(${bx} -18)` },
  P('M0 0 V-34', { s: 'cizgi', sw: 2 }),
  G({ transform: 'translate(0 -34)' }, canli('dalgalan', { en: 2 },
    P('M0 0 L22 6 L0 14Z', { f: 'gunes', s: 'gunes-koyu' }), P('M5 6 l3 3 l6 -6', { s: 'cizgi', sw: 1.8, fill: 'none', lc: 'round' }))));

/** Bugünün adasının nabız halkası */
export const bugunHalkasi = () => elips(0, 10, 112, 52, { sinif: 'canli nabiz', fill: 'none', s: 'gunes', sw: 4 });

/** Henüz keşfedilmemiş adanın sisi (haritanın koordinatında) */
export function sisBulutu(x, y, gun) {
  const r = tohumluRastgele(gun * 31);
  const c = [];
  // S59-d: bulanıklık filtresi yerine kenarı yumuşak dolgu (#ada-sis-dolgu; filtre telefonda her karede yeniden çiziliyordu)
  for (let i = 0; i < 8; i++) c.push(elips(x + ara(r, -64, 64), y + ara(r, -56, 22), ara(r, 36, 56) * 1.4, ara(r, 18, 30) * 1.4, { fill: 'url(#ada-sis-dolgu)', opacity: ara(r, 0.85, 1) }));
  c.push(elips(x, y - 24, 132, 86, { fill: 'url(#ada-sis-dolgu)' }), elips(x, y + 22, 128, 46, { fill: 'url(#ada-sis-dolgu)' }));
  return G({ sinif: 'ada-sis', 'data-gun': gun }, canli('sis-kay', { en: 14 }, c));
}

/**
 * Denizin süsleri: dalgalar, pırıltılar, gece yıldızları, şamandıra, yunuslar, balık sürüleri, yelkenli ve martılar.
 * konumlar: günlerin ada merkezleri (dizi; 1. gün ilk eleman). Süsler adaların üstüne düşmez; kısa planda olmayan günlerin süsleri çizilmez.
 */
const BANT_YUKSEKLIGI = 360;

export function denizSusu(genislik, yukseklik, konumlar) {
  const r = tohumluRastgele(2026);
  gecikmeR = tohumluRastgele(7);
  const uzak = (x, y, m = 105) => konumlar.every((k) => Math.hypot(k.x - x, (k.y - y) * 1.3) >= m);
  // S59-d: süsler yüksekliğe göre bantlara (g.ada-bant) girer; harita ekranda olmayan bandın canlı parçalarını durdurur
  const bantlar = new Map();
  const koy = (y, oge) => { const b = Math.max(0, Math.floor(y / BANT_YUKSEKLIGI)); if (!bantlar.has(b)) bantlar.set(b, []); bantlar.get(b).push(oge); };
  const o = [];
  let n2 = 0;
  const adet = Math.round(150 * yukseklik / 3990 * Math.min(1.8, genislik / 420)); // geniş haritada süs yoğunluğu biraz artar
  for (let n = 0; n < adet; n++) {
    const x = ara(r, 14, genislik - 14); const y = ara(r, 60, yukseklik - 20);
    if (!uzak(x, y)) continue;
    const s = ara(r, 0.7, 1.3);
    const dalga = P(`M${r1(x - 8 * s)} ${r1(y)} q${r1(4 * s)} ${r1(-4 * s)} ${r1(8 * s)} 0 q${r1(4 * s)} ${r1(-4 * s)} ${r1(8 * s)} 0`, { sinif: 'ada-dalga', s: 'dalga', sw: 1.6, fill: 'none', opacity: ara(r, 0.35, 0.7), lc: 'round' });
    koy(y, n2++ % 2 === 0 ? canli('dalga-kay', { en: 8, style: `animation-duration:${r1(ara(r, 5, 8))}s` }, dalga) : dalga);
  }
  for (let n = 0; n < Math.round(adet * 0.27); n++) {
    const x = ara(r, 20, genislik - 20); const y = ara(r, 80, yukseklik - 30);
    if (!uzak(x, y, 95)) continue;
    koy(y, canli('pirilti', { en: 7, style: `animation-duration:${r1(ara(r, 4, 7))}s` }, parilti(r1(x), r1(y), r1(ara(r, 2.5, 4)))));
  }
  const yildiz = [];
  for (let n = 0; n < Math.round(adet * 0.6); n++) yildiz.push(daire(ara(r, 0, genislik), ara(r, 0, yukseklik), ara(r, 0.6, 1.4), { f: 'beyaz', opacity: ara(r, 0.2, 0.6) }));
  o.push(G({ sinif: 'ada-yildizlar' }, yildiz));
  const k = (g) => konumlar[g - 1] ?? null;
  const samandira = (x, y) => G({ transform: yer(x, y) }, elips(0, 6, 9, 3, { f: 'golge', opacity: 0.25 }), canli('yalpa', { en: 4 },
    P('M-6 4 L-4 -10 L4 -10 L6 4Z', { f: 'beyaz', s: 'cizgi' }), P('M-5 -3 L5 -3 L5.6 2 L-5.6 2Z', { f: 'mercan' }), daire(0, -13, 3, { f: 'gunes', s: 'cizgi' })));
  const yunus = (x, y) => G({ transform: yer(x, y) }, canli('zipla', { en: 12 },
    P('M-18 6 Q-4 -22 18 2 Q4 -8 -10 8Z', { f: 'yunus', s: 'yunus-koyu', sw: 1.2 }), P('M0 -10 l-2 -7 l6 5Z', { f: 'yunus', s: 'yunus-koyu' }), daire(12, -2, 1.2, { f: 'goz' })),
  P('M-14 14 q5 -4 10 0 M6 14 q5 -4 10 0', { s: 'beyaz', sw: 1.5, fill: 'none', opacity: 0.7 }));
  const balikSurusu = (x, y) => canli('yuz', { en: 12 }, [0, 1, 2, 3].map((i) => balik(x + i * 11, y + (i % 2) * 7, 0.7, 'suru')));
  const martiCifti = (x, y) => [marti(x, y, 1.2), marti(x + 22, y - 10, 0.9)];
  const W = genislik;
  const sus = [
    [3, (p) => samandira(W - 40, p.y - 70)], [6, (p) => yunus(52, p.y + 78)], [9, (p) => yelkenli(W - 56, p.y + 40, 0.8, 'balina')], [12, (p) => balikSurusu(60, p.y - 66)],
    [16, (p) => samandira(48, p.y + 70)], [18, (p) => yunus(W - 60, p.y - 70)], [20, (p) => balikSurusu(W - 110, p.y + 74)], [2, (p) => yunus(W - 70, p.y - 60)], [7, (p) => balikSurusu(W - 120, p.y + 90)],
    [4, (p) => martiCifti(60, p.y - 80)], [10, (p) => martiCifti(W - 110, p.y - 70)], [15, (p) => martiCifti(70, p.y - 60)], [19, (p) => martiCifti(W - 120, p.y + 60)],
  ];
  // Son ada (liman) çevresi boş kalsın: süs yalnız limandan önceki günlere
  for (const [g, f] of sus) if (g < konumlar.length && k(g)) koy(k(g).y, f(k(g)));
  const bantG = [...bantlar.keys()].sort((a, b) => a - b).map((b) => G({ sinif: 'ada-bant', 'data-bant': b }, bantlar.get(b)));
  return G({ sinif: 'ada-deniz-susu', 'aria-hidden': 'true' }, o, bantG);
}
