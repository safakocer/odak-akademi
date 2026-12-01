// Egzersiz kataloğu (S55d-e: her kartın kendi ikonu, iki kart aynı ya da benzer ikonu kullanmaz (tests.html 43); S55d-d: Mini Çengel ikonu cengel, Resimli Sudoku ikonu sudoku (Bulmaca Köşesi izgara’da kalır); S55d: + Resimli Sudoku (2-8); S55c: + Mini Çengel (2-8); S55b: + Hece Yapbozu (S55b-d: 2-8); S55a: + Bulmaca Köşesi alanı (bulmaca) ve Kelime Avı; S53: her egzersiz kartında amac { ortaokul, ilkokul }: hazırlık ekranındaki “Ne işe yarar?” kutusunun tek kaynağı, kademe(sinif) ile seçilir (amacMetni); kart listelerinde gösterilmez; S41-d11: araçta isteğe bağlı dersSerisi ('okuma'): yalnız bu araçtan oluşan alanın panelinde ve sayfasında aracın dersleri kart olarak listelenir; S41-d7: Okuma alanının adı “Okuma Stratejileri”; Oku ve Anla ile Hızlı Oku listede: false (alan listelerinde görünmez, Kütüphane’den açılır; adresleri, kurs ve Bugünün Görevi bağlantıları aynen çalışır), donus: '/kutuphane'; S40: + Fener Gözü; S39b: + Say Bakalım; S39: + Kaç Tane?): çalışma alanları (modüller), egzersiz ve araç kartı bilgileri tek yerde; adres adı (#/egzersiz/<ad>) → egzersiz dosyası, dosya yalnızca açılınca yüklenir
// S34a: her kartta sınıf aralığı (sinif: [en, enCok]; yazılmazsa 2-8). Liste, ana sayfa ve kurs yalnız etkin profilin sınıfına uygun kartları gösterir; uygun olmayan adrese gelinirse #/sinif-disi/<ad>
import { TUM_ARALIK, araliktaMi, kademe } from '../core/siniflar.js';

// Egzersiz içeren çalışma alanları (ana sayfadaki kartlar #/modul/<ad> adresine gider; renkler data-modul ile)
export const MODULLER = Object.freeze([
  { ad: 'oku', baslik: 'Okuma Stratejileri', aciklama: 'Tahmin, 5N1K, ana fikir ve dahası', ikon: 'kitap' }, // S41-d7: okuma çalışmaları Kütüphane’den
  { ad: 'goz', baslik: 'Göz ve Algı', aciklama: 'Görsel tarama oyunları ve mola', ikon: 'goz' },
  { ad: 'dikkat', baslik: 'Dikkat', aciklama: 'Odak oyunları ve odak araçları', ikon: 'hedef' },
  { ad: 'hafiza', baslik: 'Hafıza', aciklama: 'Dizi oyunları, teknikler ve tekrar', ikon: 'ampul' },
  { ad: 'bulmaca', baslik: 'Bulmaca Köşesi', aciklama: 'Kelime ara, hecelerden kelime kur, tanımdan çengel çöz, simgeli sudoku çöz', ikon: 'izgara' }, // S55a; S55b: açıklamaya Hece Yapbozu; S55c: Mini Çengel; S55d: Resimli Sudoku
].map(Object.freeze));

// S34a: sınıf aralığı yazılmamışsa 2-8; dizi dondurulur
function aralikDondur(kart) {
  const yeni = { ...kart, sinif: Object.freeze(Array.isArray(kart.sinif) ? [...kart.sinif] : [...TUM_ARALIK]) };
  if (kart.amac) yeni.amac = Object.freeze({ ...kart.amac }); // S53
  return yeni;
}

// S53: “Ne işe yarar?” metninin öneri sınırları (uyarı, hata değil; tests.html 38): ilkokul ≤120, ortaokul ≤180 karakter, en çok 2 cümle
export const AMAC_ONERI = Object.freeze({ ilkokul: 120, ortaokul: 180, cumle: 2 });

// Kart bilgileri dosya yüklenmeden gösterilir. Yeni egzersiz: dosyasını yaz, buraya bir satır ekle (liste sırası = kart sırası)
const EGZERSIZLER = [
  // S41-d7: okuma çalışmaları alan listelerinde yok (listede: false); Kütüphane’de metin kartından açılır, adres doğrudan açıldıysa çıkınca Kütüphane’ye dönülür
  { ad: 'oku-anla', sinif: [2, 8], modul: 'oku', listede: false, donus: '/kutuphane', baslik: 'Oku ve Anla', ikon: 'oku-anla', etiket: 'Hız + anlama',
    aciklama: 'Metni oku, soruları yanıtla. Etkin okuma hızını gör.',
    amac: { ortaokul: 'Okuduğunu anlamayı ve anlayarak okuduğun hızı birlikte ölçmeyi amaçlar; ders kitabından bir bölümü okuyup ana noktalarını anlatırken bu beceriyi kullanırsın.',
      ilkokul: 'Okuduğunu anlamayı geliştirir. Bir hikâyeyi okuyup neler olduğunu anlatırken bu beceriyi kullanırsın.' },
    yukle: () => import('./oku/oku-anla.js') },
  { ad: 'hizli-oku', sinif: [2, 8], modul: 'oku', listede: false, donus: '/kutuphane', baslik: 'Hızlı Oku (deneme)', ikon: 'hizli-oku', etiket: 'Deneme',
    aciklama: 'Okuma modlarını ve hız ayarlarını dene.',
    amac: { ortaokul: 'Okuma modlarını ve hızları denemeni sağlar; anlayarak okuduğun rahat hızı tanımayı hedefler. Uzun bir metne başlarken kendine uygun hızı seçmek için bunu kullanırsın.',
      ilkokul: 'Farklı okuma yollarını denemeni sağlar. Sana rahat gelen okuma hızını tanımana yardımcı olur.' },
    yukle: () => import('./oku/hizli-oku.js') },
  { ad: 'hizli-dokun', sinif: [2, 8], modul: 'dikkat', baslik: 'Hızlı Dokun', ikon: 'simsek', etiket: '30 saniye',
    aciklama: 'Yanan ışıkları sönmeden yakala.',
    amac: { ortaokul: 'Ekranda beliren ışığa çabuk ve doğru tepki vermeyi çalışırsın; top oyununda topun geldiği yöne dönerken bu beceriyi kullanırsın.',
      ilkokul: 'Gördüğün şeye çabuk tepki vermeyi çalışırsın. Oyunlarda topu yakalarken de bu beceriyi kullanırsın.' },
    yukle: () => import('./dikkat/hizli-dokun.js') },
  // S11a: seçici dikkat oyunları (ortak ölçüm: js/engine/attention-core.js)
  // S34e: stroop 2-8 (2. sınıfta 3 renk, şekil ipucu baştan açık, en çok 2. basamak: data/sinif-bantlari.json)
  { ad: 'stroop', sinif: [2, 8], modul: 'dikkat', baslik: 'Renk mi, Kelime mi?', ikon: 'renk-kelime', etiket: '16-24 deneme',
    aciklama: 'Kelimeyi okuma, yazının rengini seç.',
    amac: { ortaokul: 'Alışkanlıkla gelen cevabı durdurup istenene odaklanmayı, yani dürtü kontrolünü geliştirir; bir yönergede asıl isteneni seçerken bu beceriyi kullanırsın.',
      ilkokul: 'Hemen aklına gelen cevabı durdurup doğru olanı seçmeyi çalışırsın. Kurala göre oynamana yardımcı olur.' },
    yukle: () => import('./dikkat/stroop.js') },
  { ad: 'git-dur', sinif: [2, 8], modul: 'dikkat', baslik: 'Dokun ya da Bekle', ikon: 'git-dur', etiket: '30-40 deneme',
    aciklama: 'Yalnız yıldıza dokun, öteki şekillerde bekle.',
    amac: { ortaokul: 'Ne zaman harekete geçip ne zaman bekleyeceğini ayırmayı, yani dürtü kontrolünü geliştirir; sınıfta söz almak için sıranı beklerken bu beceriyi kullanırsın.',
      ilkokul: 'Ne zaman dokunup ne zaman bekleyeceğini ayırmayı çalışırsın. Oyunlarda sıranı beklerken bunu kullanırsın.' },
    yukle: () => import('./dikkat/git-dur.js') },
  // S11b: iptal testi (seçici dikkat) ve sürekli dikkat
  { ad: 'iptal-testi', sinif: [2, 8], modul: 'dikkat', baslik: 'Hedef Avı', ikon: 'iptal', etiket: '6-8 satır',
    aciklama: 'Satırları tara, yalnız hedef şekilleri işaretle.',
    amac: { ortaokul: 'Satırları düzenli tarayıp yalnız hedefleri seçmeyi, yani seçici dikkati geliştirir; bir metinde aradığın kelimeyi ya da bir listede bir adı bulurken kullanırsın.',
      ilkokul: 'Satırlara sırayla bakıp yalnız aranan şekli bulmayı çalışırsın. Bir listede kendi adını ararken bunu kullanırsın.' },
    yukle: () => import('./dikkat/iptal-testi.js') },
  { ad: 'surekli-dikkat', sinif: [2, 8], modul: 'dikkat', baslik: 'Gece Nöbeti', ikon: 'nobet', etiket: '2-3 dakika',
    aciklama: 'Seyrek ve habersiz gelen hilali kaçırmadan yakala.',
    amac: { ortaokul: 'Uzun süre dikkatini aynı işte tutmayı, yani sürekli dikkati çalışırsın; uzun bir anlatımı ya da yönergeyi sonuna kadar izlerken bu beceriyi kullanırsın.',
      ilkokul: 'Bir süre boyunca dikkatini aynı yerde tutmayı çalışırsın. Uzun bir hikâye dinlerken de bunu kullanırsın.' },
    yukle: () => import('./dikkat/surekli-dikkat.js') },
  // S12: kutu nefes (Odak Araçları sayfasındaki mola bölümünden de açılır)
  { ad: 'nefes', sinif: [2, 8], modul: 'dikkat', baslik: 'Kutu Nefes', ikon: 'nefes', etiket: '1-3 dakika',
    aciklama: 'Al, tut, ver, tut: kare boyunca yavaş ve düzenli nefes.',
    amac: { ortaokul: 'Sayarak yavaş ve düzenli nefes almayı çalışırsın; bir çalışmaya başlamadan önce kısa bir ara verip yeniden odaklanırken bu adımları kullanırsın.',
      ilkokul: 'Sayarak yavaş ve düzenli nefes almayı çalışırsın. Bir işe başlamadan önce kısa bir ara vermene yardımcı olur.' },
    yukle: () => import('./odak/nefes.js') },
  { ad: 'schulte', sinif: [2, 8], modul: 'goz', baslik: 'Schulte Tablosu', ikon: 'schulte', etiket: '3×3 – 7×7',
    aciklama: 'Karışık sayıları 1’den başlayarak sırayla bul.',
    amac: { ortaokul: 'Bir tabloyu düzenli tarayıp aradığını bulmayı, yani görsel taramayı geliştirir; ders programında ya da bir tabloda aradığın bilgiyi bulurken kullanırsın.',
      ilkokul: 'Sayıları sırayla ararken gözünle düzenli taramayı çalışırsın. Bir sayfada aradığını bulmana yardımcı olur.' },
    yukle: () => import('./goz/schulte.js') },
  { ad: 'nesne-takibi', sinif: [2, 8], modul: 'goz', baslik: 'Nesne Takibi', ikon: 'yorunge', etiket: '1-3 dakika',
    aciklama: 'Başını sabit tut, hareket eden noktayı gözlerinle izle.',
    amac: { ortaokul: 'Başını sabit tutup hareket eden bir noktayı gözle izlemeyi çalışırsın; havadaki bir topu ya da tahtada gösterilen yeri takip ederken bu beceriyi kullanırsın.',
      ilkokul: 'Hareket eden bir noktayı gözünle izlemeyi çalışırsın. Havadaki bir topu takip ederken de bunu yaparsın.' },
    yukle: () => import('./goz/nesne-takibi.js') },
  { ad: 'satir-ritmi', sinif: [2, 8], modul: 'goz', baslik: 'Satır Ritmi', ikon: 'satirlar', etiket: 'Ritimli',
    aciklama: 'Işığı satır satır izle, satır başına rahatça geç.',
    amac: { ortaokul: 'Gözünü satır boyunca düzenli ilerletip sonraki satırın başına rahatça geçmeyi çalışırsın; uzun bir paragrafı satır atlamadan okurken bu beceriyi kullanırsın.',
      ilkokul: 'Satır sonundan sonraki satırın başına rahatça geçmeyi çalışırsın. Okurken satır atlamamana yardımcı olur.' },
    yukle: () => import('./goz/satir-ritmi.js') },
  { ad: 'periferik-flas', sinif: [4, 8], modul: 'goz', baslik: 'Periferik Flaş', ikon: 'cevre', etiket: '400 → 100 ms',
    aciklama: 'Ortaya bak, çevrede bir an beliren sayıyı ya da kelimeyi yakala.',
    amac: { ortaokul: 'Ortaya bakarken kenarda bir an beliren bilgiyi fark etmeyi çalışırsın; yürürken yandan yaklaşan bir bisikleti fark ederken bu beceriyi kullanırsın.',
      ilkokul: 'Ortaya bakarken kenarda bir an beliren şeyi fark etmeyi çalışırsın. Yürürken yandan geleni görmene yardımcı olur.' },
    yukle: () => import('./goz/periferik-flas.js') },
  { ad: 'grup-flasi', sinif: [4, 8], modul: 'goz', baslik: 'Grup Flaşı', ikon: 'grup-flas', etiket: '2-4 kelime',
    aciklama: 'Kısa süre görünen kelime grubunu bütün olarak gör, seç ya da yaz.',
    amac: { ortaokul: 'Kısa süre görünen kelime grubunu bütün olarak tanımayı hedefler; bir tabeladaki ya da başlıktaki birkaç kelimeyi tek bakışta okurken bu beceriyi kullanırsın.',
      ilkokul: 'Birkaç kelimeyi bir bakışta tanımayı çalışırsın. Kısa bir tabelayı okurken bu beceriyi kullanırsın.' },
    yukle: () => import('./goz/grup-flasi.js') },
  { ad: 'kelime-piramidi', sinif: [4, 8], modul: 'goz', baslik: 'Kelime Piramidi', ikon: 'piramit', etiket: 'Genişleyen satırlar',
    aciklama: 'Ortadaki kelimeye bakarken satırın iki ucunu da gör.',
    amac: { ortaokul: 'Ortadaki kelimeye bakarken satırın iki ucunu da fark etmeyi çalışırsın; kısa bir satırı ya da bir başlığı tek bakışta okurken bu beceriyi kullanırsın.',
      ilkokul: 'Ortaya bakarken satırın iki ucunu da görmeyi çalışırsın. Kısa satırları bir bakışta okumana yardımcı olur.' },
    yukle: () => import('./goz/kelime-piramidi.js') },
  { ad: 'sekilli-metin', sinif: [4, 8], modul: 'goz', baslik: 'Şekilli Metin', ikon: 'sekil', etiket: 'Kare · üçgen · elmas',
    aciklama: 'Metnini şekle diz, gözünü ortadan aşağı indirerek oku.',
    amac: { ortaokul: 'Metni ortasından aşağı doğru izleyerek okumayı ve satırlar arasında yerini korumayı çalışırsın; dar sütunlu bir yazıyı okurken bu beceriyi kullanırsın.',
      ilkokul: 'Şekle dizilmiş metni satır satır izleyerek okumayı çalışırsın. Kısa satırlı yazıları okumana yardımcı olur.' },
    yukle: () => import('./goz/sekilli-metin.js') },
  // S10: görsel algı oyunları ve 20-20-20 göz molası
  { ad: 'fark-bul', sinif: [2, 8], modul: 'goz', baslik: 'Farkı Bul', ikon: 'fark', etiket: '3-8 fark',
    aciklama: 'İki resmi karşılaştır, aradaki farkları bul.',
    amac: { ortaokul: 'İki resmi ayrıntısıyla karşılaştırmayı, yani görsel ayrıntıları fark etmeyi geliştirir; iki haritayı ya da iki şekli karşılaştırırken bu beceriyi kullanırsın.',
      ilkokul: 'İki resmi dikkatle karşılaştırıp farkları görmeyi çalışırsın. Küçük ayrıntıları fark etmene yardımcı olur.' },
    yukle: () => import('./goz/fark-bul.js') },
  { ad: 'gorsel-arama', sinif: [2, 8], modul: 'goz', baslik: 'Görsel Arama', ikon: 'arama', etiket: '12 deneme',
    aciklama: 'Kalabalığın içinde istenen şekli olabildiğince çabuk bul.',
    amac: { ortaokul: 'Kalabalık bir görüntüde aradığını bulmayı, yani görsel aramayı çalışırsın; dolu bir rafta bir kitabı ya da haritada bir yeri ararken bu beceriyi kullanırsın.',
      ilkokul: 'Birçok şeklin arasında aranan şekli bulmayı çalışırsın. Odanda bir eşyanı ararken de bunu kullanırsın.' },
    yukle: () => import('./goz/gorsel-arama.js') },
  { ad: 'simge-esle', sinif: [2, 8], modul: 'goz', baslik: 'Simge Anahtarı', ikon: 'anahtar', etiket: '60 saniye',
    aciklama: 'Anahtara bak, ortadaki simgenin sayısını seç.',
    amac: { ortaokul: 'Anahtara bakarak simgeleri doğru eşleştirmeyi ve bunu düzenli bir tempoda yapmayı hedefler; haritadaki işaretleri açıklamasıyla eşlerken bu beceriyi kullanırsın.',
      ilkokul: 'Anahtara bakıp her simgenin sayısını bulmayı çalışırsın. Bir haritadaki işaretleri anlamana yardımcı olur.' },
    yukle: () => import('./goz/simge-esle.js') },
  // S39: hızlı sayı algısı (bir bakışta kaç tane); basamakların sınıfa göre açıklığı data/sinif-bantlari.json’da
  { ad: 'kac-tane', sinif: [2, 8], modul: 'goz', baslik: 'Kaç Tane?', ikon: 'kac-tane', etiket: 'Bir bakışta',
    aciklama: 'Bir an görünen deniz canlılarının kaç tane olduğunu saymadan gör.',
    amac: { ortaokul: 'Küçük nesne gruplarını tek tek saymadan bir bakışta görmeyi ve gruplayarak saymayı çalışırsın; bir resimdeki nesneleri çabucak sayarken bu beceriyi kullanırsın.',
      ilkokul: 'Birkaç nesnenin kaç tane olduğunu saymadan bir bakışta görmeyi çalışırsın. Zar atarken de bunu kullanırsın.' },
    yukle: () => import('./goz/kac-tane.js') },
  // S39b: çevrede sıralı sayma (küçük simge istisnası); basamakların sınıfa göre açıklığı ve hız tavanı data/sinif-bantlari.json’da
  { ad: 'say-bakalim', sinif: [2, 8], modul: 'goz', baslik: 'Say Bakalım', ikon: 'say-bakalim', etiket: 'Çevrede say',
    aciklama: 'Ortaya bak; çevrede tek tek beliren deniz canlılarından istenenleri say.',
    amac: { ortaokul: 'Çevrede tek tek beliren canlılardan yalnız istenenleri sayıp sayıyı aklında tutmayı çalışırsın; gezide yalnız kendi grubundakileri sayarken bu beceriyi kullanırsın.',
      ilkokul: 'Beliren canlılardan yalnız istenenleri saymayı çalışırsın. Sayarken dikkatini toplamana yardımcı olur.' },
    yukle: () => import('./goz/say-bakalim.js') },
  // S40: merkez + kenar çift görev (görsel dikkat ve harf tanıma pratiği); ilkokulda tek harf, 5-8’de harf üçlüsü (data/sinif-bantlari.json)
  { ad: 'fener-gozu', sinif: [2, 8], modul: 'goz', baslik: 'Fener Gözü', ikon: 'fener-gozu', etiket: 'Ortası ve kenarı',
    aciklama: 'Ortadaki pencereye bak; kenarda bir an beliren harfleri tanı.',
    amac: { ortaokul: 'Ortaya bakarken kenarda beliren harfleri tanımayı, yani görsel dikkat ve harf tanıma pratiğini hedefler; bir tabelaya bakarken yandaki yazıyı fark ederken kullanırsın.',
      ilkokul: 'Ortaya bakarken kenarda beliren harfi tanımayı çalışırsın. Harfleri çabuk tanımana yardımcı olur.' },
    yukle: () => import('./goz/fener-gozu.js') },
  { ad: 'ayna-dondur', sinif: [3, 8], modul: 'goz', baslik: 'Ayna mı, Döndürme mi?', ikon: 'ayna', etiket: '12 deneme',
    aciklama: 'İki şekil aynı mı, yoksa biri ötekinin ayna görüntüsü mü?',
    amac: { ortaokul: 'Bir şekli aklında döndürüp başka bir şekille karşılaştırmayı, yani zihinde döndürmeyi geliştirir; bir haritayı gittiğin yöne göre çevirirken bunu kullanırsın.',
      ilkokul: 'Bir şekli aklında çevirip ötekiyle aynı mı diye bakmayı çalışırsın. Yap-boz parçalarını yerleştirirken bunu kullanırsın.' },
    yukle: () => import('./goz/ayna-dondur.js') },
  { ad: 'goz-molasi', sinif: [2, 8], modul: 'goz', baslik: '20-20-20 Göz Molası', ikon: 'uzak', etiket: 'Kısa mola',
    aciklama: 'Ekrandan kısa bir ara ver: yaklaşık 20 saniye uzağa bak.',
    amac: { ortaokul: 'Yakına uzun süre baktıktan sonra kısa bir ara vermeyi alışkanlık hâline getirmeyi amaçlar; ekranda ya da kitapta uzun çalışırken bu molayı kullanırsın.',
      ilkokul: 'Ekrandan kısa bir ara vermeyi alışkanlık hâline getirmeyi amaçlar. Uzun süre ekrana baktıktan sonra bunu yaparsın.' },
    yukle: () => import('./goz/goz-molasi.js') },
  // S14a: çalışan bellek (dizi) oyunları (ortak altyapı: js/engine/memory-core.js)
  { ad: 'rakam-dizisi', sinif: [2, 8], modul: 'hafiza', baslik: 'Rakam Dizisi', ikon: 'rakam-dizi', etiket: 'İleri · geri',
    aciklama: 'Rakamları izle, aynı sırayla ya da tersten gir.',
    amac: { ortaokul: 'Rakam dizisini sırasıyla aklında tutmayı, yani kısa süreli hafızanı çalıştırmayı hedefler; bir telefon numarasını yazana kadar akılda tutarken bunu kullanırsın.',
      ilkokul: 'Rakamları sırasıyla aklında tutmayı çalışırsın. Bir sayıyı yazana kadar hatırlamana yardımcı olur.' },
    yukle: () => import('./hafiza/rakam-dizisi.js') },
  { ad: 'corsi-bloklari', sinif: [2, 8], modul: 'hafiza', baslik: 'Işıklı Bloklar', ikon: 'bloklar', etiket: '9 blok',
    aciklama: 'Yanan blokların sırasını aklında tut, aynı yoldan dokun.',
    amac: { ortaokul: 'Yanan blokların sırasını ve yerini aklında tutmayı, yani görsel-mekânsal hafızayı çalışırsın; bir dansın ya da oyunun hareketlerini sırayla hatırlarken kullanırsın.',
      ilkokul: 'Yanan blokların sırasını aklında tutmayı çalışırsın. Bir oyunun hareketlerini sırayla hatırlarken bunu kullanırsın.' },
    yukle: () => import('./hafiza/corsi-bloklari.js') },
  // S14b: çalışan bellek oyunları, bölüm 2
  { ad: 'n-geri', sinif: [4, 8], modul: 'hafiza', baslik: 'Aynı mı? (n-geri)', ikon: 'n-geri', etiket: '1-geri → 2-geri',
    aciklama: 'Her öğe bir ya da iki önceki ile aynı mı? Evet ya da Hayır de.',
    amac: { ortaokul: 'Yeni gelen bilgiyi öncekiyle karşılaştırıp aklındakini güncellemeyi, yani çalışan belleği çalışırsın; zihinden işlem yaparken ara sonucu tutmak için bunu kullanırsın.',
      ilkokul: 'Her yeni öğeyi öncekiyle karşılaştırıp aklındakini yenilemeyi çalışırsın. Zihinden toplama yaparken bunu kullanırsın.' },
    yukle: () => import('./hafiza/n-geri.js') },
  { ad: 'kelime-listesi', sinif: [2, 8], modul: 'hafiza', baslik: 'Kelime Listesi', ikon: 'kelime-liste', etiket: 'Seç · yaz',
    aciklama: 'Kelimeleri izle, sonra sırasıyla seç ya da yaz.',
    amac: { ortaokul: 'Bir kelime listesini sırasıyla hatırlamayı, yani sözel kısa süreli hafızayı çalışırsın; bir alışveriş listesini ya da yönergenin adımlarını akılda tutarken kullanırsın.',
      ilkokul: 'Kelimeleri sırasıyla aklında tutmayı çalışırsın. Söylenen bir alışveriş listesini hatırlarken bunu kullanırsın.' },
    yukle: () => import('./hafiza/kelime-listesi.js') },
  { ad: 'eslestirme', sinif: [2, 8], modul: 'hafiza', baslik: 'Eşleştirme Kartları', ikon: 'kartlar', etiket: '3 zorluk',
    aciklama: 'Kartları ikişer aç, eşlerini az hamlede bul.',
    amac: { ortaokul: 'Kartların yerini aklında tutup eşlerini bulmayı, yani görsel hafızayı ve planlı aramayı çalışırsın; eşyalarını nereye koyduğunu hatırlarken bu beceriyi kullanırsın.',
      ilkokul: 'Kartların yerini aklında tutup eşlerini bulmayı çalışırsın. Eşyalarını nereye koyduğunu hatırlamana yardımcı olur.' },
    yukle: () => import('./hafiza/eslestirme.js') },
  // S55a: Bulmaca Köşesi (ortak ızgara motoru js/engine/izgara.js); Kelime Avı: gizli mesaj atasözü ya da deyim (data/bulmaca/atasozleri.json), basamakların sınıfa göre açıklığı data/sinif-bantlari.json’da
  { ad: 'kelime-avi', sinif: [2, 8], modul: 'bulmaca', baslik: 'Kelime Avı', ikon: 'kelime-avi', etiket: 'Gizli mesaj',
    aciklama: 'Harflerin içine gizlenen kelimeleri bul; kalan harfler bir atasözü söyler.',
    amac: { ortaokul: 'Harfler arasında kelime arayarak dikkatli ve düzenli taramayı çalışırsın, atasözü ve deyimleri de tanırsın. Sözlükte aradığın kelimeyi bulurken bu beceriyi kullanırsın.',
      ilkokul: 'Harflerin arasında kelime ararken dikkatli bakmayı çalışırsın. Atasözlerini ve deyimleri tanımana da yardımcı olur.' },
    yukle: () => import('./bulmaca/kelime-avi.js') },
  // S55b: Hece Yapbozu: dağınık hece kartlarından kelime kurma (heceleri js/core/hece.js böler, kelimeler kelime havuzundan); S55b-d: 2-8; varsayılan basamaklar ortaokul düzeyi, 2-4. sınıfta 2 ve 3 heceli ve daha az kart (data/sinif-bantlari.json), 4 heceli basamak 5. sınıftan
  { ad: 'hece-yapbozu', sinif: [2, 8], modul: 'bulmaca', baslik: 'Hece Yapbozu', ikon: 'hece', etiket: 'Heceden kelime',
    aciklama: 'Karışık hece kartlarını sırayla seç, kelimeleri kur.',
    amac: { ortaokul: 'Heceleri birleştirerek kelime kurmayı ve kelimeyi hecelerine ayırmayı çalışırsın; uzun bir kelimeyi okurken ya da satır sonunda bölerken bu beceriyi kullanırsın.',
      ilkokul: 'Heceleri birleştirip kelime kurmayı çalışırsın. Kelimeleri hece hece okumana yardımcı olur.' },
    yukle: () => import('./bulmaca/hece-yapbozu.js') },
  // S55c: Mini Çengel: tanımdan kelime yerleştirilen küçük çengel (5 × 5, 7 × 7); bulmacalar önceden hazırlanmış (data/bulmaca/cengel.json, sınıf aralığıyla), 2-3. sınıfta yalnız 5 × 5 (data/sinif-bantlari.json ve bulmaca-ayarlari.js)
  { ad: 'mini-cengel', sinif: [2, 8], modul: 'bulmaca', baslik: 'Mini Çengel', ikon: 'cengel', etiket: 'Tanımdan kelime',
    aciklama: 'Tanımları oku, kelimeleri bul ve kesişen karelere yaz.',
    amac: { ortaokul: 'Tanımdan kelimeyi bulup harf harf doğru yazmayı çalışırsın; kelime bilgini ve yazımını geliştirir. Bir metindeki yeni kelimenin anlamını düşünürken bunu kullanırsın.',
      ilkokul: 'Tanımı okuyup kelimeyi bulmayı ve doğru yazmayı çalışırsın. Kelimelerin anlamını öğrenmene yardımcı olur.' },
    yukle: () => import('./bulmaca/mini-cengel.js') },
  // S55d: Resimli Sudoku: rakam yerine deniz simgeleri (algi.js); 4 × 4 (2 × 2 bloklar) ilkokulda, 6 × 6 (2 × 3 bloklar) 4. sınıfın son basamağında ve 5-8’de; bulmaca her turda üretilir, tek çözümlü (resimli-sudoku-veri.js)
  { ad: 'resimli-sudoku', sinif: [2, 8], modul: 'bulmaca', baslik: 'Resimli Sudoku', ikon: 'sudoku', etiket: 'Simgeli sudoku',
    aciklama: 'Her satır, sütun ve kutuda her deniz simgesi bir kez olsun.',
    amac: { ortaokul: 'Satır, sütun ve kutu kuralına göre simgeleri yerleştirerek dikkatli bakmayı ve adım adım düşünmeyi çalışırsın; bir problemde seçenekleri tek tek elerken bu beceriyi kullanırsın.',
      ilkokul: 'Kurala uyarak simgeleri yerleştirmeyi çalışırsın. Dikkatli bakmana ve adım adım düşünmene yardımcı olur.' },
    yukle: () => import('./bulmaca/resimli-sudoku.js') },
].map(aralikDondur);
// S12: Araçlar (S15: + Hafıza Teknikleri, S16: + Tekrar Kartları, S21: + Okuma Stratejileri, S22: + Çalışma Rehberi kartları): egzersiz değil, kendi sayfası olan yardımcılar (çerçevede açılmaz, kaydedilmez). Kart alanları egzersiz kartıyla aynı + adres
const ARACLAR = Object.freeze([
  { ad: 'odak', sinif: [3, 8], modul: 'dikkat', baslik: 'Odak Araçları', ikon: 'saat', etiket: 'Ders çalışırken', adres: '#/odak',
    aciklama: 'Ortamını hazırla, kısa bloklarla çalış, odağını günlüğe yaz.' },
  // S15: Hafıza Teknikleri Akademisi: 6 mini ders (içerik data/lessons/*.json, sayfa hafiza/teknikler.js)
  // S34f: kart 2-8; her dersin kendi aralığı ders dosyasında (ilkokulda hikâye zinciri, görselleştirme, gruplama; ilkokul sürümüyle)
  { ad: 'teknikler', sinif: [2, 8], modul: 'hafiza', baslik: 'Hafıza Teknikleri', ikon: 'akademi', etiket: 'Mini dersler', adres: '#/teknikler',
    aciklama: 'Hikâye zinciri, görselleştirme, gruplama ve dahası: dene, öğren, ölç.' },
  // S21: Okuma Stratejileri: 8 mini ders (içerik data/lessons/*.json, motor lesson-engine.js, sayfa hafiza/teknikler.js; adres ders sayfasının kapsayıcısını kullanır)
  // S34f: kart 2-8; ilkokulda tahmin, 5N1K ve (3. sınıftan) ana fikir, ilkokul sürümüyle
  { ad: 'stratejiler', sinif: [2, 8], modul: 'oku', dersSerisi: 'okuma', baslik: 'Okuma Stratejileri', ikon: 'strateji', etiket: 'Mini dersler', adres: '#/teknikler/stratejiler',
    aciklama: 'Tahmin, 5N1K, ana fikir ve dahası: öğren, uygula, dene.' },
  // S16: aralıklı tekrar (5 kutulu Leitner; motor js/engine/srs.js, sayfa hafiza/tekrar.js, hazır desteler data/decks/*.json)
  { ad: 'tekrar', sinif: [2, 8], modul: 'hafiza', baslik: 'Tekrar Kartları', ikon: 'tekrar-kart', etiket: 'Her gün birkaç dakika', adres: '#/tekrar',
    aciklama: 'Kartları kutularla tekrar et: bildiğin seyrekleşir, zorlandığın sık gelir.' },
  // S22: Çalışma Rehberi (#/rehber/<ad>; sayfa rehber/rehber-sayfasi.js). grup: arac (Araçlar) | bilgi (Bilgi köşesi); ana sayfadaki "Çalışma Rehberi" bölümü de buradan çizilir
  { ad: 'cornell', sinif: [5, 8], modul: 'rehber', grup: 'arac', baslik: 'Cornell Notu', ikon: 'not-sayfasi', etiket: 'Yazdırılabilir', adres: '#/rehber/cornell',
    aciklama: 'Solda sorular, sağda notlar, altta özet. Tekrar ederken kendini yokla.' },
  { ad: 'zihin-haritasi', sinif: [3, 8], modul: 'rehber', grup: 'arac', baslik: 'Zihin Haritası', ikon: 'zihin', etiket: 'Sürükle, bağla', adres: '#/rehber/zihin-haritasi',
    aciklama: 'Konuyu ortaya yaz, alt başlıkları dallar hâlinde diz; resim olarak indir.' },
  // S34f: 2-8; ilkokulda ailece kullanım dili, kısa bloklar ve ilkokul örnek planı (metinler rehber-icerik.js PLAN_METINLERI)
  { ad: 'haftalik-plan', sinif: [2, 8], modul: 'rehber', grup: 'arac', baslik: 'Haftalık Plan', ikon: 'takvim', etiket: 'Hafta sonu esnek', adres: '#/rehber/haftalik-plan',
    aciklama: 'Her güne kısa ders blokları ve molalar koy, haftanı bir bakışta gör.' },
  { ad: 'sinav-hazirlik', sinif: [5, 8], modul: 'rehber', grup: 'bilgi', baslik: 'Sınav Hazırlığı', ikon: 'sinav', etiket: 'LGS dahil', adres: '#/rehber/sinav-hazirlik',
    aciklama: 'Plan, kendini yoklama, yanlış defteri ve sınav günü için öneriler.' },
  { ad: 'saglikli-aliskanliklar', sinif: [2, 8], modul: 'rehber', grup: 'bilgi', baslik: 'Uyku, Beslenme, Ekran', ikon: 'kalp', etiket: 'Bilgi kartları', adres: '#/rehber/saglikli-aliskanliklar',
    aciklama: 'Ders çalışmayı kolaylaştıran günlük alışkanlıklar için genel bilgiler.' },
  { ad: 'aile-rehberi', sinif: [2, 8], modul: 'rehber', grup: 'bilgi', baslik: 'Aileler İçin', ikon: 'aile', etiket: '10 öneri', adres: '#/rehber/aile-rehberi',
    aciklama: 'Evde baskı kurmadan nasıl destek olunur? Somut öneriler.' },
].map((a) => Object.freeze(aralikDondur(a))));

// S34a: katalog kartı olmayan, sınıfa göre kapanan sayfalar (#/sinif-disi ekranı da bu bilgiyi okur). S34d: seviye testi 2-8 (ilkokulda kısa akış)
const SAYFALAR = Object.freeze([
  { ad: 'testler', sinif: [2, 8], baslik: 'Seviye Testi', adres: '#/testler', aciklama: 'Okuma, anlama, dikkat, hafıza ve görme alanını ölç.' },
].map((a) => Object.freeze(aralikDondur(a))));

const BILGILER = new Map(EGZERSIZLER.map(({ yukle, ...b }) => [b.ad, Object.freeze(b)]));
const YUKLEYICILER = new Map(EGZERSIZLER.map((e) => [e.ad, e.yukle]));

export function egzersizVarMi(ad) {
  return YUKLEYICILER.has(ad);
}

/** Kart bilgisi: { ad, modul, baslik, aciklama, ikon, etiket, sinif (S34a), listede? (S41-d7: false → alan listelerinde yok), donus? (S41-d7: çıkınca gidilecek yol), amac (S53: { ortaokul, ilkokul }) } ya da null */
export const egzersizBilgisi = (ad) => BILGILER.get(ad) ?? null;
/** S53: Bütün egzersiz kart bilgileri (katalog sırasıyla; listede: false olanlar da) */
export const egzersizBilgileri = () => [...BILGILER.values()];
/** S53: Egzersizin “Ne işe yarar?” metni: sınıfın kademesine göre (sınıf yoksa ortaokul; kademede metin yoksa ortaokul metni) ya da null */
export function amacMetni(ad, sinif) {
  const amac = egzersizBilgisi(ad)?.amac;
  if (!amac) return null;
  const k = kademe(sinif) ?? 'ortaokul';
  const m = amac[k] ?? amac.ortaokul;
  return typeof m === 'string' && m.trim() ? m.trim() : null;
}
export const modulBilgisi = (ad) => MODULLER.find((m) => m.ad === ad) ?? null;

/** S34a: Kart (egzersiz, araç ya da sayfa) bu sınıfa uygun mu? Sınıf yoksa (profil yok) true */
export const kartUygunMu = (kart, sinif) => !kart || araliktaMi(sinif, kart.sinif ?? TUM_ARALIK);

/** Bir alanın egzersiz kart bilgileri (katalog sırasıyla). S34a: sinif verilirse yalnız o sınıfa uygun olanlar. S41-d7: listede: false olanlar (Kütüphane’den açılan okuma çalışmaları) yok */
export const modulEgzersizleri = (modul, sinif) => [...BILGILER.values()].filter((b) => b.modul === modul && b.listede !== false && kartUygunMu(b, sinif));

/** S12: Araç kartı bilgisi: { ad, modul, baslik, aciklama, ikon, etiket, adres, grup? (S22), sinif (S34a) } ya da null */
export const aracBilgisi = (ad) => ARACLAR.find((a) => a.ad === ad) ?? null;
/** S12: Bir alanın araç kartları. S34a: sinif verilirse yalnız o sınıfa uygun olanlar */
export const modulAraclari = (modul, sinif) => ARACLAR.filter((a) => a.modul === modul && kartUygunMu(a, sinif));

/** S34a: Sınıfa göre kapanan sayfa bilgisi ({ ad, sinif, baslik, adres, aciklama }) ya da null */
export const sayfaBilgisi = (ad) => SAYFALAR.find((a) => a.ad === ad) ?? null;
/** S34a: Adıyla herhangi bir kart: egzersiz, araç ya da sayfa (yoksa null) */
export const kartBul = (ad) => egzersizBilgisi(ad) ?? aracBilgisi(ad) ?? sayfaBilgisi(ad);
/** S34a: Adı verilen kart bu sınıfa uygun mu? (bilinmeyen ad: true; o sayfa kendi “bulunamadı” davranışını sürdürür) */
export const sinifaUygunMu = (ad, sinif) => kartUygunMu(kartBul(ad), sinif);

/** Egzersiz tanımını döndürür; yoksa ya da yüklenemezse null. */
export async function egzersizYukle(ad) {
  if (!egzersizVarMi(ad)) return null;
  try {
    return (await YUKLEYICILER.get(ad)()).default ?? null;
  } catch (h) {
    console.error('[katalog] Egzersiz yüklenemedi:', ad, h);
    return null;
  }
}
