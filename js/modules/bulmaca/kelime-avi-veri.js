// Kelime Avı’nın saf kısmı (S55a; DOM ve depo yok, tests.html 39): tohumlu rastgele üreteç, Türkçe harf sadeleştirme, atasözü/deyim dosyasının denetimi, kelime ve mesaj seçimi, yerleştirme ve gizli mesaj. Aynı tohum ve girdi aynı bulmacayı verir. Bir hedef kelime ızgarada (8 yönde) ikinci kez oluşmaz; yönün harf dizilerinde YASAK_DIZILER yoktur; kalan hücreler gizli mesajın harflerine tam eşittir
import { trKucuk, trBuyuk } from '../../core/utils.js';
import { araliktaMi, ilkokulMu, SINIFLAR } from '../../core/siniflar.js';
import { YASAK_DIZILER, TR_HARFLER, HARF_HAVUZLARI, KARISAN_CIFTLER } from '../../engine/goz-ayarlari.js';
import { YONLER, YON_KUMELERI, izgaraOlcusu } from '../../engine/izgara.js';
import { KELIME_AVI_SINIR } from '../../engine/bulmaca-ayarlari.js';

export const ATASOZU_ADRESI = 'data/bulmaca/atasozleri.json';
/** Atasözü/deyim dosyasının sınırları: metin ve anlam karakteri, mesajın harf sayısı */
export const ATASOZU_SINIR = Object.freeze({ metin: [5, 80], anlam: [10, 160], harf: [8, 40] });
/** Bir bulmaca için en çok deneme (her denemede başka kelimeler, mesaj ya da yerleşim) */
export const URETIM_DENEMESI = 400;

// ---------- Tohumlu rastgele üreteç (mulberry32) ----------
/** Tohumdan 0-1 arası sayı üreten fonksiyon; aynı tohum aynı diziyi verir */
export function rastgeleUret(tohum) {
  let t = (Number(tohum) >>> 0) || 1;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
/** Yeni bir tohum (tur başında; kayda yazılır) */
export const yeniTohum = () => Math.floor(Math.random() * 2 ** 31) + 1;
const karistirR = (dizi, r) => {
  const d = [...dizi];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
};
const birini = (dizi, r) => dizi[Math.floor(r() * dizi.length)];

// ---------- Türkçe harfler ----------
/** Izgaradaki biçim: tr-TR küçük harf, şapka (â, î, û) kalkar; Türkçe harfler (ç ğ ı ö ş ü) korunur */
export const harfSade = (s) => trKucuk(s).normalize('NFD').replace(/̂/g, '').normalize('NFC');
/** Ekranda gösterilen harf: tr-TR büyük harf (i → İ, ı → I) */
export const harfGoster = (h) => trBuyuk(h);
/** Mesajın ızgaraya giren harfleri (boşluk ve noktalama yok) */
export const mesajHarfleri = (metin) => [...harfSade(metin)].filter((h) => /\p{L}/u.test(h));
const tersCevir = (w) => [...w].reverse().join('');

// ---------- Atasözü / deyim dosyası (data/bulmaca/atasozleri.json) ----------
const nesneMi = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Dosya denetimi → [hata metni] (boşsa geçerli). Şema: { surum, aciklama?, ifadeler: [{ id, metin, anlam, sinif: [en, enCok] }] } */
export function atasozuDosyasiDenetle(v) {
  const h = [];
  if (!nesneMi(v)) return ['Bir JSON nesnesi olmalı: { surum, ifadeler }.'];
  if (!Number.isInteger(v.surum) || v.surum < 1) h.push('surum: pozitif tam sayı olmalı.');
  if (v.aciklama !== undefined && typeof v.aciklama !== 'string') h.push('aciklama: metin olmalı.');
  if (!Array.isArray(v.ifadeler) || !v.ifadeler.length) { h.push('ifadeler: en az bir ifade olmalı.'); return h; }
  const kimlikler = new Set();
  v.ifadeler.forEach((x, i) => {
    const yer = `ifadeler.${i + 1}${typeof x?.id === 'string' ? ` (${x.id})` : ''}`;
    if (!nesneMi(x)) { h.push(`${yer}: nesne olmalı.`); return; }
    for (const k of Object.keys(x)) if (!['id', 'metin', 'anlam', 'sinif'].includes(k)) h.push(`${yer}: tanınmayan alan “${k}”.`);
    if (typeof x.id !== 'string' || !/^[a-z0-9-]{2,40}$/.test(x.id)) h.push(`${yer}: id küçük harf, rakam ve tireden oluşmalı (2-40).`);
    else if (kimlikler.has(x.id)) h.push(`${yer}: aynı id iki kez yazılmış.`);
    else kimlikler.add(x.id);
    const uz = (s) => (typeof s === 'string' ? [...s.trim()].length : -1);
    if (uz(x.metin) < ATASOZU_SINIR.metin[0] || uz(x.metin) > ATASOZU_SINIR.metin[1]) h.push(`${yer}: metin ${ATASOZU_SINIR.metin.join('-')} karakter olmalı.`);
    else {
      const n = mesajHarfleri(x.metin).length;
      if (n < ATASOZU_SINIR.harf[0] || n > ATASOZU_SINIR.harf[1]) h.push(`${yer}: metnin harf sayısı ${ATASOZU_SINIR.harf.join('-')} olmalı (${n}).`);
    }
    if (uz(x.anlam) < ATASOZU_SINIR.anlam[0] || uz(x.anlam) > ATASOZU_SINIR.anlam[1]) h.push(`${yer}: anlam ${ATASOZU_SINIR.anlam.join('-')} karakter olmalı.`);
    const s = x.sinif;
    if (!Array.isArray(s) || s.length !== 2 || !s.every((n) => SINIFLAR.includes(n)) || s[0] > s[1]) h.push(`${yer}: sinif [en, enCok] olmalı (2-8; ilki büyük olamaz).`);
  });
  return h;
}
/** Sınıfa uygun ifadeler (sınıf yoksa hepsi), harfleriyle: [{ id, metin, anlam, harfler, kelimeNo }] */
export function uygunIfadeler(ifadeler, sinif) {
  return (Array.isArray(ifadeler) ? ifadeler : []).filter((x) => x && araliktaMi(sinif, x.sinif)).map((x) => {
    const kelimeNo = [];
    let no = 0;
    let harfler = [];
    for (const parca of harfSade(x.metin).split(/[^\p{L}]+/u).filter(Boolean)) {
      for (const h of parca) { harfler.push(h); kelimeNo.push(no); }
      no += 1;
    }
    harfler = Object.freeze(harfler);
    return Object.freeze({ id: x.id, metin: x.metin.trim(), anlam: x.anlam.trim(), harfler, kelimeNo: Object.freeze(kelimeNo) });
  });
}

// ---------- Kelime seçimi ----------
/** Kategoriden ızgaraya uygun kelimeler: sade biçim, en az 3 harf, en çok enCokHarf; biri ötekinin içinde (düz ya da ters) geçen kısa kelime atılır */
export function adayKelimeler(kelimeler, { enCokHarf }) {
  const l = [...new Set((kelimeler ?? []).map(harfSade).filter((w) => /^\p{L}+$/u.test(w)))]
    .filter((w) => [...w].length >= KELIME_AVI_SINIR.kelimeEnAzHarf && [...w].length <= enCokHarf);
  return l.filter((w) => !l.some((x) => x !== w && (x.includes(w) || tersCevir(x).includes(w))));
}

// ---------- Izgara denetimleri ----------
const hucreNo = (r, c, sutun) => r * sutun + c;
/** Kelimenin ızgarada (8 yönde) kaç ayrı yerde geçtiği (aynı hücreler bir kez sayılır: “kabak” düz ve ters aynı yer) */
export function kelimeSayisi(harfler, satir, sutun, kelime) {
  const w = [...kelime];
  const yerler = new Set();
  for (let r = 0; r < satir; r++) for (let c = 0; c < sutun; c++) {
    if (harfler[hucreNo(r, c, sutun)] !== w[0]) continue;
    for (const y of YONLER) {
      const er = r + y.dr * (w.length - 1);
      const ec = c + y.dc * (w.length - 1);
      if (er < 0 || er >= satir || ec < 0 || ec >= sutun) continue;
      const hucreler = w.map((_, k) => hucreNo(r + y.dr * k, c + y.dc * k, sutun));
      if (hucreler.every((n, k) => harfler[n] === w[k])) yerler.add([...hucreler].sort((a, b) => a - b).join(','));
    }
  }
  return yerler.size;
}

/**
 * Izgaranın izinli yönlerdeki harf dizilerinde yasak dizi var mı → [{ dizi, hucreler }]. Kelimenin kendi içinde geçen
 * (ör. “zaman” → “am”) ve mesajın aynı kelimesinde art arda gelen harflerdeki diziler sayılmaz (ikisi de denetlenmiş içerik).
 * b: { harfler, satir, sutun, yonler [yön adı], kelimeler [{ hucreler }], mesajSirasi (hücre → mesaj harf sırası), kelimeNo (mesaj harf sırası → mesaj kelimesi) }
 */
export function yasakDiziler({ harfler, satir, sutun, yonler, kelimeler = [], mesajSirasi = new Map(), kelimeNo = [] }) {
  const bulunan = [];
  const kelimeKumeleri = kelimeler.map((k) => new Set(k.hucreler));
  const muaf = (hucreler) => kelimeKumeleri.some((s) => hucreler.every((n) => s.has(n)))
    || (hucreler.every((n) => mesajSirasi.has(n)) && hucreler.every((n, k) => !k || mesajSirasi.get(n) === mesajSirasi.get(hucreler[k - 1]) + 1)
      && new Set(hucreler.map((n) => kelimeNo[mesajSirasi.get(n)])).size === 1);
  const diziler = YASAK_DIZILER.map((d) => [...d]);
  for (const ad of yonler) {
    const y = YONLER.find((x) => x.ad === ad);
    if (!y) continue;
    for (let r = 0; r < satir; r++) for (let c = 0; c < sutun; c++) {
      for (const d of diziler) {
        const er = r + y.dr * (d.length - 1);
        const ec = c + y.dc * (d.length - 1);
        if (er < 0 || er >= satir || ec < 0 || ec >= sutun) continue;
        const hucreler = d.map((_, k) => hucreNo(r + y.dr * k, c + y.dc * k, sutun));
        if (hucreler.every((n, k) => harfler[n] === d[k]) && !muaf(hucreler)) bulunan.push({ dizi: d.join(''), hucreler });
      }
    }
  }
  return bulunan;
}

// ---------- Yerleştirme ----------
/** Kelimeleri çakışmadan yerleştirir (uzundan kısaya, tohumlu sırayla, geri izlemeli) → [{ kelime, hucreler, yon }] | null */
export function yerlestir(kelimeler, satir, sutun, yonler, r, { adimSiniri = 4000 } = {}) {
  const yonListesi = YONLER.filter((y) => yonler.includes(y.ad));
  const dolu = new Array(satir * sutun).fill(false);
  const sira = [...kelimeler].sort((a, b) => [...b].length - [...a].length);
  const sonuc = [];
  let adim = 0;
  const secenekler = (w) => {
    const n = [...w].length;
    const l = [];
    for (const y of yonListesi) for (let rr = 0; rr < satir; rr++) for (let cc = 0; cc < sutun; cc++) {
      const er = rr + y.dr * (n - 1);
      const ec = cc + y.dc * (n - 1);
      if (er < 0 || er >= satir || ec < 0 || ec >= sutun) continue;
      const hucreler = Array.from({ length: n }, (_, k) => hucreNo(rr + y.dr * k, cc + y.dc * k, sutun));
      if (hucreler.every((h) => !dolu[h])) l.push({ hucreler, yon: y.ad });
    }
    return karistirR(l, r).slice(0, 30);
  };
  const dene = (i) => {
    if (i === sira.length) return true;
    for (const s of secenekler(sira[i])) {
      if (++adim > adimSiniri) return false;
      s.hucreler.forEach((h) => { dolu[h] = true; });
      sonuc.push({ kelime: sira[i], ...s });
      if (dene(i + 1)) return true;
      sonuc.pop();
      s.hucreler.forEach((h) => { dolu[h] = false; });
    }
    return false;
  };
  return dene(0) ? sonuc : null;
}

/** Dolgu harfleri (yalnız mesaj bulunamazsa): ilkokulda karışan çiftlerin eşleri birlikte bulunmaz (orta havuz), ortaokulda bütün harfler */
export function dolguHavuzu(sinif) {
  return ilkokulMu(sinif) ? HARF_HAVUZLARI.orta : TR_HARFLER;
}
/** Havuzda karışan bir çiftin iki harfi birden var mı (ilkokul kuralının denetimi) */
export const karisanCiftVarMi = (harfler) => KARISAN_CIFTLER.some(([a, b]) => harfler.includes(a) && harfler.includes(b));

// ---------- Üretici ----------
/**
 * Kelime Avı bulmacası (saf, tohumlu). g: { kategoriler [{ ad, kelimeler }] (sınıfın kategorileri), ifadeler (uygunIfadeler sonucu),
 * satir, sutun, kelime, yon (duz|capraz|ters), sinif, tohum, enCokSutun? (dar ekranda sütun sınırı; satır artar), deneme? }
 * Kalan hücre sayısı mesajın harf sayısına tam eşit olacak biçimde kelimeler, mesaj ve satır sayısı (hedefin ±1’i) seçilir; olmazsa başka seçim denenir.
 * Hiçbir mesaj sığmazsa dolgu harfleriyle mesajsız bulmaca üretilir (mesaj: null, dolgu: true). Döner: bulmaca | null (kategori yoksa)
 * bulmaca: { satir, sutun, harfler [harf] (satır satır, sade küçük), kelimeler [{ kelime, hucreler (ilk harften), yon }], tema, mesaj { id, metin, anlam } | null,
 *            mesajHucreleri [hücre] (okuma sırasıyla), dolgu, tohum, deneme (kaçıncı denemede bulundu) }
 */
export function kelimeAviUret(g) {
  const { kategoriler = [], ifadeler = [], kelime, yon = 'duz', sinif = null, tohum = 1, enCokSutun = Infinity, deneme = URETIM_DENEMESI } = g;
  const r = rastgeleUret(tohum);
  const yonler = YON_KUMELERI[yon] ?? YON_KUMELERI.duz;
  const hedef = izgaraOlcusu({ satir: g.satir, sutun: g.sutun }, enCokSutun);
  const S = hedef.sutun;
  const katlar = kategoriler.map((k) => ({ ad: k.ad, aday: adayKelimeler(k.kelimeler, { enCokHarf: Math.max(S, hedef.satir + 1) }) })).filter((k) => k.aday.length >= kelime);
  if (!katlar.length) return null;
  const sonucYap = (R, yer, harfler, mesaj, mesajHucreleri, dolgu, tema, n) => Object.freeze({
    satir: R, sutun: S, harfler: Object.freeze(harfler), tema,
    kelimeler: Object.freeze(yer.map((k) => Object.freeze({ kelime: k.kelime, hucreler: Object.freeze(k.hucreler), yon: k.yon }))),
    mesaj: mesaj ? Object.freeze({ id: mesaj.id, metin: mesaj.metin, anlam: mesaj.anlam }) : null,
    mesajHucreleri: Object.freeze(mesajHucreleri), dolgu, tohum, deneme: n + 1,
  });
  const gecerli = (R, yer, harfler, mesajSirasi, kelimeNo) => yer.every((k) => kelimeSayisi(harfler, R, S, k.kelime) === 1)
    && !yasakDiziler({ harfler, satir: R, sutun: S, yonler, kelimeler: yer, mesajSirasi, kelimeNo }).length;
  const sigar = (w, R) => [...w].length <= Math.max(R, S); // her yön kümesinde → ve ↓ var

  // 1) Gizli mesajlı bulmaca
  for (let n = 0; n < deneme && ifadeler.length; n++) {
    const kat = birini(katlar, r);
    const secilen = karistirR(kat.aday, r).slice(0, kelime);
    const C = secilen.reduce((t, w) => t + [...w].length, 0);
    const adaylar = ifadeler.map((m) => ({ m, R: (C + m.harfler.length) / S }))
      .filter(({ R }) => Number.isInteger(R) && Math.abs(R - hedef.satir) <= 1 && R >= 4 && secilen.every((w) => sigar(w, R)));
    if (!adaylar.length) continue;
    const enYakin = Math.min(...adaylar.map((a) => Math.abs(a.R - hedef.satir)));
    const { m, R } = birini(adaylar.filter((a) => Math.abs(a.R - hedef.satir) === enYakin), r);
    const yer = yerlestir(secilen, R, S, yonler, r);
    if (!yer) continue;
    const harfler = new Array(R * S).fill(null);
    for (const k of yer) [...k.kelime].forEach((h, i) => { harfler[k.hucreler[i]] = h; });
    const mesajHucreleri = [];
    const mesajSirasi = new Map();
    let i = 0;
    for (let h = 0; h < harfler.length; h++) {
      if (harfler[h] !== null) continue;
      harfler[h] = m.harfler[i];
      mesajSirasi.set(h, i);
      mesajHucreleri.push(h);
      i += 1;
    }
    if (i !== m.harfler.length || harfler.includes(null)) continue;
    if (!gecerli(R, yer, harfler, mesajSirasi, m.kelimeNo)) continue;
    return sonucYap(R, yer, harfler, m, mesajHucreleri, false, kat.ad, n);
  }
  // 2) Yedek: dolgu harfleriyle mesajsız bulmaca (ilkokulda karışan çift yok)
  const havuz = dolguHavuzu(sinif);
  const R = hedef.satir;
  for (let n = 0; n < deneme; n++) {
    const kat = birini(katlar, r);
    const secilen = karistirR(kat.aday, r).slice(0, kelime).filter((w) => sigar(w, R));
    if (secilen.length < kelime) continue;
    const yer = yerlestir(secilen, R, S, yonler, r);
    if (!yer) continue;
    const harfler = new Array(R * S).fill(null);
    for (const k of yer) [...k.kelime].forEach((h, i) => { harfler[k.hucreler[i]] = h; });
    for (let h = 0; h < harfler.length; h++) if (harfler[h] === null) harfler[h] = birini(havuz, r);
    if (!gecerli(R, yer, harfler)) continue;
    return sonucYap(R, yer, harfler, null, [], true, kat.ad, n);
  }
  return null;
}

/** Seçilen hücrelerin hangi kelimeye denk geldiği (aynı hücreler, düz ya da ters seçim) → kelime sırası | -1 */
export function secimKelimesi(bulmaca, hucreler, bulunan = new Set()) {
  const anahtar = [...hucreler].sort((a, b) => a - b).join(',');
  return bulmaca.kelimeler.findIndex((k, i) => !bulunan.has(i) && [...k.hucreler].sort((a, b) => a - b).join(',') === anahtar);
}

/** Kategori adının başlıktaki biçimi: “ev eşyaları” → “Ev eşyaları” */
export const temaAdi = (ad) => { const s = String(ad ?? '').trim(); return s ? trBuyuk(s.charAt(0)) + s.slice(1) : ''; };
