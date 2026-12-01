// Resimli Sudoku’nun saf kısmı (S55d; DOM ve depo yok, tests.html 42): blok yapısı, tohumlu tam çözüm üretimi, çözüm sayacı, TEK ÇÖZÜMLÜ bulmaca üretimi (her boşaltılan hücreden sonra çözücüyle denetlenir), çakışma, aday ve ipucu hücresi. Değerler 1..n (0 = boş); simgeler algi.js deniz nesneleri, her birinin metin karşılığı var. Aynı tohum ve girdi aynı bulmacayı verir
import { DENIZ_NESNELERI } from '../../engine/algi.js';
import { SUDOKU_BLOK, SUDOKU_OLCULERI } from '../../engine/bulmaca-ayarlari.js';
import { rastgeleUret, yeniTohum } from './kelime-avi-veri.js'; // Bulmaca Köşesi’nde ortak tohumlu üreteç

export { yeniTohum };
/** Simgeler (değer 1..n → sıra 0..n-1): biçimleri birbirinden çok farklı, renkleri de ayrı (renk tek başına ayırt ettirmez). 4 × 4 ilk dördünü kullanır */
export const SUDOKU_SIMGELERI = Object.freeze(['balik', 'deniz-yildizi', 'yengec', 'kaplumbaga', 'marti', 'ahtapot']);
/** Bir bulmaca için en çok deneme (her denemede başka tam çözüm ve boşaltma sırası) */
export const URETIM_DENEMESI = 40;

/** Değerin simgesi → { tur, ad } (ad: ekran okuyucu ve düğme metni) */
export function simgeBilgisi(deger) {
  const tur = SUDOKU_SIMGELERI[deger - 1];
  return tur ? { tur, ad: DENIZ_NESNELERI[tur].ad } : null;
}
export const simgeAdi = (deger) => simgeBilgisi(deger)?.ad ?? '';

// ---------- Blok yapısı ----------
const KOMSU = new Map();
/** Hücrenin bloğu (soldan sağa, yukarıdan aşağı numaralı; 0’dan) */
export function blokNo(i, olcu) {
  const { satir: br, sutun: bc } = SUDOKU_BLOK[olcu];
  const r = Math.floor(i / olcu); const c = i % olcu;
  return Math.floor(r / br) * (olcu / bc) + Math.floor(c / bc);
}
/** Satırlar, sütunlar ve bloklar: her biri n hücrelik dizi → { satirlar, sutunlar, bloklar } */
export function birimler(olcu) {
  const idx = Array.from({ length: olcu * olcu }, (_, i) => i);
  const grupla = (fn) => Array.from({ length: olcu }, (_, k) => idx.filter((i) => fn(i) === k));
  return { satirlar: grupla((i) => Math.floor(i / olcu)), sutunlar: grupla((i) => i % olcu), bloklar: grupla((i) => blokNo(i, olcu)) };
}
/** Hücrenin aynı satır, sütun ya da bloktaki komşuları (kendisi hariç) */
export function komsular(olcu) {
  if (!KOMSU.has(olcu)) {
    const n2 = olcu * olcu;
    KOMSU.set(olcu, Object.freeze(Array.from({ length: n2 }, (_, i) => Object.freeze(Array.from({ length: n2 }, (_, j) => j).filter((j) => j !== i
      && (Math.floor(j / olcu) === Math.floor(i / olcu) || j % olcu === i % olcu || blokNo(j, olcu) === blokNo(i, olcu)))))));
  }
  return KOMSU.get(olcu);
}
/** Blok yapısı geçerli mi: bloklar n tane, her biri n hücre, hücreleri ayrık ve satır/sütun sınırına uyar */
export function blokYapisiGecerli(olcu) {
  const B = SUDOKU_BLOK[olcu];
  if (!B || B.satir * B.sutun !== olcu || olcu % B.satir || olcu % B.sutun) return false;
  const { bloklar } = birimler(olcu);
  const hepsi = new Set(bloklar.flat());
  return bloklar.length === olcu && bloklar.every((b) => b.length === olcu) && hepsi.size === olcu * olcu
    && bloklar.every((b) => new Set(b.map((i) => Math.floor(i / olcu))).size === B.satir && new Set(b.map((i) => i % olcu)).size === B.sutun);
}

// ---------- Çözüm ----------
const karistirR = (dizi, r) => {
  const d = [...dizi];
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
};
/** Hücreye konabilecek değerler (komşularda olmayan) */
export function adaylar(izgara, olcu, i) {
  const K = komsular(olcu)[i];
  const a = [];
  for (let v = 1; v <= olcu; v++) if (!K.some((j) => izgara[j] === v)) a.push(v);
  return a;
}
/** Kurallara uyan bütün izgara mı (her satır, sütun, blokta 1..n birer kez) */
export function gecerliCozumMu(izgara, olcu) {
  if (!Array.isArray(izgara) || izgara.length !== olcu * olcu) return false;
  const tam = Array.from({ length: olcu }, (_, k) => k + 1).join();
  return Object.values(birimler(olcu)).flat().every((b) => b.map((i) => izgara[i]).sort((x, y) => x - y).join() === tam);
}
/** Rastgele (tohumlu) tam çözüm → [1..n] × n² */
export function tamCozumUret(olcu, r) {
  const g = Array(olcu * olcu).fill(0);
  const K = komsular(olcu);
  const degerler = Array.from({ length: olcu }, (_, k) => k + 1);
  const doldur = (i) => {
    if (i === g.length) return true;
    for (const v of karistirR(degerler, r)) {
      if (K[i].some((j) => g[j] === v)) continue;
      g[i] = v;
      if (doldur(i + 1)) return true;
    }
    g[i] = 0;
    return false;
  };
  doldur(0);
  return g;
}
/** Çözüm sayısı (sinir’e ulaşınca durur; tek çözüm denetimi için sinir 2). En az adaylı hücreden dallanır */
export function cozumSay(izgara, olcu, sinir = 2) {
  const g = [...izgara];
  if (g.some((v, i) => v && komsular(olcu)[i].some((j) => g[j] === v))) return 0; // verilenler çakışıyor
  let sayi = 0;
  const ara = () => {
    let enIyi = -1; let secenek = null;
    for (let i = 0; i < g.length; i++) {
      if (g[i]) continue;
      const a = adaylar(g, olcu, i);
      if (!a.length) return;
      if (!secenek || a.length < secenek.length) { enIyi = i; secenek = a; if (a.length === 1) break; }
    }
    if (enIyi < 0) { sayi += 1; return; }
    for (const v of secenek) {
      g[enIyi] = v;
      ara();
      if (sayi >= sinir) break;
    }
    g[enIyi] = 0;
  };
  ara();
  return sayi;
}
/** Tek çözümü bulur → çözüm | null (yoksa ya da birden çoksa null) */
export function coz(izgara, olcu) {
  if (cozumSay(izgara, olcu, 2) !== 1) return null;
  const g = [...izgara];
  const ara = () => {
    const i = g.indexOf(0);
    if (i < 0) return true;
    for (const v of adaylar(g, olcu, i)) { g[i] = v; if (ara()) return true; }
    g[i] = 0;
    return false;
  };
  return ara() ? g : null;
}

/**
 * Tek çözümlü bulmaca üretir: tam çözüm → hücreler rastgele sırayla boşaltılır; boşaltınca çözüm teklikten çıkarsa hücre geri konur.
 * { olcu 4|6, bos, tohum } → { olcu, tohum, cozum [n²], baslangic [n²] (0 boş), bos (gerçekleşen), deneme } | null (geçersiz ölçü)
 */
export function sudokuUret({ olcu, bos, tohum = yeniTohum() }) {
  if (!SUDOKU_OLCULERI.includes(olcu)) return null;
  const hedef = Math.max(0, Math.min(olcu * olcu - 1, Math.round(bos)));
  const r = rastgeleUret(tohum);
  let enIyi = null;
  for (let deneme = 1; deneme <= URETIM_DENEMESI; deneme++) {
    const cozum = tamCozumUret(olcu, r);
    const p = [...cozum];
    let sayi = 0;
    for (const i of karistirR(cozum.map((_, k) => k), r)) {
      if (sayi === hedef) break;
      const v = p[i];
      p[i] = 0;
      if (cozumSay(p, olcu, 2) === 1) sayi += 1; else p[i] = v;
    }
    const b = { olcu, tohum, cozum: Object.freeze(cozum), baslangic: Object.freeze([...p]), bos: sayi, deneme };
    if (sayi === hedef) return Object.freeze(b);
    if (!enIyi || sayi > enIyi.bos) enIyi = b;
  }
  return Object.freeze(enIyi); // hedefe ulaşılamadıysa en çok boşaltılan (yine tek çözümlü)
}

// ---------- Oyun sırasında ----------
/** Kural çakışmaları: aynı satır, sütun ya da blokta aynı simge → Set(hücre) (verilen hücreler dahil) */
export function cakismalar(izgara, olcu) {
  const K = komsular(olcu);
  const s = new Set();
  izgara.forEach((v, i) => { if (v && K[i].some((j) => izgara[j] === v)) s.add(i); });
  return s;
}
/** Doğru dolu hücre sayısı (yalnız öğrencinin dolduracağı hücreler) ve durum */
export function cozumDurumu(b, izgara) {
  const bosHucreler = b.baslangic.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const dogru = bosHucreler.filter((i) => izgara[i] === b.cozum[i]).length;
  const dolu = bosHucreler.every((i) => izgara[i]);
  return { toplam: bosHucreler.length, dogru, dolu, tamam: dogru === bosHucreler.length };
}
/**
 * İpucu verilecek hücre: seçili hücre boş ya da yanlışsa (verilen ya da kilitli değilse) o; yoksa doğru simgelere göre en az adaylı boş/yanlış hücre → hücre | -1 (hepsi doğru)
 */
export function ipucuHucresi(b, izgara, { secili = -1, kilitli = new Set() } = {}) {
  const uygun = (i) => !b.baslangic[i] && !kilitli.has(i) && izgara[i] !== b.cozum[i];
  if (secili >= 0 && uygun(secili)) return secili;
  const dogrular = izgara.map((v, i) => (v === b.cozum[i] ? v : 0));
  let enIyi = -1; let enAz = Infinity;
  for (let i = 0; i < izgara.length; i++) {
    if (!uygun(i)) continue;
    const n = adaylar(dogrular, b.olcu, i).length;
    if (n < enAz) { enAz = n; enIyi = i; }
  }
  return enIyi;
}
/** Simge yerleşince aynı satır, sütun ve bloktaki notlardan o simge düşer → değişen hücreler */
export function notlardanDus(notlar, olcu, i, deger) {
  const degisen = [];
  for (const j of komsular(olcu)[i]) if (notlar[j]?.delete(deger)) degisen.push(j);
  return degisen;
}
/** Ekran okuyucu ve sonuç için ızgara satırı: “balık, boş, yengeç, …” */
export const satirMetni = (izgara, olcu, r) => izgara.slice(r * olcu, (r + 1) * olcu).map((v) => (v ? simgeAdi(v) : 'boş')).join(', ');
