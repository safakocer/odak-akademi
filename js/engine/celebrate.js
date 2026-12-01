// Kutlamalar: kutla() profesyonel görünümün kısa konfetisi (yalnız rekor ya da hedef varken; değişmedi); S28: çocuk görünümünde kutlama ekranı.
// S30: hareket ilk 1,5 sn’de biter, alttaki çubuk kalan süreyi gösterir, sekme arka plandayken süre durur. S35b: kurs bitişi en öncelikli tür. S50: seviye kutlamasında yeni seviyenin ikonu.
// S56: “ödül sırası” (odulKartlari + odulGoster): iki görünümde de seviye, Kaptan Yıldızı ve rozet kartları arka arkaya (kurs > seviye > rozetler, en çok 3 rozet kartı).
// Seviye kartında çubuk önceki yüzdeden dolar, eski seviye ikonu dönerek yenisine dönüşür; rozet kartında rozet mühür gibi oturur, üstünden tek bir parıltı geçer.
// Her kart ODUL_KART_MS görünür (hareket ilk ODUL_HAREKET_MS içinde biter); dokunma ya da tuş sıradakine geçer, Esc hepsini kapatır (egzersizi kapatmaz).
// Kartlarda Fener yok (kullanıcı kararı). Profesyonel görünümde sade kart (konfeti ve ışın yok); çocukta konfeti, ışınlar ve renkli kart. “Hareketi azalt” açıkken kartlar son hâlleriyle, hareketsiz gösterilir.
// Katman ekran okuyucuya gizlidir: seviye ve rozet bilgisi sonuç ekranının metninde ve çerçevenin duyurusunda. Stil: css/components.css .odul* (sade), css/cocuk.css (çocuk).
import { hareketAzaltilmisMi } from '../core/a11y.js';
import { el, spriteIkon } from '../core/ui.js';
import { sesCal } from '../core/sound.js';
import { seviyeIkonu } from './seviye-ikonlari.js';

const RENKLER = ['var(--renk-gunes)', 'var(--renk-birincil)', 'var(--renk-vurgu)', 'var(--renk-bilgi)']; // yalnız tokens.css belirteçleri
const SURE_MS = 1900; // en uzun parça: gecikme + düşüş
const rastgele = (en, enCok) => en + Math.random() * (enCok - en);

/**
 * Kapsayıcının üstünde kısa konfeti gösterir (stil: css/exercise.css, .kutlama).
 * Çizildiyse true, hareket azaltılmışsa false döner.
 */
export function kutla(kapsayici = document.body, { adet = 40 } = {}) {
  if (!kapsayici || hareketAzaltilmisMi()) return false;
  const katman = document.createElement('div');
  katman.className = 'kutlama';
  katman.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < adet; i++) {
    const parca = document.createElement('span');
    parca.className = 'kutlama__parca';
    parca.style.cssText = `--x:${rastgele(2, 98)}%;--kayma:${rastgele(-60, 60)}px;--donus:${rastgele(-540, 540)}deg;`
      + `--gecikme:${rastgele(0, 350)}ms;--sure:${rastgele(1100, 1550)}ms;--renk:${RENKLER[i % RENKLER.length]}`;
    katman.append(parca);
  }
  kapsayici.append(katman);
  setTimeout(() => katman.remove(), SURE_MS + 300);
  return true;
}

// ---------- S56: Ödül sırası (S28 çocuk kutlama ekranının yerine; iki görünümde) ----------
export const ODUL_KART_MS = 3000; // S56: bir kartın görünür kalma süresi (S30’da tek ekran 4 sn); CSS --odul-ms bu değerden yazılır
export const ODUL_HAREKET_MS = 1500; // dolum, dönüşüm, mühür, ışınlar ve konfeti bu süre içinde biter (css süreleriyle uyumlu)
export const ROZET_KART_EN_COK = 3; // fazlası son rozet kartında “+N rozet daha”
const KONFETI_RENKLERI = ['kirmizi', 'sari', 'yesil', 'mavi', 'mor', 'pembe', 'turuncu', 'turkuaz']; // css/cocuk.css --ck-*
const SEKILLER = ['serit', 'daire', 'yildiz'];

/** S35b: kurs bitişi kutlamasında konfeti sayısı (çocuk görünümü; normal kutlamada 36) */
export const KURS_KUTLAMA_ADET = 48;

/**
 * Sonuçtan kutlama türünü seçer (öncelik: S35b kurs > rozet > seviye > rekor > hedef). Kutlanacak bir şey yoksa null.
 * kazanim: motivasyon.kazanimAl() çıktısı ya da null. S35b kurs: { gunSayisi?, rozet? { ad, ikon } } (kurs bitince; rozet çip olarak eklenir).
 * Döner: { tur, baslik, alt, ikon, ekler[], seviye? {no, denizSira, deniz, kaptan} (S50: seviye kutlamasında ikon için) } | null
 */
export function kutlamaSec({ yeniRekor = false, kazanim = null, kurs = null } = {}) {
  const liste = [];
  if (kurs) {
    liste.push({ tur: 'kurs', baslik: 'Kursu tamamladın!', kisa: 'Kurs tamam',
      alt: `${kurs.gunSayisi ?? 21} günlük yolu bitirdin.`, ikon: 'takvim' });
    if (kurs.rozet?.ad) liste.push({ tur: 'rozet', kisa: `Rozet: ${kurs.rozet.ad}` });
  }
  const rozetler = kazanim?.yeniRozetler ?? [];
  if (rozetler.length) {
    liste.push({ tur: 'rozet', baslik: rozetler.length > 1 ? 'Yeni rozetler!' : 'Yeni rozet!', kisa: 'Yeni rozet',
      alt: rozetler.map((r) => r.ad).join(', '), ikon: rozetler[0].ikon || 'onay' });
  }
  if (kazanim?.seviyeAtladi) {
    const sv = kazanim.seviye;
    liste.push({ tur: 'seviye', baslik: `Seviye ${sv.seviye}!`, kisa: 'Yeni seviye', alt: sv.unvan, ikon: 'isik',
      seviye: { no: sv.seviye, denizSira: sv.denizSira, deniz: sv.deniz, kaptan: sv.kaptan?.yildiz ?? 0 } }); // S50
  }
  if (yeniRekor) liste.push({ tur: 'rekor', baslik: 'Yeni kişisel rekor!', kisa: 'Kişisel rekor', alt: 'Kendi en iyi sonucunu geçtin.', ikon: 'hedef' });
  if (kazanim?.hedefYeni) liste.push({ tur: 'hedef', baslik: 'Günlük hedef tamam!', kisa: 'Günlük hedef', alt: 'Bugünlük yeter diyebilirsin.', ikon: 'saat' });
  if (!liste.length) return null;
  const [ilk, ...diger] = liste;
  return { ...ilk, ekler: diger.slice(0, 2).map((k) => k.kisa) };
}


const yuzdeSinirla = (n) => Math.min(100, Math.max(0, Math.round(Number(n) || 0)));

/**
 * S56: Sonuçtan ödül kartlarını kurar (saf; DOM yok). Sıra: kurs > seviye ya da Kaptan Yıldızı > rozetler (en çok ROZET_KART_EN_COK; kurs rozeti önce).
 * Rekor ve günlük hedef: büyük kart varsa son kartta çip; yoksa tek küçük kart (rekor > hedef, diğeri çip). Kutlanacak bir şey yoksa [].
 * kazanim: motivasyon.kazanimAl() çıktısı (onceki yoksa bir alt seviyeden %0 varsayılır). kurs: { gunSayisi?, rozet? { ad, ikon, olcut } }.
 * Kart: { tur, baslik, alt?, ikon?, olcut?, yeniDeniz?, hedef?, once? / sonra? { no, denizSira, deniz, kaptan, yuzde }, ekler[] }
 */
export function odulKartlari({ yeniRekor = false, kazanim = null, kurs = null } = {}) {
  const kartlar = [];
  if (kurs) kartlar.push({ tur: 'kurs', baslik: 'Kursu tamamladın!', alt: `${kurs.gunSayisi ?? 21} günlük yolu bitirdin.`, ikon: 'takvim' });
  const sv = kazanim?.seviye;
  const atladi = !!(sv && kazanim.seviyeAtladi);
  if (sv && (atladi || kazanim.kaptanYildiziYeni)) {
    const o = kazanim.onceki ?? {};
    const sonra = { no: sv.seviye, denizSira: sv.denizSira, deniz: sv.deniz, kaptan: sv.kaptan?.yildiz ?? 0, yuzde: yuzdeSinirla(sv.yuzde) };
    const onceNo = Number.isInteger(o.seviye) ? o.seviye : Math.max(1, atladi ? sv.seviye - 1 : sv.seviye);
    const once = {
      no: onceNo, denizSira: o.denizSira ?? (onceNo === sonra.no ? sonra.denizSira : undefined), deniz: o.deniz,
      kaptan: o.kaptan ?? Math.max(0, atladi ? 0 : sonra.kaptan - 1), yuzde: yuzdeSinirla(o.yuzde),
    };
    kartlar.push({
      tur: 'seviye', once, sonra, hedef: sv.hedefMetni || null,
      baslik: atladi ? `Seviye ${sv.seviye}!` : 'Yeni Kaptan Yıldızı!',
      alt: atladi ? sv.unvan : `${sonra.kaptan}. Kaptan Yıldızın parlıyor.`,
      yeniDeniz: atladi && sv.deniz && once.denizSira && once.denizSira !== sonra.denizSira ? sv.deniz : null,
    });
  }
  const rozetler = [...(kurs?.rozet?.ad ? [kurs.rozet] : []), ...(kazanim?.yeniRozetler ?? [])];
  rozetler.slice(0, ROZET_KART_EN_COK).forEach((r) => kartlar.push({ tur: 'rozet', baslik: 'Yeni rozet!', alt: r.ad, ikon: r.ikon || 'onay', olcut: r.olcut || null }));
  const fazla = rozetler.length - ROZET_KART_EN_COK;
  const kucukler = [];
  if (yeniRekor) kucukler.push({ tur: 'rekor', baslik: 'Yeni kişisel rekor!', kisa: 'Kişisel rekor', alt: 'Kendi en iyi sonucunu geçtin.', ikon: 'hedef' });
  if (kazanim?.hedefYeni) kucukler.push({ tur: 'hedef', baslik: 'Günlük hedef tamam!', kisa: 'Günlük hedef', alt: 'Bugünlük yeter diyebilirsin.', ikon: 'saat' });
  if (!kartlar.length) {
    if (!kucukler.length) return [];
    const [ilk, ...diger] = kucukler;
    return [{ ...ilk, ekler: diger.map((k) => k.kisa) }];
  }
  kartlar.forEach((k) => { k.ekler = []; });
  const son = kartlar[kartlar.length - 1];
  if (fazla > 0) son.ekler.push(`${fazla} rozet daha`);
  son.ekler.push(...kucukler.map((k) => k.kisa));
  return kartlar;
}

// Seviye ikonu (dekoratif; katman ekran okuyucuya gizli)
const svIkon = (s) => seviyeIkonu(s.no, { denizSira: s.denizSira, deniz: s.deniz, kaptan: s.kaptan, dekoratif: true });

// Kartın görsel sahnesi: seviye (çubuk + ikon dönüşümü), rozet (mühür + parıltı), diğerleri (ikon)
function sahneCiz(kart, cocuk) {
  const isinlar = cocuk && el('span', { sinif: 'odul__isinlar' }, Array.from({ length: 8 }, (_, i) => {
    const isin = el('span', { sinif: 'odul__isin' });
    isin.style.setProperty('--aci', `${i * 45}deg`);
    return isin;
  }));
  if (kart.tur === 'seviye') {
    const cubuk = el('span', { sinif: 'odul__cubuk' }, el('span', { sinif: 'odul__dolgu' }));
    cubuk.style.setProperty('--once', String(kart.once.yuzde / 100));
    cubuk.style.setProperty('--yeni', String(kart.sonra.yuzde / 100));
    return el('div', { sinif: 'odul__sahne odul__sahne--seviye' },
      el('span', { sinif: 'odul__halka' }), isinlar,
      el('span', { sinif: 'odul__donus' },
        el('span', { sinif: 'odul__sv odul__sv--eski' }, svIkon(kart.once)),
        el('span', { sinif: 'odul__sv odul__sv--yeni' }, svIkon(kart.sonra))),
      cubuk);
  }
  if (kart.tur === 'rozet') {
    return el('div', { sinif: 'odul__sahne odul__sahne--rozet' }, isinlar,
      el('span', { sinif: 'odul__muhur' }, spriteIkon(kart.ikon, 'ikon'), el('span', { sinif: 'odul__parilti' })));
  }
  return el('div', { sinif: 'odul__sahne' }, isinlar, kart.ikon && el('span', { sinif: 'odul__ikon' }, spriteIkon(kart.ikon, 'ikon')));
}

function dokunMetni(sira, toplam) {
  if (toplam < 2) return 'Devam etmek için dokun';
  return `${sira} / ${toplam} · ${sira < toplam ? 'Sıradaki için dokun' : 'Devam etmek için dokun'}`;
}

function kartCiz(kart, sira, toplam, cocuk) {
  return el('div', { sinif: 'odul__kart', 'data-tur': kart.tur },
    sahneCiz(kart, cocuk),
    el('p', { sinif: 'odul__baslik', metin: kart.baslik }),
    kart.alt && el('p', { sinif: 'odul__alt', metin: kart.alt }),
    kart.yeniDeniz && el('p', { sinif: 'odul__deniz', metin: `Yeni deniz: ${kart.yeniDeniz}` }),
    kart.olcut && el('p', { sinif: 'odul__olcut' }, el('strong', { metin: 'Rozetin görevi: ' }), kart.olcut),
    kart.hedef && el('p', { sinif: 'odul__hedef', metin: kart.hedef }),
    kart.ekler?.length > 0 && el('p', { sinif: 'odul__ekler' }, kart.ekler.map((e) => el('span', { metin: `+ ${e}` }))),
    el('p', { sinif: 'odul__dokun', metin: dokunMetni(sira, toplam) }),
    el('span', { sinif: 'odul__sure' }));
}

function konfetiCiz(adet) {
  return el('div', { sinif: 'odul__konfeti' }, Array.from({ length: adet }, (_, i) => {
    const parca = el('span', { sinif: `odul__parca odul__parca--${SEKILLER[i % SEKILLER.length]}` });
    parca.style.cssText = `--x:${rastgele(3, 97)}%;--kayma:${rastgele(-70, 70)}px;--donus:${rastgele(-480, 480)}deg;`
      + `--gecikme:${rastgele(0, 150)}ms;--sure:${rastgele(1000, 1300)}ms;--renk:var(--ck-${KONFETI_RENKLERI[i % KONFETI_RENKLERI.length]})`;
    return parca;
  }));
}

/**
 * S56: Ödül sırasını gösterir. kapsayici: egzersiz kökü (tam ekranda da görünsün diye) ya da document.body (katman ekrana sabit).
 * kartlar: odulKartlari() çıktısı. İlk kartın sesini çağıran çalar (sonuç sesiyle aynı öncelik); sonraki kartlar kendi türünün sesini çalar.
 * Dokunma ya da herhangi bir tuş sıradaki karta geçer, Esc hepsini kapatır (egzersizin Esc’i çalışmaz). Sekme gizlenince süre ve hareket durur.
 * Profesyonelde sade kart; çocukta ışınlar ve (ilk kartta) konfeti; Fener yok. Hareketi azaltta hareketsiz son hâl. Döner: kapatma fonksiyonu | null (kart yoksa)
 */
export function odulGoster(kapsayici, kartlar, { adet = 36 } = {}) {
  if (!kapsayici || !kartlar?.length) return null;
  const cocuk = document.documentElement.dataset.gorunum === 'cocuk';
  const durgun = hareketAzaltilmisMi();
  const katman = el('div', { sinif: `odul${durgun ? ' odul--durgun' : ''}`, 'aria-hidden': 'true' });
  katman.style.setProperty('--odul-ms', `${ODUL_KART_MS}ms`);
  if (cocuk && !durgun) katman.append(konfetiCiz(adet));

  let sira = -1;
  let kart = null;
  let kapandi = false;
  let sayac = 0;
  let kalanMs = ODUL_KART_MS;
  let basladi = 0;
  const say = () => { basladi = performance.now(); clearTimeout(sayac); sayac = setTimeout(ilerle, kalanMs); };
  function ilerle() {
    if (kapandi) return;
    if (sira >= 0 && !katman.isConnected) { kapat(); return; } // egzersiz bu arada kapandı
    sira += 1;
    if (sira >= kartlar.length) { kapat(); return; }
    const yeni = kartCiz(kartlar[sira], sira + 1, kartlar.length, cocuk);
    if (kart) kart.replaceWith(yeni); else katman.append(yeni);
    kart = yeni;
    katman.dataset.tur = kartlar[sira].tur;
    if (sira > 0) sesCal(kartlar[sira].tur);
    kalanMs = ODUL_KART_MS;
    say();
  }
  const tus = (e) => {
    if (!katman.isConnected) { kapat(); return; }
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return; // tek başına değiştirici ya da odak tuşu geçirmez
    e.preventDefault();
    e.stopImmediatePropagation(); // yalnız ödül sırasını yönetir
    if (e.key === 'Escape') kapat(); else if (!e.repeat) ilerle();
  };
  const gorunurluk = () => {
    if (!katman.isConnected) { kapat(); return; }
    if (document.hidden) {
      clearTimeout(sayac);
      kalanMs = Math.max(0, kalanMs - (performance.now() - basladi));
      katman.classList.add('odul--durdu');
    } else {
      katman.classList.remove('odul--durdu');
      say();
    }
  };
  function kapat() {
    if (kapandi) return;
    kapandi = true;
    clearTimeout(sayac);
    window.removeEventListener('keydown', tus, true);
    document.removeEventListener('visibilitychange', gorunurluk);
    katman.remove();
  }
  katman.addEventListener('pointerdown', (e) => { e.preventDefault(); ilerle(); });
  window.addEventListener('keydown', tus, true); // yakalama aşaması: egzersizin Esc dinleyicisinden önce
  document.addEventListener('visibilitychange', gorunurluk);
  kapsayici.append(katman);
  ilerle();
  return kapat;
}
