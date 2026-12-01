// Hece Yapbozu’nun saf kısmı (S55b; DOM ve depo yok, tests.html 40): sınıfın kelime havuzundan aday kelimeler (heceleri hece.js böler; ilkokulda hecelemesi belirsiz kelime yok), tur üretimi (tohumlu), artık hece (çeldirici) seçimi, kartların karıştırılması, kurulan kelimenin denetimi. Aynı tohum ve girdi aynı turu verir. Turdaki kartlarla havuzdaki hedef dışı hiçbir kelime kurulamaz; artık hece hiçbir kelimeyi tamamlamaz
import { trKucuk } from '../../core/utils.js';
import { heceleri, belirsizHeceMi } from '../../core/hece.js';
import { YASAK_DIZILER } from '../../engine/goz-ayarlari.js';
import { belirsizKelimeIzinli } from '../../engine/bulmaca-ayarlari.js';
import { rastgeleUret } from './kelime-avi-veri.js'; // tohumlu üreteç Bulmaca Köşesi’nde ortak (mulberry32)

/** Bir tur için en çok deneme (her denemede başka kelimeler ya da tema) */
export const URETIM_DENEMESI = 200;
/** Kelime sayısı bu sayının altına inerse tur kurulmaz */
export const EN_AZ_KELIME = 2;
/** Kartlar karıştırılırken bir kelimenin heceleri yan yana ve sırasıyla kalmasın diye en çok deneme */
const KARISTIRMA_DENEMESI = 30;

const karistirR = (dizi, r) => {
  const d = [...dizi];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
};
const sec = (dizi, n, r) => karistirR(dizi, r).slice(0, n);
const ayniDizi = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Kategori adının başlıktaki biçimi: “ev eşyaları” → “Ev eşyaları”; tema yoksa “Karışık” */
export const temaAdi = (ad) => {
  const s = String(ad ?? '').trim();
  return s ? s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1) : 'Karışık';
};
/** Kartta gösterilen hece (tr-TR küçük harf; okuma metinleriyle aynı biçim) */
export const heceGoster = (h) => trKucuk(h);
/** Ekran okuyucu ve yazı için heceli biçim: ['ka', 'lem'] → “ka-lem” */
export const heceliYazi = (heceler) => heceler.join('-');

/**
 * Sınıfın havuzu: kategorilerdeki bütün kelimeler, heceleriyle → [{ kelime, heceler, kategori }].
 * belirsiz false ise hecelemesi belirsiz kelimeler (tren, flüt, kontrol) atılır. Tek heceli ve bölünemeyen kelime yok.
 */
export function havuzHazirla(kategoriler, { belirsiz = true } = {}) {
  const sonuc = [];
  for (const k of Array.isArray(kategoriler) ? kategoriler : []) {
    for (const w of k?.kelimeler ?? []) {
      const kelime = trKucuk(w);
      if (!belirsiz && belirsizHeceMi(kelime)) continue;
      const h = heceleri(kelime);
      if (h.length >= 2 && h.join('') === kelime) sonuc.push(Object.freeze({ kelime, heceler: Object.freeze(h), kategori: k.ad }));
    }
  }
  return sonuc;
}

/** Hece çokluğu: [hece] → Map(hece → adet) */
function sayim(liste) {
  const m = new Map();
  for (const h of liste) m.set(h, (m.get(h) ?? 0) + 1);
  return m;
}
/** Kelimenin heceleri kartlarla kurulabilir mi (her hece kartlarda yeterince var) */
const kurulurMu = (heceler, kartSayimi) => [...sayim(heceler)].every(([h, n]) => (kartSayimi.get(h) ?? 0) >= n);

/** Kartlarla (hece listesi) kurulabilen havuz kelimeleri → [kelime] (hece sayısı verilirse yalnız o sayıda olanlar) */
export function kurulabilenler(kartlar, havuz, { hece = null } = {}) {
  const ks = sayim(kartlar);
  return havuz.filter((x) => (hece == null || x.heceler.length === hece) && kurulurMu(x.heceler, ks)).map((x) => x.kelime);
}

/** Hecede ya da iki kartın yan yana birleşiminde çocuklara uygun olmayan dizi var mı (goz-ayarlari.js YASAK_DIZILER) */
const yasakVar = (s) => YASAK_DIZILER.some((y) => s.includes(y));

/**
 * Artık hece (çeldirici) uygun mu: hedef kelimelerin hecelerinden biri değil; kendisi ve hedef hecelerle yan yana birleşimi yasak dizi içermez;
 * turdaki kartlara eklenince havuzdaki hiçbir kelime (her hece sayısında) bu heceyi kullanarak kurulamaz.
 */
export function celdiriciUygunMu(hece, { kartlar, havuz }) {
  if (kartlar.includes(hece) || yasakVar(hece)) return false;
  if (kartlar.some((k) => yasakVar(k + hece) || yasakVar(hece + k))) return false;
  const ks = sayim([...kartlar, hece]);
  return !havuz.some((x) => x.heceler.includes(hece) && kurulurMu(x.heceler, ks));
}

/** Kartların sırası: tohumla karışık; hiçbir kelimenin heceleri yan yana ve kelimedeki sırasıyla durmaz (olabildiğince) */
export function kartlariKaristir(kartlar, kelimeler, r) {
  let d = karistirR(kartlar, r);
  const sirali = (liste) => kelimeler.some((k) => liste.some((_, i) => ayniDizi(liste.slice(i, i + k.heceler.length).map((x) => x.hece), k.heceler)));
  for (let n = 0; n < KARISTIRMA_DENEMESI && sirali(d); n++) d = karistirR(kartlar, r);
  return d;
}

/**
 * Turu üretir. g: { kategoriler (sınıfa uygun [{ ad, kelimeler }]), hece 2-4, kelime 3-6, celdirici 0-2, sinif, tohum }
 * Tema: kelime sayısı kadar aday kelimesi olan bir kategori (rastgele; tek kategori uygunsa turların yarısında); yoksa karışık (tema null). Aday yetmezse tur daha az kelimeyle kurulur (en az EN_AZ_KELIME).
 * Döner: { tema | null, hece, kelimeler [{ kelime, heceler }], kartlar [{ id, hece, kelime (sıra | -1: artık hece) }], celdiriciler [hece], tohum, deneme } | null (aday yok)
 */
export function heceYapbozuUret({ kategoriler, hece, kelime, celdirici = 0, sinif = null, tohum }) {
  const r = rastgeleUret(tohum);
  const havuz = havuzHazirla(kategoriler, { belirsiz: belirsizKelimeIzinli(sinif) });
  const adaylar = havuz.filter((x) => x.heceler.length === hece);
  const n = Math.min(kelime, adaylar.length);
  if (n < EN_AZ_KELIME) return null;
  const kategoriAdaylari = new Map();
  for (const x of adaylar) kategoriAdaylari.set(x.kategori, [...(kategoriAdaylari.get(x.kategori) ?? []), x]);
  const temali = [...kategoriAdaylari].filter(([, l]) => l.length >= n);
  const hecelemeSirasi = (l) => l.map((x) => x.heceler).flat();
  // Tema: iki ve daha çok kategori uygunsa her zaman, tek kategori uygunsa turların yarısında (hep aynı tema gelmesin); denemelerin yarısından sonra karışık
  const temaDene = temali.length > 1 || (temali.length === 1 && r() < 0.5);
  let yedek = null;
  for (let deneme = 1; deneme <= URETIM_DENEMESI; deneme++) {
    const temaKullan = temaDene && deneme <= URETIM_DENEMESI / 2;
    const [tema, liste] = temaKullan ? temali[Math.floor(r() * temali.length)] : [null, adaylar];
    const hedefler = sec(liste, n, r);
    const hedefAdlar = new Set(hedefler.map((x) => x.kelime));
    if (hedefAdlar.size !== n) continue;
    const kartHece = hecelemeSirasi(hedefler);
    // Kartlarla aynı hece sayısında hedef dışı bir havuz kelimesi kurulamamalı
    if (kurulabilenler(kartHece, havuz, { hece }).some((w) => !hedefAdlar.has(w))) continue;
    // Artık heceler: havuzdaki öbür kelimelerin heceleri (gerçek Türkçe heceler)
    const celdiriciler = [];
    if (celdirici > 0) {
      const adayHece = [...new Set(havuz.filter((x) => !hedefAdlar.has(x.kelime)).flatMap((x) => x.heceler))];
      for (const h of karistirR(adayHece, r)) {
        if (celdiriciler.length >= celdirici) break;
        if (celdiriciUygunMu(h, { kartlar: [...kartHece, ...celdiriciler], havuz })) celdiriciler.push(h);
      }
    }
    const kartlar = [
      ...hedefler.flatMap((x, i) => x.heceler.map((h) => ({ hece: h, kelime: i }))),
      ...celdiriciler.map((h) => ({ hece: h, kelime: -1 })),
    ];
    const kelimeler = hedefler.map((x) => Object.freeze({ kelime: x.kelime, heceler: x.heceler }));
    const sonuc = {
      tema, hece, kelimeler,
      kartlar: kartlariKaristir(kartlar, kelimeler, r).map((k, id) => Object.freeze({ id, ...k })),
      celdiriciler, tohum, deneme,
    };
    if (celdiriciler.length >= celdirici) return sonuc;
    yedek ??= sonuc; // artık hece yetmediyse sonraki denemelerde aranır; hiç olmazsa eksik artık heceyle döner
  }
  return yedek;
}

/** Kurulan hece dizisi (kart heceleri sırasıyla) bir hedef kelimeye eşit mi → kelime sırası | -1 (heceler birebir aynı olmalı; bulunanlar sayılmaz) */
export function kurulanKelime(yapboz, heceler, bulunan = new Set()) {
  return yapboz.kelimeler.findIndex((k, i) => !bulunan.has(i) && ayniDizi(k.heceler, heceler));
}
