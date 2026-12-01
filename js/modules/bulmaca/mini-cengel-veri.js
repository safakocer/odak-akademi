// Mini Çengel’in saf kısmı (S55c; DOM ve depo yok, tests.html 41): data/bulmaca/cengel.json’un şeması ve kesin kuralı (ızgara, numaralama, kesişim, cevap uzunluğu, tr-TR büyük harf), bozuk bulmacanın ayıklanması, sınıfa ve ölçüye göre bulmaca seçimi, harf girişinin tr-TR dönüşümü, kelime ve hücre gezinmesi. Bulmacalar önceden hazırlanır; burada üretim yok
import { trBuyuk, trKucuk } from '../../core/utils.js';
import { SINIFLAR, araliktaMi } from '../../core/siniflar.js';
import { TR_HARFLER } from '../../engine/goz-ayarlari.js';
import { MINI_CENGEL_OLCULERI, miniCengelOlcuIzinli } from '../../engine/bulmaca-ayarlari.js';

export const CENGEL_ADRESI = 'data/bulmaca/cengel.json';
/** Dosya sınırları: tanım karakteri, başlık karakteri, bulmacada en az kelime */
export const CENGEL_SINIR = Object.freeze({ tanim: [3, 80], baslik: [2, 30], enAzKelime: 4 });
/** Kapalı (siyah) kare işareti */
export const KAPALI = '#';
/** Türkçe alfabenin 29 büyük harfi (tr-TR: i → İ, ı → I) */
export const TR_BUYUK_HARFLER = Object.freeze(TR_HARFLER.map((h) => trBuyuk(h)));
const HARF_KUMESI = new Set(TR_BUYUK_HARFLER);
export const YONLER = Object.freeze(['yatay', 'dikey']);
export const YON_ADI = Object.freeze({ yatay: 'Yatay', dikey: 'Dikey' });

const nesneMi = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const uzunluk = (s) => [...s].length;
const sadeBuyuk = (s) => trBuyuk(trKucuk(String(s)).normalize('NFD').replace(/\u0302/g, '').normalize('NFC')); // şapka kalkar (â → A, î → İ)

// ---------- Harf girişi ----------
/** Klavyeden gelen tek karakterin ızgaradaki biçimi: tr-TR büyük harf (i → İ, ı → I), şapka kalkar; Türkçe alfabede değilse (q, w, x, rakam) null */
export function girisHarfi(tus) {
  const s = String(tus ?? '').normalize('NFC');
  if (uzunluk(s) !== 1) return null;
  const h = sadeBuyuk(s);
  return HARF_KUMESI.has(h) ? h : null;
}

// ---------- Izgara çözümü ----------
/** Satırları hücrelere böler: [harf | null (kapalı)]; biçim bozuksa null */
function hucrelereBol(izgara, olcu) {
  if (!Array.isArray(izgara) || izgara.length !== olcu || !izgara.every((s) => typeof s === 'string')) return null;
  const satirlar = izgara.map((s) => [...s.normalize('NFC')]);
  if (!satirlar.every((s) => s.length === olcu)) return null;
  return satirlar.flat().map((h) => (h === KAPALI ? null : h));
}

/**
 * Izgaranın kelimeleri ve numaraları (bulmaca kurallarıyla): bir karede yatay ya da dikey 2+ harfli dizi başlıyorsa kare numara alır (soldan sağa, yukarıdan aşağı).
 * Döner: { olcu, cozum [harf | null], numara [no | 0], kelimeler [{ yon, no, hucreler, cevap }] } | null (biçim bozuksa)
 */
export function izgaraCoz(b) {
  const olcu = b?.olcu;
  if (!Number.isInteger(olcu)) return null;
  const cozum = hucrelereBol(b.izgara, olcu);
  if (!cozum) return null;
  const acik = (r, c) => r >= 0 && c >= 0 && r < olcu && c < olcu && cozum[r * olcu + c] !== null;
  const numara = cozum.map(() => 0);
  const kelimeler = [];
  let no = 0;
  for (let r = 0; r < olcu; r++) for (let c = 0; c < olcu; c++) {
    if (!acik(r, c)) continue;
    const yatay = !acik(r, c - 1) && acik(r, c + 1);
    const dikey = !acik(r - 1, c) && acik(r + 1, c);
    if (!yatay && !dikey) continue;
    no += 1;
    numara[r * olcu + c] = no;
    for (const [yon, dr, dc, bas] of [['yatay', 0, 1, yatay], ['dikey', 1, 0, dikey]]) {
      if (!bas) continue;
      const hucreler = [];
      for (let k = 0; acik(r + dr * k, c + dc * k); k++) hucreler.push((r + dr * k) * olcu + (c + dc * k));
      kelimeler.push({ yon, no, hucreler, cevap: hucreler.map((i) => cozum[i]).join('') });
    }
  }
  kelimeler.sort((a, z) => (a.yon === z.yon ? a.no - z.no : a.yon === 'yatay' ? -1 : 1));
  return { olcu, cozum, numara, kelimeler };
}

// ---------- Dosya denetimi (kesin kural) ----------
const ALANLAR = ['id', 'sinif', 'olcu', 'baslik', 'izgara', 'ipuclari'];
const IPUCU_ALANLARI = ['yon', 'no', 'tanim', 'cevap'];
const kelimeMetni = (k) => `${k.no} ${k.yon}`;

/**
 * Bir bulmacanın hataları → [metin] (boşsa geçerli). Kurallar: şema; ölçü 5 ya da 7 (2-3. sınıfta yalnız 5); satırlar ölçü uzunluğunda, yalnız Türkçe büyük harf (tr-TR) ve “#”;
 * her açık kare en az bir kelimede; en az 4 kelime; her kelimenin tam bir ipucu, ipucu olmayan kelime ya da kelimesi olmayan ipucu yok; cevap uzunluğu = kare sayısı;
 * kesişen karelerde iki cevabın harfi aynı ve ızgarayla aynı; tanım 3-80 karakter ve cevabı kelime olarak içermez.
 */
export function bulmacaHatalari(b) {
  const h = [];
  if (!nesneMi(b)) return ['bulmaca bir nesne olmalı.'];
  for (const k of Object.keys(b)) if (!ALANLAR.includes(k)) h.push(`tanınmayan alan “${k}”.`);
  if (typeof b.id !== 'string' || !/^[a-z0-9-]{2,40}$/.test(b.id)) h.push('id küçük harf, rakam ve tireden oluşmalı (2-40).');
  const s = b.sinif;
  const sinifGecerli = Array.isArray(s) && s.length === 2 && s.every((n) => SINIFLAR.includes(n)) && s[0] <= s[1];
  if (!sinifGecerli) h.push('sinif [en, enCok] olmalı (2-8; ilki büyük olamaz).');
  if (!MINI_CENGEL_OLCULERI.includes(b.olcu)) { h.push(`olcu ${MINI_CENGEL_OLCULERI.join(' ya da ')} olmalı.`); return h; }
  if (sinifGecerli) {
    const yasak = SINIFLAR.filter((n) => n >= s[0] && n <= s[1] && !miniCengelOlcuIzinli(b.olcu, n));
    if (yasak.length) h.push(`${yasak.join(', ')}. sınıfta ${b.olcu} × ${b.olcu} bulmaca olmaz (2-3. sınıfta yalnız 5 × 5).`);
  }
  if (b.baslik !== undefined && (typeof b.baslik !== 'string' || uzunluk(b.baslik.trim()) < CENGEL_SINIR.baslik[0] || uzunluk(b.baslik.trim()) > CENGEL_SINIR.baslik[1])) {
    h.push(`baslik ${CENGEL_SINIR.baslik.join('-')} karakter olmalı.`);
  }
  // Izgara biçimi
  const satirlar = Array.isArray(b.izgara) ? b.izgara : [];
  if (satirlar.length !== b.olcu) h.push(`izgara ${b.olcu} satır olmalı (${satirlar.length}).`);
  satirlar.forEach((x, i) => {
    if (typeof x !== 'string') { h.push(`izgara ${i + 1}. satır metin olmalı.`); return; }
    const k = [...x.normalize('NFC')];
    if (k.length !== b.olcu) h.push(`izgara ${i + 1}. satır ${b.olcu} kare olmalı (${k.length}).`);
    const kotu = [...new Set(k.filter((c) => c !== KAPALI && !HARF_KUMESI.has(c)))];
    if (kotu.length) h.push(`izgara ${i + 1}. satırda yalnız Türkçe büyük harf (tr-TR: İ, I) ve “#” olur: ${kotu.join(' ')}.`);
  });
  if (h.length) return h;
  const z = izgaraCoz(b);
  if (!z) return ['izgara çözülemedi.'];
  // Her açık kare bir kelimede
  const kelimede = new Set(z.kelimeler.flatMap((k) => k.hucreler));
  const yalniz = z.cozum.map((c, i) => (c !== null && !kelimede.has(i) ? i : -1)).filter((i) => i >= 0);
  if (yalniz.length) h.push(`kelimeye girmeyen kare: ${yalniz.map((i) => `${Math.floor(i / b.olcu) + 1}. satır ${(i % b.olcu) + 1}. sütun`).join(', ')}.`);
  if (z.kelimeler.length < CENGEL_SINIR.enAzKelime) h.push(`en az ${CENGEL_SINIR.enAzKelime} kelime olmalı (${z.kelimeler.length}).`);
  // İpuçları
  if (!Array.isArray(b.ipuclari)) { h.push('ipuclari liste olmalı.'); return h; }
  const eslesen = new Map(); // "no yon" → ipucu
  b.ipuclari.forEach((p, i) => {
    const yer = `ipuclari.${i + 1}`;
    if (!nesneMi(p)) { h.push(`${yer}: nesne olmalı.`); return; }
    for (const k of Object.keys(p)) if (!IPUCU_ALANLARI.includes(k)) h.push(`${yer}: tanınmayan alan “${k}”.`);
    if (!YONLER.includes(p.yon)) { h.push(`${yer}: yon “yatay” ya da “dikey” olmalı.`); return; }
    if (!Number.isInteger(p.no) || p.no < 1) { h.push(`${yer}: no pozitif tam sayı olmalı.`); return; }
    const ad = `${p.no} ${p.yon}`;
    if (eslesen.has(ad)) { h.push(`${yer}: ${ad} iki kez yazılmış.`); return; }
    eslesen.set(ad, p);
    const t = typeof p.tanim === 'string' ? p.tanim.trim() : '';
    if (uzunluk(t) < CENGEL_SINIR.tanim[0] || uzunluk(t) > CENGEL_SINIR.tanim[1]) h.push(`${ad}: tanım ${CENGEL_SINIR.tanim.join('-')} karakter olmalı.`);
    if (typeof p.cevap !== 'string' || !p.cevap) { h.push(`${ad}: cevap metin olmalı.`); return; }
    if (p.cevap !== trBuyuk(p.cevap) || [...p.cevap].some((c) => !HARF_KUMESI.has(c))) h.push(`${ad}: cevap Türkçe büyük harfle yazılmalı (tr-TR: “${trBuyuk(p.cevap)}”).`);
    if (t && t.toLocaleLowerCase('tr-TR').split(/[^\p{L}]+/u).includes(p.cevap.toLocaleLowerCase('tr-TR'))) h.push(`${ad}: tanım cevabı (“${p.cevap}”) içeriyor.`);
  });
  // Kelime ↔ ipucu eşleşmesi, cevap uzunluğu, kesişim
  const kareHarfi = new Map(); // hücre → { harf, ad }
  for (const k of z.kelimeler) {
    const p = eslesen.get(kelimeMetni(k));
    if (!p) { h.push(`${kelimeMetni(k)} kelimesinin (${k.cevap}) ipucu yok.`); continue; }
    if (typeof p.cevap !== 'string') continue;
    const harf = [...p.cevap.normalize('NFC')];
    if (harf.length !== k.hucreler.length) { h.push(`${kelimeMetni(k)}: cevap ${harf.length} harf, ızgarada ${k.hucreler.length} kare.`); continue; }
    k.hucreler.forEach((i, j) => {
      const once = kareHarfi.get(i);
      if (once && once.harf !== harf[j]) h.push(`kesişim: ${once.ad} ile ${kelimeMetni(k)} aynı karede farklı harf (${once.harf} / ${harf[j]}).`);
      else if (!once) kareHarfi.set(i, { harf: harf[j], ad: kelimeMetni(k) });
      if (z.cozum[i] !== harf[j]) h.push(`${kelimeMetni(k)}: cevabın ${j + 1}. harfi (${harf[j]}) ızgaradakiyle (${z.cozum[i]}) aynı değil.`);
    });
  }
  const kelimeAdlari = new Set(z.kelimeler.map(kelimeMetni));
  for (const ad of eslesen.keys()) if (!kelimeAdlari.has(ad)) h.push(`${ad}: ızgarada böyle bir kelime yok.`);
  return h;
}

/** Dosyanın genel biçimi → [hata] (yalnız { surum, aciklama?, bulmacalar [] }; tek tek bulmacalar ayrıca denetlenir, bozuk olan atılır) */
export function cengelDosyasiDenetle(v) {
  if (!nesneMi(v)) return ['Bir JSON nesnesi olmalı: { surum, bulmacalar }.'];
  const h = [];
  if (!Number.isInteger(v.surum) || v.surum < 1) h.push('surum: pozitif tam sayı olmalı.');
  if (v.aciklama !== undefined && typeof v.aciklama !== 'string') h.push('aciklama: metin olmalı.');
  if (!Array.isArray(v.bulmacalar) || !v.bulmacalar.length) h.push('bulmacalar: en az bir bulmaca olmalı.');
  for (const k of Object.keys(v)) if (!['surum', 'aciklama', 'bulmacalar'].includes(k)) h.push(`tanınmayan alan “${k}”.`);
  return h;
}

/**
 * Uygulamanın kullandığı bulmacalar: her bulmaca ayrı denetlenir; hatalı ve tekrar eden kimlikli olan atılır.
 * Döner: { bulmacalar [{ id, sinif, olcu, baslik, izgara, kelimeler [{ yon, no, hucreler, cevap, tanim }], cozum, numara }], atilan [{ id, sira, hatalar }] }
 */
export function gecerliBulmacalar(v) {
  const bulmacalar = [];
  const atilan = [];
  const kimlik = new Set();
  (Array.isArray(v?.bulmacalar) ? v.bulmacalar : []).forEach((b, i) => {
    const hatalar = bulmacaHatalari(b);
    if (!hatalar.length && kimlik.has(b.id)) hatalar.push('aynı id iki kez yazılmış.');
    if (hatalar.length) { atilan.push({ id: typeof b?.id === 'string' ? b.id : null, sira: i + 1, hatalar }); return; }
    kimlik.add(b.id);
    const z = izgaraCoz(b);
    const tanim = new Map(b.ipuclari.map((p) => [`${p.no} ${p.yon}`, p.tanim.trim()]));
    bulmacalar.push(Object.freeze({
      id: b.id, sinif: Object.freeze([...b.sinif]), olcu: b.olcu, baslik: b.baslik?.trim() ?? '',
      cozum: Object.freeze(z.cozum), numara: Object.freeze(z.numara),
      kelimeler: Object.freeze(z.kelimeler.map((k) => Object.freeze({ ...k, hucreler: Object.freeze(k.hucreler), tanim: tanim.get(kelimeMetni(k)) }))),
    }));
  });
  return { bulmacalar, atilan };
}

// ---------- Seçim ----------
/** Sınıfa ve ölçüye uygun bulmacalar (sınıf yoksa hepsi) */
export const uygunBulmacalar = (liste, { sinif = null, olcu } = {}) => liste.filter((b) => araliktaMi(sinif, b.sinif) && (olcu == null || b.olcu === olcu));

/**
 * Turun bulmacası: son oynananlar (en yeni sonda) olabildiğince tekrar etmez; hepsi yakın zamanda oynandıysa en uzun süredir oynanmayan.
 * alistirma: en az kelimeli bulmacalardan (kısa tur). Döner: bulmaca | null
 */
export function bulmacaSec(liste, { sinif = null, olcu, son = [], alistirma = false, rastgele = Math.random } = {}) {
  let aday = uygunBulmacalar(liste, { sinif, olcu });
  if (!aday.length) return null;
  if (alistirma) {
    const enAz = Math.min(...aday.map((b) => b.kelimeler.length));
    aday = aday.filter((b) => b.kelimeler.length === enAz);
  }
  const sira = (id) => son.lastIndexOf(id); // -1: hiç oynanmadı
  const yeni = aday.filter((b) => sira(b.id) < 0);
  if (yeni.length) return yeni[Math.floor(rastgele() * yeni.length)];
  return [...aday].sort((a, z) => sira(a.id) - sira(z.id))[0];
}

// ---------- Gezinme (saf) ----------
/** Hücre → { yatay: kelime sırası | -1, dikey: … } */
export function hucreKelimeleri(b) {
  const harita = b.cozum.map(() => ({ yatay: -1, dikey: -1 }));
  b.kelimeler.forEach((k, i) => k.hucreler.forEach((h) => { harita[h][k.yon] = i; }));
  return harita;
}
/** Hücreye dokununca seçilecek kelime: istenen yöndeki kelime, yoksa öbür yöndeki → sıra | -1 (kapalı kare) */
export function kelimeSec(harita, hucre, yon = 'yatay') {
  const h = harita[hucre];
  if (!h) return -1;
  const obur = yon === 'yatay' ? 'dikey' : 'yatay';
  return h[yon] >= 0 ? h[yon] : h[obur];
}
/** Kelimede bir sonraki yazılacak kare: kilitli (ipucuyla açılmış) kareler atlanır; sonda kalınırsa aynı kare → hücre */
export function sonrakiKare(kelime, hucre, kilitli = new Set()) {
  const i = kelime.hucreler.indexOf(hucre);
  for (let k = i + 1; k < kelime.hucreler.length; k++) if (!kilitli.has(kelime.hucreler[k])) return kelime.hucreler[k];
  return hucre;
}
/** Kelimede bir önceki kare (kilitli kareler atlanır; başta kalınırsa aynı kare) */
export function oncekiKare(kelime, hucre, kilitli = new Set()) {
  const i = kelime.hucreler.indexOf(hucre);
  for (let k = i - 1; k >= 0; k--) if (!kilitli.has(kelime.hucreler[k])) return kelime.hucreler[k];
  return hucre;
}
/** Ok tuşuyla komşu açık kare (kapalı kareler atlanır; kenarda aynı kare) */
export function komsuKare(b, hucre, dr, dc) {
  const n = b.olcu;
  let r = Math.floor(hucre / n) + dr; let c = (hucre % n) + dc;
  while (r >= 0 && c >= 0 && r < n && c < n) {
    if (b.cozum[r * n + c] !== null) return r * n + c;
    r += dr; c += dc;
  }
  return hucre;
}
/** Yazılan harflerle durum: { dolu (bütün açık kareler), dogru (hepsi çözümle aynı), yanlis [hücre], dogruKelime (sayı) } */
export function cozumDurumu(b, harfler) {
  const acik = b.cozum.map((c, i) => (c === null ? -1 : i)).filter((i) => i >= 0);
  const yanlis = acik.filter((i) => harfler[i] && harfler[i] !== b.cozum[i]);
  const dolu = acik.every((i) => harfler[i]);
  const dogruKelime = b.kelimeler.filter((k) => k.hucreler.every((i) => harfler[i] === b.cozum[i])).length;
  return { dolu, dogru: dolu && !yanlis.length, yanlis, dogruKelime };
}
/** İpucunun açacağı kare: seçili kelimede boş ya da henüz doğru olmayan ilk kilitsiz kare → hücre | -1 */
export function ipucuKaresi(b, kelime, harfler, kilitli = new Set()) {
  return kelime.hucreler.find((i) => !kilitli.has(i) && harfler[i] !== b.cozum[i]) ?? -1;
}
/** Başlıktaki biçim: “Hayvanlar” (yoksa “Mini Çengel”) */
export const baslikMetni = (b) => b?.baslik || 'Mini Çengel';
