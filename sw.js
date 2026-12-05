// Service worker: uygulama dosyalarını önbelleğe alır, internet yokken uygulamayı açar; SURUM değişince günceller (S26: kapsama göre önbellek adı, sürüm sorgusu, tam kabuk listesi; S27: cocuk.css, hesap.js; S28: renkli ikonlar, Fener, algi.js kabukta; S29: ses katmanı, yeni dosya yok; S30: fener-mesajlari.js kabukta; S31: gokyuzu.js kabukta; S32: fener-sahnesi.js kabukta; S33: gun-isigi.js, gok-cisimleri.js kabukta; S34a: siniflar.js kabukta, sinif-bantlari.json; S34b: sinif2.json, sinif3.json; S34c: sinif4.json, 2-4. sınıf desteleri, kelime-havuzu.js; S34d: yeni dosya yok; S34e-1: yeni dosya yok; S34f: yeni dosya yok; S34-son: yeni dosya yok; S35a: yeni dosya yok; S35b: kurs-karne.js DOSYALAR’da; S35c: gorev/gorev-veri.js ve gorev/gorev-karti.js DOSYALAR’da; S35c-d, d2, d3, d4: yeni dosya yok; S36a: js/core/veri-yukle.js DOSYALAR’da; yonetim/ ve yonetim-yedek/ hiç işlenmez, önbelleğe girmez; S36d: egzersiz-ayarlari.js, dikkat-ayarlari.js ve data/egzersiz-ayarlari/dikkat.json DOSYALAR’da; S36e: goz-ayarlari.js ve data/egzersiz-ayarlari/goz.json DOSYALAR’da; S36f: hafiza-ayarlari.js, okuma-ayarlari.js, data/egzersiz-ayarlari/hafiza.json ve okuma.json DOSYALAR’da (exercise-frame ve eye-rest okuma-ayarlari.js’i sonradan yükler); S36g: data/deste-listesi.json DOSYALAR’da; S36h: data/fener-mesajlari.json DOSYALAR’da (app.js açılışta okur; yoksa kod içi metinler); S37a: js/engine/modes/kaybolan.js DOSYALAR’da (Oku ve Anla yükler); S37b: yeni dosya yok (gorev-karti.js kaybolan.js’i sonradan yükler); S39: js/modules/goz/kac-tane.js DOSYALAR’da (katalog yükler); S39b: js/engine/sayi-paneli.js ve js/modules/goz/say-bakalim.js DOSYALAR’da; S40: js/modules/goz/fener-gozu.js DOSYALAR’da; S40-d: yeni dosya yok; S41: js/core/hece.js ZORUNLU’da (a11y.js içe aktarır); S41-d: yeni dosya yok; S41-d4, S41-d5, S41-d6: yeni dosya yok; S41-d6: a11y.js reader-panel.js’i sonradan yükler (DOSYALAR’da); S41-d7, S41-d8, S41-d9, S41-d10, S41-d11, S41-d12, S41-d13: yeni dosya yok; S41-d11: egzersiz-listesi.js hafiza/teknikler.js’i sonradan yükler (DOSYALAR’da); S48n: yeni dosya yok (data/texts/sinif2-8.json içeriği genişledi, 78 → 200 metin); S49: js/core/sunucu-saati.js ve js/engine/seviye-hesap.js ZORUNLU’da (app.js ve motivasyon.js içe aktarır), data/seviyeler.json DOSYALAR’da (motivasyon.js sonradan okur); sunucu saati HEAD isteğiyle sorulur, bu dosya yalnız GET’i yanıtladığı için önbelleğe girmez); S50: js/engine/seviye-ikonlari.js ZORUNLU’da (celebrate.js içe aktarır), js/modules/ilerleme/seviye-yolu.js DOSYALAR’da (app.js sonradan yükler); S50b: yeni dosya yok; S52: js/core/fener-ipucu.js ZORUNLU’da (app.js, exercise-frame.js ve eye-rest.js içe aktarır), data/fener-ipuclari.json DOSYALAR’da (app.js açılışta okur; yoksa Fener eski metinleriyle konuşur); S52-d: yeni dosya yok; S53: yeni dosya yok (exercise-frame.js katalog.js’i içe aktarır; ikisi de ZORUNLU’da); S53-d: yeni dosya yok; S54: js/core/tam-ekran.js ZORUNLU’da (app.js ve exercise-frame.js içe aktarır); S55a: js/engine/izgara.js, js/engine/bulmaca-ayarlari.js, js/modules/bulmaca/kelime-avi.js, js/modules/bulmaca/kelime-avi-veri.js, data/egzersiz-ayarlari/bulmaca.json ve data/bulmaca/atasozleri.json DOSYALAR’da (katalog Kelime Avı’nı sonradan yükler); S55b: js/modules/bulmaca/hece-yapbozu.js ve hece-yapbozu-veri.js DOSYALAR’da; S55b-d: yeni dosya yok (katalog sonradan yükler; değişen hece.js zaten ZORUNLU’da); S55c: js/modules/bulmaca/mini-cengel.js, mini-cengel-veri.js ve data/bulmaca/cengel.json DOSYALAR’da (katalog Mini Çengel’i sonradan yükler); S55c-d: yeni dosya yok; S55d: js/modules/bulmaca/resimli-sudoku.js ve resimli-sudoku-veri.js DOSYALAR’da (katalog Resimli Sudoku’yu sonradan yükler; bulmaca her turda üretilir, veri dosyası yok); S55d-d: yeni dosya yok (index.html ve icons/cocuk-ikonlar.svg ZORUNLU’da); S55d-e: yeni dosya yok; S55e: yeni dosya yok (değişen bulmaca-ayarlari.js, egzersiz-ayarlari.js ve mini-cengel.js zaten DOSYALAR’da; panel dosyaları sw’ye girmez); S55e-d: yeni dosya yok (değişen cocuk.css, fener.js ve exercise-frame.js zaten ZORUNLU’da); S55e-d2: yeni dosya yok (değişen components.css zaten ZORUNLU’da); S56: yeni dosya yok (değişen celebrate.js, exercise-frame.js, motivasyon.js, components.css ve cocuk.css zaten ZORUNLU’da, kurs-sayfasi.js DOSYALAR’da); S57: yeni dosya yok (değişen components.css ve cocuk.css ZORUNLU’da, gorev-karti.js ve gorev-veri.js DOSYALAR’da; S57-d: yeni dosya yok, index.html’den kısa özet kutuları kalktı, seri ve son 7 gün Bugünün Görevi kartında; S57-d3: yeni dosya yok, ana sayfadan Çalışma alanları kalktı; S58: yeni dosya yok (değişen kurs-sayfasi.js, kurs-veri.js, course-planner.js, seviye-testi.js, gorev-karti.js ve data/course-rules.json zaten DOSYALAR’da); S59-d4: kurs sayfası geniş ekranda kaymaz (yeni dosya yok); S59-d3: sıralı dersler, eski tarz pusula, kıvrımlı rotalar, pencerede kaydırma kilidi, küçük alıştırma düğmesi (yeni dosya yok); S59-d2: harita genişliği ve ders penceresi (yeni dosya yok); S59-d: ada haritası akıcılık ve inceleme düzeltmeleri (yeni dosya yok); S59: js/modules/kurs/ada-veri.js, ada-cizimleri.js, kurs-haritasi.js ve liman-kutlamasi.js DOSYALAR’da (kurs-sayfasi.js içe aktarır; değişen tokens.css ve cocuk.css zaten ZORUNLU’da))
// YAYIN KURALI (S26): Yayındaki herhangi bir dosya değişince SURUM'u artır, yoksa kullanıcılar eski sürümde kalır.
//   1.<küçük>.<yama>-s<oturum>: hata düzeltmesi → yama +1 (1.0.1), yeni özellik → küçük +1, yama 0 (1.1.0).
//   Yeni dosya: açılışta gerekiyorsa ZORUNLU'ya, sonradan yükleniyorsa DOSYALAR'a yaz.

const SURUM = '1.44.11-s60d11'; // v1.44.7 (S60-d7): kurs sürerken “Yeni kurs başlat”ın uyarı yazısı düğmenin altında değil, basınca açılan onay penceresinde. v1.44.6 (S60-d6): kurs sürerken “Yeni kurs başlat” kırmızı tonda. v1.44.3 (S60-d3): Denizlerin Hâkimi’nin çerçevesi kendine özgü, dönen çok renkli ışık halkası (altın yok); rozet denemesi yalnız konsolda. v1.44.2 (S60-d2): rozet denemesi (kaydedilmez). v1.44.1 (S60-d): telefonda rozet sıraları yana kaymaz: 7 küçük altıgen yan yana, dokununca ayrıntı sıranın altında. v1.44.0 (S60): 28 rozet, 4 kademe (gri, mavi, mor, altın; son seviyenin rozeti Denizlerin Hâkimi gradyan), altıgen çerçeve, rozetlerin kendi ikonları (rz-*), “etkin gün” yerine “aktif gün”. Önceki: v1.43.4 (S59-d4): v1.43.4 (S59-d4): çocuk görünümünde kurs sayfası bilgisayarda kaymaz: üstte başlık ve ilerleme çubuğu, solda harita (yalnız harita kendi içinde kayar), sağda sayılar, plan notu, ders düğmesi ve öbür bilgiler; telefonda düzen aynı; sağ sütunda kartın üzerine gelince yatay kaydırma çıkmaz; pusula harita renklerinde (kum, koyu deniz yeşili, mercan). Önceki v1.43.3 (S59-d3): kurs dersleri sırayla açılır (sıradaki ders bitmeden sonrakine başlanmaz); ada penceresi açıkken arkadaki harita tekerlekle kaymaz; pusula eski tarz pirinç-parşömen ve daha küçük; adalar arası rotalar hafif kıvrımlı; egzersizlerde “Önce alıştırma yap” düğmesi küçük ve Başla’nın altında. Önceki v1.43.2 (S59-d2): ada haritası bilgisayarda geniş (çizim genişliği alana göre 420-1000 birim, adalar aynı boyda), adalar zikzak ve araları açık; ada ders penceresi geniş, tek kaydırma, dersler yan yana. Önceki v1.43.1 (S59-d): ada haritası düzeltmesi: geniş ekranda harita 560 px’te kalır (yakınlaşmış görünmüyordu); telefonda akıcılık: sis filtresiz yumuşak dolgu, gece parlaklık filtresi kalktı, ekran dışındaki deniz süsleri ve sis durur, kaydırırken animasyonlar duraklar; yarıda kalan yolculuk yeniden oynar, kutlama kartı kaybolmaz, kutlamada ada penceresi açılmaz, odak geri döner, ikinci kursta rozet sözleri. Önceki: v1.43.0 (S59): Akıllı Kurs’ta çocuk görünümünde ada haritası: her gün bir ada, avatar bugünün adasında; ertesi gün kayıkla yeni adaya geçer ve sis kalkar; canlı deniz ve adalar, sağ altta pusula; son gün Varış Limanı’nda Fener karşılar, kurs bitince havai fişek ve konfetiyle kutlar. Profesyonel görünüm değişmedi. Önceki: 1.42.0 (S58): Akıllı Kurs revizyonu: ilk kursta seviye testi zorunlu, aynı gün aynı çalışma iki kez yok (dün yapılan da mümkünse gelmez), gelişim alanı daha sık, havuzlarda yeni göz oyunları ve bulmacalar, günlük süre ilkokulda 10/15, ortaokulda 15/20 dk, bütün dersler bitmeden gün bitmez, kısa plan kaldırıldı. Önceki: 1.41.0 (S57): ana sayfada Bugünün Görevi kartı katlanır özet oldu: hedef çubuğunun altında tek “Sıradaki” düğmesi, adımların listesi “Tüm adımlar” bölümünde açılır (açık/kapalı hatırlanır), seri kartta yinelenmez. Önceki: 1.40.0 (S56): seviye atlama ve yeni rozetler için “ödül sırası”: iki görünümde de kartlar arka arkaya; seviye kartında çubuk dolar ve eski seviye ikonu yenisine dönüşür, rozet kartında rozet mühür gibi oturur; profesyonelde sade, hareketi azaltta durgun. Önceki: 1.39.1 (S55e-d2): Egzersizler sayfasında geniş ekranda Bulmaca Köşesi kartının listesi kartın üstünde değil altında açılır. Önceki: 1.39.0 (S55e-d): çocuk görünümünde sonuç ekranında Fener’in ışığı 4 tur döner, yıldızlar yavaşça ışıldamayı sürdürür. Önceki: 1.38.3 (S55e): bulmaca ayarlarının denetleyicisine dar ekran ve son basamak kuralları, Mini Çengel’de silinen bulmacanın sonucu “Artık yok”
const ONEK = 'odak-akademi-';
// Aynı alan adında iki kopya (ör. /odak-akademi/ ve /odak-deneme/) birbirinin önbelleğini silmesin diye adda kapsam yolu da var
const KAPSAM = new URL(self.registration.scope).pathname;
const ONBELLEK = `${ONEK}${SURUM}@${KAPSAM}`;

// Kabuk: index.html'in yüklediği her şey ve app.js'in doğrudan içe aktardığı her modül (S26: liste açılış zinciriyle eşitlendi).
// Biri bile eksikse kurulum başarısız sayılır (yarım kurulumla "çevrimdışı hazır" denmesin).
const ZORUNLU = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './css/library.css',
  './css/odak.css',
  './css/lessons.css',
  './css/srs.css',
  './css/testler.css',
  './css/kurs.css',
  './css/ilerleme.css',
  './css/rehber.css',
  './css/veli.css',
  './css/cocuk.css',
  './icons/fener.svg',
  './icons/cocuk-ikonlar.svg', // S28: çocuk görünümünde açılışta okunur
  './js/app.js',
  './js/core/hata-yakala.js',
  './js/core/a11y.js',
  './js/core/ui.js',
  './js/core/utils.js',
  './js/core/storage.js',
  './js/core/store.js',
  './js/core/router.js',
  './js/core/profile.js',
  './js/core/metrics.js',
  './js/core/settings.js',
  './js/core/sound.js',
  './js/core/pwa.js',
  './js/core/hesap.js',
  './js/core/ikon-seti.js', // S28
  './js/core/gun-isigi.js', // S33: a11y.js içe aktarır
  './js/core/siniflar.js', // S34a: profile.js ve hesap.js içe aktarır
  './js/core/hece.js', // S41: a11y.js içe aktarır
  './js/core/sunucu-saati.js', // S49: app.js ve motivasyon.js içe aktarır
  './js/core/fener-ipucu.js', // S52: app.js, exercise-frame.js ve eye-rest.js içe aktarır
  './js/core/tam-ekran.js', // S54: app.js ve exercise-frame.js içe aktarır
  './js/engine/exercise-frame.js',
  './js/engine/celebrate.js',
  './js/engine/eye-rest.js',
  './js/engine/motivasyon.js',
  './js/engine/seviye-hesap.js', // S49: motivasyon.js içe aktarır
  './js/engine/seviye-ikonlari.js', // S50: celebrate.js içe aktarır
  './js/engine/fener.js', // S28: app.js içe aktarır
  './js/engine/fener-mesajlari.js', // S30: fener.js ve app.js içe aktarır
  './js/engine/gokyuzu.js', // S31: app.js içe aktarır
  './js/engine/fener-sahnesi.js', // S32: app.js içe aktarır
  './js/engine/gok-cisimleri.js', // S33: app.js içe aktarır
  './js/engine/algi.js', // S28: fener.js içe aktardığı için kabukta (DOSYALAR'dan taşındı)
  './js/modules/katalog.js',
  './js/modules/egzersiz-listesi.js',
  './js/modules/veli/veli-veri.js',
];

// Diğer dosyalar: tek tek eklenir; eksik olan konsola yazılır, diğerleri yine önbelleğe girer
const DOSYALAR = [
  './gizlilik.html',
  './icons/uygulama-ikonu.svg',
  './icons/ikon-180.png',
  './icons/ikon-192.png',
  './icons/ikon-512.png',
  './icons/ikon-maskable-512.png',
  './fonts/atkinson-hyperlegible-next-regular.woff2',
  './fonts/atkinson-hyperlegible-next-bold.woff2',
  './fonts/ofl-atkinson-hyperlegible-next.txt',
  './css/exercise.css',
  './js/engine/reader-engine.js',
  './js/engine/reader-modes.js',
  './js/engine/modes/rehber.js',
  './js/engine/modes/kelime-grubu.js',
  './js/engine/modes/serbest.js',
  './js/engine/modes/rsvp.js',
  './js/engine/modes/kaybolan.js', // S37a: Oku ve Anla yükler
  './js/engine/reader-panel.js',
  './js/engine/quiz-engine.js',
  './js/engine/text-bank.js',
  './js/engine/text-picker.js',
  './js/engine/flas.js',
  './js/engine/sayi-paneli.js', // S39b: kac-tane.js ve say-bakalim.js içe aktarır
  './js/engine/attention-core.js',
  './js/engine/memory-core.js',
  './js/engine/lesson-engine.js',
  './js/engine/srs.js',
  './js/engine/kelime-havuzu.js', // S34c: kelime-listesi.js içe aktarır
  './js/engine/radar.js',
  './js/engine/course-planner.js',
  './js/core/veri-yukle.js', // S36a: ayar dosyalarını okuyan modüller sonradan içe aktarır
  './js/engine/egzersiz-ayarlari.js', // S36d: ayar dosyalarının ortak katmanı
  './js/engine/dikkat-ayarlari.js', // S36d: dikkat oyunları ve attention-core içe aktarır
  './js/engine/goz-ayarlari.js', // S36e: göz oyunları içe aktarır
  './js/engine/hafiza-ayarlari.js', // S36f: hafıza oyunları içe aktarır
  './js/engine/okuma-ayarlari.js', // S36f: reader-engine içe aktarır; exercise-frame ve eye-rest sonradan yükler
  './js/engine/grafik.js',
  './js/modules/dikkat/hizli-dokun.js',
  './js/modules/dikkat/stroop.js',
  './js/modules/dikkat/git-dur.js',
  './js/modules/dikkat/iptal-testi.js',
  './js/modules/dikkat/surekli-dikkat.js',
  './js/modules/goz/schulte.js',
  './js/modules/goz/nesne-takibi.js',
  './js/modules/goz/satir-ritmi.js',
  './js/modules/goz/periferik-flas.js',
  './js/modules/goz/grup-flasi.js',
  './js/modules/goz/kelime-piramidi.js',
  './js/modules/goz/sekilli-metin.js',
  './js/modules/goz/fark-bul.js',
  './js/modules/goz/gorsel-arama.js',
  './js/modules/goz/simge-esle.js',
  './js/modules/goz/ayna-dondur.js',
  './js/modules/goz/goz-molasi.js',
  './js/modules/goz/kac-tane.js', // S39: katalog yükler
  './js/modules/goz/say-bakalim.js', // S39b: katalog yükler
  './js/modules/goz/fener-gozu.js', // S40: katalog yükler
  './js/engine/izgara.js', // S55a: ortak ızgara motoru (Kelime Avı içe aktarır)
  './js/engine/bulmaca-ayarlari.js', // S55a: Bulmaca Köşesi ayar tanımı
  './js/modules/bulmaca/kelime-avi.js', // S55a: katalog yükler
  './js/modules/bulmaca/kelime-avi-veri.js', // S55a: Kelime Avı’nın saf kısmı
  './js/modules/bulmaca/hece-yapbozu.js', // S55b: katalog yükler
  './js/modules/bulmaca/hece-yapbozu-veri.js', // S55b: Hece Yapbozu’nun saf kısmı
  './js/modules/bulmaca/mini-cengel.js', // S55c: katalog yükler
  './js/modules/bulmaca/mini-cengel-veri.js', // S55c: Mini Çengel’in saf kısmı
  './js/modules/bulmaca/resimli-sudoku.js', // S55d: katalog yükler
  './js/modules/bulmaca/resimli-sudoku-veri.js', // S55d: Resimli Sudoku’nun saf kısmı (tek çözümlü üretici)
  './js/modules/hafiza/rakam-dizisi.js',
  './js/modules/hafiza/corsi-bloklari.js',
  './js/modules/hafiza/n-geri.js',
  './js/modules/hafiza/kelime-listesi.js',
  './js/modules/hafiza/eslestirme.js',
  './js/modules/hafiza/teknikler.js',
  './js/modules/hafiza/tekrar.js',
  './js/modules/oku/hizli-oku.js',
  './js/modules/oku/oku-anla.js',
  './js/modules/kutuphane/kutuphane.js',
  './js/modules/kutuphane/metin-formu.js',
  './js/modules/odak/odak-veri.js',
  './js/modules/odak/odak-zamanlayici.js',
  './js/modules/odak/odak-araclari.js',
  './js/modules/odak/nefes.js',
  './js/modules/testler/test-veri.js',
  './js/modules/testler/seviye-testi.js',
  './js/modules/kurs/kurs-veri.js',
  './js/modules/kurs/kurs-sayfasi.js',
  './js/modules/kurs/kurs-karne.js', // S35b: kurs-sayfasi.js ve ilerleme-sayfasi.js içe aktarır
  './js/modules/kurs/ada-veri.js', // S59: ada haritası (kurs-sayfasi.js içe aktarır)
  './js/modules/kurs/ada-cizimleri.js',
  './js/modules/kurs/kurs-haritasi.js',
  './js/modules/kurs/liman-kutlamasi.js',
  './js/modules/gorev/gorev-veri.js', // S35c: gorev-karti.js içe aktarır
  './js/modules/gorev/gorev-karti.js', // S35c: app.js ana sayfada sonradan yükler
  './js/modules/ilerleme/ilerleme-veri.js',
  './js/modules/ilerleme/ilerleme-sayfasi.js',
  './js/modules/ilerleme/seviye-yolu.js', // S50: app.js sonradan yükler
  './js/modules/rehber/rehber-veri.js',
  './js/modules/rehber/rehber-icerik.js',
  './js/modules/rehber/rehber-sayfasi.js',
  './js/modules/rehber/cornell.js',
  './js/modules/rehber/zihin-haritasi.js',
  './js/modules/rehber/haftalik-plan.js',
  './js/modules/veli/veli-disa.js',
  './js/modules/veli/veli-sayfasi.js',
  './data/texts/sinif2.json', // S34b
  './data/texts/sinif3.json', // S34b
  './data/texts/sinif4.json', // S34c
  './data/texts/sinif5.json',
  './data/texts/sinif6.json',
  './data/texts/sinif7.json',
  './data/texts/sinif8.json',
  './data/kelimeler.json',
  './data/lessons/hikaye-zinciri.json',
  './data/lessons/mekan-yontemi.json',
  './data/lessons/akrostis-kisaltma.json',
  './data/lessons/gorsellestirme.json',
  './data/lessons/anahtar-kelime.json',
  './data/lessons/gruplama.json',
  './data/lessons/tahmin-etme.json',
  './data/lessons/tara-sor-oku.json',
  './data/lessons/ana-fikir.json',
  './data/lessons/cikarim-yapma.json',
  './data/lessons/bes-n-bir-k.json',
  './data/lessons/soru-uretme.json',
  './data/lessons/ozetleme.json',
  './data/lessons/tablo-grafik.json',
  './data/decks/fen-terimleri.json',
  './data/decks/sosyal-kavramlar.json',
  './data/decks/matematik-terimleri.json',
  './data/decks/ingilizce-kelimeler.json',
  './data/decks/sinif2-kelimeler.json', // S34c
  './data/decks/sinif3-kelimeler.json', // S34c
  './data/decks/sinif4-kelimeler.json', // S34c
  './data/decks/sinif5-kelimeler.json',
  './data/decks/sinif6-kelimeler.json',
  './data/decks/sinif7-kelimeler.json',
  './data/decks/sinif8-kelimeler.json',
  './data/deste-listesi.json', // S36g: srs.js hazır deste listesini okur
  './data/fener-mesajlari.json', // S36h: app.js açılışta okur (yoksa kod içi metinler)
  './data/fener-ipuclari.json', // S52: app.js açılışta okur (yoksa Fener eski metinleriyle konuşur)
  './data/seviyeler.json', // S49: motivasyon.js okur (yoksa kod içi tablo)
  './data/tests/seviye-testi.json',
  './data/course-rules.json',
  './data/sinif-bantlari.json', // S34a: açılışta arka planda okunur (okuma ekranları ve kurs bekler)
  './data/egzersiz-ayarlari/dikkat.json', // S36d: dikkat oyunları açılırken okunur
  './data/egzersiz-ayarlari/goz.json', // S36e: göz oyunları açılırken okunur
  './data/egzersiz-ayarlari/hafiza.json', // S36f: hafıza oyunları açılırken okunur
  './data/egzersiz-ayarlari/okuma.json', // S36f: okuma ekranları ve mola önerileri okur
  './data/egzersiz-ayarlari/bulmaca.json', // S55a: Kelime Avı açılırken okunur
  './data/bulmaca/atasozleri.json', // S55a: Kelime Avı’nın gizli mesajları
  './data/bulmaca/cengel.json', // S55c: Mini Çengel bulmacaları
];

// Geliştirme: bilgisayardaki yerel sunucu ya da aynı ev ağındaki adres (telefondan deneme) → önce ağ denenir, değişiklik hemen görünür
function gelistirmeMi(ad) {
  if (ad === 'localhost' || ad === '127.0.0.1' || ad === '[::1]' || ad.endsWith('.local')) return true;
  if (/^(10|192\.168)\./.test(ad)) return true;
  return /^172\.(1[6-9]|2\d|3[01])\./.test(ad);
}
const GELISTIRME = gelistirmeMi(self.location.hostname);

self.addEventListener('install', (olay) => {
  olay.waitUntil((async () => {
    const onbellek = await caches.open(ONBELLEK);
    const taze = (d) => new Request(d, { cache: 'reload' });
    // Zorunlu kabuk: hata olursa kurulum durur, eski sürüm çalışmaya devam eder
    await onbellek.addAll(ZORUNLU.map(taze));
    const sonuc = await Promise.allSettled(DOSYALAR.map((d) => onbellek.add(taze(d))));
    const eksik = DOSYALAR.filter((_, i) => sonuc[i].status === 'rejected');
    if (eksik.length) console.warn('[sw] Önbelleğe alınamayan dosyalar (adı/yolu kontrol et):', eksik);
  })());
});

self.addEventListener('activate', (olay) => {
  olay.waitUntil((async () => {
    // Eski sürümler silinir: bu kapsamın eski adları ve S25 öncesi kapsamsız adlar (odak-akademi-0.4.3-s25 gibi)
    const adlar = await caches.keys();
    const eski = (a) => a.startsWith(ONEK) && a !== ONBELLEK && (a.endsWith(`@${KAPSAM}`) || !a.includes('@'));
    await Promise.all(adlar.filter(eski).map((a) => caches.delete(a)));
    await self.clients.claim();
  })());
});

// Sayfa "Şimdi güncelle" deyince yeni sürüm hemen devreye girer; S26: Ayarlar'daki sürüm satırı için SURUM_SOR
self.addEventListener('message', (olay) => {
  if (olay.data?.tip === 'BEKLEMEYI_ATLA') self.skipWaiting();
  if (olay.data?.tip === 'SURUM_SOR') olay.ports[0]?.postMessage({ surum: SURUM });
});

async function onbellegeYaz(istek, yanit) {
  if (!yanit || !yanit.ok || yanit.type !== 'basic') return;
  const onbellek = await caches.open(ONBELLEK);
  await onbellek.put(istek, yanit.clone());
}

async function onbellektenBul(istek) {
  const onbellek = await caches.open(ONBELLEK);
  return (await onbellek.match(istek, { ignoreSearch: true }))
    ?? (istek.mode === 'navigate' ? onbellek.match('./index.html') : undefined);
}

async function onceOnbellek(istek) {
  const kayitli = await onbellektenBul(istek);
  if (kayitli) return kayitli;
  const yanit = await fetch(istek);
  await onbellegeYaz(istek, yanit);
  return yanit;
}

async function onceAg(istek) {
  try {
    const yanit = await fetch(istek);
    await onbellegeYaz(istek, yanit);
    return yanit;
  } catch (hata) {
    const kayitli = await onbellektenBul(istek);
    if (kayitli) return kayitli;
    throw hata;
  }
}

self.addEventListener('fetch', (olay) => {
  const istek = olay.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  if (/\/yonetim(?:-yedek)?\//.test(new URL(istek.url).pathname)) return; // S36a: yönetim paneli (yalnız geliştirme) önbelleğe girmez, index.html’e düşmez
  if (istek.headers.has('range')) return;
  olay.respondWith(
    (GELISTIRME ? onceAg(istek) : onceOnbellek(istek)).catch(async () =>
      (await onbellektenBul(istek)) ?? new Response('Çevrimdışı: bu dosya henüz kaydedilmedi.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })),
  );
});
