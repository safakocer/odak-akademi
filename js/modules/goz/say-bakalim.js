// Say Bakalım (S39b; çevrede sıralı sayma, görsel dikkat ve çevresel görme pratiği): öğrenci ortadaki “+”ya bakar; 8 deniz canlısı ve nesnesi (algi.js; her tür kendi rengiyle) alanın rastgele yerlerinde tek tek belirip kaybolur; yalnız istenen türün kaç kez göründüğünü sayar, sonda büyük tuşlu sayı panelinden (js/engine/sayi-paneli.js; klavyeyle de) seçer. 3 basamak: Yakın, Orta, Uzak (merkezden uzaklık ve 3/4/5 çeldirici türü). Hız simge/saniye, sabit kademelerle (goz-ayarlari.js HIZ_KADEMELERI; normal başlangıç 3, en çok 10: küçük simge istisnası): doğru sayılan dizide bir üst, yanlışta bir alt kademe; hedef sayısı da ±1. Gösterim kare eşzamanlı (flas.js siraliGoster), gerçek süre ölçülür. Ayar data/egzersiz-ayarlari/goz.json (say-bakalim), sınıfta açık basamaklar ve hız tavanı data/sinif-bantlari.json. Saf kısım dışa açık (tests.html 32)
import { el } from '../../core/ui.js';
import { odakla, duyur, hareketAzaltilmisMi } from '../../core/a11y.js';
import { sayiBicimle, sayi } from '../../core/utils.js';
import { modulKayitlari } from '../../core/metrics.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { denemeSayisi } from '../../engine/attention-core.js';
import { siraliGoster, kareSuresi } from '../../engine/flas.js';
import { svg, yuvarla, geriYaz, DENIZ_NESNELERI, denizNesnesiCiz } from '../../engine/algi.js';
import { sayiPaneli } from '../../engine/sayi-paneli.js';
import { gozAyari, gozSeviyeleri, SIMGE_HIZI, SIMGE_SINIRI, SIMGE_ARA_EN_AZ_MS, EN_KISA_FLAS_MS, HIZ_KADEMELERI, CELDIRICI_TUR_SINIRI, simgeZamani } from '../../engine/goz-ayarlari.js';

const AYAR = await gozAyari('say-bakalim'); // { deneme, baslangicHiz, basamaklar [3] { uzaklik, celdiriciTur, hedef, hiz { baslangic, en, enCok }, gorunme } }

// ---------- Saf kısım: simgeler, yerleşim, dizi, merdiven ----------
/** Bu oyunun canlıları ve nesneleri (algi.js DENIZ_NESNELERI) */
export const TURLER = Object.freeze(['deniz-yildizi', 'balik', 'marti', 'deniz-kabugu', 'yengec', 'ahtapot', 'kaplumbaga', 'yelkenli']);
/** Her türün kendi rengi (exercise.css .egz içindeki --sb-renk-* değişkenleri; kırmızı ve doygun mercan yok: küçük simge istisnası). Şekiller de farklı, renk tek başına ayırt ettirmez */
export const SAY_RENKLERI = Object.freeze(Object.fromEntries(TURLER.map((t) => [t, `var(--sb-renk-${t})`])));
/** “Hareketi azalt” açıkken başlangıç hızı en çok bu (simge/sn) */
export const HAREKET_AZALT_HIZI = 2;
/** Ortadaki “+” işaretinin kapladığı kare (px); simge bunun üstüne gelmez */
export const ARTI_PX = 28;
/** Art arda iki simgenin merkezleri arası en az boy × bu kadar (aynı yer tekrar etmez) */
export const ARDISIK_ARALIK = 1.3;
const KENAR = 6; // sahne kenarından boşluk (px)
const MERKEZ_PAYI = 4; // simge ile “+” arasında en az boşluk (px)

const sinirla = (v, en, enCok) => Math.min(enCok, Math.max(en, v));
const tamSec = (r, en, enCok) => en + Math.floor(r() * (enCok - en + 1));
const karistir = (dizi, r) => { const d = [...dizi]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
const buyukBas = (m) => (m ? `${m.charAt(0).toLocaleUpperCase('tr-TR')}${m.slice(1)}` : m);

/** Hız yazısı: 3.5 → “3,5” */
export const hizMetni = (h) => sayiBicimle(h, 1);
/** [en, enCok] içindeki kademeler (HIZ_KADEMELERI + en ve enCok) */
export const hizKademeleri = (en = SIMGE_HIZI.en, enCok = SIMGE_HIZI.enCok) => [...new Set([en, ...HIZ_KADEMELERI, enCok])].filter((k) => k >= en && k <= enCok).sort((a, b) => a - b);
/** Bir üst kademe (enCok’u aşmaz) */
export const hizArtir = (h, enCok = SIMGE_HIZI.enCok, en = SIMGE_HIZI.en) => hizKademeleri(en, enCok).find((k) => k > h) ?? Math.min(h, enCok);
/** Bir alt kademe (en’in altına inmez) */
export const hizAzalt = (h, en = SIMGE_HIZI.en, enCok = SIMGE_HIZI.enCok) => hizKademeleri(en, enCok).filter((k) => k < h).at(-1) ?? Math.max(h, en);
// Hızı kademeye oturtur (eşit ya da hemen altındaki kademe)
const kademeyeOtur = (h, en, enCok) => { const l = hizKademeleri(en, enCok); return l.filter((k) => k <= h).at(-1) ?? l[0]; };

/** Simge boyu (px): her basamakta aynı; en çok 96 px, boy × boy alanın %5’inden küçük, sahnenin kısa kenarının %28’ini aşmaz (telefonda yaklaşık 60, PC’de 96 px) */
export function simgeBoyutu({ genislik: W, yukseklik: H }) {
  const alanSiniri = Math.sqrt(SIMGE_SINIRI.alanOrani * W * H) * 0.95;
  return Math.max(8, Math.floor(Math.min(SIMGE_SINIRI.enCokPx, alanSiniri, Math.min(W, H) * SIMGE_SINIRI.kisaKenarOrani)));
}

// Elipsin a açısındaki yarıçapı (yarı eksenler ax, ay)
const elipsYaricapi = (ax, ay, a) => (ax * ay) / Math.hypot(ay * Math.cos(a), ax * Math.sin(a));

/**
 * Sıradaki simgenin yeri (px; sahnenin sol üstü 0,0). uzaklik [en, enCok]: 0 “+”nın hemen yanı, 1 sahnenin kenarı (elips).
 * “+”nın üstüne gelmez; öncekiyle aynı yere gelmez (merkezler arası en az boy × 1,3). Döner: { x, y, u }
 */
export function yerSec({ genislik: W, yukseklik: H, boyut: s, uzaklik: [ua, ub], onceki = null }, r = Math.random) {
  const cx = W / 2;
  const cy = H / 2;
  const ax = Math.max(1, W / 2 - s / 2 - KENAR);
  const ay = Math.max(1, H / 2 - s / 2 - KENAR);
  const m = s / 2 + ARTI_PX / 2 + MERKEZ_PAYI; // “+”dan en az uzaklık
  const nokta = (u, a) => {
    const R = elipsYaricapi(ax, ay, a);
    const d = m + u * Math.max(0, R - m);
    return { x: yuvarla(cx + d * Math.cos(a)), y: yuvarla(cy + d * Math.sin(a)), u: Math.round(u * 100) / 100 };
  };
  const uzakMi = (p) => !onceki || Math.hypot(p.x - onceki.x, p.y - onceki.y) >= s * ARDISIK_ARALIK;
  for (let k = 0; k < 60; k++) {
    const p = nokta(ua + r() * (ub - ua), r() * 2 * Math.PI);
    if (uzakMi(p)) return p;
  }
  // Bulunamazsa: öncekinin karşı yönünde, bandın dış ucunda
  const a = onceki ? Math.atan2(onceki.y - cy, onceki.x - cx) + Math.PI : 0;
  return nokta(ub, a);
}

/** Türün Türkçe adları: { ad (“balık”), cogul (“balıkları”), soru (“Kaç balık gördün?”) } */
export function turAdi(tur) {
  const n = DENIZ_NESNELERI[tur];
  return { ad: n.ad, cogul: n.belirtme, soru: `Kaç ${n.ad} gördün?` };
}

/** Dizinin hedefi ve çeldirici türleri (en az 3, hepsi hedeften farklı) → { hedef, celdiriciler [tür], istem } */
export function hedefSec(celdiriciTur, r = Math.random) {
  const sira = karistir(TURLER, r);
  const n = sinirla(Math.round(celdiriciTur), CELDIRICI_TUR_SINIRI[0], Math.min(CELDIRICI_TUR_SINIRI[1], TURLER.length - 1));
  return { hedef: sira[0], celdiriciler: sira.slice(1, 1 + n), istem: `${buyukBas(turAdi(sira[0]).cogul)} say` };
}

/**
 * Bir dizi. girdi: { celdiriciTur, sayi (hedef sayısı), uzaklik [en, enCok], sahne { genislik, yukseklik }, secim? (hedefSec sonucu) }; r: 0-1 rastgele (testte tohumlu).
 * Çeldirici sayısı hedef sayısının yaklaşık 1-1,5 katı, her çeldirici türünden en az bir tane. Döner: { hedef, celdiriciler, istem, sayi, boyut, ogeler [{ tur, hedef (bool), x, y, u, ayna }] }
 */
export function diziUret({ celdiriciTur, sayi: n, uzaklik, sahne, secim = null }, r = Math.random) {
  const sec = secim ?? hedefSec(celdiriciTur, r);
  const m = Math.max(sec.celdiriciler.length, Math.round(n * (1 + 0.5 * r())));
  const liste = [
    ...Array.from({ length: n }, () => ({ tur: sec.hedef, hedef: true })),
    ...Array.from({ length: m }, (_, k) => ({ tur: sec.celdiriciler[k % sec.celdiriciler.length], hedef: false })),
  ];
  const boyut = simgeBoyutu(sahne);
  let onceki = null;
  const ogeler = karistir(liste, r).map((o) => {
    const p = yerSec({ ...sahne, boyut, uzaklik, onceki }, r);
    onceki = p;
    return { ...o, ...p, ayna: o.tur === 'balik' || o.tur === 'marti' ? r() < 0.5 : false }; // canlı sağa ya da sola bakabilir
  });
  return { ...sec, sayi: ogeler.filter((o) => o.tur === sec.hedef).length, boyut, ogeler };
}

/** Dizi denetimi: { sayiDogru, merkez (“+”ya çakışan yok), ardisik (art arda aynı yer yok), icinde (sahneden taşan yok), boyutUygun (≤96 px, alanın %5’inden küçük), bantta (uzaklık aralıkta), celdiriciTurleri (en az 3, hedeften farklı) } */
export function diziDenetle(d, { genislik: W, yukseklik: H }, uzaklik = [0, 1]) {
  const cx = W / 2;
  const cy = H / 2;
  const o = d.ogeler;
  const s = d.boyut;
  const cTurleri = new Set(o.filter((x) => !x.hedef).map((x) => x.tur));
  return {
    sayiDogru: o.filter((x) => x.hedef).length === d.sayi && o.filter((x) => x.tur === d.hedef).length === d.sayi,
    merkez: o.every((x) => Math.hypot(x.x - cx, x.y - cy) >= s / 2 + ARTI_PX / 2 - 0.5),
    ardisik: o.every((x, i) => !i || Math.hypot(x.x - o[i - 1].x, x.y - o[i - 1].y) >= s * ARDISIK_ARALIK - 0.5),
    icinde: o.every((x) => x.x - s / 2 >= 0 && x.y - s / 2 >= 0 && x.x + s / 2 <= W && x.y + s / 2 <= H),
    boyutUygun: s <= SIMGE_SINIRI.enCokPx && s ** 2 < SIMGE_SINIRI.alanOrani * W * H,
    bantta: o.every((x) => x.u >= uzaklik[0] - 0.01 && x.u <= uzaklik[1] + 0.01),
    celdiriciTurleri: cTurleri.size >= CELDIRICI_TUR_SINIRI[0] && !cTurleri.has(d.hedef) && cTurleri.size === d.celdiriciler.length,
  };
}

/** Bir dizinin zamanlaması: her simge { gosterMs, araMs } (görünme en az 50 ms, boşluk en az bir kare; aynı anda tek simge) */
export function diziZamani(hiz, oran, adet) {
  const z = simgeZamani(hiz, oran);
  const gosterMs = Math.max(EN_KISA_FLAS_MS, z.gorunurMs);
  const araMs = Math.max(SIMGE_ARA_EN_AZ_MS, Math.round(z.aralikMs - gosterMs));
  return Array.from({ length: adet }, () => ({ gosterMs, araMs }));
}

/**
 * Turun başlangıç hızı. sonHiz: aynı basamaktaki son kaydın hızı (yoksa undefined); basamakHiz { baslangic, en, enCok }; ustHiz: kayıt yokken başlangıç (bant ya da genel ayar, vars. 3);
 * hizTavani: sınıf bandının en yüksek hızı. Kayıt yoksa min(basamak başlangıcı, ustHiz); kayıt varsa son hızın bir kademe altı ama bu başlangıçtan aşağı değil; “Hareketi azalt”ta en çok 2. Sonuç bir kademedir.
 */
export function baslangicHizi({ sonHiz, basamakHiz, ustHiz, hizTavani = SIMGE_HIZI.enCok, hareketAzalt = false }) {
  const en = Math.max(SIMGE_HIZI.en, basamakHiz.en);
  const tavan = Math.max(en, Math.min(SIMGE_HIZI.enCok, basamakHiz.enCok, hizTavani));
  const ilk = Math.min(basamakHiz.baslangic, ustHiz ?? Infinity);
  let h = Number.isFinite(sonHiz) ? Math.max(ilk, hizAzalt(sonHiz, en, tavan)) : ilk;
  h = kademeyeOtur(sinirla(h, en, tavan), en, tavan);
  return hareketAzalt ? kademeyeOtur(Math.max(en, Math.min(h, HAREKET_AZALT_HIZI)), en, tavan) : h;
}

/**
 * Turun merdiveni. basamak: { hedef [en, enCok], hiz { en, enCok } }; baslangicHiz; hizTavani (sınıf bandı).
 * Doğru: bir üst hız kademesi, hedef tavanı +1. Yanlış: bir alt kademe, hedef tavanı −1. Uzaklık basamakta sabit.
 * Döner: { hiz, tavan, hizTavani, kademe (1’den), kademeSayisi, gecmis, siradaki(r) → sayı, sonuc(dogru, { sayi, cevap, sapmaMs }), enYuksekHatasiz() }
 */
export function sayMerdiveni({ hedef: [en, enCok], hiz }, { baslangicHiz, hizTavani = SIMGE_HIZI.enCok } = {}) {
  const hEn = Math.max(SIMGE_HIZI.en, hiz.en);
  const hTavan = Math.max(hEn, Math.min(SIMGE_HIZI.enCok, hiz.enCok, hizTavani));
  const kademeler = hizKademeleri(hEn, hTavan);
  let h = kademeyeOtur(sinirla(baslangicHiz ?? hiz.baslangic, hEn, hTavan), hEn, hTavan);
  let tavan = Math.min(enCok, en + 2);
  let son = null;
  const gecmis = [];
  return {
    get hiz() { return h; },
    get tavan() { return tavan; },
    get hizTavani() { return hTavan; },
    get kademe() { return kademeler.indexOf(h) + 1; },
    get kademeSayisi() { return kademeler.length; },
    get gecmis() { return gecmis.map((g) => ({ ...g })); },
    siradaki(r = Math.random) {
      const alt = Math.max(en, tavan - 2);
      let n = tamSec(r, alt, tavan);
      for (let i = 0; i < 10 && n === son && tavan > alt; i++) n = tamSec(r, alt, tavan); // aynı sayı art arda gelmesin
      son = n;
      return n;
    },
    sonuc(dogru, { sayi, cevap, sapmaMs } = {}) {
      gecmis.push({ hiz: h, sayi, cevap, dogru: !!dogru, sapmaMs });
      if (dogru) { h = hizArtir(h, hTavan, hEn); tavan = Math.min(enCok, tavan + 1); } else { h = hizAzalt(h, hEn, hTavan); tavan = Math.max(en, tavan - 1); }
    },
    enYuksekHatasiz: () => enYuksekHatasiz(gecmis),
  };
}

/** “Hatasız saydığım en yüksek hız”: doğru sayılan dizilerin en yüksek hızı ya da null */
export function enYuksekHatasiz(gecmis) {
  const d = gecmis.filter((g) => g.dogru).map((g) => g.hiz);
  return d.length ? Math.max(...d) : null;
}

// ---------- Çizim ----------
function simgeKutusu(tur, boy = 48) {
  return svg('svg', { viewBox: '-6 -6 112 112', class: 'sb-simge-kutu', width: boy, height: boy, 'aria-hidden': 'true', focusable: 'false' },
    denizNesnesiCiz(tur, { boyut: 100, sinif: 'algi-sekil', renk: SAY_RENKLERI[tur] }));
}

// Açıklamadaki görsel örnek: ortada “+”, köşede küçük bir balık
function ornekCizim() {
  return svg('svg', { viewBox: '0 0 40 40', class: 'sb-ornek', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: 'M18 12h4v6h6v4h-6v6h-4v-6h-6v-4h6z', class: 'sb-ornek__arti' }),
    denizNesnesiCiz('balik', { x: 32, y: 8, boyut: 12, sinif: 'algi-sekil', renk: SAY_RENKLERI.balik }));
}

// ---------- Egzersiz tanımı ----------
const dakikaTahmini = (n) => Math.max(1, Math.round((n * 20) / 60));

export default {
  modul: 'goz',
  egzersiz: 'say-bakalim',
  ad: 'Say Bakalım',
  ikon: 'cevre',
  kisaAciklama: 'Ortadaki artıya bak; çevrede tek tek beliren deniz canlılarından yalnız istenenleri say. Bu bir görsel dikkat ve çevresel görme çalışmasıdır.',
  nasil: [
    'Önce hangi canlıyı sayacağın büyük gösterilir. Hazır olunca Başla’ya bas.',
    'Gözün ortadaki artıda kalsın. Canlılar çevrede tek tek belirip kaybolur; yalnız istenenleri içinden say.',
    'Dizi bitince kaç tane gördüğünü büyük tuşlardan ya da klavyeden seç. Doğru saydıkça canlılar biraz daha sık belirir.',
  ],
  seviyeler: gozSeviyeleri('say-bakalim', AYAR),
  etiketler: { dogru: 'Doğru dizi', yanlis: 'Farklı sayı' },
  puanEtiketi: 'Hatasız saydığım en yüksek hız',
  puanAciklama: 'Saniyede beliren simge. Doğru saydığın dizilerin en hızlısı; yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  puanBicimle: (n) => hizMetni(sayi(n) ?? 0),
  sonrakiHedef: (p) => (p > 0 && p < SIMGE_HIZI.enCok ? hizArtir(p) : null),
  alanEtiketi: 'Say Bakalım alanı. Önce sayılacak canlı yazılır; Başla’dan sonra canlılar ortadaki artının çevresinde tek tek belirir. Dizi bitince sayıyı büyük tuşlarla ya da klavyedeki rakamlarla gir (10 için 0).',
  ornek: () => ornekListesi([
    { cizim: ornekCizim(), metin: 'Gözün ortadaki artıda kalsın' },
    { cizim: simgeKutusu('balik', 40), metin: 'Balıklar tek tek belirir; içinden say' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: '4' }), metin: 'Sonda kaç tane gördüğünü seç' },
  ]),
  sureNotuYaz: ({ seviye }) => {
    const n = seviye?.deneme ?? AYAR.deneme;
    return `${n} dizi, yaklaşık ${dakikaTahmini(n)} dakika. Gözün yorulursa duraklat; dizi aralarında dinlenebilirsin.${hareketAzaltilmisMi() ? ` “Hareketi azalt” açık: diziler en çok saniyede ${HAREKET_AZALT_HIZI} simgeyle başlar.` : ''}`;
  },

  baslat(ctx) {
    const { alan, seviye: s, bant } = ctx;
    const toplam = denemeSayisi(ctx, AYAR.deneme);
    const hizTavani = Math.min(s.hiz.enCok, sayi(bant?.enCokHiz) ?? Infinity);
    const sonKayit = ctx.alistirma ? null : modulKayitlari('goz', { egzersiz: 'say-bakalim' }).filter((k) => k.zorluk === ctx.zorluk && Number.isFinite(k.ekstra?.sonHiz)).at(-1);
    const hareketAzalt = hareketAzaltilmisMi();
    const baslangic = baslangicHizi({ sonHiz: sonKayit?.ekstra.sonHiz, basamakHiz: s.hiz, ustHiz: sayi(bant?.baslangicHiz) ?? AYAR.baslangicHiz, hizTavani, hareketAzalt });
    const merdiven = sayMerdiveni(s, { baslangicHiz: baslangic, hizTavani });
    Object.assign(ctx.ekstra, { celdiriciTur: s.celdiriciTur, uzaklik: [...s.uzaklik], baslangicHiz: merdiven.hiz, hizTavani: merdiven.hizTavani, ...(hareketAzalt ? { hareketAzalt: true } : {}) });
    alan.classList.add('flas-alan', 'sb-alan');

    // Hedef kartı (her diziden önce)
    const durumEl = el('p', { sinif: 'flas-durum' });
    const hedefBaslik = el('h3', { id: 'sb-hedef-baslik', sinif: 'sb-hedef__baslik' });
    const hedefSimge = el('div', { sinif: 'sb-hedef__simgeler', 'aria-hidden': 'true' });
    const saymaListe = el('ul', { sinif: 'sb-hedef__sayma', 'aria-label': 'Bunları sayma' });
    const basla = el('button', { type: 'button', sinif: 'btn btn--birincil btn--buyuk sb-basla', metin: 'Başla' });
    const hedefKart = el('section', { sinif: 'sb-hedef', 'aria-labelledby': 'sb-hedef-baslik', hidden: true },
      hedefBaslik, hedefSimge,
      el('div', { sinif: 'sb-hedef__sayma-kutu' }, el('p', { sinif: 'sb-not', metin: 'Bunları sayma:' }), saymaListe),
      el('p', { sinif: 'sb-not', metin: 'Gözün ortadaki artıda kalsın; başını oynatma.' }),
      basla);
    // Sahne: zemin hiç değişmez; aynı anda en çok bir simge
    const arti = el('span', { sinif: 'flas-odak sb-arti', metin: '+' });
    const svgKok = svg('svg', { class: 'sb-svg', 'aria-hidden': 'true', focusable: 'false' });
    const sahne = el('div', { sinif: 'flas-sahne sb-sahne', 'aria-hidden': 'true', hidden: true }, svgKok, arti);
    const sayacEl = el('p', { sinif: 'sb-sayac', hidden: true });
    const soru = el('div', { sinif: 'flas-soru', hidden: true });
    const geri = el('p', { sinif: 'flas-geri algi-geri', 'aria-live': 'polite' });
    const yavasDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil', metin: 'Diziyi yavaş göster' });
    const sonrakiDugme = el('button', { type: 'button', sinif: 'btn btn--birincil', metin: 'Sıradaki dizi' });
    const sonrasi = el('div', { sinif: 'sb-sonrasi', hidden: true },
      el('div', { sinif: 'sb-eylemler' }, yavasDugme, sonrakiDugme),
      el('p', { sinif: 'sb-not', metin: 'Yavaş tekrar kaydedilmez, puanı etkilemez.' }));
    alan.append(durumEl, hedefKart, sahne, sayacEl, soru, geri, sonrasi);

    let tamam = 0;
    let bekleyen = null; // { secim, sayi }
    let sonDizi = null; // { d, hiz }
    let panel = null;
    const sapmalar = [];

    const durumYaz = () => { durumEl.textContent = `Dizi ${Math.min(tamam + 1, toplam)} / ${toplam} · Hız: saniyede ${hizMetni(merdiven.hiz)} simge`; };
    const gizle = (...l) => l.forEach((x) => { x.hidden = true; });

    function bitir() {
      const g = merdiven.gecmis;
      const ort = (l) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10 : null);
      Object.assign(ctx.ekstra, {
        dizi: g.length, sonHiz: merdiven.hiz, enYuksekHiz: merdiven.enYuksekHatasiz(),
        ortHedef: ort(g.map((x) => x.sayi)), sapmaMs: ort(sapmalar), kareMs: Math.round(kareSuresi() * 10) / 10,
        gecmis: g.map((x) => [x.hiz, x.sayi, x.cevap, x.dogru ? 1 : 0]),
      });
      ctx.bitir();
    }

    // 1) Sayılacak canlı büyük gösterilir
    function hedefGoster() {
      if (tamam >= toplam) { bitir(); return; }
      bekleyen ??= { secim: hedefSec(s.celdiriciTur), sayi: merdiven.siradaki() };
      const { secim } = bekleyen;
      panel = null;
      gizle(sahne, soru, sonrasi, sayacEl);
      geriYaz(geri, null, '');
      durumYaz();
      hedefBaslik.textContent = secim.istem;
      hedefSimge.replaceChildren(el('span', { sinif: 'sb-hedef__simge' }, simgeKutusu(secim.hedef, 96)));
      saymaListe.replaceChildren(...secim.celdiriciler.map((c) => el('li', {}, simgeKutusu(c, 36), el('span', { metin: turAdi(c).ad }))));
      hedefKart.hidden = false;
      basla.focus({ preventScroll: true });
      hedefKart.scrollIntoView?.({ block: 'nearest' });
    }

    // 2) Sahne ölçülür, dizi kurulur, kısa geri sayım
    function diziBaslat() {
      if (!ctx.aktifMi() || hedefKart.hidden) return;
      hedefKart.hidden = true;
      sahne.hidden = false;
      odakla(alan, { kaydir: false });
      const k = sahne.getBoundingClientRect();
      const olcu = { genislik: Math.max(200, Math.round(k.width) || 320), yukseklik: Math.max(160, Math.round(k.height) || 240) };
      const d = diziUret({ celdiriciTur: s.celdiriciTur, uzaklik: s.uzaklik, ...bekleyen, sahne: olcu });
      svgKok.setAttribute('viewBox', `0 0 ${olcu.genislik} ${olcu.yukseklik}`);
      svgKok.replaceChildren(...d.ogeler.map((o) => denizNesnesiCiz(o.tur, { x: o.x, y: o.y, boyut: d.boyut, ayna: o.ayna, sinif: 'algi-sekil sb-simge', renk: SAY_RENKLERI[o.tur] })));
      sonDizi = { d, hiz: merdiven.hiz };
      let kalan = 3;
      const say = () => {
        if (kalan === 0) { arti.textContent = '+'; ctx.sonra(() => oynat(false), 450); return; }
        arti.textContent = String(kalan);
        kalan -= 1;
        ctx.sonra(say, 650);
      };
      say();
    }

    // 3) Simgeler tek tek (yavaş: kaydedilmeyen tekrar, sayaçlı)
    async function oynat(yavas) {
      const { d, hiz } = sonDizi;
      const oran = s.gorunme;
      const h = yavas ? Math.max(SIMGE_HIZI.en, Math.min(HAREKET_AZALT_HIZI, hiz / 2)) : hiz;
      const yollar = [...svgKok.children];
      let sayilan = 0;
      const sayacYaz = () => { sayacEl.textContent = `Sayılan: ${sayilan}`; };
      if (yavas) { sayacEl.hidden = false; sayacYaz(); } else duyur('Dizi başladı.');
      const r = await siraliGoster(diziZamani(h, oran, d.ogeler.length), {
        aktifMi: ctx.aktifMi,
        goster: (i) => { yollar[i].classList.add('sb-simge--gorunur'); if (yavas && d.ogeler[i].hedef) { sayilan += 1; sayacYaz(); } },
        gizle: (i) => yollar[i].classList.remove('sb-simge--gorunur'),
      });
      if (yavas) {
        sahne.hidden = true;
        sonrasi.hidden = false;
        sonrakiDugme.focus({ preventScroll: true });
        return;
      }
      if (r.iptal) { ctx.sonra(hedefGoster, 300); return; } // duraklatıldı: dizi sayılmaz, aynı istemle yeniden
      duyur('Dizi bitti.');
      const hedefMs = diziZamani(h, oran, 1)[0].gosterMs;
      const sapma = r.olcum.length ? r.olcum.reduce((t, o) => t + Math.abs(o.gorunurMs - hedefMs), 0) / r.olcum.length : 0;
      ctx.sonra(() => sor(d, Math.round(sapma * 10) / 10), 300);
    }

    // 4) Sayı paneli
    function sor(d, sapmaMs) {
      sahne.hidden = true;
      const enCok = s.hedef[1] <= 10 ? Math.min(10, Math.max(6, s.hedef[1] + 2)) : null; // en çok 10: tek dokunuşlu tuşlar (en büyük sayıyı ele vermesin diye 2 fazla), üstü tuş takımı
      panel = sayiPaneli({
        baslik: turAdi(d.hedef).soru, enCok,
        secince: (c) => { if (!ctx.aktifMi()) return false; yanitla(d, c, sapmaMs); return true; },
      });
      soru.replaceChildren(panel.kok);
      soru.hidden = false;
      panel.odakla();
    }

    function yanitla(d, cevap, sapmaMs) {
      const dogru = cevap === d.sayi;
      panel.isaretle(cevap, dogru, d.sayi);
      merdiven.sonuc(dogru, { sayi: d.sayi, cevap, sapmaMs });
      sapmalar.push(sapmaMs);
      if (dogru) ctx.dogru(); else ctx.yanlis();
      tamam += 1;
      bekleyen = null;
      const ad = turAdi(d.hedef).ad;
      geriYaz(geri, dogru ? 'dogru' : 'yanlis', dogru
        ? `Doğru: ${d.sayi} ${ad}.`
        : `Bu sefer ${d.sayi} ${ad} vardı, sen ${cevap} dedin. Bir sonrakinde gözün ortadaki artıda kalsın.`);
      sonrakiDugme.textContent = tamam >= toplam ? 'Sonucu gör' : 'Sıradaki dizi';
      ctx.sonra(() => { sonrasi.hidden = false; sonrakiDugme.focus({ preventScroll: true }); sonrasi.scrollIntoView?.({ block: 'nearest' }); }, 400);
    }

    basla.addEventListener('click', diziBaslat);
    yavasDugme.addEventListener('click', () => {
      if (!ctx.aktifMi() || sonrasi.hidden || !sonDizi) return;
      gizle(sonrasi, soru);
      sahne.hidden = false;
      odakla(alan, { kaydir: false });
      ctx.sonra(() => oynat(true), 400);
    });
    sonrakiDugme.addEventListener('click', () => { if (ctx.aktifMi() && !sonrasi.hidden) hedefGoster(); });
    alan.addEventListener('keydown', (e) => { if (!soru.hidden) panel?.tus(e); });
    hedefGoster();
  },

  degerlendir({ ekstra: e, dogru, yanlis }) {
    const hm = (h) => (Number.isFinite(h) ? `${hizMetni(h)} simge/sn` : '-');
    const satirlar = [
      ['Başlangıç hızı', hm(e.baslangicHiz)],
      ['Son hız', hm(e.sonHiz)],
      ['Ortalama hedef sayısı', Number.isFinite(e.ortHedef) ? sayiBicimle(e.ortHedef, 1) : '-'],
      ['Gösterim sapması (ort.)', Number.isFinite(e.sapmaMs) ? `${sayiBicimle(e.sapmaMs, 1)} ms` : '-'],
    ];
    const g = Array.isArray(e.gecmis) ? e.gecmis : [];
    const ek = g.length > 0 && el('section', { sinif: 'sb-sonuc', 'aria-labelledby': 'sb-sonuc-baslik' },
      el('h4', { id: 'sb-sonuc-baslik', metin: 'Dizilere göre' }),
      el('ol', { sinif: 'sb-sonuc__liste' }, g.map(([h, say, cevap, d]) => el('li', { 'data-tam': d ? 'evet' : 'hayir' },
        el('strong', { metin: `${hizMetni(h)} simge/sn` }),
        el('span', { metin: d ? `✓ ${say}` : `• ${say} (sen ${cevap})` })))),
      el('p', { sinif: 'sb-not', metin: 'Her dizinin hızı ve sayısı. Bir sonraki hedef: aynı hızda bir dizi daha hatasız saymak.' }));
    return { puan: dogru + yanlis ? (e.enYuksekHiz ?? 0) : 0, satirlar, ek: ek || null };
  },
};
