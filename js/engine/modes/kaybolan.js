// Kaybolan Satırlar modu (S37a; S37b: sınıfın görünümleri sınıf bandından (yoksa kademe tablosu), kurs dersinde kurs hızıyla): metin öğrencinin ölçülen hızında (harf/saniye) solar, silinir ya da boyanır; hız merdiveni anlamaya kilitli, öğrencinin hız kaydı ve sonuç bölümü (Oku ve Anla kullanır)
import { okumaAlaniOlustur, metniGrupla, WPM_SINIR } from '../reader-engine.js';
import { okumaAyari, ANLAMA_HIZ_ESIGI } from '../okuma-ayarlari.js';
import { cizgiGrafik } from '../grafik.js';
import { el } from '../../core/ui.js';
import { hareketAzaltilmisMi } from '../../core/a11y.js';
import { oku, yaz } from '../../core/storage.js';
import { etkinProfil } from '../../core/store.js';
import { KAYBOLAN_KADEME_GORUNUMLERI, kaybolanGorunumleri } from '../../core/siniflar.js';
import { kayitKademesi } from '../../core/metrics.js';
import { sayi, sinirla, sayiBicimle, tarihMetni } from '../../core/utils.js';

// Ayar data/egzersiz-ayarlari/okuma.json kaybolan-satirlar bölümünden (yoksa kod içi varsayılan)
const AYAR = await okumaAyari('kaybolan-satirlar');

/* ---------- Kurallar (kodda; panele açılmaz) ----------
 * Hız birimi harf/saniye: ekli uzun Türkçe kelimeler kelime/dk ölçüsünde yavaş görünmesin diye. Ekranda kelime/dk karşılığı da yazılır.
 * Merdiven (her metinden sonra, 3 soruyla): anlama ≥%80 → sıradaki metin AYAR.artisOrani kadar hızlı; %70-79 → aynı; <%70 → bir basamak
 * yavaş (hız ÷ (1 + AYAR.basamakOrani)). Değişmez ilke: anlama %70’in altındayken hız artmaz. Ölçüm turunda (ilk metin) hız artmaz.
 * Üst sınır: OKUMA_HIZ_SINIRI (30-500) ve sınıf bandının ustWpm’i (ilkokulda 120/150/180) uygulanırken aşılmaz. */
export const KAYBOLAN_ESIKLERI = Object.freeze({ hizlan: 80, ayni: ANLAMA_HIZ_ESIGI });
export const SORU_SAYISI = 3;
const HPS_SINIR = Object.freeze({ en: 0.5, enCok: 80 });
const KATMAN_SIRASI = Object.freeze(['bilgi', 'cikarim', 'yorum']);

export const GORUNUMLER = Object.freeze({
  solan: Object.freeze({ etiket: 'Solan', aciklama: 'Okuduğun kelimeler yavaşça solar.' }),
  silinen: Object.freeze({ etiket: 'Silinen', aciklama: 'Okuduğun kelimeler hemen silinir.' }),
  boyanan: Object.freeze({ etiket: 'Boyanan', aciklama: 'Yazı kaybolmaz; okuyacağın yer renklenir.' }),
});
// Kademeye göre görünümler (tek kaynak siniflar.js; S37b: sınıf bandı okuma.kaybolanGorunumler daraltabilir). İlkokulda yazı kaybolmaz
export const KADEME_GORUNUMLERI = KAYBOLAN_KADEME_GORUNUMLERI;
export const YONERGE = 'Yazı senin hızına göre kayboluyor. Anladıkça biraz hızlanır, zorlanırsan yavaşlar.';
export const BOYANAN_YONERGE = 'Renkli yer senin hızına göre ilerliyor. Anladıkça biraz hızlanır, zorlanırsan yavaşlar.';

// ---------- Saf hesaplar (tests.html 29) ----------
const yuvarla = (n) => Math.round(n * 100) / 100;

/** Metnin kelime ve harf sayısı (okuma motorunun saydığı gibi: harf ve rakam; noktalama ve boşluk sayılmaz) */
export function metinOlcusu(metin) {
  const g = metniGrupla(metin, { grupTuru: 'kelime', grupBoyutu: 1 });
  return { kelime: g.reduce((t, x) => t + x.kelime, 0), harf: g.reduce((t, x) => t + x.harf, 0) };
}

/** Harf/saniye: harf ÷ saniye (2 basamak) ya da null */
export const harfSaniye = (harf, sureMs) => (harf > 0 && sureMs > 0 ? yuvarla((harf * 1000) / sureMs) : null);

/** Geçerli harf/saniye (0,5-80) ya da null */
export function hpsDuzelt(h) {
  const n = sayi(h);
  return n === undefined || n <= 0 ? null : yuvarla(sinirla(n, HPS_SINIR.en, HPS_SINIR.enCok));
}

/** Harf/saniyenin bu metindeki kelime/dk karşılığı (yuvarlanmış) ya da null */
export function wpmKarsiligi(hps, olcu) {
  if (!(olcu?.harf > 0 && olcu?.kelime > 0 && hps > 0)) return null;
  return Math.round((hps * 60 * olcu.kelime) / olcu.harf);
}

/** Kelime/dk’nın bu metindeki harf/saniye karşılığı ya da null */
export function hpsKarsiligi(wpm, olcu) {
  if (!(olcu?.harf > 0 && olcu?.kelime > 0 && wpm > 0)) return null;
  return yuvarla((wpm * olcu.harf) / (60 * olcu.kelime));
}

/** Okuma motoruna verilecek hız: harf/saniyenin bu metindeki kelime/dk’sı, 30 ile min(500, ust) arasında */
export function uygulanacakWpm(hps, olcu, ust = WPM_SINIR.enCok) {
  const w = wpmKarsiligi(hps, olcu);
  if (w === null) return null;
  const tavan = Math.max(WPM_SINIR.en, Math.min(WPM_SINIR.enCok, sayi(ust) ?? WPM_SINIR.enCok));
  return sinirla(w, WPM_SINIR.en, tavan);
}

/**
 * Hız merdiveni. hps: bu metnin (son) hızı, anlama: %, olcum: ilk (ölçüm) metni mi.
 * Döner: { kod: hizlan|ayni|yavasla|olcum, onceki, sonraki } (harf/saniye). Anlama <%70 iken sonraki hiçbir zaman öncekinden büyük olmaz.
 */
export function merdivenKarari({ hps, anlama, olcum = false }, ayar = AYAR) {
  const h = hpsDuzelt(hps);
  if (h === null) return { kod: 'yok', onceki: null, sonraki: null };
  const a = sayi(anlama);
  if (a !== undefined && a < KAYBOLAN_ESIKLERI.ayni) {
    const yeni = Math.floor((h / (1 + ayar.basamakOrani)) * 100) / 100;
    return { kod: 'yavasla', onceki: h, sonraki: Math.min(h, hpsDuzelt(yeni) ?? h) };
  }
  if (olcum) return { kod: 'olcum', onceki: h, sonraki: h };
  if (a === undefined || a < KAYBOLAN_ESIKLERI.hizlan) return { kod: 'ayni', onceki: h, sonraki: h };
  return { kod: 'hizlan', onceki: h, sonraki: hpsDuzelt(h * (1 + ayar.artisOrani)) };
}

/** Bir metnin sorularından 3’ü: önce her katmandan biri (bilgi → çıkarım → yorum), sonra sıradakiler; metindeki sırayla */
export function ucSoruSec(sorular, n = SORU_SAYISI) {
  const liste = Array.isArray(sorular) ? sorular : [];
  const secilen = new Set();
  for (const k of KATMAN_SIRASI) {
    const q = liste.find((x) => x.katman === k && !secilen.has(x));
    if (q && secilen.size < n) secilen.add(q);
  }
  for (const q of liste) if (secilen.size < n) secilen.add(q);
  return liste.filter((q) => secilen.has(q));
}

/** Sınıfın görünümleri: sınıf bandındaki liste, yoksa kademe tablosu (ilkokulda yalnız Boyanan); bilinmeyen ad atılır */
export function gorunumSecenekleri(sinif) {
  const l = kaybolanGorunumleri(sinif).filter((g) => Object.hasOwn(GORUNUMLER, g));
  return l.length ? l : ['boyanan'];
}
/** Geçerli görünüm: istenen sınıfa uygunsa o, değilse ayardaki varsayılan, o da değilse sınıfın ilki */
export function gorunumSec(istenen, sinif, ayar = AYAR) {
  const l = gorunumSecenekleri(sinif);
  return l.includes(istenen) ? istenen : l.includes(ayar.gorunum) ? ayar.gorunum : l[0];
}

/** Harf/saniye metni: 9,5 */
export const hpsMetni = (h) => sayiBicimle(h ?? 0, 1);

/**
 * Kaybolan Satırlar kayıtlarının özeti (aynı rekor kademesi). simdiki: bu turun { wpm, anlamaYuzde, eoh, harfSn, tarih } (henüz kaydedilmedi).
 * Döner: { enYuksek: { wpm, harfSn, tarih, simdiki }|null (anlama ≥%80 iken en yüksek hız), seri: son 10 tur [{ tarih, wpm, eoh }] }
 */
export function kaybolanOzeti(kayitlar, { kademeAdi = 'ortaokul', simdiki = null } = {}) {
  const kendi = (Array.isArray(kayitlar) ? kayitlar : [])
    .filter((k) => k?.egzersiz === 'oku-anla' && k.ekstra?.kaybolan && kayitKademesi(k) === (kademeAdi === 'ilkokul' ? 'ilkokul' : 'ortaokul'))
    .map((k) => ({ tarih: k.tarih, wpm: sayi(k.wpm), anlamaYuzde: sayi(k.anlamaYuzde), eoh: sayi(k.eoh), harfSn: sayi(k.ekstra.kaybolan.harfSn) ?? null, simdiki: false }));
  if (simdiki) kendi.push({ ...simdiki, simdiki: true });
  let enYuksek = null;
  for (const k of kendi) {
    if (k.wpm === undefined || !(k.anlamaYuzde >= KAYBOLAN_ESIKLERI.hizlan)) continue;
    if (!enYuksek || k.wpm > enYuksek.wpm || (k.wpm === enYuksek.wpm && k.simdiki)) enYuksek = k;
  }
  return {
    enYuksek: enYuksek && { wpm: enYuksek.wpm, harfSn: enYuksek.harfSn, tarih: enYuksek.tarih, simdiki: enYuksek.simdiki },
    seri: kendi.slice(-10).map((k) => ({ tarih: k.tarih, wpm: k.wpm ?? null, eoh: k.eoh ?? null })),
  };
}

// ---------- Öğrencinin hız kaydı (depo anahtarı kaybolan:<profilId>) ----------
// { surum 1, hps (sıradaki metnin harf/saniyesi) | null (önce ölçüm), gorunum | null, olcumTarih | null, guncelleme }
const anahtar = (id) => `kaybolan:${id}`;
const bellek = new Map(); // profil yoksa
const pidAl = (p) => p ?? etkinProfil()?.id ?? null;

export function kaybolanDurumu(profilId) {
  const id = pidAl(profilId);
  let ham = null;
  if (id) { try { ham = oku(anahtar(id), null); } catch { ham = null; } } else ham = bellek.get('') ?? null;
  const d = ham && typeof ham === 'object' && !Array.isArray(ham) ? ham : {};
  return {
    hps: hpsDuzelt(d.hps),
    gorunum: Object.hasOwn(GORUNUMLER, d.gorunum) ? d.gorunum : null,
    olcumTarih: typeof d.olcumTarih === 'string' ? d.olcumTarih : null,
  };
}

/** Kaydı günceller (parça: { hps?, gorunum?, olcumTarih? }). Döner: yazıldı mı */
export function kaybolanDurumuKaydet(parca = {}, profilId) {
  const id = pidAl(profilId);
  const yeni = { surum: 1, ...kaybolanDurumu(id), ...parca, guncelleme: new Date().toISOString() };
  yeni.hps = hpsDuzelt(yeni.hps);
  if (!id) { bellek.set('', yeni); return true; }
  try { return !!yaz(anahtar(id), yeni); } catch { return false; }
}

/** “Hızımı yeniden ölç”: sıradaki metin yeniden kendi hızında (ölçüm) okunur; görünüm seçimi kalır */
export const kaybolanSifirla = (profilId) => kaybolanDurumuKaydet({ hps: null, olcumTarih: null }, profilId);

// ---------- Görünüm ----------
// Solan: okunan kelime opaklığı AYAR.solmaMs içinde sıfıra iner. Silinen: okunan kelime hemen gizlenir. Boyanan: yazı kalır, okunan yer
// renklenir ve altı çizilir, etkin kelime çerçeveli (renk tek başına bilgi taşımaz). Hareketi azalt açıkken (solan, silinen) solma yok:
// satır bitince bütün satır birden gizlenir. Gizlenen kelime yer kaplamaya devam eder (satırlar kaymaz).
function gorunumKur(gruplar, ayar, gorunum) {
  const alan = okumaAlaniOlustur(gruplar, { ayar, etiket: `Okuma metni, Kaybolan Satırlar (${GORUNUMLER[gorunum].etiket.toLocaleLowerCase('tr-TR')})` });
  const { kok } = alan;
  kok.classList.add('okuma--kaybolan');
  kok.dataset.kaybolan = gorunum;
  kok.style.setProperty('--kaybolan-ms', `${AYAR.solmaMs}ms`);
  const satirAdimi = gorunum !== 'boyanan' && hareketAzaltilmisMi();
  if (satirAdimi) kok.dataset.adim = 'satir';
  const parcalar = [...kok.querySelectorAll('.okuma__grup')];
  let satirNo = null;
  let gizlenen = 0;

  // Her kelimenin satır numarası (ekrandaki üst kenarına göre)
  function satirlariHesapla() {
    const no = [];
    let ust = null;
    let n = -1;
    for (const p of parcalar) {
      const r = p.getClientRects()[0] ?? p.getBoundingClientRect();
      if (ust === null || Math.abs(r.top - ust) > r.height / 2) { n += 1; ust = r.top; }
      no.push(n);
    }
    return no;
  }
  const izleyici = satirAdimi && typeof ResizeObserver === 'function' ? new ResizeObserver(() => { satirNo = null; }) : null;
  izleyici?.observe(kok);

  return {
    kok,
    grupDegisti(grup, sira) {
      alan.vurgula(sira);
      if (!satirAdimi || !kok.isConnected) return;
      satirNo ??= satirlariHesapla();
      const s = satirNo[sira];
      while (gizlenen < sira && satirNo[gizlenen] < s) parcalar[gizlenen++].classList.add('okuma__grup--gizli');
    },
    ayarUygula(a) { alan.ayarUygula(a); satirNo = null; },
    kapat() { izleyici?.disconnect(); },
  };
}

const TANIM = Object.freeze({
  ad: 'kaybolan',
  etiket: 'Kaybolan Satırlar',
  sira: 5,
  aciklama: YONERGE,
  motor: 'tempolu',
  kontroller: [], // hız merdivenden gelir; sürgü ve gruplama yok
  gruplama: () => ({ grupTuru: 'kelime', grupBoyutu: 1 }),
  yavaslatOrani: AYAR.basamakOrani,
  yavaslatEtiketi: 'Biraz yavaşlat',
});

/** Görünüme göre mod tanımı (Oku ve Anla okuma sahnesine ve ayar önizlemesine verir) */
export function kaybolanTanimi(gorunum = AYAR.gorunum) {
  const g = Object.hasOwn(GORUNUMLER, gorunum) ? gorunum : 'solan';
  return Object.freeze({ ...TANIM, gorunum: g, okumaNotu: g === 'boyanan' ? BOYANAN_YONERGE : YONERGE, gorunumOlustur: (gr, a) => gorunumKur(gr, a, g) });
}

// ---------- Sonuç bölümü (Oku ve Anla sonuç ekranı) ----------
const kisaTarih = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? '—' : `${d.getDate()}.${d.getMonth() + 1}`; };

/** ozet: kaybolanOzeti çıktısı, eoh: bu turun EOH’si → section */
export function sonucBolumu({ ozet, eoh }) {
  const e = ozet?.enYuksek;
  const seri = ozet?.seri ?? [];
  const enYuksek = e
    ? el('p', {}, el('strong', { metin: 'Anlayarak okuduğum en yüksek hız: ' }),
      `dakikada ${e.wpm} kelime${e.harfSn ? ` (saniyede ${hpsMetni(e.harfSn)} harf)` : ''}${e.simdiki ? ' · bu okumada!' : ` · ${tarihMetni(e.tarih)}`}`)
    : el('p', {}, el('strong', { metin: 'Anlayarak okuduğum en yüksek hız: ' }), `henüz yok. Anlaman %${KAYBOLAN_ESIKLERI.hizlan} ve üstünde olduğunda burada görünür.`);
  const grafik = seri.length > 1 && cizgiGrafik({
    baslik: 'Kaybolan Satırlar: son okumaların',
    aciklama: 'Kendi önceki okumalarınla karşılaştırma',
    etiketler: seri.map((x) => kisaTarih(x.tarih)),
    uzunEtiketler: seri.map((x, i) => `${tarihMetni(x.tarih)} (${i + 1}. okuma)`),
    seriler: [{ etiket: 'Hız (kelime/dk)', degerler: seri.map((x) => x.wpm) }, { etiket: 'EOH', degerler: seri.map((x) => x.eoh) }],
    ozet: `Son ${seri.length} Kaybolan Satırlar okumasında hız ve Etkin Okuma Hızı`,
  });
  return el('section', { sinif: 'kaybolan-sonuc', 'aria-labelledby': 'kaybolan-sonuc-baslik' },
    el('h4', { id: 'kaybolan-sonuc-baslik', metin: 'Kaybolan Satırlar' }),
    enYuksek,
    el('p', { metin: `Bu okumada Etkin Okuma Hızın (EOH): ${eoh ?? 0}. Karşılaştırma yalnız kendi önceki okumalarınla.` }),
    grafik);
}

export default { ...TANIM, okumaNotu: YONERGE, gorunumOlustur: (gr, a) => gorunumKur(gr, a, gorunumSec(AYAR.gorunum, null)) };
