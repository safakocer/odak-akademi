// Fener’in ana sayfa mesajları ve ipuçları (S30): duruma göre ifade + mesaj seçimi. Saf modül (DOM ve depo yok); bilgiyi app.js toplar, fener.js yeniden dışa açar.
// Uzunluk (S30 düzeltme): mesaj ve ipucu en çok ~90 karakter; ana sayfa balonu bu uzunluğa göre sabit yükseklikte (telefonda 4, genişte 2-3 satır).
// Dil kuralı: kısa, “henüz / bir sonraki hedef” dili; başkasıyla karşılaştırma, seri kaybı korkusu, süre baskısı ve tıbbi iddia yok.
// S35a: seviye testi karşılaştırma ekranının mesajları (karsilastirmaMesaji; gelisti / benzer / henuz), aynı dil kuralı ve kademe kümeleri.
// S35b: kurs bitişi (kursBitisMesaji) ve kurs karnesi (karneMesaji; gelisti / surdu / basladi) mesajları; ek çalışma baskısı yok (“daha çok çalış”, “her gün” gibi yükümlülük dili kullanılmaz).
// S34f: ilkokul (2-4. sınıf) için ayrı mesaj ve ipucu kümeleri: daha kısa cümleler (cümle başına en çok ~8 kelime, mesaj en çok ~60 karakter), aynı durumlar ve öncelik. Kademe profilin sınıfından; profil yoksa ortaokul kümesi.
// S36h: metinler data/fener-mesajlari.json’dan da verilebilir (fenerMetinleriniKullan; yükleyen app.js). Modül saf kalır: dosya okumaz, metinleri dışarıdan alır; dosya yoksa ya da hatalıysa aşağıdaki kod içi metinler kullanılır. Kümeler canlı bağlamadır (export let): içe aktaran modüller etkin metni görür.
// S52: temalı / sade ifadeler (data/fener-ipuclari.json): dosya denetimi fenerIpuclariDenetle ve saf seçim kuralları (ipucuSec, temaliSozSec) burada; dosyayı yükleyen ve son gösterilenleri saklayan js/core/fener-ipucu.js. S52-d (kullanıcı kararı): konuşma tarzı ayarı yok; temalı söz her zaman ara sıra (≈1/3).
import { kademe } from '../core/siniflar.js';

export const GECE = Object.freeze({ basDk: 21 * 60 + 30, bitDk: 6 * 60 }); // 21.30-06.00 arası “dinlenme” mesajı
export const SERI_TASLARI = Object.freeze([3, 5, 7, 10, 14, 21, 30, 50, 75, 100]);
export const SEVIYE_YAKIN_XP = 30; // bir sonraki seviyeye bu kadar XP kalınca
export const HEDEF_YAKIN_YUZDE = 75; // günlük hedefin bu yüzdesi dolunca
export const DONUS_BOS_GUN = 3; // en az bu kadar boş günden sonra “tekrar hoş geldin”
export const TEST_ONERI_ARALIGI = 3; // seviye testi önerisi her 3 günde bir (her gün tekrarlanmasın)

/** Durum → Fener’in ifadesi (fener.js FENER_IFADELERI anahtarları) */
export const DURUM_IFADESI = Object.freeze({
  profilYok: 'normal', uzun: 'mola', gece: 'uykulu', rozet: 'sevinc', seviye: 'sevinc', hedef: 'sevinc', seri: 'sevinc',
  donus: 'saskin', yeni: 'normal', kurs: 'cesaret', tekrar: 'dusunme', final: 'dusunme', seviyeYakin: 'cesaret',
  hedefYakin: 'cesaret', calisti: 'cesaret', test: 'dusunme', sabah: 'normal', ogle: 'dusunme', aksam: 'normal',
});

// Şablonlar: {ad} biçimindeki yerler doldurulur. Sayıdan sonra ek gelmeyecek biçimde yazıldı (5’e / 3’e sorunu olmasın)
const MESAJLAR = Object.freeze({
  profilYok: ['Merhaba, ben Fener! Bir profil oluşturunca kısa çalışmalarla başlayabiliriz.'],
  uzun: [
    'Bugün epey çalıştın. Şimdi dinlenme zamanı; yarın yine buradayım.',
    'Bugün çok emek verdin. Biraz oyna, biraz dinlen; yarın devam ederiz.',
    'Bugünlük yeter. Dinlenmek de öğrenmenin bir parçası.',
  ],
  gece: [
    'Saat epey ilerledi. Ben de uykuya hazırlanıyorum; yarın görüşürüz!',
    'Gece oldu. İyi bir uyku, yarına hazır olmanın güzel bir yolu.',
    'Yıldızlar çıktı! Bugünlük dinlenelim, yarın yeni bir tur yaparız.',
  ],
  rozet: [
    'Bugün yeni rozet kazandın: {rozet}! İlerleme sayfasında seni bekliyor.',
    'Işığım senin için parlıyor! Yeni rozetin: {rozet}.',
    'Yeni rozet: {rozet}. Emeğinin karşılığını aldın!',
  ],
  seviye: [
    'Bugün seviye atladın! Artık Seviye {seviye}: {unvan}.',
    'Yeni seviye, yeni unvan: {unvan}! Tebrikler.',
    'Seviye {seviye} oldun. Adım adım ilerliyorsun!',
  ],
  hedef: [
    'Bugünkü hedefin tamam! İstersen dinlen, istersen kısa bir tur daha yap.',
    'Hedef tamam! Bugünlük yeter diyebilirsin.',
    'Günlük hedefine ulaştın. Kendinle gurur duyabilirsin!',
  ],
  seri: [
    '{n} gündür buradasın. Bu güzel bir alışkanlık!',
    '{n} günlük seri! Her gün küçük bir adım, uzun bir yol.',
    'Serin {n} güne ulaştı. Işığım bugün daha da parlak!',
  ],
  donus: [
    'Tekrar hoş geldin! Kısa bir egzersizle ısınalım mı?',
    'Aa, sen geldin! Kaldığımız yerden yavaşça devam edelim.',
    'Seni görmek ne güzel! Bugün küçük bir turla başlayabiliriz.',
  ],
  yeni: [
    'Hoş geldin! Ben Fener. İlk kısa turunu birlikte yapalım mı?',
    'Burada yeni misin? Merak ettiğin bir egzersizi seç; ben yanındayım.',
    'İlk adım en güzeli! Birkaç dakikalık bir tur yeter.',
  ],
  kurs: [
    'Akıllı Kurs’ta bugünkü dersin seni bekliyor.',
    'Kursta yeni bir gün! Bugünkü dersler kısa ve eğlenceli.',
    'Bugünkü kurs dersini birlikte yapalım mı?',
  ],
  tekrar: [
    'Tekrar zamanı gelen kart sayısı: {n}. Hatırlıyor musun bakalım?',
    'Tekrar Kartları’nda seni bekleyen kart sayısı: {n}.',
    'Bugün tekrar edilecek {n} kart var. Tekrar etmek, öğrendiklerini aklında tutar.',
  ],
  final: [
    'Final testin hazır! Ne kadar ilerlediğini birlikte görelim mi?',
    'Seviye testini yeniden çözme zamanı. Kendi gelişimini görmek ister misin?',
  ],
  seviyeYakin: [
    'Bir sonraki seviyeye {kalan} XP kaldı!',
    'Seviye {sonraki} çok yakın: yalnızca {kalan} XP.',
  ],
  hedefYakin: [
    'Neredeyse tamam! Hedefe {kalan} dakika kaldı.',
    'Az kaldı: {kalan} dakika daha ve bugünkü hedefin tamam.',
  ],
  calisti: [
    'Güzel gidiyorsun. Hedefe {kalan} dakika kaldı; kısa bir tur yeter.',
    'Bugün başladın bile! Hedefe {kalan} dakika kaldı.',
    'Her tur bir adım. Hedefe {kalan} dakika kaldı.',
  ],
  test: [
    'Seviye testini henüz çözmedin. Nereden başlayacağımızı görmek için iyi bir yol!',
    'Seviye testi, Akıllı Kurs’u sana göre ayarlar. Denemek ister misin?',
  ],
  sabah: [
    'Günaydın! Bugün ne öğreneceğiz?',
    'Günaydın! Güne kısa bir egzersizle başlamaya ne dersin?',
    'Günaydın! Merak ettiğin bir egzersizi seç; ben buradayım.',
  ],
  ogle: [
    'Bugün hangi alanı deneyelim? Kısa bir çalışma yeter.',
    'Henüz başlamadık. Birkaç dakikalık bir tur güzel bir başlangıç olur.',
    'Bir sonraki hedefin: bugünün ilk turunu tamamlamak.',
    'Merak ettiğin bir egzersizi seç; ben buradayım.',
  ],
  aksam: [
    'İyi akşamlar! Kısa bir tur bugün için yeter.',
    'Akşam oldu. Bugün hangi alanı deneyelim?',
    'İyi akşamlar! Birkaç dakikalık bir egzersizle günü tamamlayalım mı?',
  ],
});

// S34f: ilkokul mesajları (MESAJLAR ile aynı anahtarlar; şablon yerleri aynı)
const MESAJLAR_ILKOKUL = Object.freeze({
  profilYok: ['Merhaba, ben Fener! Önce bir profil oluşturalım.'],
  uzun: ['Bugün çok çalıştın. Şimdi dinlenme zamanı.', 'Bugünlük yeter. Biraz oyna, biraz dinlen.', 'Çok emek verdin. Yarın yine buradayım.'],
  gece: ['Gece oldu. Ben de uyuyorum. İyi geceler!', 'Yıldızlar çıktı! Yarın görüşürüz.', 'Uyku zamanı. Yarın yine oynarız.'],
  rozet: ['Yeni rozet: {rozet}! Emeğin için tebrikler.', 'Işığım parlıyor! Yeni rozetin: {rozet}.', 'Bugün rozet kazandın: {rozet}!'],
  seviye: ['Seviye atladın! Artık Seviye {seviye}.', 'Yeni unvanın: {unvan}! Tebrikler.', 'Seviye {seviye} oldun. Adım adım ilerliyorsun!'],
  hedef: ['Bugünkü hedefin tamam! İstersen dinlen.', 'Hedef tamam! Bugünlük yeter.', 'Hedefine ulaştın. Harika iş!'],
  seri: ['{n} gündür buradasın. Süper!', '{n} günlük seri! Her gün küçük bir adım.', 'Serin {n} gün oldu. Işığım parlıyor!'],
  donus: ['Tekrar hoş geldin! Kısa bir turla başlayalım mı?', 'Seni gördüğüme sevindim! Yavaşça başlayalım.', 'Hoş geldin! Küçük bir turla başlayalım.'],
  yeni: ['Hoş geldin! Ben Fener. Birlikte başlayalım mı?', 'Merak ettiğin bir oyunu seç. Ben yanındayım.', 'İlk adım en güzeli! Kısa bir tur yeter.'],
  kurs: ['Kursta bugünkü dersin hazır.', 'Kursta yeni bir gün! Hadi başlayalım.', 'Bugünkü kurs dersini yapalım mı?'],
  tekrar: ['Tekrar edilecek kart sayısı: {n}. Hatırlıyor musun?', 'Seni bekleyen kart sayısı: {n}.', 'Bugün {n} kart var. Hadi tekrar edelim.'],
  final: ['Final testin hazır! Neler öğrendiğine bakalım mı?', 'Testi yeniden çözme zamanı. Gelişimini görelim mi?'],
  seviyeYakin: ['Bir sonraki seviyeye {kalan} XP kaldı!', 'Seviye {sonraki} çok yakın!'],
  hedefYakin: ['Az kaldı! Hedefe {kalan} dakika var.', 'Neredeyse tamam! {kalan} dakika daha.'],
  calisti: ['Güzel gidiyorsun! Hedefe {kalan} dakika kaldı.', 'Başladın bile! Hedefe {kalan} dakika kaldı.', 'Her tur bir adım. {kalan} dakika kaldı.'],
  test: ['Seviye testini henüz çözmedin. Birlikte deneyelim mi?', 'Kısa bir test, kursu sana göre ayarlar.'],
  sabah: ['Günaydın! Bugün ne öğrenelim?', 'Günaydın! Kısa bir turla başlayalım mı?', 'Günaydın! Bir oyun seç, ben buradayım.'],
  ogle: ['Bugün hangi oyunu deneyelim?', 'Henüz başlamadık. Kısa bir tur yeter.', 'Bir sonraki hedef: bugünün ilk turu.', 'Bir oyun seç, ben buradayım.'],
  aksam: ['İyi akşamlar! Kısa bir tur yeter.', 'Akşam oldu. Hangi oyunu deneyelim?', 'İyi akşamlar! Günü küçük bir turla bitirelim mi?'],
});

/** Fener’e dokununca sırayla gelen ipuçları (genel çalışma ve okuma önerileri; kesin iddia yok) */
export const IPUCLARI = Object.freeze([
  'Okumadan önce başlığa ve resimlere bak; metnin neyle ilgili olduğunu tahmin et.',
  'Bir paragrafı bitirince kendine “Burada ne anlatıldı?” diye sor.',
  'Hızlı okumak tek hedef değil; anlayarak okuduğun hız en iyi hızdır.',
  'Yeni öğrendiğin bir şeyi birine anlatmak, onu hatırlamana yardım eder.',
  'Kısa çalışıp kısa mola vermek, dikkatini toplamayı kolaylaştırabilir.',
  'Bilmediğin bir kelimenin anlamını önce cümleden tahmin et, sonra sözlüğe bak.',
  'Bir bilgiyi birkaç gün arayla tekrar etmek, onu daha kalıcı yapar.',
  'Çalışırken telefonu uzağa bırakmak dikkatini korumana yardım eder.',
  'Bir konuyu okuduktan sonra kitabı kapat ve hatırladıklarını yaz.',
  'Uzun bir listeyi hatırlamak için öğeleri küçük gruplara ayır.',
  'Gözlerin yorulunca birkaç saniye uzağa bak. Göz Molası egzersizi de var!',
  'Hata, öğrenmenin parçası. “Henüz” olmadı; sonraki turda yeniden dene.',
  'Okuduğun metni kendi cümlelerinle bir iki cümlede özetlemeyi dene.',
  'Çalışmaya başlamadan önce masanda yalnızca gerekenleri bırak.',
  'Hikâye okurken “Sonra ne olacak?” diye tahmin etmek okumayı daha eğlenceli yapar.',
  'Zor bir metni ikinci kez okumak, onu daha akıcı okumana yardım eder.',
  'Kendini başkalarıyla değil, dünkü kendinle karşılaştır.',
  'Tablo ve grafiklerde önce başlığa ve eksenlerdeki yazılara bak.',
  'Bir şeyi zihninde resim gibi canlandırmak, onu hatırlamayı kolaylaştırır.',
  'İyi bir uyku, ertesi gün derse hazır olmana yardım eder.',
]);

/** S34f: ilkokul ipuçları (20; kısa cümleler) */
export const IPUCLARI_ILKOKUL = Object.freeze([
  'Okumadan önce başlığa ve resme bak. Ne anlatacak, tahmin et.',
  'Bir sayfayı bitirince kendine sor: Neler oldu?',
  'Anlayarak okumak, hızlı okumaktan önemlidir.',
  'Öğrendiğin bir şeyi ailene anlat.',
  'Kısa çalış, sonra kısa bir mola ver.',
  'Bilmediğin kelimeyi önce cümleden tahmin et.',
  'Öğrendiğini birkaç gün sonra yeniden hatırla.',
  'Çalışırken masanda yalnız gerekenler olsun.',
  'Okuduktan sonra kitabı kapat. Neler hatırlıyorsun?',
  'Uzun bir listeyi küçük gruplara ayır.',
  'Gözlerin yorulunca biraz uzağa bak.',
  'Hata yapmak öğrenmenin parçası. Yeniden dene!',
  'Okuduğun hikâyeyi bir iki cümleyle anlat.',
  'Hikâye okurken sor: Sonra ne olacak?',
  'Sevdiğin bir kitabı yeniden okumak çok iyidir.',
  'Kendini başkasıyla değil, dünkü hâlinle karşılaştır.',
  'Bir şeyi zihninde resim gibi düşün. Daha kolay hatırlarsın.',
  'İyi bir uyku, seni ertesi güne hazırlar.',
  'Bir büyüğünle sırayla sesli okuyabilirsin.',
  'Kim? Ne? Nerede? Ne zaman? Bu sorular hikâyeyi anlatır.',
]);

/** S34f: kademe → mesaj ve ipucu kümesi (kademe yoksa ortaokul) */
// S36h: etkin kümeler (dosyadan gelince değişir); kod içi metinler KOD_* adlarında kalır
const KOD_MESAJ_KUMELERI = Object.freeze({ ortaokul: MESAJLAR, ilkokul: MESAJLAR_ILKOKUL });
const KOD_IPUCU_KUMELERI = Object.freeze({ ortaokul: IPUCLARI, ilkokul: IPUCLARI_ILKOKUL });
export let MESAJ_KUMELERI = KOD_MESAJ_KUMELERI;
export let IPUCU_KUMELERI = KOD_IPUCU_KUMELERI;
const mesajlar = (sinif) => MESAJ_KUMELERI[kademe(sinif)] ?? MESAJ_KUMELERI.ortaokul;
const ipuclari = (sinif) => IPUCU_KUMELERI[kademe(sinif)] ?? IPUCU_KUMELERI.ortaokul;

const GUN_MS = 86400000;
/** Yerel tarihin gün numarası (aynı gün aynı sayı; saat dilimi kayması yok) */
export function gunNumarasi(t = new Date()) {
  return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / GUN_MS);
}

// Durum adından küçük bir sayı: farklı durumlar aynı gün aynı sıradaki mesaja denk gelmesin
const karma = (s) => [...s].reduce((t, h) => (t * 31 + h.charCodeAt(0)) % 997, 7);
const doldur = (sablon, degerler = {}) => sablon.replace(/\{(\w+)\}/g, (tum, ad) => (degerler[ad] ?? tum));
// ['A', 'B', 'C'] → 'A, B ve C'
const listeMetni = (dizi) => (dizi.length < 2 ? dizi.join('') : `${dizi.slice(0, -1).join(', ')} ve ${dizi.at(-1)}`);

/** Durumun mesaj listesinden günün mesajı (gün içinde değişmez, ertesi gün sıradaki gelir). S34f: sinif verilirse o kademenin kümesi */
export function mesajSec(durum, gun = new Date(), degerler = {}, sinif = null) {
  const kume = mesajlar(sinif);
  const liste = kume[durum] ?? kume.ogle;
  return doldur(liste[(gunNumarasi(gun) + karma(durum)) % liste.length], degerler);
}

/**
 * Ana sayfa balonunun ifadesi ve mesajı. Öncelik sırası kodda yukarıdan aşağıya.
 * b: { profil, durum (motivasyon.bugunDurumu), gun (Date), seri {gun, bugunCalisildi}, seviye {no, unvan, kalan, bugunAtladi},
 *      yeniRozetler [ad], araGun (son çalışılan günden bugüne gün farkı | null), tekrarKart (sayı | null), kurs ('bekliyor' | 'tamam' | null), test (testDurumu().asama | null) }
 * Yalnız { profil, durum } verilirse (S28 çağrısı) S28’deki temel davranış sürer. Döner: { ifade, mesaj, durum }
 * S34f: mesaj kümesi profilin sınıfına göre (ilkokulda kısa cümleler); durum ve öncelik aynı
 */
export function anaSayfaMesaji(b = {}) {
  const gun = b.gun ?? new Date();
  const sinif = b.profil?.sinif ?? null;
  const sec = (durum, degerler) => ({ ifade: DURUM_IFADESI[durum], mesaj: mesajSec(durum, gun, degerler, sinif), durum });
  if (!b.profil) return sec('profilYok');
  const d = b.durum ?? { dk: 0, hedefDk: 0, yuzde: 0, kayit: 0 };
  const dakika = gun.getHours() * 60 + gun.getMinutes();
  const calisti = b.seri ? b.seri.bugunCalisildi : (d.kayit ?? 0) > 0 || d.dk > 0;

  if (d.uzun) return sec('uzun');
  if (dakika >= GECE.basDk || dakika < GECE.bitDk) return sec('gece');
  if (b.yeniRozetler?.length) return sec('rozet', { rozet: listeMetni(b.yeniRozetler) });
  if (b.seviye?.bugunAtladi) return sec('seviye', { seviye: b.seviye.no, unvan: b.seviye.unvan });
  if (d.hedefTamam) return sec('hedef');
  if (calisti && SERI_TASLARI.includes(b.seri?.gun)) return sec('seri', { n: b.seri.gun });
  if (!calisti && b.seri && b.araGun == null) return sec('yeni'); // hiç çalışılmış gün yok
  if (!calisti && b.araGun != null && b.araGun - 1 >= DONUS_BOS_GUN) return sec('donus');
  if (b.kurs === 'bekliyor') return sec('kurs');
  if (b.tekrarKart > 0) return sec('tekrar', { n: b.tekrarKart });
  if (b.test === 'hazir') return sec('final');
  if (b.seviye && b.seviye.kalan <= SEVIYE_YAKIN_XP) return sec('seviyeYakin', { kalan: b.seviye.kalan, sonraki: b.seviye.no + 1 });
  if (d.dk > 0) {
    const kalan = Math.max(1, d.hedefDk - d.dk);
    return sec(d.yuzde >= HEDEF_YAKIN_YUZDE ? 'hedefYakin' : 'calisti', { kalan });
  }
  if (b.test === 'yok' && gunNumarasi(gun) % TEST_ONERI_ARALIGI === 0) return sec('test');
  return sec(dakika < 12 * 60 ? 'sabah' : dakika < 18 * 60 ? 'ogle' : 'aksam');
}

// ---------- S35a: seviye testi karşılaştırması ----------
/** Karşılaştırma durumu → Fener’in ifadesi (düşük sonuçta da üzgün yüz yok: cesaret) */
export const KARSILASTIRMA_IFADESI = Object.freeze({ gelisti: 'sevinc', benzer: 'cesaret', henuz: 'cesaret' });
// {alan}: en çok gelişen eksenin adı (ör. “Anlama”, “Görme alanı”; ekten önce gelmesin), yalnız “gelisti” mesajlarında
const KARSILASTIRMA_ORTAOKUL = Object.freeze({
  gelisti: [
    'En çok ilerlediğin alan: {alan}. Emeğinin izi burada!',
    'Işığım senin için parlıyor! En büyük adımın: {alan}.',
    'Belirgin bir ilerleme var: {alan}. Çalışman karşılığını buldu.',
  ],
  benzer: [
    'Sonuçların başlangıca yakın. Düzenli kısa çalışmalar farkı zamanla gösterir.',
    'Yerini korudun. Bir sonraki hedefini birlikte seçelim mi?',
  ],
  henuz: [
    'Bu ölçüm henüz istediğin gibi çıkmadı. Tek test her şeyi anlatmaz; sıradaki hedefe bak.',
    'Bazı günler sonuçlar düşük çıkabilir. Kısa ve düzenli çalışmak iyi bir sonraki adım.',
  ],
});
const KARSILASTIRMA_ILKOKUL = Object.freeze({
  gelisti: ['En çok ilerlediğin alan: {alan}. Harika!', 'Emeğin işe yaradı! En büyük adımın: {alan}.'],
  benzer: ['Sonuçların başlangıca yakın. Devam edelim!', 'Yerini korudun. Birlikte devam edelim.'],
  henuz: ['Bu sefer henüz olmadı. Birlikte yine deneriz.', 'Her gün küçük bir adım. Devam edelim!'],
});
const KOD_KARSILASTIRMA_KUMELERI = Object.freeze({ ortaokul: KARSILASTIRMA_ORTAOKUL, ilkokul: KARSILASTIRMA_ILKOKUL });
export let KARSILASTIRMA_KUMELERI = KOD_KARSILASTIRMA_KUMELERI;

/**
 * Seviye testi karşılaştırmasında Fener’in ifadesi ve mesajı. ozet: test-veri.js gelisimOzeti() sonucu ({ durum, enCok }).
 * Döner: { ifade, mesaj, durum }. Aynı gün aynı mesaj; başkalarıyla karşılaştırma yok.
 */
export function karsilastirmaMesaji(ozet, { sinif = null, gun = new Date() } = {}) {
  const durum = KARSILASTIRMA_IFADESI[ozet?.durum] ? ozet.durum : 'benzer';
  const kume = KARSILASTIRMA_KUMELERI[kademe(sinif)] ?? KARSILASTIRMA_KUMELERI.ortaokul;
  const liste = durum === 'gelisti' && !ozet?.enCok ? kume.benzer : kume[durum];
  const sablon = liste[(gunNumarasi(gun) + karma(`k-${durum}`)) % liste.length];
  return { ifade: KARSILASTIRMA_IFADESI[durum], mesaj: doldur(sablon, { alan: ozet?.enCok?.eksen?.etiket ?? '' }), durum };
}

// ---------- S35b: kurs bitişi ve kurs karnesi ----------
/** Kurs bitişi her zaman sevinç; karnede gelişim sevinç, diğerleri cesaret ya da normal (üzgün yüz yok) */
export const KURS_BITIS_IFADESI = 'sevinc';
export const KARNE_IFADESI = Object.freeze({ gelisti: 'sevinc', surdu: 'cesaret', basladi: 'normal' });
const KURS_BITIS_ORTAOKUL = Object.freeze([
  '21 günü tamamladın! Bu yolu adım adım sen yürüdün; tebrikler.',
  'Limana vardın! 21 gün boyunca kendine zaman ayırdın.',
  'Kurs tamam! Düzenli çalışmanın izini karnende görebilirsin.',
]);
const KURS_BITIS_ILKOKUL = Object.freeze(['21 günü bitirdin! Tebrikler!', 'Limana vardık! Çok güzel çalıştın.', 'Kurs tamam! Emeğin için aferin.']);
const KOD_KURS_BITIS_KUMELERI = Object.freeze({ ortaokul: KURS_BITIS_ORTAOKUL, ilkokul: KURS_BITIS_ILKOKUL });
export let KURS_BITIS_KUMELERI = KOD_KURS_BITIS_KUMELERI;
// {n}: ilk güne göre artan ya da seviyesi yükselen çalışma sayısı (yalnız gelisti’de; sayıdan sonra ek gelmez)
const KARNE_ORTAOKUL = Object.freeze({
  gelisti: [
    'İlk günle bugünü yan yana koyunca ilerlemen görünüyor: {n} çalışmada artış var.',
    'Karnende {n} çalışma ilk gününden ileride. Emeğinin izi burada!',
  ],
  surdu: [
    'Sonuçların ilk gününe yakın. Düzenli kısa çalışmalar farkı zamanla gösterir.',
    'Yerini korudun. Tek bir sonuç her şeyi anlatmaz; genel yöne bak.',
  ],
  basladi: [
    'Karnen yeni başlıyor. İlk sonuçların burada saklanıyor.',
    'İlk adımların kaydedildi. Bir sonraki derste yan yana görürüz.',
  ],
});
const KARNE_ILKOKUL = Object.freeze({
  gelisti: ['{n} çalışmada ilerledin. Harika!', 'İlk günden bugüne ilerledin!'],
  surdu: ['Sonuçların ilk güne yakın. Devam edelim!', 'Yerini korudun. Birlikte devam!'],
  basladi: ['Karnen yeni başlıyor. Hoş geldin!', 'İlk sonuçların burada saklanıyor.'],
});
const KOD_KARNE_KUMELERI = Object.freeze({ ortaokul: KARNE_ORTAOKUL, ilkokul: KARNE_ILKOKUL });
export let KARNE_KUMELERI = KOD_KARNE_KUMELERI;

/** S35b: Kurs bitince Fener’in mesajı (kurs raporunun başında, yalnız çocuk görünümünde). Döner: { ifade, mesaj, durum: 'kursBitti' } */
export function kursBitisMesaji({ sinif = null, gun = new Date() } = {}) {
  const liste = KURS_BITIS_KUMELERI[kademe(sinif)] ?? KURS_BITIS_KUMELERI.ortaokul;
  return { ifade: KURS_BITIS_IFADESI, mesaj: liste[(gunNumarasi(gun) + karma('kurs-bitti')) % liste.length], durum: 'kursBitti' };
}

/**
 * S35b: Kurs karnesinde Fener’in mesajı. ozet: kurs-veri.js karneOzeti() sonucu ({ durum, gelisen }); ‘bos’ ise null.
 * Döner: { ifade, mesaj, durum } | null. Gün içinde aynı mesaj; başkalarıyla karşılaştırma yok.
 */
export function karneMesaji(ozet, { sinif = null, gun = new Date() } = {}) {
  if (!ozet || ozet.durum === 'bos') return null;
  const durum = KARNE_IFADESI[ozet.durum] ? ozet.durum : 'basladi';
  const kume = KARNE_KUMELERI[kademe(sinif)] ?? KARNE_KUMELERI.ortaokul;
  const liste = kume[durum];
  const sablon = liste[(gunNumarasi(gun) + karma(`karne-${durum}`)) % liste.length];
  return { ifade: KARNE_IFADESI[durum], mesaj: doldur(sablon, { n: ozet.gelisen ?? 0 }), durum };
}

/** n. ipucu (döngüsel). S34f: sinif verilirse o kademenin ipuçları */
export function ipucuMetni(n, sinif = null) {
  const liste = ipuclari(sinif);
  const L = liste.length;
  return liste[((n % L) + L) % L];
}
/** Günün ilk ipucunun sırası (her gün farklı bir ipucundan başlar). S34f: sinif verilirse o kademenin ipucu sayısıyla */
export function gunlukIpucuSirasi(gun = new Date(), sinif = null) { return gunNumarasi(gun) % ipuclari(sinif).length; }

// ---------- S36h: metinler veri dosyasından (data/fener-mesajlari.json) ----------
/** Dosya şeması: { surum, aciklama?, kademeler: { ortaokul|ilkokul: { mesajlar? {durum: [metin]}, ipuclari? [metin], karsilastirma? {gelisti, benzer, henuz}, kursBitis? [metin], karne? {gelisti, surdu, basladi} } } }.
 *  Yazılmayan kademe, bölüm ya da durum kod içi metinden gelir. Hata varsa dosyanın tamamı kullanılmaz (uygulama kod içi metinlerle sürer). */
export const FENER_ADRESI = 'data/fener-mesajlari.json';
export const FENER_KADEMELERI = Object.freeze(['ortaokul', 'ilkokul']);
export const METIN_EN_COK = 200; // kesin sınır (balon ve uzunluk önerileri panelde uyarı)
/** Durumların sırası: anaSayfaMesaji’ndaki öncelik (panel bu sırayla gösterir) */
export const DURUM_SIRASI = Object.freeze(['profilYok', 'uzun', 'gece', 'rozet', 'seviye', 'hedef', 'seri', 'yeni', 'donus', 'kurs', 'tekrar', 'final', 'seviyeYakin', 'hedefYakin', 'calisti', 'test', 'sabah', 'ogle', 'aksam']);
/** Şablon yerleri: her listede yalnız bunlar kullanılabilir (başkası balonda {x} diye görünürdü) */
export const SABLON_YERLERI = Object.freeze({
  mesajlar: Object.freeze({ rozet: ['rozet'], seviye: ['seviye', 'unvan'], seri: ['n'], tekrar: ['n'], seviyeYakin: ['kalan', 'sonraki'], hedefYakin: ['kalan'], calisti: ['kalan'] }),
  karsilastirma: Object.freeze({ gelisti: ['alan'] }),
  karne: Object.freeze({ gelisti: ['n'] }),
});
export const BOLUM_ANAHTARLARI = Object.freeze({ karsilastirma: Object.freeze(['gelisti', 'benzer', 'henuz']), karne: Object.freeze(['gelisti', 'surdu', 'basladi']) });

const kopyaDizi = (x) => [...x];
/** Kod içi metinler dosya şemasında (panel “varsayılana dön” ve dosyanın ilk hâli; tests.html 26 dosyayla karşılaştırır) */
export function fenerVarsayilani() {
  const kademeler = {};
  for (const k of FENER_KADEMELERI) {
    kademeler[k] = {
      mesajlar: Object.fromEntries(DURUM_SIRASI.map((d) => [d, kopyaDizi(KOD_MESAJ_KUMELERI[k][d])])),
      ipuclari: kopyaDizi(KOD_IPUCU_KUMELERI[k]),
      karsilastirma: Object.fromEntries(BOLUM_ANAHTARLARI.karsilastirma.map((a) => [a, kopyaDizi(KOD_KARSILASTIRMA_KUMELERI[k][a])])),
      kursBitis: kopyaDizi(KOD_KURS_BITIS_KUMELERI[k]),
      karne: Object.fromEntries(BOLUM_ANAHTARLARI.karne.map((a) => [a, kopyaDizi(KOD_KARNE_KUMELERI[k][a])])),
    };
  }
  return { surum: 1, kademeler };
}

const nesneMi = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Metindeki şablon yerleri: ['n', 'kalan'] */
export const sablonYerleri = (m) => [...String(m).matchAll(/\{(\w+)\}/g)].map((x) => x[1]);

function listeDenetle(liste, yol, izinli, h) {
  if (!Array.isArray(liste) || !liste.length) { h.push(`${yol}: en az bir metin olan bir liste olmalı`); return; }
  liste.forEach((m, i) => {
    const y = `${yol}.${i + 1}`;
    if (typeof m !== 'string' || !m.trim()) { h.push(`${y}: boş metin`); return; }
    if (Array.from(m).length > METIN_EN_COK) h.push(`${y}: ${METIN_EN_COK} karakterden uzun`);
    const yabanci = sablonYerleri(m).filter((a) => !(izinli ?? []).includes(a));
    if (yabanci.length) h.push(`${y}: bilinmeyen şablon yeri {${yabanci.join('}, {')}}${izinli?.length ? ` (kullanılabilir: {${izinli.join('}, {')}})` : ' (bu listede şablon yeri yok)'}`);
  });
}

/** Dosyayı denetler (saf; veri-yukle ve panel kullanır). Döner: hata metinleri (boşsa geçerli) */
export function fenerMetinleriDenetle(veri) {
  const h = [];
  if (!nesneMi(veri)) return ['dosya bir JSON nesnesi olmalı'];
  if (!Number.isInteger(veri.surum) || veri.surum < 1) h.push('surum: pozitif tam sayı olmalı');
  if (!nesneMi(veri.kademeler)) { h.push('kademeler: { ortaokul, ilkokul } nesnesi olmalı'); return h; }
  for (const [k, b] of Object.entries(veri.kademeler)) {
    const y = `kademeler.${k}`;
    if (!FENER_KADEMELERI.includes(k)) { h.push(`${y}: bilinmeyen kademe (ortaokul ya da ilkokul)`); continue; }
    if (!nesneMi(b)) { h.push(`${y}: nesne olmalı`); continue; }
    for (const alan of Object.keys(b)) if (!['mesajlar', 'ipuclari', 'karsilastirma', 'kursBitis', 'karne'].includes(alan)) h.push(`${y}.${alan}: bilinmeyen bölüm`);
    if (b.mesajlar !== undefined) {
      if (!nesneMi(b.mesajlar)) h.push(`${y}.mesajlar: nesne olmalı`);
      else for (const [d, l] of Object.entries(b.mesajlar)) {
        if (!DURUM_SIRASI.includes(d)) h.push(`${y}.mesajlar.${d}: bilinmeyen durum`);
        else listeDenetle(l, `${y}.mesajlar.${d}`, SABLON_YERLERI.mesajlar[d], h);
      }
    }
    if (b.ipuclari !== undefined) listeDenetle(b.ipuclari, `${y}.ipuclari`, [], h);
    if (b.kursBitis !== undefined) listeDenetle(b.kursBitis, `${y}.kursBitis`, [], h);
    for (const bolum of ['karsilastirma', 'karne']) {
      if (b[bolum] === undefined) continue;
      if (!nesneMi(b[bolum])) { h.push(`${y}.${bolum}: nesne olmalı`); continue; }
      for (const [a, l] of Object.entries(b[bolum])) {
        if (!BOLUM_ANAHTARLARI[bolum].includes(a)) h.push(`${y}.${bolum}.${a}: bilinmeyen durum`);
        else listeDenetle(l, `${y}.${bolum}.${a}`, SABLON_YERLERI[bolum][a], h);
      }
    }
  }
  return h;
}

const dondur = (l) => Object.freeze(l.map((m) => m.trim()));
const sec = (dosya, kod) => (Array.isArray(dosya) ? dondur(dosya) : kod);

/** Geçerli dosyanın metinlerini etkin yapar (yazılmayan yer kod içi metinden). Hatalı dosya kullanılmaz. Döner: true | false */
export function fenerMetinleriniKullan(veri) {
  if (fenerMetinleriDenetle(veri).length) return false;
  const kume = (bolum, kod) => Object.freeze(Object.fromEntries(FENER_KADEMELERI.map((k) => [k, bolum(veri.kademeler[k] ?? {}, kod[k])])));
  const nesneKume = (alan, anahtarlar) => (b, kod) => Object.freeze(Object.fromEntries(anahtarlar.map((a) => [a, sec(b[alan]?.[a], kod[a])])));
  MESAJ_KUMELERI = kume(nesneKume('mesajlar', DURUM_SIRASI), KOD_MESAJ_KUMELERI);
  IPUCU_KUMELERI = kume((b, kod) => sec(b.ipuclari, kod), KOD_IPUCU_KUMELERI);
  KARSILASTIRMA_KUMELERI = kume(nesneKume('karsilastirma', BOLUM_ANAHTARLARI.karsilastirma), KOD_KARSILASTIRMA_KUMELERI);
  KURS_BITIS_KUMELERI = kume((b, kod) => sec(b.kursBitis, kod), KOD_KURS_BITIS_KUMELERI);
  KARNE_KUMELERI = kume(nesneKume('karne', BOLUM_ANAHTARLARI.karne), KOD_KARNE_KUMELERI);
  return true;
}

/** Kod içi metinlere döner (testler ve geliştirme için) */
export function fenerMetinleriniSifirla() {
  MESAJ_KUMELERI = KOD_MESAJ_KUMELERI;
  IPUCU_KUMELERI = KOD_IPUCU_KUMELERI;
  KARSILASTIRMA_KUMELERI = KOD_KARSILASTIRMA_KUMELERI;
  KURS_BITIS_KUMELERI = KOD_KURS_BITIS_KUMELERI;
  KARNE_KUMELERI = KOD_KARNE_KUMELERI;
}

// ---------- S52: temalı / sade ifadeler (data/fener-ipuclari.json) ----------
/** Dosya şeması: { surum, aciklama?, ifadeler: [{ id: 'sel-001', durum, tema: 'deniz'|'sade', min_sinif: 2-8, metin }] } (hata varsa dosyanın tamamı kullanılmaz) */
export const IPUCU_ADRESI = 'data/fener-ipuclari.json';
export const IPUCU_DURUMLARI = Object.freeze(['selamlama', 'baslangic', 'mola', 'basari', 'henuz', 'seri', 'veda', 'giris', 'ipucu']); // S52-d: giris (ana sayfada bilgi mesajının önündeki kısa deniz sözü), ipucu (dokununca ara sıra gelen temalı ipucu)
export const IPUCU_TEMALARI = Object.freeze(['deniz', 'sade']);
export const TEMALI_ORAN = 1 / 3; // deniz ifadesinin olasılığı (S52-d: ayar yok)
export const SON_TEKRAR_YOK = 5; // son bu kadar ifade yeniden gösterilmez
export const IPUCU_SABLON_YERLERI = Object.freeze({ seri: Object.freeze(['n']) }); // {n}: gün sayısı (yalnız seri)
const IPUCU_ALANLARI = Object.freeze(['id', 'durum', 'tema', 'min_sinif', 'metin']);
const IPUCU_KIMLIK = /^[a-z]{3}-\d{3}$/;
const SINIFSIZ_DUZEY = 2; // profil yoksa yalnız en kısa ifadeler
/** Ana sayfa durumu (anaSayfaMesaji) → ifade durumu; listede olmayan durumlar (rozet, kurs, tekrar…) kendi bilgili mesajını korur */
export const ANA_SAYFA_IPUCU_DURUMU = Object.freeze({
  sabah: 'selamlama', ogle: 'selamlama', aksam: 'selamlama', donus: 'selamlama', hedef: 'basari', seri: 'seri', uzun: 'veda', gece: 'veda',
});
/** S52-d: bu ana sayfa durumlarında bilgi mesajı kalır, ara sıra önüne kısa bir deniz sözü (giris) eklenir */
export const ON_SOZ_DURUMLARI = Object.freeze(['calisti', 'hedefYakin', 'kurs']);
/** S52-d: ana sayfa balonunun en çok karakteri (S36h önerisi; ön söz eklenince aşılmaz) */
export const BALON_SINIRI = Object.freeze({ ortaokul: 90, ilkokul: 60 });
export const balonSiniri = (sinif) => BALON_SINIRI[kademe(sinif)] ?? BALON_SINIRI.ortaokul;

/** Dosyayı denetler (saf). Döner: hata metinleri (boşsa geçerli) */
export function fenerIpuclariDenetle(veri) {
  if (!nesneMi(veri)) return ['dosya bir JSON nesnesi olmalı'];
  const h = [];
  if (!Number.isInteger(veri.surum) || veri.surum < 1) h.push('surum: pozitif tam sayı olmalı');
  if (!Array.isArray(veri.ifadeler) || !veri.ifadeler.length) { h.push('ifadeler: en az bir ifade olan bir liste olmalı'); return h; }
  const kimlikler = new Set();
  veri.ifadeler.forEach((i, n) => {
    const y = `ifadeler.${n + 1}`;
    if (!nesneMi(i)) { h.push(`${y}: nesne olmalı`); return; }
    for (const a of Object.keys(i)) if (!IPUCU_ALANLARI.includes(a)) h.push(`${y}.${a}: bilinmeyen alan`);
    if (typeof i.id !== 'string' || !IPUCU_KIMLIK.test(i.id)) h.push(`${y}.id: “sel-001” biçiminde olmalı`);
    else if (kimlikler.has(i.id)) h.push(`${y}.id: “${i.id}” iki kez kullanılmış`);
    else kimlikler.add(i.id);
    if (!IPUCU_DURUMLARI.includes(i.durum)) h.push(`${y}.durum: ${IPUCU_DURUMLARI.join(', ')} olmalı`);
    if (!IPUCU_TEMALARI.includes(i.tema)) h.push(`${y}.tema: deniz ya da sade olmalı`);
    if (!Number.isInteger(i.min_sinif) || i.min_sinif < 2 || i.min_sinif > 8) h.push(`${y}.min_sinif: 2-8 arası tam sayı olmalı`);
    if (typeof i.metin !== 'string' || !i.metin.trim()) { h.push(`${y}.metin: boş metin`); return; }
    if (Array.from(i.metin).length > METIN_EN_COK) h.push(`${y}.metin: ${METIN_EN_COK} karakterden uzun`);
    const izinli = IPUCU_SABLON_YERLERI[i.durum] ?? [];
    const yabanci = sablonYerleri(i.metin).filter((a) => !izinli.includes(a));
    if (yabanci.length) h.push(`${y}.metin: bilinmeyen şablon yeri {${yabanci.join('}, {')}}`);
  });
  return h;
}

/** İfade bu sınıfa uygun mu (min_sinif ≤ sınıf; sınıf yoksa 2) */
export function ipucuSinifaUygun(ifade, sinif) {
  const s = Number(sinif);
  return ifade.min_sinif <= (Number.isInteger(s) && s >= 2 ? s : SINIFSIZ_DUZEY);
}

/** Şablon yerlerini doldurur ({n} → 5) */
export const ipucuMetniDoldur = (metin, degerler = {}) => doldur(metin, degerler);

/**
 * Saf seçim kuralı: TEMALI_ORAN olasılıkla önce deniz, yoksa önce sade havuzu (S52-d: ayar yok).
 * min_sinif süzülür; son (en eski → en yeni kimlikler) içindekiler seçilmez; şablon yeri doldurulamayan ifade (ör. {n} verilmediyse) seçilmez; enCok verilirse daha uzun ifade seçilmez.
 * Önce seçilen havuzda yeni ifade yoksa öbür havuz, ikisinde de yoksa en uzun süredir gösterilmeyen. Döner: ifade | null
 */
export function ipucuSec(ifadeler, { durum, sinif = null, son = [], degerler = {}, enCok = Infinity, rastgele = Math.random } = {}) {
  const uygun = (ifadeler ?? []).filter((i) => i.durum === durum && ipucuSinifaUygun(i, sinif)
    && sablonYerleri(i.metin).every((a) => degerler[a] != null) && Array.from(doldur(i.metin, degerler)).length <= enCok);
  const sade = uygun.filter((i) => i.tema === 'sade');
  const deniz = uygun.filter((i) => i.tema === 'deniz');
  const zar = () => Math.min(0.999999, Math.max(0, Number(rastgele()) || 0));
  const havuzlar = zar() < TEMALI_ORAN ? [deniz, sade] : [sade, deniz];
  for (const havuz of havuzlar) {
    const yeni = havuz.filter((i) => !son.includes(i.id));
    if (yeni.length) return yeni[Math.floor(zar() * yeni.length)];
  }
  const tum = havuzlar.flat();
  if (!tum.length) return null;
  return tum.reduce((a, b) => (son.indexOf(a.id) <= son.indexOf(b.id) ? a : b));
}

/** S52-d: yalnız deniz sözü olan durumlar (giris, ipucu) için: TEMALI_ORAN olasılıkla bir deniz ifadesi, yoksa null (çağıran kendi metnini kullanır) */
export function temaliSozSec(ifadeler, { durum, rastgele = Math.random, ...secenek } = {}) {
  if (!(Math.max(0, Number(rastgele()) || 0) < TEMALI_ORAN)) return null;
  const deniz = (ifadeler ?? []).filter((i) => i.tema === 'deniz');
  return ipucuSec(deniz, { durum, rastgele, ...secenek });
}
