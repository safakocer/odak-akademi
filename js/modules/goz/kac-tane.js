// Kaç Tane? (S39; S39b: sayı paneli js/engine/sayi-paneli.js’e taşındı, nesne türleri kendi üç türü (algi.js’e eklenen yeniler burada yok), davranış aynı; hızlı sayı algısı / subitizing, Clements ve Sarama’nın çalışmalarından): deniz canlıları (algi.js) kısa süre görünür, maske gelir, öğrenci büyük tuşlu sayı panelinden (klavyeyle de) kaç tane olduğunu seçer; ardından isteğe bağlı “Nasıl gördün?” adımı (görüntü geri gelir, gruplar işaretlenir, puan yok). 6 basamak: zar/domino, iki grup ya da onluk çerçeve, dağınık, seçici sayma, dizi, tahmin (±%20). Merdiven: doğruda gösterim kısalır ve nesne sayısı artar, yanlışta tersi. Ayar data/egzersiz-ayarlari/goz.json (kac-tane), sınıfta açık basamaklar data/sinif-bantlari.json. Desen üretimi ve merdiven saf, dışa açık (tests.html 31)
import { el } from '../../core/ui.js';
import { odakla, duyur } from '../../core/a11y.js';
import { sayiBicimle } from '../../core/utils.js';
import { cocukGorunumuMu } from '../../core/hesap.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { denemeSayisi } from '../../engine/attention-core.js';
import { flasGoster, kareSuresi, baslangicSuresi } from '../../engine/flas.js';
import { svg, yuvarla, noktaSvgde, geriYaz, DENIZ_NESNELERI, denizNesnesiCiz } from '../../engine/algi.js';
import { sayiPaneli } from '../../engine/sayi-paneli.js';
import { fenerBalonu } from '../../engine/fener.js';
import { gozAyari, gozSeviyeleri, KAC_TANE_DIZILERI, FLAS_MASKE_MS, FLAS_BEKLEME_MS } from '../../engine/goz-ayarlari.js';

const AYAR = await gozAyari('kac-tane'); // { deneme, basamaklar [6] { desen, sayi [en, enCok], sure { baslangic, en, enCok } } }

// ---------- Saf kısım: sahne, desenler, denetim, merdiven ----------
/** Sahne (SVG viewBox birimi): 150 × 100, kenarda boşluk */
export const SAHNE = Object.freeze({ genislik: 150, yukseklik: 100, kenar: 5 });
/** Tahmin turunda doğru sayılan sapma (±%20) */
export const TAHMIN_PAYI = 0.2;
/** İki gösterim arasındaki en kısa bekleme (maske bittikten sonra; yanıt süresi hariç). Parlama kuralı: gösterim + maske + bekleme ≥ 334 ms */
export const BEKLEME_MS = Math.max(FLAS_BEKLEME_MS, 900);
const BOYUT = Object.freeze({ zar: 15, grup: 12, daginik: 13, secici: 12, tahmin: 8 });
const ARALIK = 1.2; // dağınık yerleşimde iki merkez arası en az boyut × 1,2
const CAKISMA = 1.05; // denetimde: merkezler arası boyut ortalamasının 1,05 katından yakınsa çakışma
const ADIM = Object.freeze({ tahmin: 5, dizi: 2 }); // merdivende sayı adımı (yoksa 1)
const YAY = Object.freeze({ tahmin: 10, dizi: 4 }); // sayı tavandan en çok bu kadar aşağı seçilir (yoksa 2)
// Zar benekleri (birim: benek aralığı); 6’da iki sütun
const ZAR = Object.freeze({
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
});

// S39b: Kaç Tane?’nin nesne türleri (S39’daki üçü; algi.js’e Say Bakalım için eklenen deniz kabuğu ve yengeç burada kullanılmaz)
const DENIZ_NESNE_ADLARI = Object.freeze(['deniz-yildizi', 'balik', 'marti']);

const tamSec = (r, en, enCok) => en + Math.floor(r() * (enCok - en + 1));
const birini = (r, dizi) => dizi[Math.floor(r() * dizi.length)];

/** Yanıt doğru mu: tahminde ±%20, diğerlerinde tam sayı */
export const cevapDogruMu = (cevap, sayi, desen) => (desen === 'tahmin' ? Math.abs(cevap - sayi) <= sayi * TAHMIN_PAYI : cevap === sayi);
/** Tahminde doğru sayılan aralık [en, enCok] */
export const tahminAraligi = (sayi) => [Math.ceil(sayi * (1 - TAHMIN_PAYI)), Math.floor(sayi * (1 + TAHMIN_PAYI))];

function nesne(x, y, boyut, tur, r, hedef = true) {
  return { x: yuvarla(x), y: yuvarla(y), boyut: yuvarla(boyut), tur, hedef, aci: DENIZ_NESNELERI[tur].don ? tamSec(r, 0, 71) : tamSec(r, -12, 12), ayna: r() < 0.5 };
}

// Zar düzeni: cx, cy merkezli, s benek aralığı; 2 ve 3’te çapraz yönü rastgele
function zarDiz(n, cx, cy, boyut, tur, r) {
  const s = boyut * 1.25;
  const ayna = (n === 2 || n === 3) && r() < 0.5 ? -1 : 1;
  return ZAR[n].map(([a, b]) => nesne(cx + a * s * ayna, cy + b * s, boyut, tur, r));
}

function zarDeseni(n, r) {
  const tur = birini(r, DENIZ_NESNE_ADLARI);
  const boyut = BOYUT.zar;
  const s = boyut * 1.25;
  if (n >= 2 && r() < 0.4) { // domino: iki yarıda iki zar düzeni
    const a = tamSec(r, Math.max(1, n - 5), Math.min(5, n - 1));
    const D = s * 3.4;
    const cx = 75 + tamSec(r, -6, 6);
    const cy = 50 + tamSec(r, -10, 10);
    return {
      nesneler: [...zarDiz(a, cx - D / 2, cy, boyut, tur, r), ...zarDiz(n - a, cx + D / 2, cy, boyut, tur, r)],
      gruplar: [a, n - a],
      dekor: [{ tur: 'kutu', x: yuvarla(cx - D / 2 - s * 1.6), y: yuvarla(cy - s * 1.6), g: yuvarla(D + s * 3.2), y2: yuvarla(s * 3.2) },
        { tur: 'cizgi', x1: yuvarla(cx), y1: yuvarla(cy - s * 1.4), x2: yuvarla(cx), y2: yuvarla(cy + s * 1.4) }],
    };
  }
  return { nesneler: zarDiz(n, 75 + tamSec(r, -20, 20), 50 + tamSec(r, -12, 12), boyut, tur, r), gruplar: [n], dekor: [] };
}

function grupDeseni(n, r) {
  const tur = birini(r, DENIZ_NESNE_ADLARI);
  const boyut = BOYUT.grup;
  if (n < 2) return { nesneler: zarDiz(Math.max(1, n), 75, 50, boyut, tur, r), gruplar: [n], dekor: [] };
  if (n <= 10 && r() < 0.5) { // onluk çerçeve: 2 × 5 hücre, soldan sağa, üstten alta dolar
    const h = 17;
    const x0 = 75 - 2.5 * h + tamSec(r, -5, 5);
    const y0 = 50 - h + tamSec(r, -10, 10);
    const nesneler = Array.from({ length: n }, (_, i) => nesne(x0 + (i % 5) * h + h / 2, y0 + Math.floor(i / 5) * h + h / 2, boyut, tur, r));
    return { nesneler, gruplar: n > 5 ? [5, n - 5] : [n], dekor: [{ tur: 'cerceve', x: yuvarla(x0), y: yuvarla(y0), sutun: 5, satir: 2, hucre: h }] };
  }
  const a = tamSec(r, Math.max(1, n - 5), Math.min(5, n - 1));
  const cy = () => 50 + tamSec(r, -12, 12);
  return {
    nesneler: [...zarDiz(a, 43 + tamSec(r, -4, 4), cy(), boyut, tur, r), ...zarDiz(n - a, 107 + tamSec(r, -4, 4), cy(), boyut, tur, r)],
    gruplar: [a, n - a],
    dekor: [],
  };
}

/** n merkezi çakışmadan dağıtır (rastgele dene; olmazsa boyutu küçült; en sonda ızgara). Döner: { yer [{x, y}], boyut } */
export function dagit(n, boyut, r = Math.random) {
  const { genislik: G, yukseklik: Y, kenar: K } = SAHNE;
  let b = boyut;
  for (let tur = 0; tur < 8; tur++, b *= 0.9) {
    const m = K + b / 2;
    const enAz2 = (b * ARALIK) ** 2;
    const yer = [];
    for (let i = 0; i < n; i++) {
      let bulundu = false;
      for (let k = 0; k < 300 && !bulundu; k++) {
        const x = m + r() * (G - 2 * m);
        const y = m + r() * (Y - 2 * m);
        if (yer.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= enAz2)) { yer.push({ x, y }); bulundu = true; }
      }
      if (!bulundu) break;
    }
    if (yer.length === n) return { yer, boyut: b };
  }
  // Izgara (her zaman sığar): hücre kare, boyut hücrenin %70’i
  const sutun = Math.ceil(Math.sqrt((n * G) / Y));
  const satir = Math.ceil(n / sutun);
  const h = Math.min((G - 2 * K) / sutun, (Y - 2 * K) / satir);
  const x0 = (G - sutun * h) / 2;
  const y0 = (Y - satir * h) / 2;
  return { yer: Array.from({ length: n }, (_, i) => ({ x: x0 + (i % sutun) * h + h / 2, y: y0 + Math.floor(i / sutun) * h + h / 2 })), boyut: Math.min(boyut, h * 0.7) };
}

function daginikDeseni(n, r, boyut = BOYUT.daginik) {
  const tur = birini(r, DENIZ_NESNE_ADLARI);
  const d = dagit(n, boyut, r);
  return { nesneler: d.yer.map((p) => nesne(p.x, p.y, d.boyut, tur, r)), gruplar: [], dekor: [] };
}

function seciciDeseni(n, r) {
  const hedefTur = birini(r, DENIZ_NESNE_ADLARI);
  const diger = birini(r, DENIZ_NESNE_ADLARI.filter((t) => t !== hedefTur));
  const m = tamSec(r, 2, Math.max(2, Math.min(6, 14 - n)));
  const d = dagit(n + m, BOYUT.secici, r);
  return {
    nesneler: d.yer.map((p, i) => nesne(p.x, p.y, d.boyut, i < n ? hedefTur : diger, r, i < n)),
    gruplar: [], dekor: [], hedefTur, celdiriciTur: diger,
  };
}

function diziDeseni(n, en, r) {
  const uygun = KAC_TANE_DIZILERI.filter(([a, b]) => a * b <= n && a * b >= en);
  let aday = uygun;
  if (!aday.length) { // aralıkta yoksa n’e en yakın dizi
    const fark = (d) => Math.abs(d[0] * d[1] - n);
    const enAz = Math.min(...KAC_TANE_DIZILERI.map(fark));
    aday = KAC_TANE_DIZILERI.filter((d) => fark(d) === enAz);
  } else {
    const ust = Math.max(...aday.map(([a, b]) => a * b));
    aday = aday.filter(([a, b]) => a * b === ust); // ör. 12: 2 × 6 ya da 3 × 4
  }
  const [satir, sutun] = birini(r, aday);
  const { genislik: G, yukseklik: Y, kenar: K } = SAHNE;
  const h = Math.min((G - 2 * K) / sutun, (Y - 2 * K) / satir, 24);
  const x0 = (G - sutun * h) / 2 + tamSec(r, -3, 3);
  const y0 = (Y - satir * h) / 2 + tamSec(r, -3, 3);
  const tur = birini(r, DENIZ_NESNE_ADLARI);
  const nesneler = Array.from({ length: satir * sutun }, (_, i) => nesne(x0 + (i % sutun) * h + h / 2, y0 + Math.floor(i / sutun) * h + h / 2, h * 0.7, tur, r));
  return { nesneler, gruplar: Array(satir).fill(sutun), dekor: [], satir, sutun };
}

/**
 * Bir resmin deseni. girdi: { desen, sayi (istenen), en? (dizide alt sınır) }; r: 0-1 rastgele sayı üreteci (testte tohumlu).
 * Döner: { desen, sayi (doğru yanıt: seçicide sayılan türün, dizide satır × sütunun sayısı), toplam, nesneler [{x, y, boyut, tur, hedef, aci, ayna}], gruplar [desenin kendi grupları], dekor [], hedefTur? }
 */
export function desenUret({ desen, sayi, en = 1 }, r = Math.random) {
  const n = Math.max(1, Math.round(sayi));
  let d;
  if (desen === 'zar') d = zarDeseni(Math.min(6, n), r);
  else if (desen === 'grup') d = grupDeseni(Math.min(10, n), r);
  else if (desen === 'secici') d = seciciDeseni(Math.min(10, n), r);
  else if (desen === 'dizi') d = diziDeseni(n, en, r);
  else if (desen === 'tahmin') d = daginikDeseni(n, r, BOYUT.tahmin);
  else d = daginikDeseni(n, r);
  const hedefler = d.nesneler.filter((o) => o.hedef).length;
  return { desen, ...d, sayi: hedefler, toplam: d.nesneler.length };
}

/** Desen denetimi: { cakisma (iki nesne üst üste), disarida (sahneden taşan), sayiDogru (hedef sayısı = yanıt) } */
export function desenDenetle(d) {
  const { genislik: G, yukseklik: Y } = SAHNE;
  const n = d.nesneler;
  let cakisma = false;
  for (let i = 0; i < n.length && !cakisma; i++) {
    for (let j = i + 1; j < n.length; j++) {
      const enAz = ((n[i].boyut + n[j].boyut) / 2) * CAKISMA;
      if ((n[i].x - n[j].x) ** 2 + (n[i].y - n[j].y) ** 2 < enAz ** 2) { cakisma = true; break; }
    }
  }
  const disarida = n.some((o) => o.x - o.boyut / 2 < 0 || o.y - o.boyut / 2 < 0 || o.x + o.boyut / 2 > G || o.y + o.boyut / 2 > Y);
  return { cakisma, disarida, sayiDogru: n.filter((o) => o.hedef).length === d.sayi };
}

/** Gösterimi bir basamak kısaltır (yaklaşık ×0,75; 200 ms ve altında 25, üstünde 50 ms’nin katı; en az bir adım) */
export function sureKisalt(ms, en) {
  const k = ms <= 200 ? 25 : 50;
  return Math.max(en, Math.min(ms - k, Math.round((ms * 0.75) / k) * k));
}
/** Gösterimi bir basamak uzatır (yaklaşık ×1,33; en az bir adım) */
export function sureUzat(ms, enCok) {
  const k = ms < 200 ? 25 : 50;
  return Math.min(enCok, Math.max(ms + k, Math.round((ms * 1.33) / k) * k));
}

/**
 * Turun merdiveni. ayar: { desen, sayi [en, enCok], sure { baslangic, en, enCok } }; baslangicMs: kayıtlı eşikten gelen ilk süre.
 * Doğru: süre bir basamak kısalır, sayı tavanı bir adım (tahmin 5, dizi 2, diğer 1) artar. Yanlış: süre uzar, tavan bir adım iner.
 * Döner: { ms, tavan, siradaki(r) → sayı, sonuc(dogru, { sayi, cevap, gercekMs }), gecmis, esik(), ortalama(), enKisaDogru() }
 */
export function sayiMerdiveni({ desen, sayi: [en, enCok], sure }, { baslangicMs } = {}) {
  const adim = ADIM[desen] ?? 1;
  const yay = YAY[desen] ?? 2;
  let ms = Math.min(sure.enCok, Math.max(sure.en, baslangicMs ?? sure.baslangic));
  let tavan = Math.min(enCok, en + yay);
  let son = null;
  const gecmis = [];
  const ort = (l) => (l.length ? Math.round(l.reduce((t, g) => t + g.hedef, 0) / l.length) : ms);
  return {
    get ms() { return ms; },
    get tavan() { return tavan; },
    get gecmis() { return gecmis.map((g) => ({ ...g })); },
    siradaki(r = Math.random) {
      const alt = Math.max(en, tavan - yay);
      let n = tamSec(r, alt, tavan);
      for (let i = 0; i < 10 && n === son && tavan > alt; i++) n = tamSec(r, alt, tavan); // aynı sayı art arda gelmesin
      son = n;
      return n;
    },
    sonuc(dogru, { sayi, cevap, gercekMs } = {}) {
      gecmis.push({ hedef: ms, gercek: gercekMs ?? ms, sayi, cevap, dogru: !!dogru });
      if (dogru) { ms = sureKisalt(ms, sure.en); tavan = Math.min(enCok, tavan + adim); } else { ms = sureUzat(ms, sure.enCok); tavan = Math.max(en, tavan - adim); }
    },
    /** Eşik: son denemelerin (en az 4, turun yarısı) ortalama gösterim süresi (flas.js baslangicSuresi bunu okur) */
    esik: () => ort(gecmis.slice(-Math.max(4, Math.ceil(gecmis.length / 2)))),
    ortalama: () => ort(gecmis),
    enKisaDogru() { const d = gecmis.filter((g) => g.dogru).map((g) => g.hedef); return d.length ? Math.min(...d) : null; },
  };
}

/** “Bir bakışta gördüğüm sayı”: hiç yanılmadan görülen en büyük sayı (o sayıdaki denemelerin hepsi doğru) ya da null */
export function birBakistaSayi(gecmis) {
  const m = sayiDagilimi(gecmis).filter(([, d, t]) => d === t);
  return m.length ? Math.max(...m.map(([n]) => n)) : null;
}
/** Sayıya göre sonuç: [[sayı, doğru, deneme]] (küçükten büyüğe) */
export function sayiDagilimi(gecmis) {
  const m = new Map();
  for (const g of gecmis) {
    const x = m.get(g.sayi) ?? [g.sayi, 0, 0];
    x[1] += g.dogru ? 1 : 0;
    x[2] += 1;
    m.set(g.sayi, x);
  }
  return [...m.values()].sort((a, b) => a[0] - b[0]);
}
/** Tahminde ortalama sapma (%) */
export function ortalamaSapma(gecmis) {
  const l = gecmis.filter((g) => Number.isFinite(g.cevap) && g.sayi > 0);
  return l.length ? Math.round((l.reduce((t, g) => t + Math.abs(g.cevap - g.sayi) / g.sayi, 0) / l.length) * 100) : null;
}
/** “3 ve 4”, “3, 4 ve 2” */
export const listeMetni = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ve ${l.at(-1)}`);

// ---------- Çizim ----------
const KISA_AD = Object.freeze({ zar: 'Zar', grup: 'İki grup', daginik: 'Dağınık', secici: 'Seçici', dizi: 'Dizi', tahmin: 'Tahmin' });

function dekorCiz(d) {
  return d.dekor.flatMap((x) => {
    if (x.tur === 'cizgi') return [svg('line', { x1: x.x1, y1: x.y1, x2: x.x2, y2: x.y2, class: 'kt-cizgi' })];
    if (x.tur === 'kutu') return [svg('rect', { x: x.x, y: x.y, width: x.g, height: x.y2, rx: 4, class: 'kt-cerceve' })];
    if (x.tur === 'cerceve') {
      return Array.from({ length: x.sutun * x.satir }, (_, i) => svg('rect', {
        x: yuvarla(x.x + (i % x.sutun) * x.hucre), y: yuvarla(x.y + Math.floor(i / x.sutun) * x.hucre), width: x.hucre, height: x.hucre, class: 'kt-cerceve',
      }));
    }
    return [];
  });
}

function resimCiz(kok, d, isaretler) {
  kok.replaceChildren(
    svg('g', {}, dekorCiz(d)),
    svg('g', {}, d.nesneler.map((o) => denizNesnesiCiz(o.tur, { x: o.x, y: o.y, boyut: o.boyut, aci: o.aci, ayna: o.ayna, sinif: 'algi-sekil kt-nesne' }))),
    isaretler);
}

// Açıklamadaki görsel örnek: zar düzeninde üç deniz yıldızı
function ornekCizim() {
  return svg('svg', { viewBox: '0 0 40 40', class: 'kt-ornek', 'aria-hidden': 'true', focusable: 'false' },
    [[10, 10], [20, 20], [30, 30]].map(([x, y]) => denizNesnesiCiz('deniz-yildizi', { x, y, boyut: 11, sinif: 'algi-sekil kt-nesne' })));
}

// ---------- “Nasıl gördün?”: gruplama (isteğe bağlı, puan yok) ----------
const CIP_SAYILARI = [1, 2, 3, 4, 5, 6];

function gruplamaKur({ svgKok, isaretKatmani, metinEl, yeniGrup, geriAl, temizle, cipler }) {
  let d = null;
  let gruplar = []; // [{ sayi, nesneler: Set | null }] (null: sayı düğmesiyle eklendi)
  let acik = null; // dokunarak doldurulan grup
  let degisti = false;

  function ciz() {
    const sayilar = gruplar.map((g) => g.sayi).filter((n) => n > 0);
    const top = sayilar.reduce((a, b) => a + b, 0);
    metinEl.textContent = sayilar.length
      ? `Grupların: ${listeMetni(sayilar)}${sayilar.length > 1 ? ` · toplam ${top}` : ''}.${top === d.sayi ? ' Toplam, resimdeki sayıyla aynı.' : ''}`
      : 'Henüz grup yok.';
    isaretKatmani.replaceChildren(...gruplar.flatMap((g, gi) => (g.nesneler ? [...g.nesneler] : []).flatMap((i) => {
      const o = d.nesneler[i];
      const r = Math.max(3.4, o.boyut * 0.3);
      const bx = o.x + o.boyut * 0.42;
      const by = o.y - o.boyut * 0.42;
      return [
        svg('circle', { cx: o.x, cy: o.y, r: yuvarla(o.boyut * 0.62), class: 'kt-halka' }),
        svg('circle', { cx: yuvarla(bx), cy: yuvarla(by), r: yuvarla(r), class: 'kt-rozet' }),
        svg('text', { x: yuvarla(bx), y: yuvarla(by), class: 'kt-rozet-yazi', 'font-size': yuvarla(r * 1.35) }, String(gi + 1)),
      ];
    })));
    yeniGrup.disabled = acik === null;
    geriAl.disabled = !gruplar.length;
    temizle.disabled = !gruplar.length;
  }
  const temizleGrup = () => { gruplar = gruplar.filter((g) => g.sayi > 0); if (acik !== null && !gruplar.includes(acik)) acik = null; };

  function dokun(e) {
    if (!d) return;
    const p = noktaSvgde(svgKok, e);
    if (!p) return;
    let en = -1;
    let enUzak = Infinity;
    d.nesneler.forEach((o, i) => { const u = Math.hypot(o.x - p.x, o.y - p.y); if (u < enUzak) { enUzak = u; en = i; } });
    if (en < 0 || enUzak > Math.max(d.nesneler[en].boyut * 0.9, 9)) return;
    const sahip = gruplar.find((g) => g.nesneler?.has(en));
    if (sahip) { sahip.nesneler.delete(en); sahip.sayi = sahip.nesneler.size; } else {
      if (!acik) { acik = { sayi: 0, nesneler: new Set() }; gruplar.push(acik); }
      acik.nesneler.add(en);
      acik.sayi = acik.nesneler.size;
    }
    temizleGrup();
    degisti = true;
    ciz();
  }
  svgKok.addEventListener('click', dokun);
  yeniGrup.addEventListener('click', () => { acik = null; ciz(); });
  geriAl.addEventListener('click', () => { const g = gruplar.pop(); if (g === acik) acik = null; ciz(); });
  temizle.addEventListener('click', () => { gruplar = []; acik = null; ciz(); });
  cipler.forEach((c, i) => c.addEventListener('click', () => { acik = null; gruplar.push({ sayi: CIP_SAYILARI[i], nesneler: null }); degisti = true; ciz(); }));
  return {
    baslat(desen) { d = desen; gruplar = []; acik = null; degisti = false; ciz(); },
    bitir() { d = null; isaretKatmani.replaceChildren(); },
    kullanildiMi: () => degisti,
  };
}

// ---------- Egzersiz tanımı ----------
let sonDesen = 'zar'; // değerlendirmede ekstrada yoksa

export default {
  modul: 'goz',
  egzersiz: 'kac-tane',
  ad: 'Kaç Tane?',
  ikon: 'grup-flas',
  kisaAciklama: 'Saymadan, bir bakışta kaç tane olduğunu görmeyi çalış. Bu bir sayı algısı ve dikkat çalışmasıdır.',
  nasil: [
    'Ortadaki noktaya bak. Bir an için deniz yıldızları, balıklar ya da martılar görünecek.',
    'Tek tek sayma; kaç tane olduğunu bir bakışta gör. Sayıyı büyük tuşlardan ya da klavyeden seç.',
    'Doğru gördükçe resim daha kısa görünür ve sayı artar. Sonra istersen resme yeniden bakıp grupları işaretleyebilirsin.',
  ],
  seviyeler: gozSeviyeleri('kac-tane', AYAR, (b) => `${KISA_AD[b.desen] ?? b.desen} ${b.sayi[0]}-${b.sayi[1]}`),
  etiketler: { dogru: 'Doğru', yanlis: 'Farklı yanıt' },
  puanEtiketi: 'Bir bakışta gördüğüm sayı',
  puanAciklama: 'Hiç yanılmadan gördüğün en büyük sayı (tahminde ±%20 içinde kalan). Yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  alanEtiketi: 'Kaç Tane? alanı. Resim bir an görünür; sonra sayıyı büyük tuşlarla ya da klavyedeki rakamlarla gir (10 için 0; tuş takımında Enter ile onayla).',
  ornek: () => ornekListesi([
    { cizim: ornekCizim(), metin: 'Bir an deniz yıldızları görünür' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: '3' }), metin: 'Kaç tane olduğunu seç' },
  ]),
  sureNotuYaz: ({ seviye }) => {
    const n = seviye?.deneme ?? AYAR.deneme;
    return `${n} resim, yaklaşık ${Math.max(1, Math.round((n * 12) / 60))} dakika. Süre baskısı yok; istediğin an duraklatabilirsin.`;
  },

  baslat(ctx) {
    const { alan, seviye: s } = ctx;
    const desen = s.desen ?? 'zar';
    sonDesen = desen;
    const toplam = denemeSayisi(ctx, AYAR.deneme);
    const sure = { ...AYAR.basamaklar[0].sure, ...(s.sure && typeof s.sure === 'object' ? s.sure : {}) };
    const merdiven = sayiMerdiveni({ desen, sayi: s.sayi, sure }, { baslangicMs: baslangicSuresi({ modul: 'goz', egzersiz: 'kac-tane', zorluk: ctx.zorluk }, sure) });
    Object.assign(ctx.ekstra, { desen, baslangicMs: merdiven.ms });
    alan.classList.add('flas-alan');
    const tuslu = desen !== 'tahmin' && desen !== 'dizi' && s.sayi[1] <= 10; // 1-10: tek dokunuşlu büyük tuşlar

    const durumEl = el('p', { sinif: 'flas-durum' });
    const istem = el('p', { sinif: 'kt-istem', 'aria-live': 'polite', hidden: true });
    const odak = el('span', { sinif: 'flas-odak', metin: '•' });
    const isaretKatmani = svg('g', { class: 'kt-isaretler' });
    const svgKok = svg('svg', { viewBox: `0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`, class: 'kt-svg', 'aria-hidden': 'true', focusable: 'false' });
    const ogeEl = el('div', { sinif: 'flas-oge kt-gorsel' }, svgKok);
    const maske = el('div', { sinif: 'flas-maske kt-maske' });
    const sahne = el('div', { sinif: 'flas-sahne kt-sahne', 'aria-hidden': 'true' }, odak, el('div', { sinif: 'kt-kutu' }, ogeEl, maske));
    const soru = el('div', { sinif: 'flas-soru', hidden: true });
    const geri = el('p', { sinif: 'flas-geri algi-geri', 'aria-live': 'polite' });

    // “Nasıl gördün?” bölümü (bir kez kurulur, her resimde sıfırlanır)
    const cocuk = cocukGorunumuMu();
    const ipucu = cocuk ? fenerBalonu({ ifade: 'normal', mesaj: 'Gruplayınca daha kolay.', sinif: 'kt-fener' }) : el('p', { sinif: 'kt-ipucu', metin: 'İpucu: Gruplayınca daha kolay.' });
    const grupMetni = el('p', { sinif: 'kt-grup-metni', 'aria-live': 'polite' });
    const cipler = CIP_SAYILARI.map((n) => el('button', { type: 'button', sinif: 'btn btn--ikincil kt-cip', 'aria-label': `${n} nesnelik grup ekle`, metin: String(n) }));
    const yeniGrup = el('button', { type: 'button', sinif: 'btn btn--hayalet kt-eylem', metin: 'Yeni grup başlat' });
    const geriAl = el('button', { type: 'button', sinif: 'btn btn--hayalet kt-eylem', metin: 'Son grubu sil' });
    const temizle = el('button', { type: 'button', sinif: 'btn btn--hayalet kt-eylem', metin: 'Temizle' });
    const sonraki = el('button', { type: 'button', sinif: 'btn btn--birincil kt-sonraki', metin: 'Sıradaki' });
    const nasil = el('section', { sinif: 'kt-nasil', 'aria-labelledby': 'kt-nasil-baslik', hidden: true },
      el('h3', { id: 'kt-nasil-baslik', metin: 'Nasıl gördün?' }),
      ipucu,
      el('p', { sinif: 'kt-nasil__not', metin: 'İstersen resimdeki gruplara dokun ya da sayı düğmeleriyle gruplarını yaz. Puanı etkilemez.' }),
      grupMetni,
      el('div', { sinif: 'kt-cipler', role: 'group', 'aria-label': 'Grup ekle' }, el('span', { sinif: 'kt-cipler__etiket', 'aria-hidden': 'true', metin: 'Grup ekle:' }), cipler),
      el('div', { sinif: 'kt-nasil__eylemler' }, yeniGrup, geriAl, temizle),
      sonraki);
    alan.append(durumEl, istem, sahne, soru, geri, nasil);
    const gruplama = gruplamaKur({ svgKok, isaretKatmani, metinEl: grupMetni, yeniGrup, geriAl, temizle, cipler });

    let tamam = 0;
    let panel = null;
    let grupKullanim = 0;

    function bitir() {
      const g = merdiven.gecmis;
      Object.assign(ctx.ekstra, {
        deneme: g.length, enBuyuk: birBakistaSayi(g), ortMs: merdiven.ortalama(), esikMs: merdiven.esik(), enKisaMs: merdiven.enKisaDogru(),
        kareMs: Math.round(kareSuresi() * 10) / 10, sonTavan: merdiven.tavan, dagilim: sayiDagilimi(g), gruplama: grupKullanim,
        ...(desen === 'tahmin' ? { sapmaYuzde: ortalamaSapma(g) } : {}),
      });
      ctx.bitir();
    }

    function deneme() {
      if (tamam >= toplam) { bitir(); return; }
      panel = null;
      gruplama.bitir();
      soru.hidden = true;
      nasil.hidden = true;
      geriYaz(geri, null, '');
      ogeEl.classList.remove('flas--gorunur');
      sahne.classList.remove('kt-sahne--isaret');
      const d = desenUret({ desen, sayi: merdiven.siradaki(), en: s.sayi[0] });
      resimCiz(svgKok, d, isaretKatmani);
      durumEl.textContent = `Resim ${tamam + 1} / ${toplam} · Gösterim: ${sayiBicimle(merdiven.ms)} ms`;
      istem.hidden = desen !== 'secici';
      istem.textContent = desen === 'secici' ? `Yalnız ${DENIZ_NESNELERI[d.hedefTur].belirtme} say.` : '';
      odak.hidden = false;
      if (!alan.contains(document.activeElement) || soru.contains(document.activeElement) || nasil.contains(document.activeElement)) odakla(alan, { kaydir: false });
      const hedef = merdiven.ms;
      ctx.sonra(async () => {
        odak.hidden = true;
        const r = await flasGoster(ogeEl, hedef, { aktifMi: ctx.aktifMi, maske, maskeMs: FLAS_MASKE_MS });
        if (r.iptal) { odak.hidden = false; ctx.sonra(deneme, 500); return; } // duraklatıldı: sayılmaz, yeni resim gelir
        sor(d, r.gercekMs);
      }, BEKLEME_MS + (desen === 'secici' ? 900 : 0) + Math.random() * 400); // seçicide istem önce okunur; an tahmin edilemesin
    }

    function sor(d, gercekMs) {
      const ad = DENIZ_NESNELERI[d.hedefTur]?.ad;
      const baslik = desen === 'secici' ? `Kaç ${ad} vardı?` : desen === 'tahmin' ? 'Yaklaşık kaç tane vardı?' : 'Kaç tane vardı?';
      panel = sayiPaneli({
        baslik, enCok: tuslu ? Math.max(6, s.sayi[1]) : null,
        secince: (c) => { if (!ctx.aktifMi()) return false; yanitla(d, c, gercekMs); return true; },
      });
      soru.replaceChildren(panel.kok);
      soru.hidden = false;
      panel.odakla();
    }

    function yanitla(d, cevap, gercekMs) {
      const dogru = cevapDogruMu(cevap, d.sayi, desen);
      panel.isaretle(cevap, dogru, d.sayi);
      merdiven.sonuc(dogru, { sayi: d.sayi, cevap, gercekMs });
      if (dogru) ctx.dogru(); else ctx.yanlis();
      tamam += 1;
      const ne = desen === 'secici' ? ` ${DENIZ_NESNELERI[d.hedefTur].ad}` : ' tane';
      let metin;
      if (desen === 'tahmin') {
        const [a, b] = tahminAraligi(d.sayi);
        metin = dogru ? `Yakın tahmin! ${d.sayi} taneydi, sen ${cevap} dedin.` : `${d.sayi} taneydi, sen ${cevap} dedin. ${a}-${b} arası yakın sayılır; bir sonrakinde bütüne bak.`;
      } else metin = dogru ? `Doğru: ${d.sayi}${ne}.` : `Bu sefer ${d.sayi}${ne} vardı (sen ${cevap} dedin). Bir sonrakinde gruplara bakmayı dene.`;
      geriYaz(geri, dogru ? 'dogru' : 'yanlis', metin);
      ctx.sonra(() => nasilGoster(d), 600);
    }

    // Görüntü geri gelir; gruplama isteğe bağlı
    function nasilGoster(d) {
      ogeEl.classList.add('flas--gorunur');
      sahne.classList.add('kt-sahne--isaret');
      soru.hidden = true;
      gruplama.baslat(d);
      sonraki.textContent = tamam >= toplam ? 'Sonucu gör' : 'Sıradaki';
      nasil.hidden = false;
      sonraki.focus({ preventScroll: true });
      sonraki.scrollIntoView?.({ block: 'nearest' });
    }

    sonraki.addEventListener('click', () => {
      if (!ctx.aktifMi() || nasil.hidden) return;
      if (gruplama.kullanildiMi()) grupKullanim += 1;
      nasil.hidden = true;
      deneme();
    });
    alan.addEventListener('keydown', (e) => { panel?.tus(e); });
    ctx.temizlenince(() => gruplama.bitir());
    duyur(desen === 'secici' ? 'Her resimden önce hangi canlıyı sayacağın yazılır.' : 'Ortadaki noktaya bak.');
    deneme();
  },

  degerlendir({ dogru, yanlis, ekstra }) {
    const toplam = dogru + yanlis;
    const desen = ekstra.desen ?? sonDesen;
    const satirlar = [
      ['Ortalama gösterim süresi', ekstra.ortMs ? `${sayiBicimle(ekstra.ortMs)} ms` : '-'],
      ['En kısa doğru gösterim', ekstra.enKisaMs ? `${sayiBicimle(ekstra.enKisaMs)} ms` : '-'],
    ];
    if (desen === 'tahmin' && ekstra.sapmaYuzde != null) satirlar.push(['Ortalama sapma', `%${ekstra.sapmaYuzde}`]);
    if (ekstra.gruplama) satirlar.push(['Grupları işaretlediğin resim', String(ekstra.gruplama)]);
    // Sayılara göre kısa özet (tahminde sayılar dağınık olduğu için yok)
    const dag = Array.isArray(ekstra.dagilim) ? ekstra.dagilim : [];
    const ek = desen !== 'tahmin' && dag.length > 0 && el('section', { sinif: 'kt-sonuc', 'aria-labelledby': 'kt-sonuc-baslik' },
      el('h4', { id: 'kt-sonuc-baslik', metin: 'Sayılara göre' }),
      el('ul', { sinif: 'kt-sonuc__liste' }, dag.map(([n, d, t]) => el('li', { 'data-tam': d === t ? 'evet' : 'hayir' },
        el('strong', { metin: String(n) }), el('span', { metin: `${d === t ? '✓' : '•'} ${d}/${t}` })))),
      el('p', { sinif: 'kt-sonuc__not', metin: 'Her sayıda kaç resmi doğru gördüğün. Bir sonraki hedef: bir üst sayıyı da hatasız görmek.' }));
    return {
      puan: toplam ? (ekstra.enBuyuk ?? 0) : 0,
      satirlar,
      ek: ek || null,
    };
  },
};
