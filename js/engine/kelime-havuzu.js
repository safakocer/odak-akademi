// Kelime havuzu (S34c; S36j: kelime kuralı, dosya denetimi, sınıf listesi hesabı, flaş harf aralığı ve Kelime Listesi’nin liste üretimi burada; yönetim paneli de bunları kullanır): data/kelimeler.json'u bir kez yükler, etkin profilin sınıfına uygun kategorileri verir (kategori sinif [en, enCok]; yoksa 2-8). Hafıza ve flaş egzersizleri ortak kullanır
import { trKucuk, karistir } from '../core/utils.js';
import { etkinProfil } from '../core/store.js';
import { araliktaMi, TUM_ARALIK, SINIFLAR } from '../core/siniflar.js';

const VERI_ADRESI = new URL('../../data/kelimeler.json', import.meta.url);
/** Bir sınıfta en az bu kadar kelime görünmezse havuz “yetersiz” sayılır (Kelime Listesi 10 kelimelik listeye çeldiricilerle çıkar) */
export const EN_AZ_KELIME = 40;
/** S36j: bir kategorinin kullanılması için sınıfta (tekrar atıldıktan sonra) kalması gereken en az kelime */
export const EN_AZ_KATEGORI_KELIME = 4;
/** S36j: kelimenin harf sınırı [en, enCok] ve flaş egzersizlerinin havuzdan aldığı harf aralığı (flas.js) */
export const KELIME_HARF = Object.freeze([2, 14]);
export const FLAS_HARF = Object.freeze([2, 9]);
/** Tek kelime, küçük harf, KELIME_HARF uzunluğunda */
export const KELIME_DESENI = new RegExp(`^\\p{Ll}{${KELIME_HARF[0]},${KELIME_HARF[1]}}$`, 'u');

let hamKategoriler = null; // [{ ad, sinif: [en, enCok], kelimeler: [] }]
let soz = null;
const sinifOnbellegi = new Map(); // sınıf → donmuş kategori listesi

const harfSayisi = (w) => [...w].length;
const nesneMi = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Tekrar denetimi için sade biçim: Türkçe harfler ve şapka farkı sayılmaz (kar = kâr, kir = kır) */
export const kelimeSadelestir = (w) => trKucuk(w).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
// Uygulamanın okuduğu biçim: NFC, kenar boşluğu yok, tr-TR küçük harf
const kelimeOku = (w) => trKucuk(String(w ?? '').normalize('NFC').trim());
// Sınıf listesinin kısa yazısı: [2, 3, 4] → “2-4.”, [2, 5] → “2, 5.”
const sinifYazisi = (l) => (l.length > 1 && l.at(-1) - l[0] === l.length - 1 ? `${l[0]}-${l.at(-1)}.` : `${l.join(', ')}.`);

function aralikOku(a) {
  return Array.isArray(a) && a.length === 2 && a.every(Number.isInteger) && a[0] <= a[1] ? Object.freeze([a[0], a[1]]) : TUM_ARALIK;
}

/** S36j: Tek kelimenin kuralı → hata metni | null. Uygulama büyük harfi küçültür, kurala uymayan kelimeyi atar; panel hatalı dosyayı kaydetmez */
export function kelimeHatasi(w) {
  if (typeof w !== 'string') return 'metin olmalı.';
  const k = w.normalize('NFC').trim();
  if (!k) return 'boş olamaz.';
  if (/\s/u.test(k)) return 'tek kelime olmalı (arada boşluk var).';
  if (!/^\p{L}+$/u.test(k)) return 'yalnız harflerden oluşmalı (rakam, tire ya da noktalama olmaz).';
  if (k !== trKucuk(k)) return `küçük harfle yazılmalı: “${trKucuk(k)}” (İ → i, I → ı).`;
  const n = harfSayisi(k);
  if (n < KELIME_HARF[0] || n > KELIME_HARF[1]) return `${KELIME_HARF[0]}-${KELIME_HARF[1]} harf olmalı (${n} harf).`;
  return KELIME_DESENI.test(k) ? null : 'tek kelime ve küçük harf olmalı.';
}

/** S36j: Kategori sınıf aralığının kuralı (alan yoksa 2-8 sayılır) → hata metni | null */
export function aralikHatasi(a) {
  if (a === undefined) return null;
  const [en, enCok] = TUM_ARALIK;
  const gecerli = Array.isArray(a) && a.length === 2 && a.every((s) => Number.isInteger(s) && s >= en && s <= enCok) && a[0] <= a[1];
  return gecerli ? null : `[en küçük, en büyük] sınıf olmalı (${en}-${enCok} arasında tam sayı; ilki büyük olamaz).`;
}

/** S36j (saf): dosya verisinden uygulamanın kullandığı kategoriler: [{ ad, sinif, kelimeler }] (büyük harf küçültülür, kurala uymayan kelime atılır) */
export function kategorileriHazirla(veri) {
  return Object.freeze((Array.isArray(veri?.kategoriler) ? veri.kategoriler : []).map((k) => Object.freeze({
    ad: String(k?.ad ?? ''),
    sinif: aralikOku(k?.sinif),
    kelimeler: Object.freeze((Array.isArray(k?.kelimeler) ? k.kelimeler : []).map(kelimeOku).filter((w) => KELIME_DESENI.test(w))),
  })));
}

/** S36j (saf): bir sınıfta görünen kategoriler [{ ad, kelimeler }]: aynı listede bir kelime bir kez (önce gelen kategori alır), en az EN_AZ_KATEGORI_KELIME kelimeli olanlar */
export function sinifKategorileriHesapla(kategoriler, sinif) {
  const gorulen = new Set();
  return Object.freeze(kategoriler.filter((k) => araliktaMi(sinif, k.sinif)).map((k) => Object.freeze({
    ad: k.ad,
    kelimeler: Object.freeze(k.kelimeler.filter((w) => {
      const s = kelimeSadelestir(w);
      if (gorulen.has(s)) return false;
      gorulen.add(s);
      return true;
    })),
  })).filter((k) => k.kelimeler.length >= EN_AZ_KATEGORI_KELIME));
}

/** Havuzu bir kez yükler. Döner: Promise<true|false> (yüklenemezse sonraki çağrıda yeniden denenir) */
export function kelimeHavuzuYukle() {
  soz ??= fetch(VERI_ADRESI)
    .then((y) => { if (!y.ok) throw new Error(`kelimeler.json: HTTP ${y.status}`); return y.json(); })
    .then((veri) => {
      hamKategoriler = kategorileriHazirla(veri);
      sinifOnbellegi.clear();
      return true;
    })
    .catch((h) => {
      console.warn('[kelime-havuzu] Kelime havuzu yüklenemedi:', h);
      soz = null;
      return false;
    });
  return soz;
}

export const kelimeHavuzuYuklendiMi = () => hamKategoriler !== null;

/**
 * Sınıfa uygun kategoriler: [{ ad, kelimeler }] (en az 4 kelimeli). Sınıf verilmezse etkin profilin sınıfı; profil yoksa hepsi.
 * Aynı listede bir kelime yalnız bir kez bulunur (önce gelen kategori alır). Havuz yüklenmemişse boş dizi.
 */
export function sinifKategorileri(sinif = etkinProfil()?.sinif) {
  if (!hamKategoriler) return Object.freeze([]);
  const anahtar = String(sinif ?? '');
  if (!sinifOnbellegi.has(anahtar)) sinifOnbellegi.set(anahtar, sinifKategorileriHesapla(hamKategoriler, sinif));
  return sinifOnbellegi.get(anahtar);
}

/** Sınıfa uygun bütün kelimeler (düz liste). harf: [en, enCok] verilirse harf sayısına göre süzülür */
export function sinifKelimeleri(sinif = etkinProfil()?.sinif, harf = null) {
  const hepsi = sinifKategorileri(sinif).flatMap((k) => k.kelimeler);
  if (!Array.isArray(harf)) return hepsi;
  return hepsi.filter((w) => harfSayisi(w) >= harf[0] && harfSayisi(w) <= harf[1]);
}

/** Sınıfta yeterli kelime var mı (egzersizin hazırlık denetimi için) */
export function havuzYeterliMi(sinif = etkinProfil()?.sinif, enAz = EN_AZ_KELIME) {
  return sinifKelimeleri(sinif).length >= enAz;
}

/**
 * S36j (saf; S14b’den kelime-listesi.js’ten taşındı): Kelime Listesi’nin n kelimelik listesi: ceil(n/2) kategoriden ikişer kelime, karışık sırada
 * (gruplama stratejisine fırsat). kullanilan: bu turda gösterilenler (Set; yeni liste eklenir); kategoriler: sınıfa uygun kategoriler. Döner: [{ kelime, kategori }]
 */
export function kelimeListesiUret(n, kullanilan, kategoriler) {
  if (!kategoriler.length) return [];
  const kat = karistir([...kategoriler]).slice(0, Math.min(kategoriler.length, Math.ceil(n / 2)));
  const secilen = [];
  for (let i = 0; secilen.length < n && i < n * 4; i++) {
    const k = kat[i % kat.length];
    let aday = k.kelimeler.filter((w) => !kullanilan.has(w) && !secilen.some((s) => s.kelime === w));
    if (!aday.length) aday = k.kelimeler.filter((w) => !secilen.some((s) => s.kelime === w));
    if (aday.length) secilen.push({ kelime: aday[Math.floor(Math.random() * aday.length)], kategori: k });
  }
  secilen.forEach((s) => kullanilan.add(s.kelime));
  return karistir(secilen);
}

/**
 * S36j (saf): data/kelimeler.json denetimi (yönetim paneli kaydetmeden önce; uygulama dosyayı yine kendi okuma kuralıyla okur).
 * Hata: şema, kelime kuralı (kelimeHatasi), sınıf aralığı, kategoride tekrar, aynı sınıfta görünen kategorilerde tekrar
 * (Türkçe harf ve şapka farkı sayılmaz), EN_AZ_KATEGORI_KELIME’den az kelime. Uyarı: aynı kategori adı, EN_AZ_KELIME’nin altında kalan sınıf.
 * Döner: { hatalar: [{ alan, mesaj }], uyarilar }
 */
export function kelimeDosyasiDenetle(veri) {
  const hatalar = [];
  const uyarilar = [];
  const h = (alan, mesaj) => hatalar.push({ alan, mesaj });
  if (!nesneMi(veri)) return { hatalar: [{ alan: 'dosya', mesaj: 'Bir JSON nesnesi olmalı: { surum, kategoriler }.' }], uyarilar };
  if (!Number.isInteger(veri.surum) || veri.surum < 1) h('surum', 'pozitif tam sayı olmalı.');
  if (!Array.isArray(veri.kategoriler) || !veri.kategoriler.length) {
    h('kategoriler', 'en az bir kategori olmalı.');
    return { hatalar, uyarilar };
  }
  const adlar = new Map();
  veri.kategoriler.forEach((k, i) => {
    const alan = `kategoriler.${i + 1}${typeof k?.ad === 'string' && k.ad.trim() ? ` (${k.ad.trim()})` : ''}`;
    if (!nesneMi(k)) { h(alan, 'nesne olmalı: { ad, sinif, kelimeler }.'); return; }
    const ad = typeof k.ad === 'string' ? k.ad.trim() : '';
    if (!ad || harfSayisi(ad) > 40) h(`${alan} · ad`, 'boş olamaz, en çok 40 karakter.');
    else if (adlar.has(trKucuk(ad))) uyarilar.push({ alan: `${alan} · ad`, mesaj: `${adlar.get(trKucuk(ad))}. kategoriyle aynı ad; karışmasın diye farklı ad verin.` });
    else adlar.set(trKucuk(ad), i + 1);
    const ah = aralikHatasi(k.sinif);
    if (ah) h(`${alan} · sinif`, ah);
    if (!Array.isArray(k.kelimeler)) { h(`${alan} · kelimeler`, 'liste olmalı.'); return; }
    const icinde = new Map(); // sade → sıra
    k.kelimeler.forEach((w, j) => {
      const yer = `${alan} · ${j + 1}. kelime${typeof w === 'string' && w.trim() ? ` (${w.trim()})` : ''}`;
      const m = kelimeHatasi(w);
      if (m) { h(yer, m); return; }
      const s = kelimeSadelestir(w.normalize('NFC').trim());
      if (icinde.has(s)) h(yer, `bu kategoride ${icinde.get(s)}. kelimeyle aynı (Türkçe harf ve şapka farkı sayılmaz).`);
      else icinde.set(s, j + 1);
    });
    if (icinde.size < EN_AZ_KATEGORI_KELIME) h(`${alan} · kelimeler`, `${icinde.size} geçerli kelime; en az ${EN_AZ_KATEGORI_KELIME} kelimesi olmayan kategoriyi uygulama kullanmaz.`);
  });
  // Aynı sınıfta görünen kategorilerde tekrar (uygulama yalnız önce geleni kullanır); kategori çifti ve kelime başına bir kez, sınıflarıyla
  const kat = kategorileriHazirla(veri);
  const cakisma = new Map();
  for (const s of SINIFLAR) {
    const ilk = new Map(); // sade → { i, w }
    kat.forEach((k, i) => {
      if (!araliktaMi(s, k.sinif)) return;
      for (const w of k.kelimeler) {
        const sd = kelimeSadelestir(w);
        const o = ilk.get(sd);
        if (!o) { ilk.set(sd, { i, w }); continue; }
        if (o.i === i) continue; // kategori içi tekrar yukarıda
        const an = `${o.i}|${i}|${sd}`;
        if (!cakisma.has(an)) cakisma.set(an, { i: o.i, j: i, a: o.w, b: w, siniflar: [] });
        cakisma.get(an).siniflar.push(s);
      }
    });
  }
  for (const c of cakisma.values()) {
    h(`kategoriler.${c.j + 1} (${kat[c.j].ad})`, `“${c.b}” ${sinifYazisi(c.siniflar)} sınıfta “${kat[c.i].ad}” kategorisinde de var${c.a !== c.b ? ` (“${c.a}”)` : ''}; aynı sınıfta görünen kategorilerde bir kelime bir kez olur (uygulama yalnız öncekini kullanır).`);
  }
  if (!hatalar.length) {
    for (const s of SINIFLAR) {
      const n = sinifKategorileriHesapla(kat, s).reduce((t, k) => t + k.kelimeler.length, 0);
      if (n < EN_AZ_KELIME) uyarilar.push({ alan: `${s}. sınıf`, mesaj: `${n} kelime görünüyor; en az ${EN_AZ_KELIME} kelime olmazsa Kelime Listesi bu sınıfta açılmaz.` });
    }
  }
  return { hatalar, uyarilar };
}
