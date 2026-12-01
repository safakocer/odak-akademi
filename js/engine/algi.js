// Görsel algı yardımcıları (S10; D06: yuvarla dışa açıldı; S39b: martı yeniden çizildi (yandan kuş: baş, gaga, göz, kanat, bacak), ahtapot yeniden çizildi (yuvarlak baş, kıvrık altı kol), deniz kabuğu, yengeç, ahtapot, kaplumbağa ve yelkenli, denizNesnesiCiz renk seçeneği, Say Bakalım kullanır; S39: deniz nesneleri (deniz yıldızı, balık, martı) ve denizNesnesiCiz, Kaç Tane? kullanır): SVG öğesi üretme, şekil ve renk havuzu (renkler tokens.css belirteçleri), şekil çizme, ekran → SVG koordinatı, ızgarada ok tuşlarıyla gezinme, geri bildirim satırı

const NS = 'http://www.w3.org/2000/svg';
/** Bir ondalık basamağa yuvarlar (SVG koordinatları kısa kalsın) */
export const yuvarla = (n) => Math.round(n * 10) / 10;

/** SVG öğesi: svg('circle', { cx: 5, class: 'a' }, ...cocuklar). null/undefined/false öznitelik ve çocuklar atlanır */
export function svg(ad, oz = {}, ...cocuklar) {
  const e = document.createElementNS(NS, ad);
  for (const [k, v] of Object.entries(oz)) {
    if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of cocuklar.flat()) if (c) e.append(c);
  return e;
}

// ---------- Rastgele seçim ----------
/** [en, enCok] aralığında tam sayı (iki uç dahil) */
export const rastgeleTam = (en, enCok) => en + Math.floor(Math.random() * (enCok - en + 1));
export const rastgeleSec = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];
/** haric dışındaki rastgele öğe */
export const digeriniSec = (dizi, haric) => rastgeleSec(dizi.filter((x) => x !== haric));

// ---------- Şekiller (100×100 kutu, merkez 50,50) ----------
function cokgen(n, r, basAci, cy = 50) {
  const p = Array.from({ length: n }, (_, i) => {
    const a = ((basAci + (i * 360) / n) * Math.PI) / 180;
    return `${yuvarla(50 + r * Math.cos(a))} ${yuvarla(cy + r * Math.sin(a))}`;
  });
  return `M${p.join('L')}Z`;
}
// S39: dış/iç yarıçap ve merkez verilebilir (varsayılan: yıldız şekli, eski çizimle aynı)
function yildizYolu(dis = 42, ic = 17, cy = 54) {
  const p = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? ic : dis;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    return `${yuvarla(50 + r * Math.cos(a))} ${yuvarla(cy + r * Math.sin(a))}`;
  });
  return `M${p.join('L')}Z`;
}

/** ad: ekranda ve ekran okuyucuda kullanılan Türkçe ad; don: 90/180 derece döndürünce görünüşü değişir */
export const SEKILLER = Object.freeze({
  daire: { ad: 'daire', don: false, d: 'M50 10A40 40 0 1 1 49.9 10Z' },
  kare: { ad: 'kare', don: false, d: 'M15 15H85V85H15Z' },
  ucgen: { ad: 'üçgen', don: true, d: 'M50 10L90 84H10Z' },
  elmas: { ad: 'elmas', don: false, d: 'M50 6L86 50L50 94L14 50Z' },
  yildiz: { ad: 'yıldız', don: true, d: yildizYolu() },
  arti: { ad: 'artı', don: false, d: 'M37 10H63V37H90V63H63V90H37V63H10V37H37Z' },
  altigen: { ad: 'altıgen', don: false, d: cokgen(6, 42, 0) },
  kalp: { ad: 'kalp', don: true, d: 'M50 88C20 66 8 48 13 31 18 15 39 12 50 29 61 12 82 15 87 31 92 48 80 66 50 88Z' },
  hilal: { ad: 'hilal', don: true, d: 'M60 10A40 40 0 0 0 60 90A48 48 0 0 1 60 10Z' },
  ok: { ad: 'ok', don: true, d: 'M10 38H54V16L90 50L54 84V62H10Z' },
  damla: { ad: 'damla', don: true, d: 'M50 8C62 28 80 44 80 62A30 30 0 0 1 20 62C20 44 38 28 50 8Z' },
  lsekil: { ad: 'L harfi', don: true, d: 'M18 10H44V64H84V90H18Z' },
});
export const SEKIL_ADLARI = Object.freeze(Object.keys(SEKILLER));

/** Renkler yalnız belirteçlerden: açık ve koyu temada kendiliğinden değişir */
export const RENKLER = Object.freeze([
  { ad: 'yeşil', deger: 'var(--renk-birincil)' },
  { ad: 'mercan', deger: 'var(--renk-vurgu)' },
  { ad: 'sarı', deger: 'var(--renk-gunes)' },
  { ad: 'mavi', deger: 'var(--renk-bilgi)' },
  { ad: 'mor', deger: 'var(--modul-goz-ikon)' },
  { ad: 'kahverengi', deger: 'var(--modul-kutuphane-ikon)' },
].map(Object.freeze));
export const renkAdi = (deger) => RENKLER.find((r) => r.deger === deger)?.ad ?? '';

/**
 * Şekli (x, y) merkezine, boyut genişliğinde çizer (<path>). aci: derece; ayna: yatay ayna görüntüsü.
 * Çizgi stili: .algi-sekil (exercise.css)
 */
export function sekilCiz(ad, { x = 50, y = 50, boyut = 100, aci = 0, ayna = false, renk = 'var(--renk-birincil)', sinif = 'algi-sekil' } = {}) {
  const o = Math.round(boyut * 10) / 1000;
  return svg('path', {
    d: (SEKILLER[ad] ?? SEKILLER.daire).d,
    class: sinif,
    transform: `translate(${yuvarla(x)} ${yuvarla(y)}) rotate(${aci}) scale(${ayna ? -o : o} ${o}) translate(-50 -50)`,
    style: `fill:${renk}`,
    'vector-effect': 'non-scaling-stroke',
  });
}

// ---------- S39: Deniz nesneleri (Kaç Tane?; 100×100 kutu, merkez 50,50; şekilleri birbirinden farklı, renk tek başına ayırt ettirmez) ----------
// S39b: deniz kabuğu (yelpaze: üst kenar beş tırtıklı yay, altta menteşe; simetrik)
function kabukYolu() {
  const nokta = (a) => { const r = (a * Math.PI) / 180; return [yuvarla(50 + 40 * Math.cos(r)), yuvarla(62 + 40 * Math.sin(r))]; };
  const adim = 5;
  let d = `M50 80L${nokta(-160).join(' ')}`;
  for (let i = 1; i <= adim; i++) {
    const [x, y] = nokta(-160 + (140 * i) / adim);
    d += `A13 13 0 0 1 ${x} ${y}`;
  }
  return `${d}ZM40 82H60L56 92H44Z`;
}

/** ad: tekil ad (“Kaç balık vardı?”), belirtme: “Yalnız balıkları say”; don: döndürülerek çizilir; delik: göz gibi iç boşluk (evenodd) */
export const DENIZ_NESNELERI = Object.freeze({
  'deniz-yildizi': Object.freeze({ ad: 'deniz yıldızı', belirtme: 'deniz yıldızlarını', renk: 'var(--renk-vurgu)', don: true, delik: false, d: yildizYolu(47, 21, 52) }),
  balik: Object.freeze({ ad: 'balık', belirtme: 'balıkları', renk: 'var(--renk-bilgi)', don: false, delik: true,
    d: 'M6 50C22 24 56 22 72 46L94 28V72L72 54C56 78 22 76 6 50ZM32 45A5 5 0 1 0 22 45A5 5 0 1 0 32 45Z' }),
  // S39b: martı yeniden çizildi (S39’daki kanat çizgisi anlaşılmıyordu): yandan, sola bakan kuş; göz ve kanat oyuk, bacaklar ayrı parça
  marti: Object.freeze({ ad: 'martı', belirtme: 'martıları', renk: 'var(--renk-gunes)', don: false, delik: true,
    d: 'M5 41L18 36C20 28 30 25 37 30C40 33 42 38 46 42C60 40 78 36 95 30L86 50C80 62 66 72 48 72C34 72 24 64 22 50L18 45Z'
      + 'M30 36A3 3 0 1 0 24 36A3 3 0 1 0 30 36Z' // göz
      + 'M48 54C58 50 72 46 84 42C78 54 66 60 52 60Z' // kanat
      + 'M44 75H48V87H52V90H44ZM56 75H60V87H64V90H56Z' }), // bacaklar
  // S39b: Say Bakalım (Kaç Tane? kendi üç türünü kullanır). Parçalar birbirine değmez (çizgi içeride görünmesin)
  'deniz-kabugu': Object.freeze({ ad: 'deniz kabuğu', belirtme: 'deniz kabuklarını', renk: 'var(--renk-birincil)', don: false, delik: false, d: kabukYolu() }),
  yengec: Object.freeze({ ad: 'yengeç', belirtme: 'yengeçleri', renk: 'var(--modul-kutuphane-ikon)', don: false, delik: false,
    d: 'M22 62A28 19 0 1 1 78 62A28 19 0 1 1 22 62Z' // gövde
      + 'M37 37A4 4 0 1 1 45 37A4 4 0 1 1 37 37ZM55 37A4 4 0 1 1 63 37A4 4 0 1 1 55 37Z' // gözler
      + 'M20 30L32 30A12 12 0 1 1 28.5 21.5ZM80 30L71.5 21.5A12 12 0 1 1 68 30Z' // kıskaçlar
      + 'M12 57L21 59L19 64L10 62ZM88 57L79 59L81 64L90 62Z' // bacaklar
      + 'M15 69L23.5 70L21.5 74.5L13 73.5ZM85 69L76.5 70L78.5 74.5L87 73.5Z'
      + 'M22 78L31 78L28 83L19 82.5ZM78 78L69 78L72 83L81 82.5Z' }),
  // S39b-d: ahtapot yeniden çizildi (hızlı gösterimde deniz kabuğuyla karışıyordu): yuvarlak baş, yanlara açılıp ucu kıvrılan altı kol (tek çizgi; kollar başla birleşik), oyuk gözler
  ahtapot: Object.freeze({ ad: 'ahtapot', belirtme: 'ahtapotları', renk: 'var(--modul-goz-ikon)', don: false, delik: true,
    d: 'M9.8 36.5L8 35.7L6.2 36.5L5.1 39.5L4.7 42.7L5.8 47.8L9.4 51.7L13.3 53.6L19.2 54.4L25.5 53.8L31.3 52L25.5 60L19.7 64.8L17.9 65.4L17.1 62.1L16.1 61L14.6 60.7L13.2 61.5L12.6 63.7L12.6 66.7L13.4 69.2L14.9 70.9L16.9 72L19.7 72.4L25.9 70.8L32.5 66.5L39.2 59.7L37.3 70.8L33.9 80.2L30.9 84L27.6 83.7L25.8 85.3L25.8 86.7L26.5 87.8L28.8 89.3L30.8 89.8L33.1 89.6L35.9 88.4L38.3 86.5L41.3 82.8L46.4 73.1L50 61.2L54.2 74.4L57.2 80.6L60.1 84.8L63.2 87.8L66.3 89.4L69.5 89.7L72.7 88.4L74.2 86.7L73.9 84.7L72.4 83.7L69.9 84.3L68.8 83.9L66.9 81.7L64.9 77.6L62.4 69.5L60.8 59.7L66.5 65.7L72.9 70.2L79.2 72.4L83.9 71.7L85.9 70.1L87.2 67.6L87.5 64.5L86.8 61.5L85.4 60.7L83.9 61L82.9 62.1L82.1 65.4L80.3 64.8L74.5 60L68.7 52L73.4 53.5L78.3 54.4L82.3 54.4L86.7 53.6L90.6 51.7L93 49.5L94.6 46.8L95.3 43.8L94.6 38.3L93.8 36.5L92.4 35.7L90.9 36L89.9 37.1L90 41.2L89.2 43.6L87.8 44.8L85.5 45.5L81.3 45.2L77 43.8L72.3 41.4L68.5 38.7L67.6 37.9L70.1 32.8L71 27L70.4 22.1L68.8 18L65.9 13.9L62.1 10.6L57.1 8.2L52.1 7.1L46.4 7.3L41 8.9L36.3 11.9L32.5 15.9L29.9 21.2L29 27L29.9 32.8L32.4 37.9L28.6 40.8L24.9 43L20.4 44.8L16.5 45.5L13.5 45.3L11.5 44.4L10.4 42.8L10.3 37.8Z' // baş ve kollar
      + 'M46 26A4 4 0 1 0 38 26A4 4 0 1 0 46 26ZM62 26A4 4 0 1 0 54 26A4 4 0 1 0 62 26Z' }), // gözler
  kaplumbaga: Object.freeze({ ad: 'kaplumbağa', belirtme: 'kaplumbağaları', renk: 'var(--renk-birincil)', don: false, delik: true,
    d: 'M24 52A26 30 0 1 1 76 52A26 30 0 1 1 24 52Z' // kabuk (üstten)
      + 'M50 40L60.4 46L60.4 58L50 64L39.6 58L39.6 46Z' // kabuk deseni
      + 'M43 12A7 7 0 1 1 57 12A7 7 0 1 1 43 12Z' // baş
      + 'M13 30A7 7 0 1 1 27 30A7 7 0 1 1 13 30ZM73 30A7 7 0 1 1 87 30A7 7 0 1 1 73 30Z' // ayaklar
      + 'M13 76A7 7 0 1 1 27 76A7 7 0 1 1 13 76ZM73 76A7 7 0 1 1 87 76A7 7 0 1 1 73 76Z'
      + 'M46 86L54 86L50 95Z' }), // kuyruk
  yelkenli: Object.freeze({ ad: 'yelkenli', belirtme: 'yelkenlileri', renk: 'var(--renk-gunes)', don: false, delik: false,
    d: 'M47 8V60H18ZM53 18V60H80ZM10 66H90L76 84H24Z' }), // iki yelken ve tekne
});
export const DENIZ_NESNE_ADLARI = Object.freeze(Object.keys(DENIZ_NESNELERI));

/** S39: Deniz nesnesini (x, y) merkezine, boyut genişliğinde çizer (<path>, çizgi .algi-sekil). aci: derece; ayna: yatay ayna; S39b: renk (dolgu; yoksa nesnenin rengi) */
export function denizNesnesiCiz(tur, { x = 50, y = 50, boyut = 100, aci = 0, ayna = false, sinif = 'algi-sekil', renk = null } = {}) {
  const t = DENIZ_NESNELERI[tur] ?? DENIZ_NESNELERI.balik;
  const o = Math.round(boyut * 10) / 1000;
  return svg('path', {
    d: t.d,
    class: sinif,
    'fill-rule': t.delik ? 'evenodd' : null,
    transform: `translate(${yuvarla(x)} ${yuvarla(y)}) rotate(${aci}) scale(${ayna ? -o : o} ${o}) translate(-50 -50)`,
    style: `fill:${renk ?? t.renk}`,
    'vector-effect': 'non-scaling-stroke',
  });
}

/** Düğme ya da kutu içinde tek şekil (kendi <svg>'si, ekran okuyucuya gizli) */
export function simgeSvg(ad, secenekler = {}) {
  return svg('svg', { viewBox: '-4 -4 108 108', class: 'algi-simge', 'aria-hidden': 'true', focusable: 'false' },
    sekilCiz(ad, secenekler));
}

/** Fare/dokunma olayının SVG içindeki koordinatı (viewBox birimi) ya da null */
export function noktaSvgde(kok, olay) {
  const m = kok.getScreenCTM?.();
  if (!m) return null;
  const p = new DOMPoint(olay.clientX, olay.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

/**
 * Izgarada tek sekme durağı ve ok tuşlarıyla gezinme (Home/End dahil).
 * ogeler(): güncel düğme dizisi; sutun(): sütun sayısı. Döner: { sifirla(odakla?) }
 */
export function izgaraGezinme(kap, { ogeler, sutun }) {
  function tasi(yeni, odak = true) {
    const liste = ogeler();
    if (!liste.length) return;
    const sira = ((yeni % liste.length) + liste.length) % liste.length;
    liste.forEach((o, i) => { o.tabIndex = i === sira ? 0 : -1; });
    if (odak) liste[sira].focus();
  }
  kap.addEventListener('keydown', (e) => {
    const liste = ogeler();
    const i = liste.indexOf(document.activeElement);
    if (i < 0) return;
    const n = sutun();
    const adim = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[e.key];
    if (adim !== undefined) { e.preventDefault(); tasi(i + adim); }
    else if (e.key === 'Home') { e.preventDefault(); tasi(0); }
    else if (e.key === 'End') { e.preventDefault(); tasi(liste.length - 1); }
  });
  // Fareyle seçilen öğe sekme durağı olur
  kap.addEventListener('click', (e) => {
    const i = ogeler().indexOf(e.target.closest('button'));
    if (i >= 0) tasi(i, false);
  });
  return { sifirla: (odak = false) => tasi(0, odak) };
}

/** Geri bildirim satırı: sonuc 'dogru' | 'yanlis' | null; ✓/✗ işareti metne eklenir (yalnız renge dayanmaz) */
export function geriYaz(oge, sonuc, metin) {
  if (sonuc) oge.dataset.sonuc = sonuc;
  else delete oge.dataset.sonuc;
  oge.textContent = sonuc === 'dogru' ? `✓ ${metin}` : sonuc === 'yanlis' ? `✗ ${metin}` : metin;
}
