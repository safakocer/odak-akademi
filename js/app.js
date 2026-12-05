// Uygulamanın giriş noktası (S54: üst çubukta tam ekran düğmesi js/core/tam-ekran.js; S41-d9: Ayarlar ?bolum=okuma okuma metni bölümüne gider, ?don=<yol> “Okumaya dön / Kursa dön” düğmesi; S41-d7: kartın donus alanı varsa (Oku ve Anla, Hızlı Oku) adres doğrudan açıldığında çıkınca oraya, ör. Kütüphane’ye dönülür): çekirdek modülleri başlatır; ana ekranı, alan ve egzersiz listelerini, kütüphaneyi, odak araçlarını (S12), hafıza tekniklerini (S15), tekrar kartlarını (S16), seviye testini (S17), Akıllı Kurs ve raporunu (S19), İlerleme paneli ve veli raporunu (S20), Çalışma Rehberini (S22), Veli/Öğretmen alanını ve sınıf modunu (S24), yöneticinin verdiği görünümü (S27) ve çocuk görünümünde Fener balonunu (S28; S30: duruma göre mesaj, dokununca ipucu), ses katmanını (S29: dokunma sesi, ses düzeyi önizlemesi), geniş ekranda kayalıklar üstünde Fener sahnesini (S32), dinamik temada güneş ve ayı (S33), sınıfa göre görünüm ve kartları (S34a: 2-4. sınıfta çocuk görünümü, #/sinif-disi), Bugünün Görevi kartını (S35c), ayarlar sayfasını (S36a: yalnız geliştirmede yönetim paneli bağlantısı), profil/yedek pencerelerini ve PWA'yı bağlar; S36h: Fener’in metinlerini veri dosyasından yükler; S49: sunucu saatini (Date başlığı) eşitler, Fener’e yeni seviye bilgisini verir; S50: Seviye ve rozetler sayfası (#/ilerleme/seviyeler); S50b: geliştirici denemesi odakDeneme.seviye / seviyeKutla; S52: Fener’in temalı / sade ifadeleri (js/core/fener-ipucu.js; ana sayfa selamlamasında; S52-d: ayar yok, bilgi mesajlarının önünde ara sıra kısa deniz sözü, dokununca ara sıra temalı ipucu), geliştirici denemesi odakDeneme.fener
import { temaDugmesiBagla, ayarFormuBagla, duyur, degisinceHaberVer } from './core/a11y.js';
import { modalBagla, modalAc, toastGoster, el } from './core/ui.js';
import { depoBaslat, yedekIndir, yedekYukle, kullanimBayt, kaliciMi } from './core/storage.js';
import { dinle, OLAYLAR } from './core/store.js';
import { rotaEkle, rotaBaslat, git, etkinRota } from './core/router.js';
import { profilBaslat, aktifProfil, profilleriGetir, karsilamayiBagla, profilPenceresiniBagla, profilDugmesiniBagla } from './core/profile.js';
import { ozet, kayitEkle, profilKayitlariniSil } from './core/metrics.js';
import { ayarlarBaslat, ayarlariSifirla, tumVeriyiSil, yonetimPaneliVarMi } from './core/settings.js';
import { hesapBaslat, gorunumAyarla, hesapBilgisi, cocukGorunumuMu } from './core/hesap.js';
import { bantlariYukle } from './core/siniflar.js';
import { sesCal, dokunmaSesleriniBagla } from './core/sound.js';
import { pwaBaslat, kurulumDugmesiniBagla, pwaDurumunuDinle } from './core/pwa.js';
import { boyutMetni } from './core/utils.js';
import { saatBaslat } from './core/sunucu-saati.js';
import { tamEkranDugmesiBagla } from './core/tam-ekran.js';
import { egzersizAc, egzersiziKapat, molaEsiginiAyarla } from './engine/exercise-frame.js';
import { egzersizYukle, aracBilgisi, egzersizBilgisi, modulAraclari, kartUygunMu } from './modules/katalog.js';
import { modulKartlariniGuncelle, modulSayfasiCiz, egzersizlerSayfasiCiz, egzersizKarti, sinifDisiSayfasiCiz, sinifDisiysaYonlendir } from './modules/egzersiz-listesi.js';
import { gozMolasiEsiginiAyarla } from './engine/eye-rest.js';
import { gokyuzuBaslat, gokyuzuDene } from './engine/gokyuzu.js';
import { sahneBaslat } from './engine/fener-sahnesi.js';
import { gokCisimleriBaslat, gokDeneme } from './engine/gok-cisimleri.js';
import { seriDurumu, bugunDurumu, seviyeBilgisi, ilerlemeVerisi, ilerlemeSonuclariniSil, rozetDurumu, bugunAnahtari, seviyeDenemesi, ROZETLER, rozetDenemesi } from './engine/motivasyon.js';
import { sinifModuAcikMi } from './modules/veli/veli-veri.js';
import { fenerBalonu, balonGuncelle, anaSayfaMesaji } from './engine/fener.js';
import { ipucuMetni, gunlukIpucuSirasi, FENER_ADRESI, fenerMetinleriDenetle, fenerMetinleriniKullan, ANA_SAYFA_IPUCU_DURUMU, ON_SOZ_DURUMLARI, balonSiniri } from './engine/fener-mesajlari.js';
import { fenerIpuclariYukle, fenerIfadesi, fenerTemaliSozu, sonGosterilenler } from './core/fener-ipucu.js';

const $ = (secici) => document.querySelector(secici);

// 1) Depo uyarıları (depo başlamadan önce dinlenmeli)
dinle(OLAYLAR.DEPO_HATA, ({ tur, mesaj }) => toastGoster(mesaj, { tur: ['kota', 'sekme'].includes(tur) ? 'uyari' : 'hata', sure: 8000 }));
depoBaslat();
// S49: günü sayarken çevrimiçiyse sunucunun saati (önbelleksiz HEAD isteğinin Date başlığı), değilse cihaz saati kullanılır
saatBaslat();
// S27: yöneticinin verdiği görünüm (profesyonel | cocuk) profil ayarlarından önce uygulanır
// S34a: kayıtlı etkin profil 2-4. sınıftaysa çocuk görünümü (veli alanında hesap görünümü); sınıf bantları arka planda yüklenir
hesapBaslat({ sinif: aktifProfil()?.sinif });
bantlariYukle();

// 2) Kayıtlı görünüm ayarları hemen uygulanır, değişiklikler profile kaydedilir
ayarlarBaslat();
temaDugmesiBagla($('#tema-dugmesi'));
// S54: üst çubukta bütün sayfayı tam ekrana alan düğme (egzersizdeki düğmeyle aynı yardımcı)
tamEkranDugmesiBagla($('#tam-ekran-dugmesi'));
ayarFormuBagla($('#ayar-formu'));
// S29: çocuk görünümünde düğmelere dokunma sesi; ses düzeyi değişince yeni düzeyde örnek ses
dokunmaSesleriniBagla();
// S31: çocuk görünümünde arka planda ara sıra martı (gündüz) ya da yarasa (gece) geçer
gokyuzuBaslat();
// S32: çocuk görünümünde, içerik sütununun solunda yer varsa kayalıklar üstünde Fener sahnesi (ana sayfa balonu oradan konuşur)
sahneBaslat();
// S33: çocuk görünümünde dinamik temada saate göre güneş (gündüz) ve ay (gece; evresi gerçek tarihe göre)
gokCisimleriBaslat();
$('#ayar-formu').addEventListener('change', (e) => { if (e.target.name === 'sesDuzeyi') sesCal('dogru'); });

// 3) PWA: çevrimdışı önbellek, yeni sürüm bandı, ana ekrana ekle
pwaBaslat({ guncellemeBandi: $('#guncelleme-bandi') });

// 4) Henüz açılmamış bölümler: düğmeler burada, bağlantılar yönlendiricide
function yakindaUyarisi(ad = 'Bu bölüm') {
  toastGoster(`${ad} çok yakında açılacak.`, { tur: 'bilgi' });
}
document.addEventListener('click', (e) => {
  const oge = e.target.closest('[data-yakinda]');
  if (!oge || oge.matches('a[href^="#/"]')) return;
  e.preventDefault();
  yakindaUyarisi(oge.dataset.yakinda);
});

// 5) Yönlendirici: ana sayfa ve ayarlar; diğer adresler "yakında" der ve geri döner
rotaEkle('/', { baslik: '', goster: () => anaEkraniGuncelle() }); // S20: günlük hedef her açılışta güncel
rotaEkle('/ayarlar', {
  baslik: 'Ayarlar',
  goster: (_, sorgu = {}) => { ayarSayfasiniGuncelle(); okumaKisayoluGeldi(sorgu); },
  gizle: () => silmeOnayiniKapat(false),
});

// D03: Alan sayfası (#/modul/<ad>) ve tüm egzersizler (#/egzersizler); kartlar katalog.js'ten çizilir
// S31: açık alan kartı adreste: #/egzersizler?alan=<ad>
rotaEkle('/egzersizler', { baslik: 'Egzersizler', goster: (_, sorgu) => egzersizlerSayfasiCiz($('#egzersizler-sayfasi'), sorgu) });
rotaEkle('/modul/:ad', {
  baslik: 'Çalışma alanı',
  goster: ({ ad }) => {
    const m = modulSayfasiCiz($('#modul-sayfasi'), ad);
    if (!m) { yakindaUyarisi(); git('/', { degistir: true }); return; }
    document.title = `${m.baslik} | Odak Akademi`;
  },
});
// S34a: sınıfa uygun olmayan çalışma, araç ya da sayfa (ör. 3. sınıfta Cornell notu): sade bilgi ve geri bağlantısı
rotaEkle('/sinif-disi/:ad', {
  baslik: 'Daha büyük sınıflar için',
  goster: ({ ad }) => {
    const kart = sinifDisiSayfasiCiz($('#sinif-disi-sayfasi'), ad);
    if (kart) document.title = `${kart.baslik} | Odak Akademi`;
  },
});

// Ana sayfa kartları (S34a: etkin profilin sınıfına göre; sınıf değişmedikçe yeniden çizilmez)
let anaKartSinifi; // undefined: henüz çizilmedi
function anaKartlariCiz(p) {
  const sinif = p?.sinif ?? null;
  if (sinif === anaKartSinifi) return;
  anaKartSinifi = sinif;
  modulKartlariniGuncelle();
  const uygun = (k) => k && kartUygunMu(k, sinif);
  // K2: ana sayfadaki "Ders çalışırken" kısayolları (kart bilgileri yalnız katalog.js'te); S15: + Hafıza Teknikleri; S16: + Tekrar Kartları
  $('#kisayol-kartlari')?.replaceChildren(...[aracBilgisi('odak'), aracBilgisi('teknikler'), aracBilgisi('tekrar'), egzersizBilgisi('goz-molasi')].filter(uygun).map(egzersizKarti));
  // S22: ana sayfadaki "Çalışma Rehberi" bölümü (araç ve bilgi kartları katalog.js'te, modul: rehber)
  $('#rehber-kartlari')?.replaceChildren(...modulAraclari('rehber', sinif).map(egzersizKarti));
}
anaKartlariCiz(aktifProfil());

// S07: Kütüphane (#/kutuphane): ana sayfa kartından ve gezinme sekmesinden açılır; sayfa dosyası ilk açılışta yüklenir
const kutuphaneCiz = () => import('./modules/kutuphane/kutuphane.js')
  .then((m) => m.kutuphaneSayfasiCiz($('#kutuphane-sayfasi')))
  .catch((h) => { console.error('[kutuphane]', h); toastGoster('Kütüphane açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
rotaEkle('/kutuphane', { baslik: 'Kütüphane', goster: kutuphaneCiz });

// S12: Odak Araçları (#/odak): ana sayfa kartından ve Dikkat alanından açılır; sayfa dosyası ilk açılışta yüklenir
const odakModulu = () => import('./modules/odak/odak-araclari.js');
const odakCiz = () => (sinifDisiysaYonlendir('odak') ? Promise.resolve() : odakModulu()
  .then((m) => { if (etkinRota()?.yol === '/odak') m.odakSayfasiCiz($('#odak-sayfasi')); }))
  .catch((h) => { console.error('[odak]', h); toastGoster('Odak Araçları açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
rotaEkle('/odak', {
  baslik: 'Odak Araçları',
  goster: odakCiz,
  gizle: () => odakModulu().then((m) => m.odakSayfasiniKapat()).catch(() => {}),
});

// S15: Hafıza Teknikleri (#/teknikler ders listesi, #/teknikler/<ad> ders); ana sayfa kısayolundan ve Hafıza alanından açılır
const teknikModulu = () => import('./modules/hafiza/teknikler.js');
const teknikCiz = () => teknikModulu()
  .then((m) => {
    const r = etkinRota();
    if (r?.yol === '/teknikler') m.tekniklerSayfasiCiz($('#teknikler-sayfasi'));
    else if (r?.yol.startsWith('/teknikler/')) m.dersSayfasiCiz($('#ders-sayfasi'), r.parametreler.ad);
  })
  .catch((h) => { console.error('[teknikler]', h); toastGoster('Hafıza Teknikleri açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
const teknikKapat = () => teknikModulu().then((m) => m.tekniklerSayfasiniKapat()).catch(() => {});
rotaEkle('/teknikler', { baslik: 'Hafıza Teknikleri', goster: teknikCiz, gizle: teknikKapat });
rotaEkle('/teknikler/:ad', { baslik: 'Hafıza dersi', goster: teknikCiz, gizle: teknikKapat });

// S16: Tekrar Kartları (#/tekrar ana sayfa, #/tekrar/<deste> deste); ana sayfa kısayolundan ve Hafıza alanından açılır
const tekrarModulu = () => import('./modules/hafiza/tekrar.js');
const tekrarCiz = () => tekrarModulu()
  .then((m) => {
    const r = etkinRota();
    if (r?.yol === '/tekrar') m.tekrarSayfasiCiz($('#tekrar-sayfasi'));
    else if (r?.yol.startsWith('/tekrar/')) m.desteSayfasiCiz($('#deste-sayfasi'), r.parametreler.deste);
  })
  .catch((h) => { console.error('[tekrar]', h); toastGoster('Tekrar Kartları açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
const tekrarKapat = () => tekrarModulu().then((m) => m.tekrarSayfasiniKapat()).catch(() => {});
rotaEkle('/tekrar', { baslik: 'Tekrar Kartları', goster: tekrarCiz, gizle: tekrarKapat });
rotaEkle('/tekrar/:deste', { baslik: 'Deste', goster: tekrarCiz, gizle: tekrarKapat });

// S17: Seviye Belirleme Testi (#/testler): S57-d3: Akıllı Kurs ve İlerleme sayfalarındaki Seviye testi bölümünden açılır; sayfa dosyası ilk açılışta yüklenir
const testModulu = () => import('./modules/testler/seviye-testi.js');
const testCiz = () => (sinifDisiysaYonlendir('testler') ? Promise.resolve() : testModulu() // S34a: ilkokul testi S34d'de
  .then((m) => { if (etkinRota()?.yol === '/testler') m.testlerSayfasiCiz($('#testler-sayfasi'), etkinRota()?.sorgu); })) // S60-d11: ?basla=final testi doğrudan başlatır
  .catch((h) => { console.error('[testler]', h); toastGoster('Seviye testi açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
rotaEkle('/testler', {
  baslik: 'Seviye Testi',
  goster: testCiz,
  gizle: () => testModulu().then((m) => m.testlerSayfasiniKapat()).catch(() => {}),
});

// S19: Akıllı Kurs (#/kurs gün haritası ve dersler, #/kurs/rapor rapor ve sertifika); ana sayfa kartından ve gezinmeden açılır
const kursModulu = () => import('./modules/kurs/kurs-sayfasi.js');
const kursCiz = () => kursModulu()
  .then((m) => {
    const yol = etkinRota()?.yol;
    if (yol === '/kurs') m.kursSayfasiCiz($('#kurs-sayfasi'));
    else if (yol === '/kurs/rapor') m.kursRaporuCiz($('#kurs-rapor-sayfasi'));
  })
  .catch((h) => { console.error('[kurs]', h); toastGoster('Akıllı Kurs açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
const kursKapat = () => kursModulu().then((m) => m.kursSayfasiniKapat()).catch(() => {});
rotaEkle('/kurs', { baslik: 'Akıllı Kurs', goster: kursCiz, gizle: kursKapat });
rotaEkle('/kurs/rapor', { baslik: 'Kurs raporu', goster: kursCiz, gizle: kursKapat });

// S20: İlerleme paneli (#/ilerleme) ve veli raporu (#/ilerleme/rapor); gezinmeden ve ana sayfadaki “Bugünün Görevi” kartından açılır (S35c: ?bolum=karne kurs karnesine kaydırır).
// S50: Seviye ve rozetler (#/ilerleme/seviyeler; seviye yolu ve rozetler) İlerleme’deki seviye kartından açılır
const ilerlemeModulu = () => import('./modules/ilerleme/ilerleme-sayfasi.js');
const ilerlemeCiz = () => ilerlemeModulu()
  .then((m) => {
    const yol = etkinRota()?.yol;
    if (yol === '/ilerleme') m.ilerlemeSayfasiCiz($('#ilerleme-sayfasi'), etkinRota()?.sorgu);
    else if (yol === '/ilerleme/rapor') m.ilerlemeRaporuCiz($('#ilerleme-rapor-sayfasi'));
    else if (yol === '/ilerleme/seviyeler') return import('./modules/ilerleme/seviye-yolu.js').then((sy) => sy.seviyeYoluCiz($('#seviye-yolu-sayfasi')));
  })
  .catch((h) => { console.error('[ilerleme]', h); toastGoster('İlerleme sayfası açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
const ilerlemeKapat = () => ilerlemeModulu().then((m) => m.ilerlemeSayfasiniKapat()).catch(() => {});
rotaEkle('/ilerleme', { baslik: 'İlerleme', goster: ilerlemeCiz, gizle: ilerlemeKapat });
rotaEkle('/ilerleme/rapor', { baslik: 'Veli raporu', goster: ilerlemeCiz, gizle: ilerlemeKapat });
rotaEkle('/ilerleme/seviyeler', { baslik: 'Seviye ve rozetler', goster: ilerlemeCiz, gizle: ilerlemeKapat }); // S50

// S22: Çalışma Rehberi (#/rehber kartlar, #/rehber/<sayfa> Cornell notu, zihin haritası, haftalık plan ve bilgi sayfaları); ana sayfadaki bölümden ve alan kartından açılır
const rehberModulu = () => import('./modules/rehber/rehber-sayfasi.js');
const rehberCiz = () => rehberModulu()
  .then((m) => {
    const r = etkinRota();
    if (r?.yol === '/rehber') m.rehberSayfasiCiz($('#rehber-sayfasi'));
    else if (r?.yol.startsWith('/rehber/')) m.rehberAltSayfaCiz($('#rehber-alt-sayfasi'), r.parametreler.sayfa, r.sorgu);
  })
  .catch((h) => { console.error('[rehber]', h); toastGoster('Çalışma Rehberi açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
const rehberKapat = () => rehberModulu().then((m) => m.rehberSayfasiniKapat()).catch(() => {});
rotaEkle('/rehber', { baslik: 'Çalışma Rehberi', goster: rehberCiz, gizle: rehberKapat });
rotaEkle('/rehber/:sayfa', { baslik: 'Çalışma Rehberi', goster: rehberCiz, gizle: rehberKapat });

// S24: Veli/Öğretmen alanı (#/veli PIN kapısı ve panel, #/veli/rapor?profil=<id> profil raporu); Ayarlar’daki bölümden açılır.
// Alanın dışına çıkınca (ROTA_DEGISTI) kilitlenir; PIN olmadan içerik çizilmez
let veliYuklendi = false;
const veliModulu = () => import('./modules/veli/veli-sayfasi.js').then((m) => { veliYuklendi = true; return m; });
const veliCiz = () => veliModulu()
  .then((m) => {
    const r = etkinRota();
    if (r?.yol === '/veli') m.veliSayfasiCiz($('#veli-sayfasi'));
    else if (r?.yol === '/veli/rapor') m.veliRaporuCiz($('#veli-rapor-sayfasi'), r.sorgu);
  })
  .catch((h) => { console.error('[veli]', h); toastGoster('Veli / Öğretmen alanı açılamadı. Sayfayı yenileyip yeniden dene.', { tur: 'hata' }); });
const veliKapat = () => veliModulu().then((m) => m.veliSayfasiniKapat()).catch(() => {});
rotaEkle('/veli', { baslik: 'Veli / Öğretmen alanı', goster: veliCiz, gizle: veliKapat });
rotaEkle('/veli/rapor', { baslik: 'Profil raporu', goster: veliCiz, gizle: veliKapat });

// Egzersizler: #/egzersiz/<ad> tam ekran çerçevede açılır; çıkınca gelinen sayfaya dönülür
let sonSayfa = null; // egzersiz dışındaki son sayfa (adres doğrudan açıldıysa null)
rotaEkle('/egzersiz/:ad', {
  baslik: 'Egzersiz',
  goster: ({ ad }) => egzersiziBaslat(ad),
  gizle: egzersiziKapat,
});
async function egzersiziBaslat(ad) {
  // Uygulama içinden gelindiyse tarayıcının geri adımıyla dönülür (geçmişte çift kayıt olmaz); yoksa egzersizin alanına
  const geriVar = sonSayfa !== null;
  const donus = egzersizBilgisi(ad)?.donus; // S41-d7
  const don = (modul) => (geriVar ? history.back() : git(donus ?? (modul ? `/modul/${modul}` : '/'), { degistir: true }));
  const tanim = await egzersizYukle(ad);
  if (etkinRota()?.parametreler.ad !== ad) return; // bu arada başka sayfaya geçildi
  if (!aktifProfil()) {
    toastGoster('Egzersize başlamadan önce bir profil oluştur.', { tur: 'bilgi' });
    don(tanim?.modul);
    return;
  }
  if (!tanim) { yakindaUyarisi(); don(); return; }
  if (sinifDisiysaYonlendir(ad)) return; // S34a: bu sınıfa uygun değil → #/sinif-disi/<ad>
  await egzersizAc(tanim, { kapaninca: () => don(tanim.modul) });
}

// Gezinme bağlantılarında etkin sayfayı işaretle
dinle(OLAYLAR.ROTA_DEGISTI, ({ yol }) => {
  if (!yol.startsWith('/egzersiz/')) sonSayfa = yol;
  if (veliYuklendi && !yol.startsWith('/veli')) veliModulu().then((m) => m.veliKilitle()).catch(() => {}); // S24
  document.querySelectorAll('.ust-gezinme a, .alt-gezinme a').forEach((a) => {
    if (a.getAttribute('href') === `#${yol}` || (yol === '/ilerleme/seviyeler' && a.getAttribute('href') === '#/ilerleme')) a.setAttribute('aria-current', 'page'); // S50: alt sayfada da İlerleme işaretli
    else a.removeAttribute('aria-current');
  });
  const ayar = $('#ayar-dugmesi');
  if (yol === '/ayarlar') ayar.setAttribute('aria-current', 'page');
  else ayar.removeAttribute('aria-current');
});

// 6) Profil: karşılama, profiller penceresi, üst çubuk düğmesi
const profilModal = $('#profil-modal');
const karsilama = karsilamayiBagla({ dialog: $('#karsilama-modal'), formAlani: $('#karsilama-form-alani') });
modalBagla($('#profil-dugmesi'), profilModal);
const profilPenceresi = profilPenceresiniBagla({
  dialog: profilModal,
  liste: $('#profil-listesi'),
  ekleDugmesi: $('#profil-ekle-dugmesi'),
  formAlani: $('#profil-form-alani'),
  kisitliMi: sinifModuAcikMi, // S24: sınıf modunda yalnız profil geçişi
});
profilDugmesiniBagla($('#profil-dugmesi'));

// Ana ekran: selamlama ve Bugünün Görevi (S57: kısa özet kutuları kalktı; seri ve son 7 gün kartta) (öğrencinin kendi verisi). S20: seri esnek seridir (dinlenme hakkıyla)
function anaEkraniGuncelle() {
  const p = aktifProfil();
  anaKartlariCiz(p); // S34a
  $('#karsilama-baslik').textContent = p ? `Merhaba, ${p.takmaAd}!` : 'Merhaba!';
  gorevKartiniGuncelle(p); // S35c
  fenerSelami(p);
}

// S28: çocuk görünümünde selamlamanın altında Fener'in konuşma balonu (profesyonelde öğe hiç yok). Mesaj değişmedikçe yeniden çizilmez.
// S30: mesaj duruma göre seçilir (rozet, seviye, seri, dönüş, kurs, tekrar, test, saat …; js/engine/fener-mesajlari.js); Fener'e dokununca ipucu
// S36h: Fener’in metinleri data/fener-mesajlari.json’dan (panelde düzenlenir); dosya yoksa ya da hatalıysa kod içi metinler. Balon ilk kez çizilmeden önce beklenir (gün içinde aynı mesaj)
const fenerMetinleri = import('./core/veri-yukle.js')
  .then((m) => m.veriYukle(FENER_ADRESI, { denetle: fenerMetinleriDenetle }))
  .then(({ veri }) => { if (veri) fenerMetinleriniKullan(veri); })
  .catch((h) => console.warn('[fener] Metin dosyası okunamadı; kod içi metinler kullanılıyor.', h));
const fenerIpuclari = fenerIpuclariYukle(); // S52: data/fener-ipuclari.json (yoksa ya da hatalıysa eski mesajlar)
let fenerSira = 0; // üst üste gelen çağrılarda yalnız sonuncusu çizer
let ipucuNo = null;
function fenerSelami(p) { fenerSelamiCiz(p).catch((h) => console.error('[fener]', h)); }
async function fenerSelamiCiz(p) {
  if (!cocukGorunumuMu()) { document.getElementById('fener-selam')?.remove(); return; }
  const sira = ++fenerSira;
  await Promise.all([fenerMetinleri, fenerIpuclari]); // S36h; S52
  let bilgi = {};
  if (p) {
    try { bilgi = await fenerBilgisi(p); } catch (h) { console.error('[fener]', h); bilgi = { durum: bugunDurumu(p.id) }; }
  }
  if (sira !== fenerSira || !cocukGorunumuMu()) return; // bu arada yeni çağrı geldi ya da görünüm değişti
  const bolum = document.querySelector('section[aria-labelledby="karsilama-baslik"]');
  if (!bolum) return;
  const alan = document.getElementById('fener-selam');
  const secim = anaSayfaMesaji({ profil: p, ...bilgi, gun: new Date() });
  const { ifade } = secim;
  // S52: selamlama, hedef, seri, uzun ve gece durumunda temalı / sade ifade (gün içinde aynı); bilgili durumlar (rozet, tekrar…) kendi mesajını korur
  // S52-d: “hedefe n dakika kaldı” ve “kurs dersi bekliyor” mesajlarının önüne ara sıra kısa bir deniz sözü (balon sınırını aşmadan; gün içinde aynı karar)
  const ipucuDurumu = p ? ANA_SAYFA_IPUCU_DURUMU[secim.durum] : null;
  let mesaj = (ipucuDurumu && fenerIfadesi(ipucuDurumu, { gunluk: true, degerler: { n: bilgi.seri?.gun } })) || secim.mesaj;
  if (p && ON_SOZ_DURUMLARI.includes(secim.durum)) {
    const onSoz = fenerTemaliSozu('giris', { anahtar: secim.durum, gunluk: true, sinif: p.sinif, enCok: balonSiniri(p.sinif) - [...mesaj].length - 1 });
    if (onSoz) mesaj = `${onSoz} ${mesaj}`;
  }
  const anahtar = `${p?.id ?? ''}|${ifade}|${mesaj}`;
  if (alan?.dataset.anahtar === anahtar) return; // aynı mesaj: açık ipucu da yerinde kalır
  ipucuNo = null;
  const yeni = fenerBalonu({
    ifade, mesaj, sinif: 'fener-balon--selam',
    dokun: { etiket: 'Fener’den ipucu al', not: 'İpucu', tikla: ipucuGoster },
  });
  yeni.id = 'fener-selam';
  yeni.dataset.anahtar = anahtar;
  if (alan) alan.replaceWith(yeni);
  else bolum.firstElementChild.after(yeni);
}

// S30: her dokunuşta sıradaki ipucu (günün ilk ipucu her gün farklı); ekran okuyucuya duyurulur. S34f: ipuçları etkin profilin kademesine göre (ilkokulda kısa)
// S52-d: dokunuşların yaklaşık üçte birinde denizcilik temalı bir ipucu (ardından somut eylem; son 5 tekrar etmez); o zaman sıradaki ipucu bekler
function ipucuGoster(balon) {
  const sinif = aktifProfil()?.sinif ?? null;
  const temali = ipucuNo !== null && fenerTemaliSozu('ipucu', { sinif }); // ilk dokunuşta günün ipucu
  if (!temali) ipucuNo = ipucuNo === null ? gunlukIpucuSirasi(new Date(), sinif) : ipucuNo + 1;
  const metin = temali || ipucuMetni(ipucuNo, sinif);
  balonGuncelle(balon, { ifade: 'cesaret', baslik: 'İpucu', mesaj: metin });
  duyur(`İpucu: ${metin}`);
}

// S30: Fener'in mesajı için öğrencinin kendi verisi. Tekrar kartı, kurs ve test bilgisi sonradan yüklenen dosyalardan okunur; biri açılamazsa o bilgi atlanır
const gunNo = (g) => { const [y, a, d] = g.split('-').map(Number); return Math.round(Date.UTC(y, a - 1, d) / 86400000); };
async function fenerBilgisi(p) {
  const bugun = bugunAnahtari();
  const veri = ilerlemeVerisi(p.id);
  const seri = seriDurumu(p.id);
  const seviye = seviyeBilgisi(veri); // S49: puan + aktif gün; ulaşılan seviye düşmez
  const onceki = Object.keys(veri.gunler).filter((g) => g < bugun && veri.gunler[g].kayit > 0).sort().at(-1);
  const [tekrarKart, kurs, test] = await Promise.all([
    import('./engine/srs.js').then((m) => m.bugununTekrari()?.kartlar?.length ?? 0).catch(() => null),
    import('./modules/kurs/kurs-veri.js').then((m) => kursBugun(m.kursVerisi(), bugun)).catch(() => null),
    import('./modules/testler/test-veri.js').then((m) => m.testDurumu()?.asama ?? null).catch(() => null),
  ]);
  return {
    durum: bugunDurumu(p.id),
    seri: { gun: seri.seri, bugunCalisildi: seri.bugunCalisildi },
    seviye: { no: seviye.seviye, unvan: seviye.ad, kalan: seviye.kalan, bugunAtladi: seviye.seviyeGunu === bugun },
    yeniRozetler: rozetDurumu(p.id).filter((r) => r.kazanildi === bugun).map((r) => r.ad),
    araGun: onceki ? gunNo(bugun) - gunNo(onceki) : null,
    tekrarKart, kurs, test,
  };
}
// Kurs planından bugünün durumu: bugün bir gün tamamlandıysa 'tamam', sürüyorsa 'bekliyor', kurs yok/bitti/yeniden başlatma bekliyorsa null
function kursBugun(v, bugun) {
  const plan = Array.isArray(v?.gunler) ? v : v?.plan;
  if (!plan || !Array.isArray(plan.gunler) || plan.durum?.bitti || plan.durum?.yenidenBaslatmaOnerisi) return null;
  return plan.gunler.some((g) => g.tarih === bugun && g.tamamlandi) ? 'tamam' : 'bekliyor';
}
// Görünüm (yönetici/geliştirici) ya da ayar değişince balon eklenir, kalkar ya da yenilenir
degisinceHaberVer(() => fenerSelami(aktifProfil()));

// S35c: ana sayfadaki “Bugünün Görevi” kartı (S20’nin “Bugün” kartı buna katıldı: günlük hedef, “bugünlük yeter”, seviye, seri, haftalık hedef).
// Kart dosyası ilk çizimde yüklenir; açılamazsa kartta kısa bir uyarı kalır
const gorevModulu = () => import('./modules/gorev/gorev-karti.js');
function gorevKartiniGuncelle(p) {
  const kap = $('#gorev-karti');
  if (!kap) return;
  gorevModulu().then((m) => m.gorevKartiCiz(kap, p)).catch((h) => {
    console.error('[gorev]', h);
    kap.removeAttribute('aria-busy');
    const baslik = kap.querySelector('#gorev-baslik');
    if (baslik) baslik.textContent = 'Bugünün görevi açılamadı. Sayfayı yenileyip yeniden dene.';
  });
}
// Uygulama gece yarısını geçerek açık kaldıysa “bugün” yenilensin
document.addEventListener('visibilitychange', () => { if (!document.hidden && etkinRota()?.yol === '/') anaEkraniGuncelle(); });

// S34a: sınıfa göre kart gösteren sayfalar profil ya da sınıf değişince aynı adresle yeniden çizilir (egzersiz adresi hariç: süren tur bozulmasın)
const SINIFA_BAGLI = ['/egzersizler', '/modul/', '/sinif-disi/'];
const SINIFA_BAGLI_DIGER = ['/odak', '/testler', '/rehber', '/teknikler', '/kurs']; // bunlar profil değişince zaten yenilenir
function sinifaBagliSayfayiYenile(liste) {
  const r = etkinRota();
  if (!r || !liste.some((y) => r.yol === y || (y.endsWith('/') ? r.yol.startsWith(y) : r.yol.startsWith(`${y}/`)))) return;
  const sorgu = new URLSearchParams(r.sorgu).toString();
  git(`${r.yol}${sorgu ? `?${sorgu}` : ''}`, { degistir: true });
}

dinle(OLAYLAR.PROFIL_DEGISTI, (p) => {
  anaEkraniGuncelle();
  sinifaBagliSayfayiYenile(SINIFA_BAGLI); // S34a
  if (etkinRota()?.yol === '/kutuphane') kutuphaneCiz(); // S07: profil değişince kütüphane o profilin metinleriyle yenilenir
  if (etkinRota()?.yol === '/odak') odakCiz(); // S12: o profilin zamanlayıcısı ve günlüğü
  if (etkinRota()?.yol.startsWith('/teknikler')) teknikCiz(); // S15: o profilin ders sonuçları (açık ders baştan başlar)
  if (etkinRota()?.yol.startsWith('/tekrar')) tekrarCiz(); // S16: o profilin desteleri (açık tekrar oturumu kapanır)
  if (etkinRota()?.yol === '/testler') testCiz(); // S17: o profilin test sonuçları (süren test bırakılır)
  if (etkinRota()?.yol.startsWith('/kurs')) kursCiz(); // S19: o profilin kurs planı
  if (etkinRota()?.yol.startsWith('/ilerleme')) ilerlemeCiz(); // S20: o profilin ilerlemesi
  if (etkinRota()?.yol.startsWith('/rehber')) rehberCiz(); // S22: o profilin notları, haritaları ve planı (açık not önce kaydedilir)
  ayarSayfasiniGuncelle();
  if (p) karsilama.kapat();
  else karsilama.ac();
});
dinle(OLAYLAR.KAYIT_EKLENDI, () => { anaEkraniGuncelle(); ayarSayfasiniGuncelle(); });
// D05: etkin profilin adı/sınıfı/avatarı ya da ayarı değişti (profil değişmedi: metin seçimi korunur)
dinle(OLAYLAR.PROFIL_GUNCELLENDI, ({ ayarMi }) => {
  anaEkraniGuncelle();
  ayarSayfasiniGuncelle();
  if (!ayarMi) sinifaBagliSayfayiYenile([...SINIFA_BAGLI, ...SINIFA_BAGLI_DIGER]); // S34a: sınıf değişmiş olabilir
  if (!ayarMi && etkinRota()?.yol === '/kutuphane') kutuphaneCiz(); // sınıf değiştiyse seviye etiketleri yenilensin
  if (!ayarMi && etkinRota()?.yol === '/ilerleme/rapor') ilerlemeCiz(); // S20: raporda takma ad ve sınıf
});
// S24: sınıf modu, PIN ya da hedef değişti: profil penceresi, ana sayfa, Ayarlar ve İlerleme güncellenir
dinle(OLAYLAR.VELI_DEGISTI, () => {
  profilPenceresi.yenile();
  anaEkraniGuncelle();
  ayarSayfasiniGuncelle();
  if (etkinRota()?.yol === '/ilerleme') ilerlemeCiz();
});
dinle(OLAYLAR.PROFILLER_DEGISTI, () => { if (etkinRota()?.yol === '/veli') veliCiz(); });
dinle(OLAYLAR.DEPO_YUKLENDI, () => {
  if (!aktifProfil() && profilModal.open) profilModal.close();
  profilBaslat();
});

// 7) Yedek indir / yükle (profiller penceresinde ve ayarlar sayfasında)
function yedegiIndir() {
  if (yedekIndir()) toastGoster('Yedek dosyası indirildi.', { tur: 'basari' });
}

// S24: sınıf modunda yedek yükleme ve silme kapalı (düğmeler gizli; burada da denetlenir)
function sinifModundaEngelle() {
  if (!sinifModuAcikMi()) return false;
  toastGoster('Sınıf modu açıkken bu işlem yapılamaz. Veli / Öğretmen alanından sınıf modunu kapatın.', { tur: 'uyari' });
  return true;
}

function yedekSec() {
  if (aktifProfil() && sinifModundaEngelle()) return;
  const girdi = document.createElement('input');
  Object.assign(girdi, { type: 'file', accept: '.json,application/json', hidden: true });
  girdi.addEventListener('change', async () => {
    const dosya = girdi.files?.[0];
    girdi.remove();
    if (!dosya) return;
    if (aktifProfil() && !confirm('Yedek yüklenince bu cihazdaki profiller ve sonuçlar yedektekilerle değiştirilecek. Devam edilsin mi?')) return;
    try {
      await yedekYukle(dosya);
      toastGoster('Yedek yüklendi.', { tur: 'basari' });
    } catch (hata) {
      toastGoster(hata.message, { tur: 'hata', sure: 8000 });
    }
  });
  (document.querySelector('dialog[open]') ?? document.body).append(girdi);
  girdi.click();
}
$('#yedek-indir').addEventListener('click', yedegiIndir);
$('#yedek-yukle').addEventListener('click', yedekSec);
$('#karsilama-yedek').addEventListener('click', yedekSec);
$('#ayar-yedek-indir').addEventListener('click', yedegiIndir);
$('#ayar-yedek-yukle').addEventListener('click', yedekSec);

// 8) Ayarlar sayfası: ses denemesi, sıfırlama, uygulama durumu, veri silme
function ayarSayfasiniGuncelle() {
  const p = aktifProfil();
  $('#ayarlar-aciklama').textContent = p
    ? `Seçimlerin ${p.takmaAd} profili için kaydedilir; profil değişince onun ayarları gelir.`
    : 'Seçimlerin, profil oluşturunca o profile kaydedilir.';
  const kalici = kaliciMi();
  $('#depo-kullanim').textContent = kalici
    ? `Kullanılan alan: yaklaşık ${boyutMetni(kullanimBayt())}.`
    : 'Bu tarayıcı kayıt yapmaya izin vermiyor; sayfa kapanınca bilgiler silinir.';
  $('#sonuclari-sil').disabled = !p;
  // S24: sınıf modunda yedek yükleme ve silme düğmeleri gizli
  const kisitli = sinifModuAcikMi();
  ['#ayar-yedek-yukle', '#sonuclari-sil', '#tumunu-sil', '#yedek-yukle'].forEach((s) => { $(s).hidden = kisitli; });
  $('#sinif-modu-notu').hidden = !kisitli;
  if (kisitli && !$('#silme-onayi').hidden) silmeOnayiniKapat(false);
  // S36a: yönetim paneli bağlantısı yalnız panel dosyaları bu kaynakta varsa (geliştirme) görünür
  yonetimPaneliVarMi().then((varMi) => { $('#yonetim-bolumu').hidden = !varMi; });
}

// S41-d9: okuma ekranındaki “Okuma ayarlarını değiştir” kısayolu: okuma metni bölümüne gider; dönüş düğmesi yalnız uygulama içi okuma yollarına
const DONUS_YOLU = /^\/(egzersiz\/(oku-anla|hizli-oku)|kurs)$/;
let ayarDonusu = null;
function okumaKisayoluGeldi(sorgu) {
  const don = typeof sorgu.don === 'string' && DONUS_YOLU.test(sorgu.don) ? sorgu.don : null;
  ayarDonusu = don;
  $('#ayar-don-kap').hidden = !don;
  if (don) $('#ayar-don span').textContent = don === '/kurs' ? 'Kursa dön' : 'Okumaya dön';
  if (sorgu.bolum === 'okuma') {
    const grup = $('#okuma-metni-grup');
    requestAnimationFrame(() => { grup?.scrollIntoView({ block: 'start' }); grup?.focus({ preventScroll: true }); });
  }
}
// Geçmişte okuma ekranı varsa ona geri gidilir (çıkınca yine Kütüphane’ye dönülsün diye yeni kayıt eklenmez); yoksa yola gidilir
$('#ayar-don').addEventListener('click', () => {
  if (!ayarDonusu) return;
  if (history.length > 1) history.back(); else git(ayarDonusu, { degistir: true });
});

$('#ses-dene').addEventListener('click', () => {
  if (!sesCal('dogru', { zorla: true })) toastGoster('Bu tarayıcı ses çalamıyor.', { tur: 'uyari' });
  else if (!$('#ayar-formu').elements.ses.checked) toastGoster('Ses efektleri şu an kapalı; açmak için anahtarı kullan.');
});

$('#ayar-sifirla').addEventListener('click', () => {
  ayarlariSifirla();
  toastGoster('Görünüm ilk hâline döndü.', { tur: 'basari' });
});

kurulumDugmesiniBagla($('#ana-ekrana-ekle'), { ipucu: $('#ios-ipucu') });
pwaDurumunuDinle((d) => {
  const alan = $('#cevrimdisi-durum');
  $('#yuklu-ipucu').hidden = !d.yuklu;
  // S26: çalışan sürüm (ör. "Sürüm: 1.0.0-s26")
  const surumSatiri = $('#uygulama-surumu');
  surumSatiri.hidden = !d.surum;
  if (d.surum) surumSatiri.textContent = `Sürüm: ${d.surum}`;
  if (!d.destek) {
    alan.dataset.durum = 'yok';
    alan.textContent = location.protocol === 'file:'
      ? 'Çevrimdışı kullanım için uygulamayı yerel sunucuyla ya da internet adresinden aç.'
      : 'Bu tarayıcı çevrimdışı kullanımı desteklemiyor.';
  } else if (d.cevrimdisiHazir) {
    alan.dataset.durum = 'hazir';
    alan.textContent = d.cevrimici ? 'İnternet olmadan da açılmaya hazır.' : 'Şu an çevrimdışısın; uygulama çalışıyor.';
  } else if (d.kurulumHatasi) {
    alan.dataset.durum = 'yok';
    alan.textContent = 'Çevrimdışı kullanım hazırlanamadı. İnternet bağlantını kontrol edip sayfayı yenile.';
  } else {
    alan.dataset.durum = 'bekliyor';
    alan.textContent = 'Çevrimdışı kullanım hazırlanıyor… (sayfayı bir kez yenilemen gerekebilir)';
  }
});

$('#sonuclari-sil').addEventListener('click', () => {
  const p = aktifProfil();
  if (!p || sinifModundaEngelle()) return;
  if (!confirm(`${p.takmaAd} profilinin tüm çalışma sonuçları silinsin mi? “Okundu” bilgileri, odak günlüğü, seviye seçimleri, XP, seri ve rozetler de silinir; profil, kendi metinlerin ve favorilerin kalır. Bu işlem geri alınamaz.`)) return;
  profilKayitlariniSil(p.id); // sonuçlar ve seviye seçimleri
  ilerlemeSonuclariniSil(p.id); // S20: XP, seri günleri, rozetler (günlük hedef seçimi kalır)
  if (etkinRota()?.yol.startsWith('/ilerleme')) ilerlemeCiz();
  // Kütüphanedeki “okundu / en iyi anlama” bilgisi (metin bankası dosyası gerekince yüklenir)
  import('./engine/text-bank.js').then((m) => m.okunanlariSil(p.id)).catch((h) => console.error('[sonuclari-sil]', h));
  // S12: odak günlüğü (zamanlayıcı seçimleri kalır); sayfa açıksa yenilenir
  import('./modules/odak/odak-veri.js').then((m) => { m.odakGunluguSil(p.id); if (etkinRota()?.yol === '/odak') odakCiz(); })
    .catch((h) => console.error('[sonuclari-sil]', h));
  anaEkraniGuncelle();
  ayarSayfasiniGuncelle();
  toastGoster('Sonuçlar silindi. Yeni bir başlangıç!', { tur: 'basari' });
});

const silmeOnayi = $('#silme-onayi');
const tumunuSil = $('#tumunu-sil');
function silmeOnayiniKapat(odakGeri = true) {
  silmeOnayi.hidden = true;
  tumunuSil.setAttribute('aria-expanded', 'false');
  if (odakGeri) tumunuSil.focus();
}
tumunuSil.addEventListener('click', () => {
  silmeOnayi.hidden = false;
  tumunuSil.setAttribute('aria-expanded', 'true');
  $('#tumunu-sil-vazgec').focus();
});
$('#tumunu-sil-vazgec').addEventListener('click', () => silmeOnayiniKapat());
silmeOnayi.addEventListener('keydown', (e) => { if (e.key === 'Escape') silmeOnayiniKapat(); });
$('#tumunu-sil-onay').addEventListener('click', () => {
  silmeOnayiniKapat(false);
  if (sinifModundaEngelle()) return;
  if (profilModal.open) profilModal.close();
  tumVeriyiSil();
  git('/', { degistir: true });
  profilBaslat(); // profil kalmadığı için karşılama açılır
  ayarlariSifirla();
  duyur('Tüm veriler silindi.');
});

// 9) Başlat: profil yoksa karşılama açılır
rotaBaslat({
  bulunamadi(yol) {
    const baglanti = [...document.querySelectorAll('a[data-yakinda]')].find((a) => a.getAttribute('href') === `#${yol}`);
    yakindaUyarisi(baglanti?.dataset.yakinda);
    git('/', { degistir: true });
  },
});
profilBaslat();
// S24: sınıf modunda açılışta “Kim çalışıyor?” (profiller penceresi) gelir
if (sinifModuAcikMi() && aktifProfil() && profilleriGetir().length > 1) modalAc(profilModal);

// S12: süren odak zamanlayıcısı (sayfa yenilendiyse) kaldığı yerden sürer; bitiş zili ve bildirimi hangi sayfada olunursa olsun gelir
import('./modules/odak/odak-zamanlayici.js').then((m) => m.zamanlayiciKur()).catch((h) => console.error('[odak-zamanlayici]', h));

// Geliştirici denemesi: yerel sunucuda ve aynı ev ağındaki adreste (telefondan deneme) konsol araçları ve görünüm düğmeleri.
// sw.js gelistirmeMi() ile aynı kural (service worker modül içe aktaramadığı için iki yerde); yayındaki alan adında hiçbiri çıkmaz
function gelistirmeAdresiMi(ad = location.hostname) {
  if (ad === 'localhost' || ad === '127.0.0.1' || ad === '[::1]' || ad.endsWith('.local')) return true;
  if (/^(10|192\.168)\./.test(ad)) return true;
  return /^172\.(1[6-9]|2\d|3[01])\./.test(ad);
}

// S29 GEÇİCİ: yayına kadar görünüm seçimi her adreste (Vercel dahil) Ayarlar'da görünür.
// YAYINDAN ÖNCE false yap: o zaman kutu yalnız yerel sunucuda ve ev ağında çıkar (S27 kuralı: görünümü yönetici seçer)
const GECICI_GORUNUM_SECIMI = true;

// S29: telefonda konsol olmadığı için görünüm Ayarlar sayfasının sonundaki kutudan değiştirilir
function gelistiriciKutusu() {
  const durum = el('p', { sinif: 'soluk', role: 'status' });
  // S34a: 2-4. sınıf profilinde ekran her zaman çocuk görünümündedir; kayıt yine değişir
  const yaz = () => {
    const kayit = hesapBilgisi().gorunum === 'cocuk' ? 'çocuk' : 'profesyonel';
    const ekran = cocukGorunumuMu() ? 'çocuk' : 'profesyonel';
    durum.textContent = kayit === ekran ? `Şu anki görünüm: ${ekran}` : `Hesap görünümü: ${kayit}; ekranda ${ekran} (2-4. sınıf profili)`;
  };
  const dugme = (metin, ad) => el('button', {
    type: 'button', sinif: 'btn btn--ikincil btn--kucuk', metin,
    onclick: () => { gorunumAyarla(ad); yaz(); toastGoster(`Görünüm: ${metin}`); },
  });
  yaz();
  ($('.ayar-izgara') ?? $('.ayarlar-sayfasi'))?.append(el('section', { sinif: 'kart ayar-bolumu', 'aria-labelledby': 'gelistirici-baslik' },
    el('h2', { id: 'gelistirici-baslik', metin: 'Görünüm (deneme)' }),
    el('p', { sinif: 'alan__ipucu', metin: 'Geçici: yayına alınmadan önce kaldırılacak. Seçim bu cihazda saklanır. 2-4. sınıf profilinde ekran her zaman çocuk görünümündedir.' }),
    el('div', { sinif: 'yedek-eylemler' }, dugme('Çocuk görünümü', 'cocuk'), dugme('Profesyonel görünüm', 'profesyonel')),
    durum));
}
// S60-d2: bütün rozetleri kazanılmış gibi göster (kaydedilmez; sayfa yenilenince kalkar). S60-d3: yalnız konsoldan (odakDeneme.rozetler)
function rozetDenemesiniAc(acik) {
  rozetDenemesi(acik);
  if (etkinRota()?.yol.startsWith('/ilerleme')) ilerlemeCiz();
  toastGoster(acik ? 'Deneme: bütün rozetler açık gösteriliyor (kaydedilmez).' : 'Deneme kapandı: gerçek rozetler gösteriliyor.');
  return acik;
}

if (GECICI_GORUNUM_SECIMI || gelistirmeAdresiMi()) gelistiriciKutusu();

if (gelistirmeAdresiMi()) {
  window.odakDeneme = {
    kayitEkle, ozet, sesCal, molaEsiginiAyarla, gozMolasiEsiginiAyarla,
    // S17: finali 21 gün beklemeden denemek için başlangıç tarihini geri alır: odakDeneme.testBaslangiciniGeriAl(21)
    testBaslangiciniGeriAl: (gun) => import('./modules/testler/test-veri.js').then((m) => m.baslangiciGeriAl(gun)),
    // S19: kurs denemesi: kursGeriAl(3) → 3 gün ara verilmiş gibi; kursIlerle(20) → 20 günü hızlıca tamamla (sonra #/kurs sayfasını yenile)
    kursGeriAl: (gun) => import('./modules/kurs/kurs-veri.js').then((m) => m.kursTarihiniGeriAl(gun)),
    kursIlerle: (gun) => import('./modules/kurs/kurs-veri.js').then((m) => m.kursDenemeIlerle(gun)),
    // S27: görünüm denemesi: odakDeneme.gorunum('cocuk') ya da odakDeneme.gorunum('profesyonel'); argümansız: şu anki bilgi
    gorunum: (ad) => (ad ? gorunumAyarla(ad) : hesapBilgisi()),
    // S31: martı/yarasa hemen çıksın (30-60 sn beklemeden): odakDeneme.gokyuzu() → true | false (koşul uygun değil)
    gokyuzu: gokyuzuDene,
    // S33: dinamik temayı başka saatte dene: odakDeneme.saat('19:30') → {saat, dogus, batis, gunduz, sicak, ayEvresi}; odakDeneme.saat() gerçek saate döner
    saat: gokDeneme,
    // S50b: seviye görünümünü dene (hiçbir şey kaydedilmez, sayfa yenilenince kalkar): odakDeneme.seviye(17) · Kaptan Yıldızı: odakDeneme.seviye(20, 14) · gerçeğe dön: odakDeneme.seviye()
    seviye: (no, kaptan) => {
      const d = seviyeDenemesi(no, kaptan);
      anaEkraniGuncelle();
      if (etkinRota()?.yol.startsWith('/ilerleme')) ilerlemeCiz();
      toastGoster(d ? `Deneme: ekranda ${d.no}. seviye${d.kaptan ? `, ${d.kaptan} Kaptan Yıldızı` : ''} (kaydedilmez)` : 'Deneme kapandı: gerçek seviye gösteriliyor.');
      return d;
    },
    // S50b, S56: şu an gösterilen seviyenin ödül sırasını aç (iki görünümde; kayıt yok; önceki seviye bir altı): odakDeneme.seviyeKutla() · rozet kartlarıyla: odakDeneme.seviyeKutla(2)
    // S52: Fener’in ifade seçimini dene (kaydedilir; son 5 tekrar etmez): odakDeneme.fener('mola', 10) → [metin]; S52-d: 'giris' ve 'ipucu' ≈1/3 deniz sözü, gerisi null; odakDeneme.fener() → son gösterilen kimlikler
    fener: (durum, kac = 1) => (durum
      ? Array.from({ length: kac }, () => (['giris', 'ipucu'].includes(durum) ? fenerTemaliSozu(durum) : fenerIfadesi(durum, { degerler: { n: 7 } })))
      : sonGosterilenler()),
    // S60-d2: bütün rozetleri açık göster (kaydedilmez, sayfa yenilenince kalkar): odakDeneme.rozetler() · kapat: odakDeneme.rozetler(false)
    rozetler: (acik = true) => rozetDenemesiniAc(acik),
    seviyeKutla: (rozet = 0) => import('./engine/celebrate.js').then((m) => {
      const sv = seviyeBilgisi();
      const alt = Math.max(1, sv.seviye - 1);
      const yeniRozetler = ROZETLER.slice(0, Math.max(0, Math.min(5, Number(rozet) || 0))).map((r) => ({ ad: r.ad, ikon: r.ikon, olcut: r.olcut }));
      const kazanim = { seviyeAtladi: sv.seviye > 1, seviye: sv, onceki: { seviye: alt, yuzde: 40, denizSira: sv.seviye > 1 ? undefined : sv.denizSira }, yeniRozetler };
      return !!m.odulGoster(document.body, m.odulKartlari({ kazanim }));
    }),
  };
}

// S25: açılış bitti. Bundan önceki hata “Uygulama açılamadı” ekranını, sonraki hatalar kapatılabilir uyarı bandını açar (js/core/hata-yakala.js)
document.documentElement.dataset.uygulama = 'hazir';
