// Erişilebilirlik çekirdeği (S54: üç durumlu tema düğmesi: siradakiTema, temaDongusu): görünüm ayarlarını uygular (tema, yazı, font, ses, hareket, S10: mola hatırlatıcısı, S29: ses düzeyi ve egzersizde yalnız geri bildirim, S33: çocukta saate göre dinamik tema, S41: okuma kolaylıkları: metin aralığı, hece renklendirme, okuma cetveli; S41-d6: Ayarlar formundaki okuma metni alanları (data-okuma-ayari) okuma kaydına yazılır, profil ayarı sayılmaz), ekran okuyucu duyuruları, odak yönetimi.
// İkonlar sayfa içi sprite: <use href="#ad">. Ayarların kalıcı kaydını settings.js yapar.
// S33: Seçilen tema (acik|koyu|sistem|dinamik) modül içinde tutulur; kökteki data-tema ekrandaki temadır (acik|koyu; yoksa cihaz teması).
//   Çocuk görünümünde “dinamik” ve “sistem” saate göre çalışır (data-tema gündüz acik, gece koyu); profesyonelde ikisi de cihaz teması.
//   S33-d: çocukta data-gok="gunduz|gece" her temada yazılır (açık/koyu temada güneş/ay sabit yerde durur).
import { gunDurumu } from './gun-isigi.js';
import { heceliParca, heceEsigiDuzelt } from './hece.js';

const kok = document.documentElement;
const koyuSorgu = window.matchMedia('(prefers-color-scheme: dark)');
const hareketSorgu = window.matchMedia('(prefers-reduced-motion: reduce)');

export const TEMALAR = ['sistem', 'acik', 'koyu', 'dinamik']; // S33: dinamik (çocukta saate göre)
export const YAZI_BOYUTLARI = ['kucuk', 'normal', 'buyuk', 'cok-buyuk'];
export const FONTLAR = ['standart', 'disleksi'];
export const SES_DUZEYLERI = ['kisik', 'orta', 'yuksek']; // S29
// S41: okuma kolaylıkları (okuma alanında uygulanır: reader-engine okumaAlaniOlustur). Kök öznitelikleri: data-aralik, data-hece, data-cetvel
export const METIN_ARALIKLARI = ['normal', 'genis', 'cok-genis']; // değerler tokens.css --aralik-*
export const HECE_SECENEKLERI = ['kapali', '3', '4'];             // en az kaç heceli kelime renklenir
export const CETVEL_SECENEKLERI = ['kapali', '1', '2', '3'];      // cetvelde açık kalan satır sayısı
/** S41: kolaylıkların kapalı hâli (seviye testinde S41 öncesi başlangıç kaydı için) */
export const KOLAYLIK_KAPALI = Object.freeze({ aralik: 'normal', hece: 0, cetvel: 0 });

const dinleyiciler = new Set();
let temaSecimi = 'sistem'; // S33: kullanıcının seçtiği (kayıttaki) tema
const cocukMu = () => kok.dataset.gorunum === 'cocuk';

/** Ayar değişince çağrılacak fonksiyonu kaydeder; kaydı silen fonksiyon döner. */
export function degisinceHaberVer(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

function bildir() {
  const ayarlar = ayarlariOku();
  dinleyiciler.forEach((fn) => {
    try { fn(ayarlar); } catch (h) { console.error('[a11y] dinleyici hatası:', h); }
  });
}

// Varsayılan değerde öznitelik kaldırılır; CSS sistem tercihini izler
function oznitelikAyarla(ad, deger, varsayilan) {
  if (deger === varsayilan || deger == null) delete kok.dataset[ad];
  else kok.dataset[ad] = deger;
}

/** Profil şemasıyla uyumlu ayar nesnesi: { tema, yaziBoyutu, font, ses, hareketAzalt, molaRehberi, sesDuzeyi, sesYalnizGeriBildirim, S41: metinAraligi, heceRenk, okumaCetveli } */
export function ayarlariOku() {
  return {
    tema: temaSecimi,
    yaziBoyutu: kok.dataset.yazi || 'normal',
    font: kok.dataset.font || 'standart',
    ses: kok.dataset.ses !== 'kapali',
    hareketAzalt: kok.dataset.hareket === 'azalt',
    molaRehberi: kok.dataset.mola !== 'kapali',
    sesDuzeyi: kok.dataset.sesDuzeyi || 'orta',
    sesYalnizGeriBildirim: kok.dataset.sesEgz === 'geri-bildirim',
    metinAraligi: kok.dataset.aralik || 'normal', // S41
    heceRenk: kok.dataset.hece || 'kapali',
    okumaCetveli: kok.dataset.cetvel || 'kapali',
  };
}

/** Birden çok ayarı birlikte uygular; tanınmayan değerler yok sayılır. */
export function ayarlariUygula(ayarlar = {}) {
  if (TEMALAR.includes(ayarlar.tema)) temaSecimi = ayarlar.tema;
  temaYaz(); // S33: görünüm değişince de (hesap.js ayarlariUygula({}) çağırır) yeniden hesaplanır
  if (YAZI_BOYUTLARI.includes(ayarlar.yaziBoyutu)) oznitelikAyarla('yazi', ayarlar.yaziBoyutu, 'normal');
  if (FONTLAR.includes(ayarlar.font)) oznitelikAyarla('font', ayarlar.font, 'standart');
  if (typeof ayarlar.ses === 'boolean') oznitelikAyarla('ses', ayarlar.ses ? null : 'kapali', null);
  if (typeof ayarlar.hareketAzalt === 'boolean') oznitelikAyarla('hareket', ayarlar.hareketAzalt ? 'azalt' : null, null);
  if (typeof ayarlar.molaRehberi === 'boolean') oznitelikAyarla('mola', ayarlar.molaRehberi ? null : 'kapali', null);
  // S29: data-ses-duzeyi="kisik|yuksek" (orta varsayılan, öznitelik yok), data-ses-egz="geri-bildirim"
  if (SES_DUZEYLERI.includes(ayarlar.sesDuzeyi)) oznitelikAyarla('sesDuzeyi', ayarlar.sesDuzeyi, 'orta');
  if (typeof ayarlar.sesYalnizGeriBildirim === 'boolean') oznitelikAyarla('sesEgz', ayarlar.sesYalnizGeriBildirim ? 'geri-bildirim' : null, null);
  // S41: data-aralik="genis|cok-genis", data-hece="3|4", data-cetvel="1|2|3" (varsayılanda öznitelik yok)
  if (METIN_ARALIKLARI.includes(ayarlar.metinAraligi)) oznitelikAyarla('aralik', ayarlar.metinAraligi, 'normal');
  if (HECE_SECENEKLERI.includes(String(ayarlar.heceRenk))) oznitelikAyarla('hece', String(ayarlar.heceRenk), 'kapali');
  if (CETVEL_SECENEKLERI.includes(String(ayarlar.okumaCetveli))) oznitelikAyarla('cetvel', String(ayarlar.okumaCetveli), 'kapali');
  temaRengiGuncelle();
  bildir();
}

/** S33: Dinamik tema şu an etkin mi? Çocukta “dinamik” ve “sistem” saate göre; profesyonelde ikisi de cihaz teması */
export function dinamikTemaMi() {
  return cocukMu() && (temaSecimi === 'dinamik' || temaSecimi === 'sistem');
}

/** S33: Ayarlar’da seçili görünecek tema: çocukta sistem → dinamik, profesyonelde dinamik → sistem */
export function gorunenTemaSecimi() {
  if (temaSecimi === 'acik' || temaSecimi === 'koyu') return temaSecimi;
  return cocukMu() ? 'dinamik' : 'sistem';
}

// S33: data-tema (ekrandaki tema) ve data-gok (çocukta gunduz|gece) yazılır; yalnız değişen öznitelik yazılır. Döner: değişti mi
function temaYaz() {
  let tema = null;
  let gok = null;
  if (temaSecimi === 'acik' || temaSecimi === 'koyu') tema = temaSecimi;
  else if (dinamikTemaMi()) {
    gok = gunDurumu().gunduz ? 'gunduz' : 'gece';
    tema = gok === 'gunduz' ? 'acik' : 'koyu';
  }
  if (!gok && tema && cocukMu()) gok = tema === 'acik' ? 'gunduz' : 'gece'; // S33-d: açık/koyu temada da güneş/ay (sabit)
  let degisti = false;
  for (const [ad, deger] of [['tema', tema], ['gok', gok]]) {
    if ((kok.dataset[ad] ?? null) === deger) continue;
    if (deger) kok.dataset[ad] = deger; else delete kok.dataset[ad];
    degisti = true;
  }
  return degisti;
}

/** S33: Dinamikte gündüz/gece değiştiyse renkleri hemen günceller ve dinleyicilere haber verir (dakikada bir ve sekmeye dönünce; geliştirici saat denemesi de çağırır) */
export function dinamikTemaDenetle() {
  if (!temaYaz()) return false;
  temaRengiGuncelle();
  bildir();
  return true;
}
setInterval(dinamikTemaDenetle, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) dinamikTemaDenetle(); });

/** Şu an ekranda görünen tema: 'acik' | 'koyu' */
export function etkinTema() {
  const secim = kok.dataset.tema;
  if (secim === 'acik' || secim === 'koyu') return secim;
  return koyuSorgu.matches ? 'koyu' : 'acik';
}

/** Açık ↔ koyu arasında geçiş yapar (S33: dinamikteyken de o anki temanın tersine sabitlenir). S54: üst çubuk düğmesi artık temaDongusu() kullanır; bu fonksiyon geriye uyum için kalır. */
export function temaDegistir() {
  ayarlariUygula({ tema: etkinTema() === 'koyu' ? 'acik' : 'koyu' });
}

// ---------- S41: Okuma kolaylıkları ----------
/** Kolaylık nesnesini şemaya uydurur: { aralik: normal|genis|cok-genis, hece: 0|3|4 (en az hece; 0 kapalı), cetvel: 0|1|2|3 (açık satır; 0 kapalı) } */
export function kolaylikDuzelt(k) {
  const a = k && typeof k === 'object' ? k : {};
  const cetvel = Number(a.cetvel);
  return Object.freeze({
    aralik: METIN_ARALIKLARI.includes(a.aralik) ? a.aralik : 'normal',
    hece: heceEsigiDuzelt(a.hece),
    cetvel: Number.isInteger(cetvel) && cetvel >= 1 && cetvel <= 3 ? cetvel : 0,
  });
}

/** Etkin profilin okuma kolaylıkları (Ayarlar’daki seçim) */
export function okumaKolayliklari() {
  const a = ayarlariOku();
  return kolaylikDuzelt({ aralik: a.metinAraligi, hece: a.heceRenk, cetvel: a.okumaCetveli });
}

/** Kolaylıklardan biri açık mı? */
export const kolaylikAcikMi = (k) => { const x = kolaylikDuzelt(k); return x.aralik !== 'normal' || x.hece > 0 || x.cetvel > 0; };
/** İki kolaylık ayarı aynı mı? */
export const kolaylikAyniMi = (a, b) => { const x = kolaylikDuzelt(a); const y = kolaylikDuzelt(b); return x.aralik === y.aralik && x.hece === y.hece && x.cetvel === y.cetvel; };

/** Okunur özet: “geniş aralık, hece renkleri (3+ hece), okuma cetveli (2 satır)” ya da “kapalı” */
export function kolaylikMetni(k) {
  const x = kolaylikDuzelt(k);
  const p = [];
  if (x.aralik !== 'normal') p.push(x.aralik === 'genis' ? 'geniş aralık' : 'çok geniş aralık');
  if (x.hece) p.push(`hece renkleri (${x.hece} ve daha çok heceli kelimeler)`);
  if (x.cetvel) p.push(`okuma cetveli (${x.cetvel} satır)`);
  return p.length ? p.join(', ') : 'kapalı';
}

/** Animasyonlar kapalı mı? (kullanıcı ayarı veya sistem tercihi) */
export function hareketAzaltilmisMi() {
  return kok.dataset.hareket === 'azalt' || hareketSorgu.matches;
}

/** S10: Mola hatırlatıcısı (çerçevede mola önerisi, okumada göz molası) açık mı? Kök öznitelik: data-mola="kapali" */
export function molaRehberiAcikMi() {
  return kok.dataset.mola !== 'kapali';
}

/** Ses efektleri açık mı? */
export function sesAcikMi() {
  return kok.dataset.ses !== 'kapali';
}

/** S29: Ses düzeyi: 'kisik' | 'orta' | 'yuksek' */
export function sesDuzeyi() {
  return SES_DUZEYLERI.includes(kok.dataset.sesDuzeyi) ? kok.dataset.sesDuzeyi : 'orta';
}

/** S29: Egzersiz açıkken yalnız geri bildirim sesleri mi çalsın? */
export function yalnizGeriBildirimMi() {
  return kok.dataset.sesEgz === 'geri-bildirim';
}

// Mobil tarayıcı çubuğunun rengi temaya uysun. index.html'de iki meta var (açık/koyu, media ile):
// tema seçildiyse ikisi de o temanın rengini alır; "sistem"de her meta kendi rengine döner
// S27: çocuk görünümünün üst çubuk renkleri farklı (css/cocuk.css ile AYNI tutulmalı)
const TEMA_RENGI = Object.freeze({
  profesyonel: { acik: '#ffffff', koyu: '#172529' },
  cocuk: { acik: '#ffffff', koyu: '#1c2654' },
});
function temaRengiGuncelle() {
  const secim = kok.dataset.tema;
  const renkler = TEMA_RENGI[kok.dataset.gorunum === 'cocuk' ? 'cocuk' : 'profesyonel'];
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    const media = meta.getAttribute('media');
    const kendi = media ? (media.includes('dark') ? 'koyu' : 'acik') : etkinTema();
    meta.setAttribute('content', renkler[secim === 'acik' || secim === 'koyu' ? secim : kendi]);
  });
}

koyuSorgu.addEventListener('change', () => { temaRengiGuncelle(); bildir(); });
temaRengiGuncelle();

// S54: üst çubuktaki tema düğmesi üç durum arasında döner: Açık → Koyu → otomatik (çocukta Dinamik: saate göre; profesyonelde Cihaz teması) → Açık
const TEMA_DUGME_ADI = Object.freeze({ acik: 'Açık', koyu: 'Koyu', dinamik: 'Dinamik (saate göre)', sistem: 'Cihaz teması' });
const TEMA_DUGME_IKONU = Object.freeze({ acik: 'gunes', koyu: 'ay', dinamik: 'gunes-ay', sistem: 'gunes-ay' });

/** S54: Düğmede sıradaki tema: acik → koyu → (çocukta dinamik | profesyonelde sistem) → acik */
export function siradakiTema(secim = gorunenTemaSecimi()) {
  if (secim === 'acik') return 'koyu';
  if (secim === 'koyu') return cocukMu() ? 'dinamik' : 'sistem';
  return 'acik';
}

/** S54: Temayı sıradakine geçirir; döner: yeni (görünen) seçim */
export function temaDongusu() {
  ayarlariUygula({ tema: siradakiTema() });
  return gorunenTemaSecimi();
}

/** Tema düğmesini bağlar (S54: üç durum; ikon güneş, ay ya da ikisinin birleşimi; etiket şimdiki ve sıradaki temayı söyler, değişince duyurulur). */
export function temaDugmesiBagla(dugme) {
  if (!dugme) return;
  dugme.removeAttribute('aria-pressed'); // üç durumlu düğme: basılı / basılı değil anlamı yok
  const guncelle = () => {
    const secim = gorunenTemaSecimi();
    const etiket = `Tema: ${TEMA_DUGME_ADI[secim]}. Değiştir: ${TEMA_DUGME_ADI[siradakiTema(secim)]}`;
    dugme.setAttribute('aria-label', etiket);
    dugme.title = etiket;
    dugme.dataset.temaSecim = secim;
    const kullan = dugme.querySelector('use');
    if (kullan) {
      const href = kullan.getAttribute('href') || '';
      kullan.setAttribute('href', href.replace(/#.*$/, `#${TEMA_DUGME_IKONU[secim]}`));
    }
  };
  dugme.addEventListener('click', () => {
    const yeni = temaDongusu();
    duyur(`Tema: ${TEMA_DUGME_ADI[yeni]}`);
  });
  degisinceHaberVer(guncelle);
  guncelle();
}

/** Ayar formunu bağlar. Alan adları: tema, yaziBoyutu, font, sesDuzeyi, S41: metinAraligi, heceRenk, okumaCetveli (radyo/seçim), ses, hareketAzalt, molaRehberi, sesYalnizGeriBildirim (onay kutusu)
 *  S41: [data-kolaylik-onizleme] öğesi (metni ilk hâliyle) seçilen aralık ve hece renkleriyle yeniden çizilir
 *  S33: tema seçenekleri görünüme göre dizilir: profesyonel Cihaz/Açık/Koyu, çocuk Açık/Koyu/Dinamik (ayrıca [data-tema-not] açıklaması) */
export function ayarFormuBagla(form) {
  if (!form) return;
  const el = form.elements;
  const etiket = (deger) => form.querySelector(`input[name="tema"][value="${deger}"]`)?.closest('label') ?? null;
  const temaEtiketleri = { sistem: etiket('sistem'), acik: etiket('acik'), koyu: etiket('koyu'), dinamik: etiket('dinamik') };
  const segment = temaEtiketleri.acik?.parentElement;
  const temaNotu = form.querySelector('[data-tema-not]');
  let diziliCocuk = null;
  const onizleme = form.querySelector('[data-kolaylik-onizleme]');
  const onizlemeMetni = onizleme?.textContent.trim() ?? '';
  // Yalnız görünüm değişince yeniden dizilir (seçenekleri her seferinde taşımak odağı düşürürdü)
  const temaSecenekleriniDiz = () => {
    const cocuk = cocukMu();
    if (!segment || diziliCocuk === cocuk) return;
    diziliCocuk = cocuk;
    segment.replaceChildren(...(cocuk ? ['acik', 'koyu', 'dinamik'] : ['sistem', 'acik', 'koyu']).map((k) => temaEtiketleri[k]).filter(Boolean));
    if (temaNotu) temaNotu.hidden = !cocuk;
  };
  const doldur = (a) => {
    temaSecenekleriniDiz();
    if (el.tema) el.tema.value = gorunenTemaSecimi();
    for (const ad of ['yaziBoyutu', 'font', 'sesDuzeyi', 'metinAraligi', 'heceRenk', 'okumaCetveli']) if (el[ad]) el[ad].value = a[ad];
    for (const ad of ['ses', 'hareketAzalt', 'molaRehberi', 'sesYalnizGeriBildirim']) if (el[ad]) el[ad].checked = a[ad];
    // S41: önizleme okuma alanı gibi: aralık kendi data-aralik özniteliğiyle, hece renkleri hece.js ile
    if (onizleme) {
      const k = kolaylikDuzelt({ aralik: a.metinAraligi, hece: a.heceRenk });
      if (k.aralik === 'normal') delete onizleme.dataset.aralik; else onizleme.dataset.aralik = k.aralik;
      onizleme.replaceChildren(heceliParca(onizlemeMetni, k.hece));
    }
  };
  form.addEventListener('change', (e) => {
    const { name, value, checked, type } = e.target;
    if (!name || e.target.dataset?.okumaAyari) return; // S41-d6: okuma metni alanlarını reader-panel okumaGorunumFormuBagla yazar
    ayarlariUygula({ [name]: type === 'checkbox' ? checked : value });
  });
  form.addEventListener('submit', (e) => {
    if (form.method !== 'dialog') e.preventDefault();
  });
  degisinceHaberVer(doldur);
  doldur(ayarlariOku());
  // S41-d6: okuma metni ayarları (yazı boyutu, satır aralığı, yazı tipi, renk, göz molası) okuma kaydındadır; bağlayıcı yalnız gerekince yüklenir
  if (form.querySelector('[data-okuma-ayari]')) {
    import('../engine/reader-panel.js').then((m) => m.okumaGorunumFormuBagla(form))
      .catch((h) => console.error('[a11y] okuma ayarları bağlanamadı:', h));
  }
}

// ---------- Ekran okuyucu duyuruları ----------
const duyuruAlanlari = {};

function duyuruAlani(oncelik) {
  let alan = duyuruAlanlari[oncelik];
  if (!alan) {
    alan = document.createElement('div');
    alan.className = 'ekran-okuyucu';
    alan.setAttribute('aria-live', oncelik);
    alan.setAttribute('aria-atomic', 'true');
    duyuruAlanlari[oncelik] = alan;
  }
  return acikPencereyeTasi(alan); // modal açıkken dışarıdaki alan okunmaz
}

/** Öğeyi açık <dialog>'un içine (yoksa body'ye) taşır; pencere kapanınca body'ye geri koyar. Toast ve duyuru alanları için */
export function acikPencereyeTasi(oge) {
  const pencere = document.querySelector('dialog[open]');
  const hedef = pencere ?? document.body;
  if (oge.parentElement === hedef) return oge;
  hedef.append(oge);
  if (pencere) {
    pencere.addEventListener('close', () => { if (oge.parentElement !== document.body) document.body.append(oge); }, { once: true });
  }
  return oge;
}

/**
 * Görünmeden ekran okuyucuya mesaj okutur.
 * oncelik: 'polite' (sırasını bekler, varsayılan) | 'assertive' (hemen okur; yalnızca acil durum)
 */
export function duyur(mesaj, { oncelik = 'polite' } = {}) {
  const alan = duyuruAlani(oncelik === 'assertive' ? 'assertive' : 'polite');
  alan.textContent = '';
  // Aynı mesaj art arda gelse de okunsun diye kısa gecikme
  setTimeout(() => { alan.textContent = String(mesaj ?? ''); }, 60);
}

// ---------- Odak yönetimi ----------
const ODAKLANABILIR = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', 'summary', '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',');

/** Kapsayıcı içindeki görünür ve odaklanabilir öğeler */
export function odaklanabilirler(kapsayici = document) {
  return [...kapsayici.querySelectorAll(ODAKLANABILIR)]
    .filter((o) => !o.closest('[hidden], [inert]') && o.getClientRects().length > 0);
}

/** Öğeye odaklanır; normalde odak almayan öğeye (başlık vb.) geçici tabindex verir. */
export function odakla(oge, { kaydir = true } = {}) {
  if (!oge) return false;
  if (!oge.matches(ODAKLANABILIR) && !oge.hasAttribute('tabindex')) {
    oge.setAttribute('tabindex', '-1');
    oge.addEventListener('blur', () => oge.removeAttribute('tabindex'), { once: true });
  }
  oge.focus({ preventScroll: !kaydir });
  return document.activeElement === oge;
}

/** Şu anki odağı hatırlar; dönen fonksiyon çağrılınca odak oraya geri verilir. */
export function odagiKaydet() {
  const onceki = document.activeElement;
  return () => { if (onceki?.isConnected && typeof onceki.focus === 'function') onceki.focus(); };
}

/**
 * Odağı kapsayıcı içinde tutar (Tab / Shift+Tab döngüsü). <dialog> dışındaki tam ekran
 * egzersizler için; isteğe bağlı Esc ile kapatma. Dönen fonksiyon tuzağı kaldırır ve odağı geri verir.
 */
export function odakTuzagi(kapsayici, { esc } = {}) {
  if (!kapsayici) return () => {};
  const geriVer = odagiKaydet();
  const tus = (e) => {
    if (e.key === 'Escape' && esc) { e.preventDefault(); esc(); return; }
    if (e.key !== 'Tab') return;
    const liste = odaklanabilirler(kapsayici);
    if (!liste.length) { e.preventDefault(); return; }
    const ilk = liste[0];
    const son = liste[liste.length - 1];
    const icinde = kapsayici.contains(document.activeElement);
    if (e.shiftKey && (!icinde || document.activeElement === ilk)) { e.preventDefault(); son.focus(); }
    else if (!e.shiftKey && (!icinde || document.activeElement === son)) { e.preventDefault(); ilk.focus(); }
  };
  document.addEventListener('keydown', tus);
  if (!kapsayici.contains(document.activeElement)) odakla(odaklanabilirler(kapsayici)[0] ?? kapsayici);
  return () => { document.removeEventListener('keydown', tus); geriVer(); };
}
