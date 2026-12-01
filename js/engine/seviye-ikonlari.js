// Seviye ikonları (S50): 20 özgün SVG seviye simgesi; çerçeve denize göre (Kıyı sade çizgi, Liman dolgulu ve çerçeveli, Açık Deniz iki tonlu ve halat çerçeveli, Okyanus altın çerçeveli ve durgun ışıltılı), 20. seviyede Kaptan Yıldızı halkası, her ikonun metin karşılığı
// Hareket yok (ışıltı durgun). innerHTML yok: createElementNS. Renkler tokens.css --sv-*, stil ilerleme.css .sv-*. Saf kısım (SEVIYE_MOTIFLERI, ikonMetni, yildizHalkasi) DOM gerektirmez.

const NS = 'http://www.w3.org/2000/svg';
export const HALKA_EN_COK = 10; // halkada en çok 10 yıldız; fazlası “×N” ile yazılır
export const DENIZ_SAYISI_IKON = 4;
const KUTU = 64; // ikon ızgarası 64 × 64
const HALKA_PAY = 14; // yıldız halkası için her kenarda pay (viewBox -14 -14 92 92)

// ---------- Çizim yardımcıları (saf; yol metni üretir) ----------
const daire = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
/** n köşeli yıldız yolu (merkez x, y; dış r, iç ic) */
function yildizYolu(x, y, r, ic = r * 0.45, kose = 5) {
  const n = [];
  for (let i = 0; i < kose * 2; i++) {
    const a = (Math.PI * i) / kose - Math.PI / 2;
    const yr = i % 2 ? ic : r;
    n.push(`${(x + yr * Math.cos(a)).toFixed(2)} ${(y + yr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${n.join('L')}Z`;
}

// Parça türü: c çizgi, d dolgu (kapalı şekil), t ters (zemin renginde ayrıntı), k kesik çizgi, i ince çizgi
export const SEVIYE_MOTIFLERI = Object.freeze([
  { ad: 'dürbün', parcalar: [['d', daire(24, 40, 7)], ['d', daire(40, 40, 7)], ['c', 'M19 34 L21 20 H28 L29 34'], ['c', 'M45 34 L43 20 H36 L35 34'], ['c', 'M29 30 H35']] },
  { ad: 'iskele', parcalar: [['d', 'M12 28 H52 V34 H12 Z'], ['c', 'M18 34 V46 M32 34 V46 M46 34 V46'], ['i', 'M12 50 q5 -3 10 0 t10 0 t10 0 t10 0']] },
  { ad: 'düğüm', parcalar: [['c', 'M12 42 C22 42 24 24 32 22 C41 20 46 32 38 37 C30 42 25 31 31 28 C37 25 44 40 52 40'], ['d', daire(12, 42, 3)], ['d', daire(52, 40, 3)]] },
  { ad: 'kürekli sandal', parcalar: [['d', 'M12 36 H52 L45 46 H19 Z'], ['c', 'M18 22 L28 40 M46 22 L36 40'], ['i', 'M10 51 q6 -3 11 0 t11 0 t11 0 t11 0']] },
  { ad: 'martılar', parcalar: [['c', 'M12 32 q10 -11 20 0 q10 -11 20 0'], ['c', 'M30 46 q4 -5 8 0 q4 -5 8 0'], ['d', daire(32, 32, 2.5)]] },
  { ad: 'pusula', parcalar: [['c', daire(32, 32, 17)], ['d', 'M32 18 L37 32 L32 46 L27 32 Z'], ['t', daire(32, 32, 2.5)], ['i', 'M32 9 V13 M32 51 V55 M9 32 H13 M51 32 H55']] },
  { ad: 'rüzgârla yelken', parcalar: [['c', 'M34 14 V44'], ['d', 'M36 16 Q50 30 36 42 Z'], ['d', 'M22 44 H48 L44 50 H26 Z'], ['c', 'M12 22 H24 M10 30 H26 M12 38 H22']] },
  { ad: 'gözcü direği', parcalar: [['c', 'M32 12 V52'], ['d', 'M24 22 H40 L38 28 H26 Z'], ['d', 'M32 12 L43 15.5 L32 19 Z'], ['c', 'M20 36 H44'], ['i', 'M32 28 L20 52 M32 28 L44 52']] },
  { ad: 'dümen', parcalar: [['c', daire(32, 32, 13)], ['d', daire(32, 32, 4.5)], ['c', 'M32 12 V52 M12 32 H52 M17.9 17.9 L46.1 46.1 M46.1 17.9 L17.9 46.1']] },
  { ad: 'rota çizilmiş harita', parcalar: [['c', 'M12 18 L25 13 L39 18 L52 13 V46 L39 51 L25 46 L12 51 Z'], ['i', 'M25 13 V46 M39 18 V51'], ['k', 'M17 42 Q23 30 31 34 T44 24'], ['c', 'M42 18 l6 6 M48 18 l-6 6']] },
  { ad: 'dalgalar', parcalar: [['c', 'M10 22 q5.5 -6 11 0 t11 0 t11 0 t11 0'], ['c', 'M10 32 q5.5 -6 11 0 t11 0 t11 0 t11 0'], ['d', 'M10 50 V44 q6 -9 13 -2 q6 6 11 -1 q6 -8 12 -1 q3 3 8 2 V50 Z']] },
  { ad: 'çapa', parcalar: [['c', daire(32, 15, 4)], ['c', 'M32 19 V50 M23 26 H41'], ['c', 'M14 38 Q16 51 32 51 Q48 51 50 38'], ['d', 'M10 41 L14 34 L19 40 Z'], ['d', 'M54 41 L50 34 L45 40 Z']] },
  { ad: 'işaretli deniz haritası', parcalar: [['c', 'M13 16 H51 V50 H13 Z'], ['i', 'M13 27 H51 M13 39 H51 M26 16 V50 M38 16 V50'], ['d', 'M38 19 a6 6 0 0 1 6 6 c0 5 -6 11 -6 11 c0 0 -6 -6 -6 -11 a6 6 0 0 1 6 -6 Z'], ['t', daire(38, 25, 2)]] },
  { ad: 'akıntı girdabı', parcalar: [['c', 'M32 32 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0 a14 14 0 0 1 9 -13'], ['d', 'M42 13 L48 20 L39 22 Z']] },
  { ad: 'yıldız kümesi', parcalar: [['d', yildizYolu(32, 30, 11)], ['d', yildizYolu(14, 16, 4)], ['d', yildizYolu(50, 48, 4)], ['i', 'M17 19 L24 25 M40 37 L47 45'], ['i', 'M12 50 H24']] },
  { ad: 'yelkenli gemi', parcalar: [['d', 'M10 42 H54 L46 51 H18 Z'], ['c', 'M24 14 V42 M38 18 V42'], ['d', 'M26 16 Q35 26 26 37 Z'], ['d', 'M40 20 Q48 29 40 38 Z']] },
  { ad: 'deniz feneri', parcalar: [['d', 'M26 50 L28 25 H36 L38 50 Z'], ['c', 'M26 19 H38 V25 H26 Z'], ['d', 'M24 19 L32 12 L40 19 Z'], ['c', 'M20 50 H44'], ['i', 'M12 15 L21 19 M52 15 L43 19 M11 23 H20 M44 23 H53'], ['t', 'M29.5 33 H34.5 V37 H29.5 Z']] },
  { ad: 'ufukta güneş', parcalar: [['d', 'M19 40 a13 13 0 0 1 26 0 Z'], ['c', 'M10 40 H54'], ['c', 'M32 17 V22 M18 23 L21 26 M46 23 L43 26 M11 32 H15 M49 32 H53'], ['i', 'M16 47 H30 M36 47 H48']] },
  { ad: 'seyir defteri', parcalar: [['c', 'M32 19 Q23 14 12 16 V46 Q23 44 32 49 Q41 44 52 46 V16 Q41 14 32 19 Z'], ['c', 'M32 19 V49'], ['i', 'M17 24 Q23 23 27 25 M17 31 Q23 30 27 32 M17 38 Q23 37 27 39'], ['d', 'M38 24 h9 v9 l-4.5 -3 l-4.5 3 Z']] },
  { ad: 'kaptan şapkası', parcalar: [['d', 'M12 33 Q13 17 32 16 Q51 17 52 33 Z'], ['d', 'M12 33 H52 V39 H12 Z'], ['c', 'M17 39 Q32 50 47 39'], ['t', yildizYolu(32, 25, 5)]] },
]);

/** Seviye numarasından deniz sırası (tablo yoksa 5’erli: 1-5 Kıyı …) */
export const varsayilanDenizSira = (no) => Math.min(DENIZ_SAYISI_IKON, Math.max(1, Math.ceil(no / 5)));

/** Halka yıldızları: { gosterilen (0-10), fazla (10’u aşınca toplam, yoksa 0) } */
export function yildizHalkasi(yildiz) {
  const y = Math.max(0, Math.floor(Number(yildiz) || 0));
  return { gosterilen: Math.min(HALKA_EN_COK, y), fazla: y > HALKA_EN_COK ? y : 0 };
}

/** İkonun metin karşılığı: “<deniz> simgesi: <motif>[, n Kaptan Yıldızı]” */
export function ikonMetni(no, { deniz, kaptan = 0 } = {}) {
  const m = SEVIYE_MOTIFLERI[no - 1]?.ad ?? 'seviye';
  const y = no === SEVIYE_MOTIFLERI.length ? Math.max(0, Math.floor(kaptan) || 0) : 0;
  return `${deniz ? `${deniz} simgesi` : `${no}. seviye simgesi`}: ${m}${y ? `, ${y} Kaptan Yıldızı` : ''}`;
}

// ---------- SVG ----------
function s(ad, oz = {}, ...cocuk) {
  const e = document.createElementNS(NS, ad);
  for (const [k, v] of Object.entries(oz)) if (v != null) e.setAttribute(k, String(v));
  e.append(...cocuk.filter(Boolean));
  return e;
}
const SINIF = { c: 'sv-cizgi', d: 'sv-dolgu', t: 'sv-ters', k: 'sv-cizgi sv-kesik', i: 'sv-cizgi sv-ince' };

// Denize göre çerçeve ve motifin ölçeği (motif çerçevenin içinde kalsın)
function cerceve(deniz) {
  const m = KUTU / 2;
  if (deniz === 1) return { olcek: 0.86, alt: [s('circle', { cx: m, cy: m, r: 29.5, class: 'sv-cerceve' })], ust: [] };
  if (deniz === 2) {
    return { olcek: 0.8, alt: [s('circle', { cx: m, cy: m, r: 29.5, class: 'sv-zemin' }), s('circle', { cx: m, cy: m, r: 25.5, class: 'sv-ic-cerceve' })], ust: [] };
  }
  if (deniz === 3) {
    return {
      olcek: 0.78,
      alt: [
        s('circle', { cx: m, cy: m, r: 27, class: 'sv-ton1' }),
        // üst yarı açık ton, sınırı dalgalı
        s('path', { d: 'M5 33 q6.75 -4 13.5 0 t13.5 0 t13.5 0 t13.5 0 A27 27 0 0 0 5 33 Z', class: 'sv-ton2' }),
      ],
      ust: [s('circle', { cx: m, cy: m, r: 29.5, class: 'sv-halat' }), s('circle', { cx: m, cy: m, r: 29.5, class: 'sv-halat-iz' })],
    };
  }
  return {
    olcek: 0.76,
    alt: [s('circle', { cx: m, cy: m, r: 30, class: 'sv-altin' }), s('circle', { cx: m, cy: m, r: 24.5, class: 'sv-derin' })],
    // durgun ışıltılar (hareket yok)
    ust: [[51, 9, 5], [59, 21, 3], [7, 47, 3.5]].map(([x, y, r]) => s('path', { d: yildizYolu(x, y, r, r * 0.3, 4), class: 'sv-isilti' })),
  };
}

/**
 * Seviye ikonu → span.sv-ikon[data-deniz] (role img + aria-label; dekoratif ise aria-hidden).
 * no 1-20; denizSira 1-4 (tablodan; yoksa 5’erli); kaptan: 20. seviyede Kaptan Yıldızı sayısı (halka, 10’dan sonra “×N”); etiket: metin karşılığı (yoksa ikonMetni)
 */
export function seviyeIkonu(no, { denizSira, deniz, kaptan = 0, etiket, dekoratif = false, sinif = '' } = {}) {
  const n = Math.min(SEVIYE_MOTIFLERI.length, Math.max(1, Math.floor(no) || 1));
  const dz = Number.isInteger(denizSira) && denizSira >= 1 && denizSira <= DENIZ_SAYISI_IKON ? denizSira : varsayilanDenizSira(n);
  const halka = n === SEVIYE_MOTIFLERI.length ? yildizHalkasi(kaptan) : { gosterilen: 0, fazla: 0 };
  const halkali = halka.gosterilen > 0;
  const kutu = halkali ? `${-HALKA_PAY} ${-HALKA_PAY} ${KUTU + 2 * HALKA_PAY} ${KUTU + 2 * HALKA_PAY}` : `0 0 ${KUTU} ${KUTU}`;
  const { olcek, alt, ust } = cerceve(dz);
  const m = KUTU / 2;
  const motif = s('g', { transform: `translate(${m} ${m}) scale(${olcek}) translate(${-m} ${-m})` },
    ...SEVIYE_MOTIFLERI[n - 1].parcalar.map(([tur, d]) => s('path', { d, class: SINIF[tur] })));
  const yildizlar = [];
  if (halkali) {
    for (let i = 0; i < HALKA_EN_COK; i++) {
      const a = (2 * Math.PI * i) / HALKA_EN_COK - Math.PI / 2;
      const x = m + 39 * Math.cos(a);
      const y = m + 39 * Math.sin(a);
      yildizlar.push(s('path', { d: yildizYolu(x, y, 5.5), class: i < halka.gosterilen ? 'sv-kaptan' : 'sv-kaptan-bos' }));
    }
  }
  const cizim = s('svg', { class: 'sv-ikon__svg', viewBox: kutu, 'aria-hidden': 'true', focusable: 'false' }, ...alt, motif, ...ust, ...yildizlar);
  const kap = document.createElement('span');
  kap.className = `sv-ikon${halkali ? ' sv-ikon--halkali' : ''}${sinif ? ` ${sinif}` : ''}`;
  kap.dataset.deniz = String(dz);
  kap.dataset.seviye = String(n);
  if (dekoratif) kap.setAttribute('aria-hidden', 'true');
  else {
    kap.setAttribute('role', 'img');
    kap.setAttribute('aria-label', etiket ?? ikonMetni(n, { deniz, kaptan }));
  }
  kap.append(cizim);
  if (halka.fazla) {
    const kat = document.createElement('span');
    kat.className = 'sv-ikon__kat';
    kat.setAttribute('aria-hidden', 'true'); // sayı metin karşılığında var
    kat.textContent = `×${halka.fazla}`;
    kap.append(kat);
  }
  return kap;
}
