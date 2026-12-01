// Fener Gözü (S40; S55a: YASAK_DIZILER goz-ayarlari.js’ten (Kelime Avı ile ortak), burada yeniden dışa açılır; S40-d: ortada 3 simge (yelkenli, martı, balık; 1-3), harita halka sınırları ayardan (halka), kenar harfi büyük ve PC’de merkeze yakın (exercise.css); görsel dikkat ve harf tanıma pratiği; görme alanı / harf üçlüsü çalışmalarından (Legge, Chung) ve merkez + çevre çift görevden esinlenir, okuma hızı vaadi yok): ortadaki Fener penceresinde bir an yelkenli ya da martı, aynı anda bir yönde belli uzaklıkta tek harf (2-4. sınıf) ya da harf üçlüsü (5-8. sınıf), ardından maske. Yanıt: önce merkez (3 seçenek), sonra kenar (4 seçenek); merkez yanlışsa deneme sayılmaz. İki eksenli merdiven: önce uzaklık artar, sonra flaş kısalır. Sonuçta “Görme alanı haritam” (yön × uzaklık, renk + desen, metin özeti, önceki haritayla yan yana). Ayar data/egzersiz-ayarlari/goz.json (fener-gozu), sınıf bantları data/sinif-bantlari.json. Saf kısım dışa açık (tests.html 33)
import { el } from '../../core/ui.js';
import { odakla, duyur } from '../../core/a11y.js';
import { sayiBicimle, tarihMetni } from '../../core/utils.js';
import { etkinProfil } from '../../core/store.js';
import { modulKayitlari, ayniKademe, ILKOKUL_ETIKETI } from '../../core/metrics.js';
import { ilkokulMu } from '../../core/siniflar.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { denemeSayisi } from '../../engine/attention-core.js';
import { flasGoster, kareSuresi, secenekPaneli } from '../../engine/flas.js';
import { svg, yuvarla, denizNesnesiCiz } from '../../engine/algi.js';
import {
  gozAyari, gozSeviyeleri, HARF_HAVUZLARI, KARISAN_CIFTLER, FENER_YONLERI, YON_ADLARI, FENER_UZAKLIK_ADIM, FENER_HALKALARI, FENER_HALKA_SINIRI,
  FLAS_MASKE_MS, FLAS_BEKLEME_MS, fenerKademeUyarla, YASAK_DIZILER,
} from '../../engine/goz-ayarlari.js';

const AYAR = await gozAyari('fener-gozu'); // { deneme, halka [yakın|orta, orta|uzak], basamaklar [4] { oge, yon, uzaklik [en, enCok], havuz, sure { baslangic, en, enCok } } }

// ---------- Saf kısım: harfler, merdiven, harita ----------
const birini = (r, dizi) => dizi[Math.floor(r() * dizi.length)];
const iki = (n) => Math.round(n * 100) / 100;
const EGZ = 'fener-gozu';

/** Merkez simgeleri (algi.js deniz nesneleri; şekilleri çok farklı, renk tek başına ayırt ettirmez) */
export const MERKEZ_SIMGELERI = Object.freeze([
  Object.freeze({ tur: 'yelkenli', ad: 'Yelkenli' }),
  Object.freeze({ tur: 'marti', ad: 'Martı' }),
  Object.freeze({ tur: 'balik', ad: 'Balık' }), // S40-d: üçüncü seçenek (tahminle tutturma 1/3)
]);
/** Çocuklara uygun olmayan harf dizileri: kenar ve seçeneklerde hiç gösterilmez (içinde geçmesi de yetmez). S55a: liste goz-ayarlari.js’te (Kelime Avı ile ortak); burada yeniden dışa açılır */
export { YASAK_DIZILER };
export const uygunMu = (s) => !YASAK_DIZILER.some((y) => s.includes(y));

/** Harfin karışan eşi (b → d, ı → i …) ya da null */
export function ciftEsi(h) {
  const c = KARISAN_CIFTLER.find(([a, b]) => a === h || b === h);
  return c ? (c[0] === h ? c[1] : c[0]) : null;
}
export const havuzHarfleri = (havuz) => HARF_HAVUZLARI[havuz] ?? HARF_HAVUZLARI.kolay;

/** Kenardaki öğe: tek harf ya da üç ayrı harf (uygunMu); r: 0-1 rastgele üreteci (testte tohumlu) */
export function ogeUret({ oge, havuz }, r = Math.random) {
  const l = havuzHarfleri(havuz);
  if (oge !== 'uclu') return birini(r, l);
  let s = '';
  for (let k = 0; k < 80; k++) {
    const a = birini(r, l);
    const b = birini(r, l.filter((x) => x !== a));
    const c = birini(r, l.filter((x) => x !== a && x !== b));
    s = a + b + c;
    if (uygunMu(s)) return s;
  }
  return 'tkr';
}

/**
 * Çeldiriciler (adet, tekrarsız, doğrudan farklı). Tek harfte havuzdan başka harfler; karışan havuzda harfin eşi varsa ilk çeldirici odur.
 * Üçlüde her çeldirici tek bir yerde farklıdır (yerler sırayla); karışan havuzda o yerdeki harfin eşi önce denenir.
 */
export function celdiriciUret(dogru, { oge, havuz }, r = Math.random, adet = 3) {
  const l = havuzHarfleri(havuz);
  const karisan = havuz === 'karisan';
  const sonuc = [];
  const ekle = (x) => { if (x && x !== dogru && !sonuc.includes(x) && uygunMu(x) && [...x].length === [...dogru].length) sonuc.push(x); };
  if (oge !== 'uclu') {
    if (karisan) ekle(ciftEsi(dogru));
    for (let k = 0; k < 60 && sonuc.length < adet; k++) ekle(birini(r, l));
    return sonuc.slice(0, adet);
  }
  const h = [...dogru];
  const yerler = [0, 1, 2].sort(() => r() - 0.5);
  for (let k = 0; k < 90 && sonuc.length < adet; k++) {
    const yer = yerler[k % 3];
    const es = ciftEsi(h[yer]);
    const yeni = karisan && es && !h.includes(es) && k < 3 ? es : birini(r, l.filter((x) => !h.includes(x)));
    const d = [...h];
    d[yer] = yeni;
    ekle(d.join(''));
  }
  return sonuc.slice(0, adet);
}

const adimMs = (ms) => (ms > 200 ? 50 : 25);
/**
 * İki eksenli merdivenin basamakları (kolaydan zora): önce en yakın uzaklıkta en uzun süreden başlangıç süresine, sonra başlangıç süresiyle
 * uzaklık 0,05 adımla artar, en uzakta süre en kısaya iner. Döner: { basamaklar [{ uzaklik, ms }], ilkSira (başlangıç süresi, en yakın uzaklık) }
 */
export function merdivenBasamaklari({ uzaklik: [uEn, uEnCok], sure }) {
  const basamaklar = [];
  for (let ms = sure.enCok; ms > sure.baslangic; ms = Math.max(sure.baslangic, ms - adimMs(ms))) basamaklar.push({ uzaklik: iki(uEn), ms });
  const ilkSira = basamaklar.length;
  const n = Math.max(0, Math.round((uEnCok - uEn) / FENER_UZAKLIK_ADIM));
  for (let i = 0; i <= n; i++) basamaklar.push({ uzaklik: iki(Math.min(uEnCok, uEn + i * FENER_UZAKLIK_ADIM)), ms: sure.baslangic });
  for (let ms = sure.baslangic; ms > sure.en;) { ms = Math.max(sure.en, ms - adimMs(ms)); basamaklar.push({ uzaklik: iki(uEnCok), ms }); }
  return { basamaklar, ilkSira };
}

/**
 * Turun merdiveni. İlk hataya kadar her doğruda, sonra 2 doğruda bir zorlaşır; her yanlışta bir basamak kolaylaşır (~%70 isabette dengelenir).
 * Döner: { sira, adim { uzaklik, ms }, uzunluk, ilkSira, gecmis, sonuc(dogru, { yon, gercekMs }), esik() (son denemelerin ortalama sırası), esikMs(), enIyiSira(), sapma() }
 */
export function fenerMerdiveni(ayar, { baslangicSira } = {}) {
  const { basamaklar, ilkSira } = merdivenBasamaklari(ayar);
  const son = basamaklar.length - 1;
  let sira = Math.min(son, Math.max(0, Math.round(baslangicSira ?? ilkSira)));
  let seri = 0;
  let hataOldu = false;
  const gecmis = [];
  const pencere = () => gecmis.slice(-Math.max(4, Math.ceil(gecmis.length / 2)));
  const ort = (l, f) => Math.round(l.reduce((t, g) => t + f(g), 0) / l.length);
  return {
    get sira() { return sira; },
    get adim() { return { ...basamaklar[sira] }; },
    get uzunluk() { return basamaklar.length; },
    get ilkSira() { return ilkSira; },
    get gecmis() { return gecmis.map((g) => ({ ...g })); },
    sonuc(dogru, { yon, gercekMs } = {}) {
      const b = basamaklar[sira];
      gecmis.push({ sira, uzaklik: b.uzaklik, ms: b.ms, gercek: Number.isFinite(gercekMs) ? gercekMs : b.ms, yon, dogru: !!dogru });
      if (dogru) {
        seri += 1;
        if (seri >= (hataOldu ? 2 : 1)) { seri = 0; sira = Math.min(son, sira + 1); }
      } else { hataOldu = true; seri = 0; sira = Math.max(0, sira - 1); }
    },
    esik: () => (gecmis.length ? ort(pencere(), (g) => g.sira) : sira),
    esikMs: () => (gecmis.length ? ort(pencere(), (g) => g.ms) : basamaklar[sira].ms),
    enIyiSira() { const d = gecmis.filter((g) => g.dogru).map((g) => g.sira); return d.length ? Math.max(...d) : null; },
    sapma: () => (gecmis.length ? Math.round((gecmis.reduce((t, g) => t + Math.abs(g.gercek - g.ms), 0) / gecmis.length) * 10) / 10 : 0),
  };
}

/** Turun başlangıç sırası: aynı seviye ve kademedeki son kaydın eşiğinin 2 basamak altı (merdiven aynı uzunluktaysa); yoksa ilkSira */
export function baslangicSirasi(kayitlar, { zorluk, uzunluk, ilkSira, kademeAdi }) {
  const l = kayitlar.filter((k) => k.egzersiz === EGZ && k.zorluk === zorluk && ayniKademe(k, kademeAdi)
    && k.ekstra?.merdivenUzunluk === uzunluk && Number.isFinite(k.ekstra?.esikSira));
  if (!l.length) return ilkSira;
  return Math.min(uzunluk - 1, Math.max(0, Math.round(l.at(-1).ekstra.esikSira) - 2));
}

/** Seviyeye göre sonraki seviye: eşik merdivenin son iki basamağında ve isabet ≥%70 → +1; eşik başlangıçta ya da altında ve isabet <%50 → −1 */
export function sonrakiSeviye(zorluk, { esikSira, uzunluk, ilkSira, isabet }) {
  if (esikSira >= uzunluk - 2 && isabet >= 70) return zorluk + 1;
  if (esikSira <= ilkSira && isabet < 50) return zorluk - 1;
  return zorluk;
}

/** Yön seçimi: izinli yönlerden, ikiden çok yön varsa bir öncekinden farklı */
export function yonSec(mod, onceki, r = Math.random) {
  const l = FENER_YONLERI[mod] ?? FENER_YONLERI.yatay;
  const aday = l.length > 2 ? l.filter((y) => y !== onceki) : l;
  return birini(r, aday);
}

/** Uzaklığın halkası: 0 yakın, 1 orta, 2 uzak. sinirlar: [yakın|orta, orta|uzak] (S40-d: ayardan; yoksa varsayılan) */
export const halkaBul = (u, sinirlar = FENER_HALKA_SINIRI) => (u < sinirlar[0] ? 0 : u < sinirlar[1] ? 1 : 2);
export const HUCRE_SAYISI = YON_ADLARI.length * FENER_HALKALARI.length; // 24
/** Hücrenin düzeyi: i rahat (≥%80), g gelişiyor (%50-79), h henüz zor (<%50), - denenmedi */
export const DUZEYLER = Object.freeze({
  i: Object.freeze({ ad: 'Rahat görüyorsun', kisa: 'rahat', sinif: 'iyi' }),
  g: Object.freeze({ ad: 'Gelişiyor', kisa: 'gelişiyor', sinif: 'gelisiyor' }),
  h: Object.freeze({ ad: 'Henüz zor', kisa: 'henüz zor', sinif: 'henuz' }),
  '-': Object.freeze({ ad: 'Denenmedi', kisa: 'denenmedi', sinif: 'yok' }),
});
export const duzeyKodu = (dogru, toplam) => (!toplam ? '-' : dogru / toplam >= 0.8 ? 'i' : dogru / toplam >= 0.5 ? 'g' : 'h');

/** Denemelerden harita hücreleri: [{ yon, halka, dogru, toplam, kod }] (sıra: yon × 3 + halka); sinirlar: halka sınırları */
export function haritaHesapla(denemeler, sinirlar = FENER_HALKA_SINIRI) {
  const h = Array.from({ length: HUCRE_SAYISI }, (_, i) => ({ yon: Math.floor(i / 3), halka: i % 3, dogru: 0, toplam: 0 }));
  for (const d of denemeler ?? []) {
    const k = h[d.yon * 3 + halkaBul(d.uzaklik, sinirlar)];
    if (!k) continue;
    k.toplam += 1;
    k.dogru += d.dogru ? 1 : 0;
  }
  return h.map((x) => ({ ...x, kod: duzeyKodu(x.dogru, x.toplam) }));
}
/** Kayda yazılan kısa biçim: 24 karakter (i, g, h, -) */
export const haritaKodu = (hucreler) => hucreler.map((x) => x.kod).join('');
/** Kayıttaki haritayı çözer → hücreler (sayısız) | null */
export function haritaCoz(kod) {
  if (typeof kod !== 'string' || kod.length !== HUCRE_SAYISI || ![...kod].every((c) => c in DUZEYLER)) return null;
  return [...kod].map((c, i) => ({ yon: Math.floor(i / 3), halka: i % 3, kod: c }));
}

/** Haritanın metin özeti (ekran okuyucu ve herkes için): yön başına satırlar + bir sonraki hedef */
export function haritaOzeti(hucreler) {
  const satirlar = YON_ADLARI.map((ad, y) => {
    const h = hucreler.filter((x) => x.yon === y && x.kod !== '-');
    if (!h.length) return null;
    const parca = h.map((x) => `${FENER_HALKALARI[x.halka].ad} ${x.toplam ? `${x.dogru}/${x.toplam} ` : ''}(${DUZEYLER[x.kod].kisa})`);
    return `${ad.charAt(0).toLocaleUpperCase('tr-TR')}${ad.slice(1)}: ${parca.join(', ')}`;
  }).filter(Boolean);
  const sira = { h: 0, g: 1, i: 2 };
  const zayif = hucreler.filter((x) => x.kod !== '-' && x.kod !== 'i').sort((a, b) => sira[a.kod] - sira[b.kod] || b.halka - a.halka)[0];
  const hedef = zayif ? `Bir sonraki hedef: ${YON_ADLARI[zayif.yon]} yönünde, ${FENER_HALKALARI[zayif.halka].ad} halkada da rahat görmek.` : null;
  return { satirlar, hedef };
}

// ---------- Harita çizimi ----------
const MERKEZ = 100;
const HALKA_R = Object.freeze([[24, 47], [49, 72], [74, 97]]);
let haritaSayaci = 0;
const nokta = (r, a) => `${yuvarla(MERKEZ + r * Math.cos((a * Math.PI) / 180))} ${yuvarla(MERKEZ + r * Math.sin((a * Math.PI) / 180))}`;
function dilim(r0, r1, a0, a1) {
  return `M${nokta(r1, a0)}A${r1} ${r1} 0 0 1 ${nokta(r1, a1)}L${nokta(r0, a1)}A${r0} ${r0} 0 0 0 ${nokta(r0, a0)}Z`;
}
// Desenler: rahat düz dolgu, gelişiyor çizgili, henüz zor noktalı, denenmedi boş (renk tek başına bilgi taşımaz)
function desenler(on) {
  const p = (ad, ...ic) => svg('pattern', { id: `${on}-${ad}`, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: ad === 'gelisiyor' ? 'rotate(45)' : null }, ...ic);
  return svg('defs', {},
    p('iyi', svg('rect', { width: 6, height: 6, class: 'fg-desen--iyi' })),
    p('gelisiyor', svg('rect', { width: 6, height: 6, class: 'fg-desen__zemin' }), svg('rect', { width: 3, height: 6, class: 'fg-desen--gelisiyor' })),
    p('henuz', svg('rect', { width: 6, height: 6, class: 'fg-desen__zemin' }), svg('circle', { cx: 3, cy: 3, r: 1.6, class: 'fg-desen--henuz' })));
}
const dolgu = (on, kod) => (kod === '-' ? null : `url(#${on}-${DUZEYLER[kod].sinif})`);

/** Haritanın SVG’si (ekran okuyucuya gizli; özet ayrıca metinle) */
export function haritaSvg(hucreler) {
  const on = `fg-desen-${++haritaSayaci}`;
  return svg('svg', { viewBox: '0 0 200 200', class: 'fg-harita__svg', 'aria-hidden': 'true', focusable: 'false' },
    desenler(on),
    hucreler.map((x) => {
      const a = x.yon * 45;
      return svg('path', { d: dilim(HALKA_R[x.halka][0], HALKA_R[x.halka][1], a - 21, a + 21), class: `fg-hucre fg-hucre--${DUZEYLER[x.kod].sinif}`, fill: dolgu(on, x.kod), 'data-kod': x.kod });
    }),
    svg('circle', { cx: MERKEZ, cy: MERKEZ, r: 18, class: 'fg-harita__fener' }),
    svg('circle', { cx: MERKEZ, cy: MERKEZ, r: 8, class: 'fg-harita__isik' }));
}

function haritaKutusu(hucreler, { baslik, not }) {
  const oz = haritaOzeti(hucreler);
  return el('figure', { sinif: 'fg-harita__kutu' },
    el('figcaption', { sinif: 'fg-harita__baslik', metin: baslik }),
    haritaSvg(hucreler),
    not && el('p', { sinif: 'fg-harita__not', metin: not }),
    el('details', { sinif: 'fg-harita__ozet' },
      el('summary', { metin: 'Yazılı özet' }),
      oz.satirlar.length ? el('ul', {}, oz.satirlar.map((m) => el('li', { metin: m }))) : el('p', { metin: 'Bu haritada kenar denemesi yok.' })));
}

function lejant() {
  const on = `fg-desen-${++haritaSayaci}`;
  return el('ul', { sinif: 'fg-lejant', 'aria-label': 'Haritadaki desenler' }, Object.entries(DUZEYLER).map(([kod, d]) => el('li', {},
    svg('svg', { viewBox: '0 0 20 14', class: 'fg-lejant__ornek', 'aria-hidden': 'true', focusable: 'false' },
      desenler(on), svg('rect', { x: 1, y: 1, width: 18, height: 12, rx: 2, class: `fg-hucre fg-hucre--${d.sinif}`, fill: dolgu(on, kod) })),
    el('span', { metin: kod === 'i' ? `${d.ad} (%80 ve üstü)` : kod === 'g' ? `${d.ad} (%50-79)` : kod === 'h' ? `${d.ad} (%50’nin altı)` : d.ad }))));
}

/** Sonuç bölümü: bu turun haritası, önceki tur (aynı seviye ve kademe) yan yana, desen açıklaması, özet ve bir sonraki hedef */
export function haritaBolumu(hucreler, onceki) {
  const oz = haritaOzeti(hucreler);
  const kimlik = `fg-harita-baslik-${haritaSayaci + 1}`;
  return el('section', { sinif: 'fg-harita', 'aria-labelledby': kimlik },
    el('h4', { id: kimlik, metin: 'Görme alanı haritam' }),
    el('p', { sinif: 'fg-harita__aciklama', metin: 'Fener ortada. Her dilim bir yön; içten dışa yakın, orta ve uzak halka. Yalnız kendi önceki turunla karşılaştırılır.' }),
    el('div', { sinif: 'fg-harita__ikili' },
      haritaKutusu(hucreler, { baslik: 'Bu tur' }),
      onceki
        ? haritaKutusu(onceki.hucreler, { baslik: `Önceki tur (${onceki.tarih})` })
        : el('p', { sinif: 'fg-harita__bos', metin: 'Önceki harita henüz yok. Bir sonraki turda ikisini yan yana göreceksin.' })),
    lejant(),
    oz.hedef && el('p', { sinif: 'fg-harita__hedef', metin: oz.hedef }));
}

// ---------- Çizim yardımcıları ----------
function merkezSimgesi(tur, sinif = 'fg-merkez__svg') {
  return svg('svg', { viewBox: '-4 -4 108 108', class: sinif, 'aria-hidden': 'true', focusable: 'false' },
    denizNesnesiCiz(tur, { sinif: 'algi-sekil', renk: `var(--sb-renk-${tur})` }));
}
// Kenardaki öğenin yeri: yön açısı ve uzaklık CSS değişkenleriyle (exercise.css .fg-kenar; pencereyle çakışmaz)
function yerlestir(oge, yon, u) {
  const a = (yon * Math.PI) / 4;
  oge.style.setProperty('--fg-cos', String(iki(Math.cos(a))));
  oge.style.setProperty('--fg-sin', String(iki(Math.sin(a))));
  oge.style.setProperty('--fg-u', String(u));
}

// ---------- Egzersiz tanımı ----------
const YON_KISA = Object.freeze({ yatay: 'Yatay', dikey: 'Dikey', capraz: 'Çapraz', sekiz: '8 yön' });
let sonUzunluk = 0; // sonrakiHedef için son turun merdiven uzunluğu
const halkaSiniri = () => (Array.isArray(AYAR.halka) && AYAR.halka[0] < AYAR.halka[1] ? AYAR.halka : FENER_HALKA_SINIRI);

export default {
  modul: 'goz',
  egzersiz: EGZ,
  ad: 'Fener Gözü',
  ikon: 'cevre',
  kisaAciklama: 'Ortadaki Fener penceresine bakarken kenarda bir an beliren harfleri tanı. Bu bir görsel dikkat ve harf tanıma pratiğidir.',
  nasil: [
    'Gözün ortadaki Fener penceresinde kalsın. Pencerede bir an yelkenli, martı ya da balık belirir; aynı anda kenarda harfler görünür.',
    'Önce pencerede ne olduğunu seç (1-3), sonra kenarda gördüğün harfleri seç (1-4). Emin değilsen tahmin et; sorun değil.',
    'Doğru gördükçe harfler önce uzaklaşır, sonra daha kısa görünür; zorlanınca kolaylaşır. Rahatsız hissedersen duraklat.',
  ],
  seviyeler: gozSeviyeleri(EGZ, AYAR, (b) => YON_KISA[b.yon] ?? b.yon),
  etiketler: { dogru: 'Kenarda doğru', yanlis: 'Kenarda farklı' },
  puanEtiketi: 'Ulaşılan basamak',
  puanAciklama: 'Son denemelerde ulaştığın merdiven basamağı: önce uzaklık artar, sonra flaş kısalır. Yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  sonrakiHedef: (p) => (sonUzunluk && p >= sonUzunluk ? null : p + 1),
  alanEtiketi: 'Fener Gözü alanı. Flaştan sonra önce ortadaki simgeyi 1-3 rakam tuşlarıyla, sonra kenardaki harfi 1-4 rakam tuşlarıyla ya da düğmelerle seç.',
  ornek: ({ seviye }) => ornekListesi([
    { cizim: el('span', { sinif: 'fg-ornek-pencere' }, merkezSimgesi('yelkenli', 'fg-ornek-svg')), metin: 'Ortadaki pencereye bak' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: seviye?.oge === 'uclu' ? 'rek' : 'k' }), metin: 'Kenardaki harfi seç' },
  ]),
  sureNotuYaz: ({ seviye }) => {
    const n = seviye?.deneme ?? AYAR.deneme;
    return `${n} deneme, yaklaşık ${Math.max(1, Math.round((n * 7) / 60))} dakika. Süre baskısı yok; istediğin an duraklatabilirsin.`;
  },

  baslat(ctx) {
    const sinif = etkinProfil()?.sinif;
    const kademeAdi = ilkokulMu(sinif) ? ILKOKUL_ETIKETI : 'ortaokul';
    const s = fenerKademeUyarla(ctx.seviye, sinif); // değişmez ilke: ilkokulda tek harf, karışan çift yok
    const { alan } = ctx;
    const toplam = denemeSayisi(ctx, AYAR.deneme);
    const enCokDeneme = toplam * 2; // merkez yanlışları sayılmaz; tur sonsuza uzamasın
    const sure = { ...AYAR.basamaklar[0].sure, ...(s.sure && typeof s.sure === 'object' ? s.sure : {}) };
    const ayar = { uzaklik: Array.isArray(s.uzaklik) ? s.uzaklik : AYAR.basamaklar[0].uzaklik, sure };
    const { basamaklar, ilkSira } = merdivenBasamaklari(ayar);
    const merdiven = fenerMerdiveni(ayar, {
      baslangicSira: baslangicSirasi(modulKayitlari('goz', { egzersiz: EGZ }), { zorluk: ctx.zorluk, uzunluk: basamaklar.length, ilkSira, kademeAdi }),
    });
    sonUzunluk = merdiven.uzunluk;
    Object.assign(ctx.ekstra, { oge: s.oge, yon: s.yon, havuz: s.havuz, uzaklikEn: ayar.uzaklik[0], uzaklikEnCok: ayar.uzaklik[1], baslangicSira: merdiven.sira, merdivenUzunluk: merdiven.uzunluk, ilkSira });
    alan.classList.add('flas-alan');

    const durumEl = el('p', { sinif: 'flas-durum' });
    const merkez = el('div', { sinif: 'fg-merkez' });
    const kenar = el('span', { sinif: 'fg-kenar fg-oge', 'data-oge': s.oge });
    const kenarMaske = el('span', { sinif: 'flas-maske fg-kenar fg-maske-kenar', 'data-oge': s.oge });
    const uyaran = el('div', { sinif: 'fg-katman' }, merkez, kenar);
    const maske = el('div', { sinif: 'fg-katman' }, el('span', { sinif: 'flas-maske fg-maske-merkez' }), kenarMaske);
    const sahne = el('div', { sinif: 'flas-sahne fg-sahne', 'aria-hidden': 'true' }, el('div', { sinif: 'fg-pencere' }), uyaran, maske);
    const soru = el('div', { sinif: 'flas-soru', hidden: true });
    const geri = el('p', { sinif: 'flas-geri', 'aria-live': 'polite' });
    alan.append(durumEl, sahne, soru, geri);

    let tamam = 0;
    let gosterilen = 0;
    let merkezDogru = 0;
    let kacan = 0;
    let sonYon = -1;
    let panel = null;

    function bitir() {
      Object.assign(ctx.ekstra, {
        deneme: tamam, merkezDogru, merkezToplam: gosterilen, kacan,
        esikSira: merdiven.esik(), enIyiSira: merdiven.enIyiSira(), esikMs: merdiven.esikMs(), sapmaMs: merdiven.sapma(), kareMs: Math.round(kareSuresi() * 10) / 10,
        harita: haritaKodu(haritaHesapla(merdiven.gecmis, halkaSiniri())), denemeler: merdiven.gecmis, // denemeler kayda yazılmaz (dizi); sonuç ekranı kullanır
      });
      ctx.bitir();
    }

    function deneme() {
      if (tamam >= toplam || gosterilen >= enCokDeneme) { bitir(); return; }
      panel = null;
      soru.hidden = true;
      const adim = merdiven.adim;
      durumEl.textContent = `Deneme ${tamam + 1} / ${toplam} · Basamak ${merdiven.sira + 1} / ${merdiven.uzunluk} · Flaş: ${adim.ms} ms`;
      if (!alan.contains(document.activeElement) || soru.contains(document.activeElement)) odakla(alan, { kaydir: false });
      const simge = MERKEZ_SIMGELERI[Math.floor(Math.random() * MERKEZ_SIMGELERI.length)];
      const yon = yonSec(s.yon, sonYon);
      sonYon = yon;
      const dogru = ogeUret(s);
      merkez.replaceChildren(merkezSimgesi(simge.tur));
      kenar.textContent = dogru;
      yerlestir(kenar, yon, adim.uzaklik);
      yerlestir(kenarMaske, yon, adim.uzaklik);
      // Bekleme her denemede biraz değişir: flaşın anı tahmin edilemesin (flaş + maske + bekleme saniyede 3 parlamayı aşmaz)
      ctx.sonra(async () => {
        const r = await flasGoster(uyaran, adim.ms, { aktifMi: ctx.aktifMi, maske, maskeMs: FLAS_MASKE_MS });
        if (r.iptal) { ctx.sonra(deneme, 500); return; } // duraklatıldı: deneme sayılmaz, yenisi gelir
        gosterilen += 1;
        merkezSor({ simge, yon, dogru, gercekMs: r.gercekMs });
      }, FLAS_BEKLEME_MS + Math.random() * 500);
    }

    function merkezSor(d) {
      const dogruSira = MERKEZ_SIMGELERI.indexOf(d.simge);
      panel = secenekPaneli({
        baslik: 'Fener penceresinde ne vardı?', secenekler: MERKEZ_SIMGELERI.map((x) => x.ad),
        secince: (i) => {
          if (!ctx.aktifMi()) return false;
          panel.isaretle(i, dogruSira);
          if (i !== dogruSira) {
            kacan += 1;
            geri.textContent = `Pencerede ${d.simge.ad.toLocaleLowerCase('tr-TR')} vardı. Bu deneme sayılmadı; gözün ortadaki pencerede kalsın.`;
            ctx.ses('henuz');
            ctx.sonra(deneme, 1500);
            return true;
          }
          merkezDogru += 1;
          geri.textContent = `✓ Pencerede ${d.simge.ad.toLocaleLowerCase('tr-TR')} vardı. Şimdi kenara geç.`;
          ctx.sonra(() => kenarSor(d), 350);
          return true;
        },
      });
      soru.replaceChildren(panel.kok);
      soru.hidden = false;
      panel.odakla();
    }

    function kenarSor(d) {
      if (!ctx.aktifMi()) return;
      const secenekler = [d.dogru, ...celdiriciUret(d.dogru, s)].sort(() => Math.random() - 0.5);
      const dogruSira = secenekler.indexOf(d.dogru);
      panel = secenekPaneli({
        baslik: s.oge === 'uclu' ? 'Kenarda hangi harfler vardı?' : 'Kenarda hangi harf vardı?', secenekler,
        secince: (i) => {
          if (!ctx.aktifMi()) return false;
          const dogruMu = i === dogruSira;
          panel.isaretle(i, dogruSira);
          merdiven.sonuc(dogruMu, { yon: d.yon, gercekMs: d.gercekMs });
          if (dogruMu) ctx.dogru(); else ctx.yanlis();
          tamam += 1;
          geri.textContent = dogruMu
            ? `✓ Doğru: ${d.dogru} (${YON_ADLARI[d.yon]}).`
            : `Bu sefer ${d.dogru} vardı (${YON_ADLARI[d.yon]}). Gözün pencerede kalsın, kenarı birlikte gör.`;
          ctx.sonra(deneme, dogruMu ? 900 : 1500);
          return true;
        },
      });
      soru.replaceChildren(panel.kok);
      soru.hidden = false;
      panel.odakla();
    }

    alan.addEventListener('keydown', (e) => { panel?.tus(e); });
    duyur('Ortadaki Fener penceresine bak.');
    deneme();
  },

  degerlendir({ dogru, yanlis, zorluk, ekstra }) {
    const toplam = dogru + yanlis;
    const isabet = toplam ? Math.round((dogru * 100) / toplam) : 0;
    const uzunluk = ekstra.merdivenUzunluk ?? 1;
    const esikSira = ekstra.esikSira ?? 0;
    sonUzunluk = uzunluk;
    const hucreler = Array.isArray(ekstra.denemeler) ? haritaHesapla(ekstra.denemeler, halkaSiniri()) : haritaCoz(ekstra.harita) ?? haritaHesapla([]);
    // Önceki harita: aynı seviye ve kademedeki son kayıt (farklı seviye ya da kademe karşılaştırılmaz)
    const kademeAdi = ekstra.kademe === ILKOKUL_ETIKETI ? ILKOKUL_ETIKETI : 'ortaokul';
    const onc = modulKayitlari('goz', { egzersiz: EGZ }).filter((k) => k.zorluk === zorluk && ayniKademe(k, kademeAdi) && haritaCoz(k.ekstra?.harita)).at(-1);
    const onceki = onc ? { hucreler: haritaCoz(onc.ekstra.harita), tarih: tarihMetni(onc.tarih) } : null;
    const enIyi = Number.isFinite(ekstra.enIyiSira) ? ekstra.enIyiSira + 1 : null;
    return {
      isabet,
      puan: toplam ? esikSira + 1 : 0,
      sonrakiSeviye: toplam ? sonrakiSeviye(zorluk, { esikSira, uzunluk, ilkSira: ekstra.ilkSira ?? 0, isabet }) : zorluk,
      satirlar: [
        ['Ortadaki simge', `${ekstra.merkezDogru ?? 0}/${ekstra.merkezToplam ?? 0} doğru`],
        ...(ekstra.kacan ? [['Sayılmayan deneme (ortası farklı)', String(ekstra.kacan)]] : []),
        ['En zor doğru basamak', enIyi ? `${enIyi} / ${uzunluk}` : '-'],
        ['Ortalama flaş süresi', ekstra.esikMs ? `${sayiBicimle(ekstra.esikMs)} ms` : '-'],
        ['Ölçüm sapması', `± ${sayiBicimle(ekstra.sapmaMs ?? 0, 1)} ms (ekran karesi ${sayiBicimle(ekstra.kareMs ?? 16.7, 1)} ms)`],
      ],
      ek: toplam ? haritaBolumu(hucreler, onceki) : null,
    };
  },
};
