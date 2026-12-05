// S59: çocuk görünümünde gün haritası ve bugün bölümü yerine ada haritası (kurs-haritasi.js; ertesi gün yolculuğu, ders penceresi); son gün bitince çocukta rapora atlanmaz, limanda kutlama ve rozet kartı (liman-kutlamasi.js), profesyonel görünüm aynen. S58: ilk kursta seviye testi zorunlu (başlangıç ekranında yalnız teste giden düğme), günün bütün dersleri tamamlanmadan gün bitmez (Atla ve “Günü şimdi bitir” yok), kısa plan (“Bugün yorgunum”) kaldırıldı, başlıkta günlük süre aralığı. S56: kurs bitişi kutlaması ödül sırasıyla (kurs kartı, sonra rozet kartı; iki görünümde). Akıllı Kurs ekranları (S19; S37b: pekiştirme gününde Kaybolan Satırlar anlama dersinin yönergesi): #/kurs (başlangıç, gün haritası, bugünün dersleri ve akışı, aralarda mola, plan bildirimi) ve #/kurs/rapor (başlangıç/final karşılaştırması, yazdırılabilir sertifika) (S34a: sınıf değişince uyarı ve iki seçenek; S34d: süre seçenekleri ve ders sayısı sınıfın kurallarından, test önerisi süresiz; S35b: kurs bitince puandan bağımsız bitirme rozeti, çocukta özel kutlama, raporda Fener ve kurs karnesi)
import { el, spriteIkon, toastGoster, modalAc, modalKapat } from '../../core/ui.js';
import { duyur, odakla, molaRehberiAcikMi } from '../../core/a11y.js';
import { etkinProfil } from '../../core/store.js';
import { git, etkinRota } from '../../core/router.js';
import { gunAnahtari, tarihMetni, sayiBicimle, yuzdeBicimle } from '../../core/utils.js';
import { modulKayitlari } from '../../core/metrics.js';
import { egzersizAc, egzersiziKapat } from '../../engine/exercise-frame.js';
import { sesCal } from '../../core/sound.js';
import { cocukGorunumuMu } from '../../core/hesap.js';
import { odulKartlari, odulGoster, KURS_KUTLAMA_ADET } from '../../engine/celebrate.js';
import { fenerBalonu } from '../../engine/fener.js';
import { kursBitisMesaji } from '../../engine/fener-mesajlari.js';
import { rozetVer, KURS_ROZETI } from '../../engine/motivasyon.js';
import { karneBolumu } from './kurs-karne.js';
import { radarOlustur } from '../../engine/radar.js';
import { bugununTekrari } from '../../engine/srs.js';
import { bugunkuGun, kursOzeti, kararAciklamasi, kurallarAciklamasi, kurallariYukle, gunFarki } from '../../engine/course-planner.js';
import { egzersizYukle, egzersizBilgisi, aracBilgisi, sinifaUygunMu } from '../katalog.js';
import { testVerisi, testDurumu, testDurumOzeti, EKSENLER, karsilastir, hamMetin } from '../testler/test-veri.js';
import { kursVerisi, kursBaslat, kursAc, dersiIsaretle, gunuBitir, yenidenBaslatSec, sinifDegisimi, sinifaGoreDevam, kursBitirildiMi, testZorunluMu, TEST_ZORUNLU_METNI, dersAcilabilirMi } from './kurs-veri.js';
import { gunDurumlari, kursKimligi, yolculukKarari } from './ada-veri.js';
import { haritaBolumu, haritaKaydi, haritaKaydiniYaz } from './kurs-haritasi.js';
import { limanKutlamasi } from './liman-kutlamasi.js';

const MOLA_SN = 20;        // dersler arası mola (20-20-20: uzağa bakma)
const GECIS_SN = 5;        // mola hatırlatıcısı kapalıyken kısa geçiş
const OKUMA_MODU = Object.freeze({ 'tekrarli-okuma': 'rehber' }); // kural adı → okuma modu (tekrarlı okuma = aynı metni rehberli yeniden okumak)
const NEDEN_METNI = Object.freeze({
  'eksik-ders': 'Günü bitirmek için bugünkü bütün derslerini tamamlaman gerekiyor.',
  'takvim-siniri': 'Bugün bir kurs günü zaten tamamlandı. Sıradaki gün yarın açılır.',
  'yeniden-baslat-bekliyor': 'Önce uzun aradan sonra nasıl devam edeceğini seç.',
  'kurs-bitti': 'Kurs tamamlandı; raporuna bakabilirsin.',
});

let cizimNo = 0;     // eski bir çizim yeni sayfanın üstüne yazmasın
let kapEl = null;
let kurallar = null;
let ara = null;      // dersler arası mola: { dialog, zaman }
let bitisKutlamasi = null; // S35b: son gün bitince rapora geçerken kutlama bekler: { rozet | null }
let limanKutlamasiBekliyor = null; // S59: çocuk görünümünde son gün bitince harita limanda kutlar: { rozet | null }

// ---------- Küçük yardımcılar ----------
const sayfaUst = (baslik, aciklama, id) => el('div', { sinif: 'sayfa-ust', 'data-modul': 'kurs' },
  el('span', { sinif: 'kart__ikon', 'aria-hidden': 'true' }, spriteIkon('harita', 'ikon')),
  el('div', {}, el('h1', { id, metin: baslik }), aciklama && el('p', { sinif: 'soluk', metin: aciklama })));
const bolum = (id, baslik, ...icerik) => el('section', { sinif: 'kurs-kart', 'aria-labelledby': id }, el('h2', { id, metin: baslik }), ...icerik);
const dugme = (metin, sinif, onclick, oz = {}) => el('button', { type: 'button', sinif: `btn ${sinif}`, onclick, ...oz }, metin);
const tipEtiketi = (ders) => (ders.arac ? aracBilgisi(ders.arac)?.baslik : null) ?? kurallar?.dersTipleri?.[ders.tip]?.etiket ?? ders.tip;
const kursSayfasinda = () => etkinRota()?.yol === '/kurs';
const tamamSayisi = (gun) => gun.dersler.filter((x) => x.durum === 'tamam').length;
const zorunluMu = (ders) => ders.tip === kurallar.kurs.gunTamamZorunluTip && !ders.arac;
// S58: gün ancak bütün dersler tamamlanınca biter; S58 öncesi “atlandı” işaretli ders de yapılacak derstir
const yapilacakMi = (ders) => ders.durum !== 'tamam';
// Günlük süre aralığı (sınıfın süre seçeneklerinden; ilkokul 10-15, ortaokul 15-20 dk)
const sureAraligi = () => {
  const l = kurallar.sureProfilleri.secenekler;
  const en = Math.min(...l);
  const enCok = Math.max(...l);
  return en === enCok ? `${en}` : `${en}-${enCok}`;
};

// Pekiştirme günü 5. ders: bekleyen kart varsa Tekrar Kartları, yoksa yedek egzersiz
function dersHedefi(ders) {
  if (!ders.arac) return { egzersiz: ders.egzersiz };
  let bekleyen = 0;
  try { bekleyen = bugununTekrari().kartlar.length; } catch (h) { console.error('[kurs] tekrar kartları okunamadı:', h); }
  return bekleyen > 0 ? { arac: ders.arac, bekleyen } : { egzersiz: ders.yedekEgzersiz };
}

function dersBasligi(ders) {
  const h = dersHedefi(ders);
  const ad = h.arac ? aracBilgisi(h.arac)?.baslik : egzersizBilgisi(h.egzersiz)?.baslik;
  return ad ?? h.egzersiz ?? '';
}

// Her ders için kısa yönerge (cezalandırmayan, ölçülü dil)
function yonergeMetni(ders, gun) {
  const a = ders.ayar ?? {};
  const h = dersHedefi(ders);
  if (h.arac) return `Zamanı gelen ${h.bekleyen} kartını tekrar et. Bitirince Kurs sayfasına dön; ders kendiliğinden işaretlenir.`;
  if (ders.arac) return 'Bugün zamanı gelen kartın yok; onun yerine kısa bir kelime listesi çalışması yapıyorsun.';
  // S58: dikkat ve hafıza havuzlarındaki bulmacalar (süre yok, ipucu cezasız)
  if (egzersizBilgisi(h.egzersiz)?.modul === 'bulmaca') return 'Kısa bir bulmaca: süre tutulmaz, acele etme. Takılırsan ipucu kullanabilirsin.';
  switch (ders.tip) {
    case 'goz': return 'Isınma: başını sabit tut, acele etme. Amaç doğru görmek; hız arkasından gelir.';
    case 'hiz':
      if ((OKUMA_MODU[a.mod] ?? a.mod) === 'serbest' || !a.wpm) return 'Kendi rahat hızında oku. Okuma modu bugünkü plana göre ayarlı.';
      return a.mod === 'tekrarli-okuma'
        ? `Daha önce okuduğun metni ${a.wpm} kelime/dk ile yeniden oku. İkinci okuma daha akıcı olur.`
        : `Vurguyu gözünle izle (${a.wpm} kelime/dk). Hız ve mod bugünkü plana göre ayarlı; zorlanırsan okurken “Yavaşlat”a bas. Bu ders anlama okumasına hazırlıktır.`;
    case 'anlama':
      if (gun.kalibrasyon) return 'Bugün kendi hızında (serbest) oku, sonra soruları yanıtla. Hedefini bu okumaya göre ayarlayacağız.';
      if (gun.tur === 'olcum') return 'Ölçüm okuması: kendi hızında (serbest) oku, sonra soruları yanıtla. Anlamak hızdan önce gelir.';
      // S37b: pekiştirme gününde Kaybolan Satırlar (kurs hızıyla; öğrencinin kendi Kaybolan Satırlar hızı değişmez)
      if (a.mod === 'kaybolan') return `Kaybolan Satırlar: yazı ${a.wpm ?? 'hedef'} kelime/dk ile ilerler, sonra soruları yanıtla. Zorlanırsan “Biraz yavaşlat”a bas; bu bir ceza değil. Kendi Kaybolan Satırlar hızın bu dersle değişmez. Günün ölçüsü bu ders.`;
      return `Metni ${a.wpm ?? 'hedef'} kelime/dk ile oku, sonra soruları yanıtla. Hız bugünkü hedefine göre ayarlı; zorlanırsan “Yavaşlat”a basabilirsin, hedef o zaman yükselmez, yarın yeniden denenir. Günün ölçüsü bu ders.`;
    case 'dikkat': return 'Kısa bir dikkat oyunu: önce doğruluk, sonra hız.';
    case 'hafiza': return 'Kısa bir hafıza oyunu. İpucu: öğeleri gruplayarak içinden tekrar et.';
    default: return '';
  }
}

// Okuma derslerinde metin: kural adına göre kütüphaneden seçilir (seçim metin seçicinin hatırladığı metin olur)
async function metinHazirla(ders, egzersiz) {
  const kural = ders.ayar?.metin;
  if (!kural) return;
  try {
    const tb = await import('../../engine/text-bank.js');
    await tb.metinBankasiYukle();
    let kimlik = null;
    if (kural === 'onceki-anlama') {
      const k = modulKayitlari('oku', { egzersiz: 'oku-anla' }).filter((x) => x.ekstra?.kurs && x.ekstra?.metin).at(-1);
      if (k && tb.metinBul(k.ekstra.metin)) kimlik = k.ekstra.metin;
    }
    if (!kimlik) {
      const uzunluk = String(kural).split('-').at(-1); // sinif-okunmamis-kisa | orta
      const sinif = etkinProfil()?.sinif;
      const uzunlukAdi = (m) => { try { const u = tb.uzunlukBul(m); return typeof u === 'string' ? u : u?.ad; } catch { return null; } };
      const liste = tb.tumMetinler().filter((m) => m.kaynak !== 'kendi' && m.sinif === sinif && m.sorular?.length);
      const okunmamis = liste.filter((m) => !(tb.okumaBilgisi(m.kimlik)?.sayi > 0));
      const secilen = okunmamis.find((m) => uzunlukAdi(m) === uzunluk) ?? okunmamis[0] ?? liste[0];
      kimlik = secilen?.kimlik ?? null;
    }
    if (kimlik) tb.secimAyarla(egzersiz, kimlik);
  } catch (h) {
    console.error('[kurs] metin seçilemedi (öğrenci kendisi seçer):', h);
  }
}

// ---------- Ders akışı ----------
function araKapat() {
  if (!ara) return;
  clearInterval(ara.zaman);
  const d = ara.dialog;
  ara = null;
  if (d.open) modalKapat(d);
  d.remove();
}

/** Bir dersi çerçevede açar. akis: bitince sıradaki derse geçilsin mi */
async function dersAc(sira, { akis = true } = {}) {
  araKapat();
  const plan = kursVerisi();
  const gun = bugunkuGun(plan);
  const i = gun?.dersler.findIndex((x) => x.sira === sira) ?? -1;
  if (!gun || i < 0) return;
  const ders = gun.dersler[i];
  // S59-d3: dersler sırayla; sırası gelmemiş ders açılmaz
  if (!dersAcilabilirMi(gun, sira)) { toastGoster('Dersler sırayla açılır. Önce sıradaki dersi bitir.', { tur: 'bilgi' }); return; }
  const hedef = dersHedefi(ders);
  if (hedef.arac) { git(aracBilgisi(hedef.arac)?.adres?.replace(/^#/, '') ?? '/tekrar'); return; }
  const tanim = await egzersizYukle(hedef.egzersiz);
  if (!kursSayfasinda()) return;
  if (!tanim) { toastGoster('Bu ders açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); return; }
  const okumaModu = OKUMA_MODU[ders.ayar?.mod] ?? ders.ayar?.mod;
  await metinHazirla(ders, tanim.egzersiz);
  if (!kursSayfasinda()) return;
  const sonraki = gun.dersler.some((x, j) => j !== i && yapilacakMi(x));
  await egzersizAc(tanim, {
    kurs: {
      gun: gun.gun, sira, toplam: gun.dersler.length, baslik: tipEtiketi(ders), yonerge: yonergeMetni(ders, gun),
      ayar: { ...ders.ayar, okumaModu }, sonDers: !sonraki,
    },
    kapaninca: (bilgi) => dersKapandi(gun.gun, sira, bilgi ?? {}, akis),
  });
}

async function dersKapandi(gunNo, sira, { turBitti, devam }, akis) {
  if (!turBitti) { await sayfaCiz(); return; }
  const s = await dersiIsaretle(gunNo, sira, 'tamam');
  if (!s.tamam) { toastGoster(s.hata, { tur: 'hata' }); await sayfaCiz(); return; }
  const gun = bugunkuGun(s.plan);
  if (!gun) { await sayfaCiz(); return; }
  // Yapılacak ders kalmadıysa gün kendiliğinden biter
  if (!gun.dersler.some(yapilacakMi)) { await gunuBitirVeGoster(); return; }
  await sayfaCiz();
  if (devam && akis && kursSayfasinda()) araGoster(gun, sira);
}

// Dersler arası: kısa mola (öneri, zorunlu değil), süre dolunca sıradaki ders kendiliğinden açılır
function araGoster(gun, sira) {
  const i = gun.dersler.findIndex((x) => x.sira === sira);
  const sonraki = gun.dersler.slice(i + 1).find(yapilacakMi) ?? gun.dersler.find(yapilacakMi);
  if (!sonraki) return;
  const mola = molaRehberiAcikMi();
  let kalan = mola ? MOLA_SN : GECIS_SN;
  const no = gun.dersler.indexOf(sonraki) + 1;
  const sure = el('p', { sinif: 'kurs-ara__sure', role: 'timer', 'aria-live': 'off', metin: String(kalan) });
  const basla = dugme('Hemen başla', 'btn--gunes btn--buyuk btn--blok', () => dersAc(sonraki.sira));
  const baslik = el('h2', { id: 'kurs-ara-baslik', metin: 'Ders tamam!' });
  const dialog = el('dialog', { sinif: 'modal kurs-ara', 'aria-labelledby': 'kurs-ara-baslik' },
    el('div', { sinif: 'modal__ic' }, el('div', { sinif: 'modal__govde yigin', style: '--yigin-bosluk: var(--b-4)' },
      baslik,
      el('p', {}, 'Sıradaki: ', el('strong', { metin: `Ders ${no}/${gun.dersler.length} · ${tipEtiketi(sonraki)}` }), ` (${dersBasligi(sonraki)}, yaklaşık ${sonraki.dk} dk)`),
      mola
        ? el('ul', { sinif: 'kurs-ara__liste' },
          el('li', { metin: 'Ekrandan uzaklaş, pencereden ya da odanın en uzak köşesine bak.' }),
          el('li', { metin: 'Omuzlarını birkaç kez geriye çevir, derin bir nefes al.' }))
        : el('p', { metin: 'Sıradaki ders hazırlanıyor.' }),
      el('div', { sinif: 'kurs-ara__sayac' }, sure, el('span', { metin: mola ? 'saniye mola' : 'saniye sonra başlıyor' })),
      basla,
      dugme('Sonra devam ederim', 'btn--hayalet btn--blok', () => araKapat()))));
  dialog.addEventListener('close', () => { if (ara?.dialog === dialog) araKapat(); });
  kapEl.append(dialog);
  modalAc(dialog);
  basla.focus();
  duyur(mola ? `Ders tamam. ${MOLA_SN} saniyelik kısa mola. Süre dolunca sıradaki ders açılır.` : 'Ders tamam. Sıradaki ders birazdan açılır.');
  ara = { dialog, zaman: setInterval(() => {
    kalan -= 1;
    sure.textContent = String(Math.max(0, kalan));
    if (kalan <= 0) dersAc(sonraki.sira);
  }, 1000) };
}

async function gunuBitirVeGoster() {
  const s = await gunuBitir();
  if (!s.tamam) { toastGoster(s.hata, { tur: 'hata' }); await sayfaCiz(); return; }
  if (!s.tamamlandi) {
    const m = NEDEN_METNI[s.neden] ?? 'Gün şu an bitirilemedi.';
    toastGoster(m, { tur: 'uyari', sure: 6000 });
    await sayfaCiz();
    return;
  }
  if (s.plan.durum.bitti) {
    // S35b: bitirme rozeti puandan bağımsız; kutlama rapor sayfasında (çocukta özel kutlama ekranı)
    const r = rozetVer(KURS_ROZETI);
    if (cocukGorunumuMu()) {
      // S59: çocuk görünümünde rapora atlanmaz; harita limanda kutlar, kart raporu açar (rozet artık yeni olmadığı için rapor kutlamayı tekrarlamaz)
      limanKutlamasiBekliyor = { rozet: r?.rozet ?? null, yeni: !!r?.yeni, kurs: kursKimligi(s.plan) };
      await sayfaCiz();
      return;
    }
    // S60-d10: final testi yapılmadıysa rapora değil kurs sayfasındaki “Kursu tamamladın!” bölümüne (final testi düğmesi); kutlama burada oynar
    if (!raporDurumu(s.plan).acik) {
      kursBitisKutlamasi(s.plan, r?.yeni ? r.rozet : null);
      toastGoster(`Tebrikler, ${s.plan.gunler.length} günü tamamladın!${r?.yeni ? ` Yeni rozet: ${r.rozet.ad}.` : ''} Son adım final testi; raporun ondan sonra açılır.`, { tur: 'basari', sure: 6000 });
      await sayfaCiz({ odak: 'kurs-bitti-baslik' });
      return;
    }
    bitisKutlamasi = { rozet: r?.yeni ? r.rozet : null };
    toastGoster(`Tebrikler, ${s.plan.gunler.length} günü tamamladın! Raporun ve karnen hazır.${r?.yeni ? ` Yeni rozet: ${r.rozet.ad}.` : ''}`, { tur: 'basari', sure: 6000 });
    git('/kurs/rapor');
    return;
  }
  toastGoster(`Gün ${s.plan.durum.gun - 1} tamamlandı. Yarın görüşmek üzere!`, { tur: 'basari' });
  await sayfaCiz({ odak: 'kurs-karar-baslik' });
}

// ---------- Bölümler ----------
// S58: ilk kurs: seviye testi zorunlu; süre seçimi ve “Kursu başlat” test bitince gelir
function testZorunluEkrani() {
  return [
    sayfaUst('Akıllı Kurs', `${kurallar.kurs.gunSayisi} gün, her gün ${kurallar.kurs.gundeDers} kısa ders (günde yaklaşık ${sureAraligi()} dakika)`, 'kurs-baslik'),
    bolum('kurs-nasil-baslik', 'Nasıl çalışır?',
      el('ul', { sinif: 'kurs-kurallar' }, kurallarAciklamasi(kurallar).map((m) => el('li', { metin: m })))),
    bolum('kurs-basla-baslik', 'Önce seviye testi',
      el('p', { metin: TEST_ZORUNLU_METNI }),
      el('p', { sinif: 'soluk', metin: 'Test kısa ve yarış değil; başlangıç noktanı gösterir. Bitince bu sayfaya dönüp kursunu başlatırsın.' }),
      el('div', { sinif: 'kurs-eylemler' }, el('a', { sinif: 'btn btn--gunes btn--buyuk', href: '#/testler', metin: 'Seviye testine başla' }))),
  ];
}

function baslangicEkrani() {
  if (testZorunluMu()) return testZorunluEkrani();
  const v = testVerisi();
  const test = v.final ? null : v.baslangic; // kapanmış dönem yeni kursu beslemez
  const S = kurallar.sureProfilleri;
  const secenekler = S.secenekler.map((dk) => el('label', { sinif: 'secim' },
    el('input', { type: 'radio', name: 'kurs-sure', value: String(dk), checked: dk === S.varsayilan }),
    ` Günde yaklaşık ${dk} dakika`));
  const sureGrubu = el('fieldset', { sinif: 'grup' }, el('legend', { metin: 'Günlük süre' }), ...secenekler);
  const testsizNot = (...satirlar) => el('div', { sinif: 'bildirim bildirim--uyari yigin', style: '--yigin-bosluk: var(--b-2)' },
    ...satirlar.map((m) => el('p', { metin: m })),
    el('p', { metin: 'Testsiz de başlayabilirsin: ilk gün kendi hızında okursun, hedefini bu okumaya göre ayarlarız.' }),
    el('a', { sinif: 'btn btn--ikincil btn--kucuk', href: '#/testler', metin: 'Seviye testine git' }));
  let testNotu;
  // S34a: seviye testi bu sınıfa uygun değilse teste yönlendirilmez (S34d’den beri test 2-8; bu dal sınıf aralığı daralırsa diye kalır)
  if (!sinifaUygunMu('testler', etkinProfil()?.sinif)) testNotu = el('p', { sinif: 'bildirim', metin: 'İlk gün kendi hızında okursun; hedefini bu okumaya göre ayarlarız.' });
  else if (v.final) testNotu = testsizNot('Önceki seviye testi dönemin tamamlanmış. Bu kursun sonunda karşılaştırma yapabilmek için Testler sayfasında “Yeni dönem başlat”a basıp başlangıç testini yapman önerilir.');
  else if (test?.okuma?.hizliGecis) testNotu = testsizNot('Seviye testinde metin çok hızlı geçildiği için oradaki okuma hızı kursta kullanılmaz; başlangıç hedefi sınıf düzeyinden alınır.');
  else if (test?.okuma) testNotu = el('p', { sinif: 'bildirim bildirim--basari', metin: `Başlangıç hızın seviye testinden alınır: ${sayiBicimle(test.okuma.wpm)} kelime/dk.` });
  else testNotu = el('div', { sinif: 'bildirim bildirim--uyari yigin', style: '--yigin-bosluk: var(--b-2)' },
      el('p', { metin: 'Seviye testini henüz yapmadın. Önce kısa testi yapman önerilir; kursun sonunda başlangıçla karşılaştırırsın.' }),
      el('p', { metin: 'Testsiz de başlayabilirsin: ilk gün kendi hızında okursun, hedefini bu okumaya göre ayarlarız.' }),
      el('a', { sinif: 'btn btn--ikincil btn--kucuk', href: '#/testler', metin: 'Seviye testine git' }));
  const baslat = dugme('Kursu başlat', 'btn--gunes btn--buyuk', async () => {
    baslat.disabled = true;
    const profilDk = Number(sureGrubu.querySelector('input:checked')?.value) || S.varsayilan;
    const s = await kursBaslat({ profilDk });
    if (!s.tamam) { baslat.disabled = false; toastGoster(s.hata, { tur: 'hata' }); return; }
    toastGoster('Kurs başladı. İlk gün hazır!', { tur: 'basari' });
    await sayfaCiz({ odak: 'kurs-bugun-baslik' });
  });
  return [
    sayfaUst('Akıllı Kurs', `${kurallar.kurs.gunSayisi} gün, her gün ${kurallar.kurs.gundeDers} kısa ders (günde yaklaşık ${sureAraligi()} dakika)`, 'kurs-baslik'),
    bolum('kurs-nasil-baslik', 'Nasıl çalışır?',
      el('ul', { sinif: 'kurs-kurallar' }, kurallarAciklamasi(kurallar).map((m) => el('li', { metin: m })))),
    bolum('kurs-basla-baslik', 'Başlamadan önce', testNotu, sureGrubu, el('div', { sinif: 'kurs-eylemler' }, baslat)),
  ];
}

// S34a: profilin sınıfı plan yapıldıktan sonra değişti: baştan başla ya da bu planla (kalibrasyonla) devam et
function sinifDegisimiEkrani(plan, d) {
  const sec = (fn, basari) => async (e) => {
    const b = e.currentTarget; // await sonrası olay nesnesinde currentTarget boşalır
    b.disabled = true;
    const s = await fn();
    if (!s.tamam) { b.disabled = false; toastGoster(s.hata, { tur: 'hata' }); return; }
    toastGoster(basari, { tur: 'basari' });
    await sayfaCiz({ odak: 'kurs-bugun-baslik' });
  };
  return bolum('kurs-sinif-baslik', 'Sınıfın değişti',
    el('p', { metin: `Bu kurs ${d.eski}. sınıfa göre hazırlanmıştı; profilin şimdi ${d.yeni}. sınıf.${d.kademeDegisti ? ' Okul kademen de değiştiği için yeni sınıfına göre baştan başlaman önerilir.' : ''}` }),
    el('ul', { sinif: 'kurs-secenekler' },
      el('li', {}, dugme(`${d.yeni}. sınıfa göre baştan başla`, d.kademeDegisti ? 'btn--birincil btn--blok' : 'btn--ikincil btn--blok',
        sec(() => kursBaslat({ profilDk: plan.profilDk }), 'Yeni kurs başladı.')),
      el('p', { metin: 'Yeni bir 21 gün başlar; eski kursun özeti saklanır.' })),
      el('li', {}, dugme(`Bu planla devam et (Gün ${plan.durum.gun})`, d.kademeDegisti ? 'btn--ikincil btn--blok' : 'btn--birincil btn--blok',
        sec(sinifaGoreDevam, 'Kaldığın yerden devam ediyorsun.')),
      el('p', { metin: 'İlk gün kendi hızında okursun; hedefin bu okumaya göre ayarlanır ve dersler yeni sınıfına uygun çalışmalardan seçilir.' }))));
}

function yenidenBaslatEkrani(plan) {
  const sec = (secim) => async () => {
    const s = await yenidenBaslatSec(secim);
    if (!s.tamam) { toastGoster(s.hata, { tur: 'hata' }); return; }
    toastGoster(secim === 'bastan' ? 'Yeni kurs başladı.' : 'Kaldığın yerden devam ediyorsun.', { tur: 'basari' });
    await sayfaCiz({ odak: 'kurs-bugun-baslik' });
  };
  return bolum('kurs-donus-baslik', 'Tekrar hoş geldin!',
    el('p', { metin: kararAciklamasi({ kod: 'yeniden-baslat' }, kurallar) }),
    el('ul', { sinif: 'kurs-secenekler' },
      el('li', {}, dugme(`Kaldığım yerden (Gün ${plan.durum.gun})`, 'btn--birincil btn--blok', sec('kaldigim-yerden')),
        el('p', { metin: 'İlk gün kendi hızında okursun; hedefin bu okumaya göre yeniden ayarlanır.' })),
      el('li', {}, dugme('Baştan başla', 'btn--ikincil btn--blok', sec('bastan')),
        el('p', { metin: 'Yeni bir 21 gün başlar; eski kursun özeti saklanır.' }))));
}

function ozetBolumu(plan, oz) {
  const dolgu = el('span', { sinif: 'ilerleme__dolgu', style: `--deger: ${oz.ilerlemeYuzde}%` });
  return el('section', { sinif: 'kurs-kart kurs-ozet', 'aria-label': 'Kurs özeti' },
    el('div', {},
      el('div', { sinif: 'ilerleme-etiket' }, el('span', { id: 'kurs-ilerleme-etiket', metin: 'Kurs ilerlemesi' }), el('span', { metin: `%${oz.ilerlemeYuzde}` })),
      el('div', { sinif: 'ilerleme', role: 'progressbar', 'aria-labelledby': 'kurs-ilerleme-etiket', 'aria-valuemin': '0', 'aria-valuemax': String(oz.toplamGun),
        'aria-valuenow': String(oz.tamamlanan), 'aria-valuetext': `${oz.toplamGun} günden ${oz.tamamlanan} gün tamamlandı` }, dolgu)),
    el('ul', { sinif: 'mini-istatistik', 'aria-label': 'Kurs sayıları' },
      el('li', {}, el('strong', { metin: `${oz.tamamlanan}/${oz.toplamGun}` }), el('span', { metin: 'Tamamlanan gün' })),
      el('li', {}, el('strong', { metin: `${sayiBicimle(oz.hedefWpm)} k/dk` }), el('span', { metin: 'Bugünkü hız hedefi' })),
      el('li', {}, el('strong', { metin: `${plan.profilDk} dk` }), el('span', { metin: 'Günlük süre' }))));
}

// Plan değişikliği bildirimi: son karar (son 2 gün içindeyse)
function kararBolumu(plan) {
  const k = plan.durum.sonKarar;
  if (!k?.kod || k.kod === 'yeniden-baslat' || !k.tarih || gunFarki(k.tarih, gunAnahtari()) > 1) return null;
  const yon = k.yeni < k.onceki ? 'dustu' : k.yeni > k.onceki ? 'yukseldi' : 'ayni';
  const baslik = { dustu: 'Hedefin biraz düştü', yukseldi: 'Hedefin biraz yükseldi', ayni: 'Hedefin aynı kaldı' }[yon];
  const araMetni = k.kacirilan ? `${k.kacirilan} gün ara verdin. ` : '';
  return el('section', { sinif: 'kurs-karar', 'data-yon': yon, 'aria-labelledby': 'kurs-karar-baslik' },
    el('h2', { id: 'kurs-karar-baslik', metin: `Plan notu: ${baslik}` }),
    el('p', { metin: araMetni + kararAciklamasi(k, kurallar) }));
}

const DURUM_METNI = Object.freeze({ tamam: 'tamamlandı', bugun: 'bugün', yarin: 'yarın açılır', kilitli: 'henüz kilitli' });
const TUR_METNI = Object.freeze({ olcum: 'ölçüm günü', pekistirme: 'pekiştirme günü' });
const TUR_ISARET = Object.freeze({ olcum: '◆', pekistirme: '↻' });

function gunHaritasi(plan, oz) {
  const d = plan.durum;
  const ogeler = plan.gunler.map((g) => {
    const durum = g.tamamlandi ? 'tamam' : !d.bitti && g.gun === d.gun ? (oz.bugunTamam ? 'yarin' : 'bugun') : 'kilitli';
    const ek = g.sonuc ? `, ${g.sonuc.wpm} kelime/dk, anlama %${g.sonuc.anlamaYuzde}` : '';
    return el('li', { 'data-durum': durum, 'data-tur': g.tur, 'aria-current': durum === 'bugun' ? 'step' : null, title: g.sonuc ? `${g.sonuc.wpm} k/dk · %${g.sonuc.anlamaYuzde}` : null },
      el('span', { sinif: 'kurs-harita__no', 'aria-hidden': 'true', metin: durum === 'tamam' ? '✓' : String(g.gun) }),
      TUR_ISARET[g.tur] && el('span', { sinif: 'kurs-harita__isaret', 'aria-hidden': 'true', metin: TUR_ISARET[g.tur] }),
      el('span', { sinif: 'ekran-okuyucu', metin: `Gün ${g.gun}: ${DURUM_METNI[durum]}${TUR_METNI[g.tur] ? `, ${TUR_METNI[g.tur]}` : ''}${ek}` }));
  });
  return bolum('kurs-harita-baslik', 'Gün haritası',
    el('ol', { sinif: 'kurs-harita', 'aria-label': `${plan.gunler.length} günlük yol` }, ogeler),
    el('ul', { sinif: 'kurs-harita__lejant', 'aria-hidden': 'true' },
      el('li', {}, el('span', { sinif: 'kurs-harita__ornek', 'data-durum': 'tamam', metin: '✓' }), 'Tamam'),
      el('li', {}, el('span', { sinif: 'kurs-harita__ornek', 'data-durum': 'bugun', metin: '•' }), 'Bugün'),
      el('li', {}, el('span', { sinif: 'kurs-harita__ornek', 'data-durum': 'kilitli', metin: '•' }), 'Kilitli'),
      el('li', {}, `${TUR_ISARET.olcum} Ölçüm`), el('li', {}, `${TUR_ISARET.pekistirme} Pekiştirme`)));
}

function gunNotu(gun) {
  if (gun.kalibrasyon) return 'Bugün kendi hızında okuyacaksın; hız hedefin bu okumaya göre ayarlanacak.';
  if (gun.tur === 'olcum') {
    const son = gun.gun === kurallar.olcum.finalTestiGunu ? ' Bugünü bitirince final testini yapıp başlangıçla karşılaştırabilirsin.' : '';
    return `Ölçüm günü: anlama okumasını kendi hızında yaparsın. Sonuca göre hedefin yukarı ya da aşağı ayarlanabilir.${son}`;
  }
  if (gun.tur === 'pekistirme') return 'Pekiştirme günü: bildiğin bir metni yeniden okur, öğrendiklerini tekrar edersin. Hedef bugün değişmez.';
  return '';
}

// S58: “Atla” yok; S58 öncesi atlanmış ders de “sırada” gösterilir ve yapılır
function dersSatiri(ders, i, gun, kilitli) {
  const durum = ders.durum === 'tamam' ? 'tamam' : 'bekliyor';
  const durumMetni = { tamam: 'tamamlandı', bekliyor: 'sırada' }[durum];
  const eylemler = [];
  if (!kilitli) {
    const etiket = `Ders ${i + 1}, ${tipEtiketi(ders)}`;
    // S59-d3: yalnız sıradaki ders başlatılır; sonrakiler önceki ders bitince açılır
    if (durum === 'bekliyor' && dersAcilabilirMi(gun, ders.sira)) eylemler.push(dugme('Başla', 'btn--birincil btn--kucuk', () => dersAc(ders.sira), { 'aria-label': `Başla: ${etiket}` }));
    else if (durum === 'bekliyor') eylemler.push(el('p', { sinif: 'kurs-ders__kilit', metin: '🔒 Önceki ders bitince açılır' }));
    else eylemler.push(dugme('Yeniden yap', 'btn--hayalet btn--kucuk', () => dersAc(ders.sira, { akis: false }), { 'aria-label': `Yeniden yap: ${etiket}` }));
  }
  return el('li', { 'data-durum': durum },
    el('span', { sinif: 'kurs-ders__no', 'aria-hidden': 'true', metin: durum === 'tamam' ? '✓' : String(i + 1) }),
    el('div', { sinif: 'kurs-ders__govde' },
      el('p', { sinif: 'kurs-ders__ust' },
        el('strong', { metin: tipEtiketi(ders) }),
        el('span', { sinif: 'kurs-ders__sure', metin: `${ders.dk} dk` }),
        el('span', { sinif: 'ekran-okuyucu', metin: `, ${durumMetni}` })),
      el('p', { sinif: 'kurs-ders__ad', metin: `${dersBasligi(ders)}${zorunluMu(ders) ? ' · günün ölçüsü' : ''}` }),
      el('p', { sinif: 'kurs-ders__yonerge', metin: yonergeMetni(ders, gun) }),
      eylemler.length ? el('div', { sinif: 'kurs-ders__eylemler' }, eylemler) : null));
}

function bugunBolumu(plan, oz) {
  const gun = bugunkuGun(plan);
  if (!gun) return null;
  const kilitli = oz.bugunTamam;
  const tamam = tamamSayisi(gun);
  const ilk = gun.dersler.find(yapilacakMi);
  const rozet = gun.kalibrasyon ? 'Kendi hızın' : gun.tur === 'olcum' ? 'Ölçüm günü' : gun.tur === 'pekistirme' ? 'Pekiştirme günü' : null;
  const not = gunNotu(gun);
  const eylemler = [];
  if (!kilitli) {
    if (ilk) eylemler.push(dugme(tamam ? 'Sıradaki derse devam et' : 'Bugünkü derslere başla', 'btn--gunes btn--buyuk', () => dersAc(ilk.sira)));
    else eylemler.push(dugme('Günü tamamla', 'btn--gunes btn--buyuk', () => gunuBitirVeGoster())); // bütün dersler tamam ama gün kendiliğinden bitmediyse
  }
  return el('section', { sinif: 'kurs-kart kurs-gun', 'aria-labelledby': 'kurs-bugun-baslik' },
    el('div', { sinif: 'kurs-gun__ust' },
      el('h2', { id: 'kurs-bugun-baslik', metin: kilitli ? `Yarın: Gün ${gun.gun}` : `Bugün: Gün ${gun.gun}` }),
      rozet && el('span', { sinif: 'rozet rozet--birincil', metin: rozet })),
    kilitli
      ? el('p', { sinif: 'bildirim bildirim--basari', metin: `Bugünkü kurs günün tamam. Gün ${gun.gun} yarın açılır; bugün dinlenebilir ya da serbest çalışabilirsin.` })
      : el('p', { sinif: 'soluk', metin: `${gun.dersler.length} dersten ${tamam} tamamlandı. Bütün dersleri bitirince gün tamamlanır.` }),
    not && el('p', { sinif: 'kurs-gun__not', metin: not }),
    el('ol', { sinif: 'kurs-dersler', 'aria-label': 'Bugünün dersleri' }, gun.dersler.map((x, i) => dersSatiri(x, i, gun, kilitli))),
    eylemler.length ? el('div', { sinif: 'kurs-eylemler' }, eylemler) : null);
}

// ---------- S59: Ada haritası (yalnız çocuk görünümü) ----------
/** Bugünün adasına dokununca açılan pencerenin içeriği: günün notu, dersler ve başla düğmesi */
function dersPaneli(plan) {
  const gun = bugunkuGun(plan);
  if (!gun) return [];
  const tamam = tamamSayisi(gun);
  const ilk = gun.dersler.find(yapilacakMi);
  const not = gunNotu(gun);
  const hedef = gun.hedefWpm ?? plan.durum.hedefWpm;
  return [
    el('p', { sinif: 'soluk', metin: `${gun.dersler.length} dersten ${tamam} tamamlandı${hedef ? ` · Hedef ${sayiBicimle(hedef)} k/dk` : ''}. Bütün dersleri bitirince gün tamamlanır.` }),
    not && el('p', { sinif: 'kurs-gun__not', metin: not }),
    el('ol', { sinif: 'kurs-dersler', 'aria-label': 'Bugünün dersleri' }, gun.dersler.map((x, i) => dersSatiri(x, i, gun, false))),
    el('div', { sinif: 'kurs-eylemler' }, ilk
      ? dugme(tamam ? 'Sıradaki derse devam et' : 'Bugünkü derslere başla', 'btn--gunes btn--buyuk btn--blok', () => dersAc(ilk.sira))
      : dugme('Günü tamamla', 'btn--gunes btn--buyuk btn--blok', () => gunuBitirVeGoster())),
  ];
}

/** Harita ve altındaki kısa yönlendirme. Ertesi gün girişi kaydı yolculuk yoksa burada, varsa yolculuk bitince yazılır (yolculuk bir kez oynar). */
// S59-d4: alanGenisligi haritanın sütununun genişliği (masaüstünde harita solda, bilgiler sağda); yoksa main
function haritaParcalari(plan, oz, profil, alanGenisligi) {
  const { avatarGun } = gunDurumlari(plan, oz.bugunTamam);
  const kimlik = kursKimligi(plan);
  const karar = yolculukKarari(haritaKaydi(profil.id), kimlik, avatarGun);
  const kayit = { kurs: kimlik, sonGun: avatarGun };
  if (!karar.oynat) haritaKaydiniYaz(profil.id, kayit);
  const bolum = haritaBolumu({
    plan, bugunTamam: oz.bugunTamam, profil,
    dersPaneli: () => dersPaneli(plan),
    // S60-d10: son adada rapor yerine (final yapılmadıysa) final testi düğmesi ya da bekleme notu
    sonucPaneli: (g) => {
      if (!(oz.bitti && g === plan.gunler.length)) return [];
      const r = raporDurumu(plan);
      return [r.not && !r.acik ? el('p', { sinif: 'bildirim', metin: r.not }) : null, raporDugmesi(r, 'btn--blok')].filter(Boolean);
    },
    oncekiGun: karar.oynat ? karar.nereden : null,
    yenidenCiz: () => sayfaCiz(),
    ...(alanGenisligi ? { alanGenisligi } : {}),
  });
  bolum.yolculukBekliyor = karar.oynat ? karar.nereden : null;
  bolum.yolculukKaydi = karar.oynat ? () => haritaKaydiniYaz(profil.id, kayit) : null;
  return bolum;
}

/** Harita altındaki (masaüstünde sağ sütundaki) yönlendirme: bugünün derslerini açan düğme ya da “gün tamam” notu */
function haritaYonlendirmesi(oz, adaAc) {
  if (oz.bitti) return null;
  if (oz.bugunTamam) return el('p', { sinif: 'bildirim bildirim--basari', metin: `Bugünkü kurs günün tamam. Gün ${oz.gun} yarın açılır; o zaman yeni adaya yelken açacaksın.` });
  return el('div', { sinif: 'kurs-eylemler' }, dugme(`⚓ Gün ${oz.gun} derslerini aç`, 'btn--gunes btn--buyuk', adaAc));
}

/** Harita sayfaya eklendikten sonra: ertesi gün yolculuğu, son gün bittiyse limanda kutlama */
async function haritaSonrasi(bolum, plan) {
  // Yolculuk yarıda kalırsa (sayfa değişti) kayıt yazılmaz; bir sonraki açılışta yeniden oynar
  if (bolum.yolculukBekliyor != null && await bolum.adaHarita.yolculuk(bolum.yolculukBekliyor)) bolum.yolculukKaydi?.();
  // Bekleyen kutlama yalnız kendi kursunda oynar (başka kurs başladıysa bırakılır)
  if (limanKutlamasiBekliyor && limanKutlamasiBekliyor.kurs !== kursKimligi(plan)) limanKutlamasiBekliyor = null;
  if (limanKutlamasiBekliyor && plan.durum.bitti && bolum.isConnected) {
    const bekleyen = limanKutlamasiBekliyor;
    limanKutlamasiBekliyor = null;
    // Kart açılmadan harita ayrıldıysa kutlama bir sonraki harita açılışına kalır
    const r = raporDurumu(plan); // S60-d10: kartın düğmesi final testi ya da rapor
    if (!(await limanKutlamasi(bolum, { gunSayisi: plan.gunler.length, rozet: bekleyen.rozet, yeni: bekleyen.yeni, eylem: r.eylem, not: r.acik ? null : r.not })) && !limanKutlamasiBekliyor) limanKutlamasiBekliyor = bekleyen;
  }
}

function bittiBolumu(plan) {
  const { f, eski } = kursTestleri(plan);
  const r = raporDurumu(plan);
  let testNotu = r.not;
  if (f) testNotu = 'Final testini yaptın; karşılaştırma raporunda.';
  else if (eski) testNotu = ESKI_DONEM_METNI;
  return bolum('kurs-bitti-baslik', 'Kursu tamamladın!',
    el('p', { metin: r.acik
      ? 'Düzenli çalışman için tebrikler. Raporunda başlangıç ve son ölçümlerini, kurs karneni (ilk gün ve son gün) görebilir, sertifikanı yazdırabilirsin. Bu kurs için “Limana Varış” rozetini kazandın.'
      : 'Düzenli çalışman için tebrikler. Bu kurs için “Limana Varış” rozetini kazandın. Son adım final testi: bitince raporunda başlangıç ve final ölçümlerini, kurs karneni ve sertifikanı görürsün.' }),
    testNotu ? el('p', { sinif: r.acik ? 'soluk' : 'bildirim', metin: testNotu }) : null,
    r.eylem ? el('div', { sinif: 'kurs-eylemler' }, raporDugmesi(r, 'btn--buyuk')) : null);
}

function ekBolum(plan) {
  // S60-d6: kurs sürerken düğme kırmızı tonda; kurs bittiyse olağan düğme. S60-d7: uyarı yazısı düğmenin altında değil, basınca onay penceresinde
  const yarida = !plan.durum.bitti;
  const yeni = dugme('Yeni kurs başlat!', yarida ? 'btn--ikincil kurs-yeni--uyarili' : 'btn--ikincil', async () => {
    const mesaj = yarida
      ? 'Yeni kurs başlatırsan bu kurs yarıda kalır ve 1. günden başlarsın. En iyisi kaldığın günden devam etmek.\n\nYine de yeni bir 21 günlük kurs başlatılsın mı? Bu kursun özeti saklanır.'
      : 'Yeni bir 21 günlük kurs başlatılsın mı? Bu kursun özeti saklanır.';
    if (!confirm(mesaj)) return;
    const s = await kursBaslat({ profilDk: plan.profilDk });
    if (!s.tamam) { toastGoster(s.hata, { tur: 'hata' }); return; }
    await sayfaCiz({ odak: 'kurs-bugun-baslik' });
  });
  // S60-d5: iki düğme yan yana (seviye testi kartının altında); “Kurs nasıl çalışır?” açıklamayı düğmelerin altında açıp kapar
  const panel = el('div', { id: 'kurs-nasil-panel', sinif: 'kurs-nasil-panel', hidden: true },
    el('h2', { metin: `Kurs nasıl çalışır? (${kurallar.yontemAdi})` }),
    el('ul', { sinif: 'kurs-kurallar' }, kurallarAciklamasi(kurallar).map((m) => el('li', { metin: m }))),
    plan.gecmis?.length ? el('p', { sinif: 'soluk', metin: `Önceki kurs sayısı: ${plan.gecmis.length}` }) : null);
  const nasil = dugme('Kurs nasıl çalışır?', 'btn--ikincil', () => {
    const ac = panel.hidden;
    panel.hidden = !ac;
    nasil.setAttribute('aria-expanded', String(ac));
  }, { 'aria-expanded': 'false', 'aria-controls': 'kurs-nasil-panel' });
  return el('div', { sinif: 'yigin kurs-ek', style: '--yigin-bosluk: var(--b-3)' },
    el('div', { sinif: 'kurs-eylemler' }, nasil, yeni), panel);
}

// ---------- Sayfa ----------
// S57-d3: ana sayfadaki Testler kartı buraya taşındı: sayfanın sonunda “Seviye testi” kartı (durum rozetiyle; sınıfa uygun değilse yok)
function testBolumu(profil) {
  if (!profil || !sinifaUygunMu('testler', profil.sinif)) return null;
  const o = testDurumOzeti(profil.id);
  return el('section', { sinif: 'yigin kurs-test-bolumu', 'aria-labelledby': 'kurs-test-baslik', style: '--yigin-bosluk: var(--b-3)' },
    el('div', { sinif: 'bolum-baslik' }, el('h2', { id: 'kurs-test-baslik', metin: 'Seviye testi' })),
    el('ul', { sinif: 'izgara modul-izgara' },
      el('li', {}, el('a', { sinif: 'kart kart--modul', href: '#/testler', 'data-modul': 'testler' },
        el('span', { sinif: 'kart__ikon', 'aria-hidden': 'true' }, spriteIkon('test', 'ikon')),
        el('span', { sinif: 'kart__baslik', metin: 'Testler' }),
        el('span', { sinif: 'kart__aciklama', metin: o.metin }),
        el('span', { sinif: 'kart__alt' }, el('span', { sinif: `rozet ${o.asama === 'hazir' ? 'rozet--gunes' : 'rozet--bilgi'}`, metin: o.etiket }))))));
}

async function sayfaCiz({ odak } = {}) {
  const kap = kapEl;
  if (!kap) return;
  const no = ++cizimNo;
  const profil = etkinProfil();
  if (!profil) { kap.replaceChildren(sayfaUst('Akıllı Kurs', 'Kursa başlamak için önce bir profil oluştur.', 'kurs-baslik')); return; }
  let s = await kursAc();
  if (no !== cizimNo) return;
  if (!s.tamam) { kap.replaceChildren(sayfaUst('Akıllı Kurs', null, 'kurs-baslik'), el('p', { sinif: 'bildirim bildirim--hata', role: 'alert', metin: s.hata })); return; }
  kurallar = s.kurallar;
  let plan = s.plan;
  if (s.karar) duyur(kararAciklamasi(s.karar, kurallar));
  bitirmeRozetiniDenetle(plan); // S35b: S35b öncesi biten ya da “Sonuçları sil” sonrası kurslar için de

  // Pekiştirme dersi Tekrar Kartları’nda yapıldıysa dönüşte kendiliğinden işaretlenir
  const g = plan && !plan.durum.yenidenBaslatmaOnerisi ? bugunkuGun(plan) : null;
  const tekrarDersi = g?.dersler.find((x) => x.arac && yapilacakMi(x));
  if (tekrarDersi && !kursOzeti(plan, gunAnahtari(), kurallar).bugunTamam) {
    let yapilan = 0;
    try { yapilan = bugununTekrari().yapilan; } catch { /* srs okunamadı */ }
    if (yapilan > 0) {
      const r = await dersiIsaretle(g.gun, tekrarDersi.sira, 'tamam');
      if (no !== cizimNo) return;
      if (r.tamam) { plan = r.plan; toastGoster('Tekrar kartları dersi tamamlandı.', { tur: 'basari' }); }
    }
  }

  let parcalar;
  let haritaYeri = null;
  let haritaBolumuOge = null;
  let haritaOz = null;
  const sinifFarki = sinifDegisimi(plan, profil); // S34a
  if (!plan) parcalar = baslangicEkrani();
  else if (sinifFarki) parcalar = [sayfaUst('Akıllı Kurs', kurallar.yontemAdi, 'kurs-baslik'), sinifDegisimiEkrani(plan, sinifFarki)];
  else if (plan.durum.yenidenBaslatmaOnerisi) parcalar = [sayfaUst('Akıllı Kurs', kurallar.yontemAdi, 'kurs-baslik'), yenidenBaslatEkrani(plan)];
  else {
    const oz = kursOzeti(plan, gunAnahtari(), kurallar);
    const ust = sayfaUst('Akıllı Kurs', `${kurallar.yontemAdi} · ${oz.bitti ? 'Tamamlandı' : `Gün ${oz.gun} / ${oz.toplamGun}`}`, 'kurs-baslik');
    if (cocukGorunumuMu()) {
      // S59: çocuk görünümünde gün listesi ve bugün bölümü yerine ada haritası; profesyonel görünüm aynen kalır.
      // S59-d4: .kurs-ada-duzen: geniş ekranda sayfa kaymaz; üstte başlık ve ilerleme, solda harita, sağda öbür bilgiler (cocuk.css).
      // Telefonda sıra eskisi gibi: başlık, özet, plan notu, harita, yönlendirme, bitiş, ek bilgi, seviye testi.
      haritaOz = oz;
      haritaYeri = el('div', { sinif: 'kurs-ada-duzen__harita' });
      const adaAc = () => haritaBolumuOge?.adaHarita.adaSec(haritaBolumuOge.adaHarita.avatarGun);
      parcalar = [el('div', { sinif: 'kurs-ada-duzen' }, ust, ozetBolumu(plan, oz), haritaYeri,
        el('div', { sinif: 'kurs-ada-duzen__yan' },
          ...[kararBolumu(plan), haritaYonlendirmesi(oz, adaAc), oz.bitti ? bittiBolumu(plan) : null, testBolumu(profil), ekBolum(plan)].filter(Boolean)))];
    } else {
      parcalar = [ust, ozetBolumu(plan, oz), kararBolumu(plan), oz.bitti ? bittiBolumu(plan) : bugunBolumu(plan, oz), gunHaritasi(plan, oz), testBolumu(profil), ekBolum(plan)];
    }
  }
  // S57-d3: seviye testi kartı sayfanın sonunda; S60-d5: kurs sürerken “Kurs nasıl çalışır?” / “Yeni kurs başlat” onun altında
  // S60-d8: kurs yokken (başlangıç ekranı kendi test bağlantısını gösterir) kart çizilmez; kurs başlayınca görünür
  const testSonda = plan && (sinifFarki || plan.durum.yenidenBaslatmaOnerisi);
  kap.replaceChildren(...[...parcalar, testSonda ? testBolumu(profil) : null].flat().filter(Boolean));
  if (haritaYeri) {
    // Sütun genişliği sayfaya eklendikten sonra ölçülür (telefonda sütun yok: display contents, 0 → main)
    haritaBolumuOge = haritaParcalari(plan, haritaOz, profil, haritaYeri.clientWidth || undefined);
    haritaYeri.append(haritaBolumuOge);
  }
  if (odak) odakla(kap.querySelector(`#${odak}`) ?? kap.querySelector('h1'));
  if (haritaBolumuOge) haritaSonrasi(haritaBolumuOge, plan);
}

/** #/kurs sayfasını çizer */
export function kursSayfasiCiz(kap) {
  if (!kap) return;
  kapEl = kap;
  araKapat();
  return sayfaCiz();
}

/** Sayfadan çıkınca: açık ders ve mola kapanır (ders kaydedilmeden), bekleyen çizimler geçersiz olur */
export function kursSayfasiniKapat() {
  cizimNo++;
  araKapat();
  egzersiziKapat();
}

// ---------- S35b: bitirme rozeti ve kutlama ----------
/** Kurs bitmişse (bu ya da geçmiş bir kurs) rozet yoksa verir; yeni verildiyse kısa bildirim. Döner: rozetVer sonucu | null */
function bitirmeRozetiniDenetle(plan, { bildir = true } = {}) {
  if (!kursBitirildiMi(plan)) return null;
  const r = rozetVer(KURS_ROZETI);
  if (r?.yeni && bildir) toastGoster(`Yeni rozet: ${r.rozet.ad}. İlerleme sayfasında görebilirsin.`, { tur: 'basari', sure: 6000 });
  return r;
}

/** Kurs bitişi kutlaması: ses (≤1,5 sn) ve S56 ödül sırası (kurs kartı, sonra rozet kartı; iki görünümde, profesyonelde sade, hareketi azaltta durgun) */
function kursBitisKutlamasi(plan, rozet) {
  sesCal('rozet');
  odulGoster(document.body, odulKartlari({ kurs: { gunSayisi: plan.gunler.length, rozet } }), { adet: KURS_KUTLAMA_ADET });
}

// ---------- Rapor (#/kurs/rapor) ----------
/** Bu kursa ait testler: final yalnız kurs başladıktan sonra yapıldıysa sayılır; daha eskiyse dönem kurstan önce kapanmıştır (eski) */
function kursTestleri(plan) {
  const t = testDurumu();
  const { baslangic: b, final } = t.veri;
  const fGun = final ? final.gun ?? gunAnahtari(final.tarih) : null;
  const f = final && fGun >= plan.baslangic ? final : null;
  return { t, b, f, eski: !!final && !f };
}
/**
 * S60-d10 (kullanıcı kararı): kurs bitince önce final testi, rapor ondan sonra açılır.
 * Döner: { acik, eylem } — acik: final yapıldı ya da bu kurs için final yapılamaz (başlangıç testi yok / dönem kurstan önce kapanmış).
 * eylem: kurstaki ana düğme { href, metin } | null (final bekliyorsa null) ve not (düğmenin yanındaki açıklama).
 */
function raporDurumu(plan) {
  const { t, b, f, eski } = kursTestleri(plan);
  if (f || !b || eski) return { acik: true, eylem: { href: '#/kurs/rapor', metin: 'Raporu gör' }, not: null };
  if (t.asama === 'hazir') return { acik: false, eylem: { href: '#/testler?basla=final', metin: 'Final testine başla' }, not: 'Raporun final testinden sonra açılır; başlangıçla karşılaştırma da orada.' };
  return { acik: false, eylem: null, not: `Final testi ${t.kalan ?? 0} gün sonra açılır. Raporun final testinden sonra açılır.` };
}
const raporDugmesi = (r, sinif) => (r.eylem ? el('a', { sinif: `btn btn--gunes ${sinif}`, href: r.eylem.href, metin: r.eylem.metin }) : null);
const ESKI_DONEM_METNI ='Seviye testi dönemin bu kurstan önce kapanmış, bu yüzden final karşılaştırması yok. Bir sonraki karşılaştırma için Testler sayfasında “Yeni dönem başlat”a basıp başlangıç testini yap.';

function olcumTablosu(plan) {
  const sonuclu = plan.gunler.filter((g) => g.tamamlandi && g.sonuc);
  const secili = [];
  if (sonuclu[0]) secili.push({ g: sonuclu[0], ad: `İlk ölçüm (Gün ${sonuclu[0].gun})` });
  for (const g of sonuclu) if (g.tur === 'olcum' && g !== sonuclu[0]) secili.push({ g, ad: `Ölçüm günü ${g.gun}` });
  if (!secili.length) return el('p', { sinif: 'soluk', metin: 'Bu kursta anlama sonucu kaydedilen gün yok; sayılar için anlama okumasını Oku ve Anla ile yapman gerekir.' });
  return el('div', { sinif: 'test-tablo-kap' }, el('table', { sinif: 'test-tablo' },
    el('caption', { metin: 'Kurs içi okuma ölçümleri' }),
    el('thead', {}, el('tr', {}, ...['Gün', 'Okuma hızı', 'Anlama', 'Etkin okuma hızı'].map((m) => el('th', { scope: 'col', metin: m })))),
    el('tbody', {}, secili.map(({ g, ad }) => el('tr', {},
      el('th', { scope: 'row', metin: ad }),
      el('td', {}, el('strong', { metin: sayiBicimle(g.sonuc.wpm) }), el('small', { metin: 'kelime/dk' })),
      el('td', {}, el('strong', { metin: yuzdeBicimle(g.sonuc.anlamaYuzde) })),
      el('td', {}, el('strong', { metin: sayiBicimle(g.sonuc.eoh) }), el('small', { metin: 'kelime/dk' })))))));
}

function testKarsilastirmasi(plan) {
  const { t, b, f, eski } = kursTestleri(plan);
  if (!b) return el('p', { sinif: 'soluk', metin: 'Seviye testi yapılmadığı için radar karşılaştırması yok. Bir sonraki kursa testle başlarsan burada görünür.' });
  const seriler = [{ etiket: `Başlangıç (${tarihMetni(b.tarih)})`, degerler: b.puanlar }];
  if (f) seriler.push({ etiket: `Final (${tarihMetni(f.tarih)})`, degerler: f.puanlar });
  const radar = radarOlustur({ eksenler: EKSENLER, seriler, baslik: f ? 'Profil radarı: başlangıç ve final' : 'Profil radarı: başlangıç', aciklama: f ? 'Kesik çizgi başlangıç, dolu alan final.' : '' });
  const k = karsilastir(b, f);
  const hucre = (s, ad, p) => el('td', {}, el('strong', { metin: p ?? '—' }), el('small', { metin: hamMetin(s, ad) }));
  const farkMetni = (x) => (x.fark === null ? '—' : x.fark > 0 ? `+${x.fark}` : String(x.fark));
  const tablo = el('div', { sinif: 'test-tablo-kap' }, el('table', { sinif: 'test-tablo' },
    el('caption', { metin: f ? 'Seviye testi: başlangıç ve final (100 üzerinden)' : 'Seviye testi: başlangıç (100 üzerinden)' }),
    el('thead', {}, el('tr', {}, el('th', { scope: 'col', metin: 'Alan' }), el('th', { scope: 'col', metin: 'Başlangıç' }),
      f && el('th', { scope: 'col', metin: 'Final' }), f && el('th', { scope: 'col', metin: 'Değişim' }))),
    el('tbody', {}, k.map((x) => el('tr', {}, el('th', { scope: 'row', metin: x.eksen.etiket }), hucre(b, x.eksen.ad, x.once),
      f && hucre(f, x.eksen.ad, x.sonra), f && el('td', {}, el('span', { sinif: 'test-fark', 'data-yon': x.yon ?? '', metin: farkMetni(x) })))))));
  const not = !f && el('div', { sinif: 'bildirim yazdirma-yok' },
    el('p', { metin: eski ? ESKI_DONEM_METNI : t.asama === 'hazir' ? 'Final testin hazır. Yaparsan karşılaştırma burada görünür.' : `Final testi ${t.kalan ?? 0} gün sonra açılır; yapınca karşılaştırma burada görünür.` }),
    !eski && t.asama === 'hazir' && el('a', { sinif: 'btn btn--ikincil btn--kucuk', href: '#/testler', metin: 'Final testine git' }));
  return el('div', { sinif: 'kurs-rapor__test' }, el('div', { sinif: 'test-sonuc__duzen' }, radar, tablo), not);
}

function sertifika(plan) {
  const profil = etkinProfil();
  const sonuclu = plan.gunler.filter((g) => g.sonuc);
  const ilk = sonuclu[0]?.sonuc;
  const son = sonuclu.at(-1)?.sonuc;
  const tamamlanan = plan.gunler.filter((g) => g.tamamlandi).length;
  return el('section', { sinif: 'kurs-sertifika', 'aria-labelledby': 'kurs-sertifika-baslik' },
    el('img', { src: 'icons/fener.svg', alt: '', width: '88', height: '88' }),
    el('p', { sinif: 'kurs-sertifika__ust', metin: 'Odak Akademi' }),
    el('h2', { id: 'kurs-sertifika-baslik', metin: 'Başarı Belgesi' }),
    el('p', { sinif: 'kurs-sertifika__ad', metin: profil?.takmaAd ?? '' }),
    el('p', { metin: `${plan.gunler.length} günlük Akıllı Kurs’u tamamladı (${tamamlanan}/${plan.gunler.length} gün).` }),
    ilk && son && sonuclu.length > 1 ? el('p', { metin: `Etkin okuma hızı: ilk ölçümde ${sayiBicimle(ilk.eoh)}, son ölçümde ${sayiBicimle(son.eoh)} kelime/dk.` }) : null,
    el('p', { sinif: 'kurs-sertifika__mesaj', metin: 'Düzenli ve sabırlı çalıştığın için tebrikler. Bir sonraki hedef: anlamayı koruyarak okumaya devam etmek.' }),
    el('p', { sinif: 'kurs-sertifika__tarih', metin: `${tarihMetni(`${plan.baslangic}T12:00:00`)} – ${plan.sonAktif ? tarihMetni(`${plan.sonAktif}T12:00:00`) : ''}` }));
}

function yazdir(yalnizSertifika) {
  const kok = document.documentElement;
  if (yalnizSertifika) kok.classList.add('yazdir-sertifika');
  window.addEventListener('afterprint', () => kok.classList.remove('yazdir-sertifika'), { once: true });
  window.print();
}

/** #/kurs/rapor sayfasını çizer */
export async function kursRaporuCiz(kap) {
  if (!kap) return;
  const no = ++cizimNo;
  const geri = el('a', { sinif: 'btn btn--hayalet btn--kucuk geri-baglanti yazdirma-yok', href: '#/kurs' }, spriteIkon('ok-sag', 'ikon ikon--kucuk ikon--ters'), 'Kursa dön');
  const plan = kursVerisi();
  const k = await kurallariYukle();
  if (no !== cizimNo) return;
  if (!plan || !k.tamam || !plan.durum.bitti) {
    const metin = !plan ? 'Henüz bir kurs başlatmadın.' : !k.tamam ? k.hata : `Rapor kurs bitince açılır. Şu an Gün ${plan.durum.gun} / ${plan.gunler.length}.`;
    kap.replaceChildren(geri, sayfaUst('Kurs raporu', metin, 'kurs-rapor-baslik'));
    return;
  }
  // S60-d10: rapor final testinden sonra açılır (final yapılamayan kurs hariç)
  const rd = raporDurumu(plan);
  if (!rd.acik) {
    kap.replaceChildren(geri, sayfaUst('Kurs raporu', 'Raporun final testinden sonra açılır.', 'kurs-rapor-baslik'),
      el('div', { sinif: 'yigin', style: '--yigin-bosluk: var(--b-3)' },
        el('p', { sinif: 'bildirim', metin: rd.not }),
        rd.eylem ? el('div', { sinif: 'kurs-eylemler' }, raporDugmesi(rd, 'btn--buyuk')) : null));
    return;
  }
  kurallar = k.kurallar;
  // S35b: kurs bitti: rozet (yoksa) ve bir kez kutlama (son günden gelindiyse ya da rozet şimdi verildiyse)
  const rozet = bitirmeRozetiniDenetle(plan, { bildir: !bitisKutlamasi });
  const kutlamaVar = !!bitisKutlamasi || !!rozet?.yeni;
  const kutlamaRozeti = bitisKutlamasi?.rozet ?? (rozet?.yeni ? rozet.rozet : null);
  bitisKutlamasi = null;
  const profil = etkinProfil();
  const fm = cocukGorunumuMu() ? kursBitisMesaji({ sinif: profil?.sinif }) : null;
  const tamamlanan = plan.gunler.filter((g) => g.tamamlandi);
  const dersSayisi = tamamlanan.reduce((t, g) => t + g.dersler.filter((x) => x.durum === 'tamam').length, 0);
  const d = plan.durum;
  kap.replaceChildren(el('div', { sinif: 'kurs-rapor yigin', style: '--yigin-bosluk: var(--b-5)' },
    geri,
    sayfaUst('Kurs raporu', `${tarihMetni(`${plan.baslangic}T12:00:00`)} – ${tarihMetni(`${plan.sonAktif}T12:00:00`)} · yalnızca kendi sonuçların karşılaştırılır`, 'kurs-rapor-baslik'),
    fm && fenerBalonu({ ifade: fm.ifade, mesaj: fm.mesaj, sinif: 'kurs-rapor__fener yazdirma-yok' }),
    el('ul', { sinif: 'mini-istatistik', 'aria-label': 'Kurs sayıları' },
      el('li', {}, el('strong', { metin: `${tamamlanan.length}/${plan.gunler.length}` }), el('span', { metin: 'Tamamlanan gün' })),
      el('li', {}, el('strong', { metin: sayiBicimle(dersSayisi) }), el('span', { metin: 'Tamamlanan ders' })),
      el('li', {}, el('strong', { metin: `${sayiBicimle(d.baslangicWpm)} → ${sayiBicimle(d.hedefWpm)}` }), el('span', { metin: 'Hız hedefi (k/dk)' }))),
    bolum('kurs-rapor-okuma', 'Okuma ölçümleri', olcumTablosu(plan),
      el('p', { sinif: 'soluk', metin: 'Etkin okuma hızı = okuma hızı × anlama oranı. Tek bir ölçüm günden güne değişebilir; genel yöne bak.' })),
    bolum('kurs-rapor-test', 'Başlangıç ve final', testKarsilastirmasi(plan)),
    karneBolumu({ plan, profil, fener: false }), // S35b
    el('div', { sinif: 'kurs-eylemler yazdirma-yok' },
      dugme('Raporu yazdır', 'btn--birincil', () => yazdir(false)),
      dugme('Yalnız sertifikayı yazdır', 'btn--ikincil', () => yazdir(true))),
    sertifika(plan)));
  if (kutlamaVar) kursBitisKutlamasi(plan, kutlamaRozeti);
}
