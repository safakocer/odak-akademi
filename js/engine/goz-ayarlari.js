// Göz egzersizlerinin ayar tanımı (S36e; S55a: çocuklara uygun olmayan harf dizileri YASAK_DIZILER Fener Gözü’nden buraya taşındı, Kelime Avı ile ortak; S40-d: Fener Gözü harita halka sınırları genel alan (halka); S40: Fener Gözü (fener-gozu): Türkçe harf havuzları ve karışan çiftler (TR_HARFLER, KARISAN_CIFTLER, HARF_HAVUZLARI), yön modları, öğe türleri, kademe kuralı (ilkokulda tek harf ve karışan çift yok; sinifKontrol ile panelde hata), görme alanı halkaları; S39b: Say Bakalım (say-bakalim): küçük simge istisnası (SIMGE_HIZI, SIMGE_SINIRI), simge zamanlaması, hız kademeleri (HIZ_KADEMELERI), 3 basamak (Yakın, Orta, Uzak); S39: Kaç Tane? (kac-tane): desenler, desene göre sayı sınırları, diziler, gösterim merdiveni): data/egzersiz-ayarlari/goz.json’daki her alanın açıklaması (etiket, birim, sınırlar, adım, ne işe yaradığı, zorluk yönü), kare süresi ve parlama kuralı denetimi, kod içi varsayılanlar (dosya yoksa ya da bozuksa bunlar kullanılır; S36e öncesi oyun dosyalarındaki değerlerin aynısı). Oyunlar ayarını gozAyari() ile okur; panel aynı tanımla form çizer. Puan ve ölçüm formülleri (hata cezaları, merdiven adımı, seviye eşikleri) kodda kalır
import { oyunAyariYukle, basamakSeviyeleri } from './egzersiz-ayarlari.js';
import { kademe } from '../core/siniflar.js';

// ---------- Kare süresi ve parlama kuralı ----------
/** 60 Hz başvuru ekranında bir kare (ms). Oyunda gerçek ekran flas.js kareSuresi() ile ölçülür; flaş hedeften en çok yarım kare sapar */
export const KARE_MS = 1000 / 60;
/** En kısa flaş: en az 3 kare (yarım karelik sapma sürenin %17’sini geçmesin); panel bunun altını kaydetmez */
export const EN_KISA_FLAS_MS = 50;
/** Bunun altındaki flaş geçerli ama uyarı alır (60 Hz’te 6 kare; sapma oranı büyür) */
export const RAHAT_FLAS_MS = 100;
/** Parlama kuralı (WCAG 2.3.1): saniyede en çok 3 parlama → iki parlamanın başı arasında en az 334 ms */
export const PARLAMA = Object.freeze({ saniyede: 3, enAzAralikMs: Math.ceil(1000 / 3) });
/** Flaş oyunlarında kodda sabit kalanlar: maske süresi (flas.js) ve iki gösterim arasındaki en kısa bekleme (yanıt süresi hariç) */
export const FLAS_MASKE_MS = 150;
export const FLAS_BEKLEME_MS = 700;

// ---------- S39b: Say Bakalım, küçük simge istisnası (PROJE_DEFTERI 3. bölüm) ----------
// Yalnız Say Bakalım’da simge hızı saniyede 10’a kadar çıkabilir. Koşullar: ekranda aynı anda en çok bir simge; simge en çok 96 px (S39b kullanıcı kararı; PC’de 64 px küçük kaldı) ve alanın %5’inden küçük;
// kırmızı ya da doygun mercan dolgu yok; zemin ve alan rengi değişmez; maske ve tam ekran geçiş yok. Diğer oyunlarda (flaş, maske, ritim) PARLAMA kuralı aynen geçerli.
/** Simge hızı sınırı (simge/saniye); panel bunun dışını kaydetmez */
export const SIMGE_HIZI = Object.freeze({ en: 1, enCok: 10 });
/** Simge boyu sınırı: en çok 96 px ve (boy × boy) alanın %5’inden küçük. kisaKenarOrani: simge sahnenin kısa kenarının en çok bu kadarı */
export const SIMGE_SINIRI = Object.freeze({ enCokPx: 96, alanOrani: 0.05, kisaKenarOrani: 0.28 });
/** İki simge arasındaki en kısa boşluk: bir kare (aynı anda iki simge görünmez; oyunda da en az bir boş kare bırakılır) */
export const SIMGE_ARA_EN_AZ_MS = Math.ceil(KARE_MS);
/** Simgenin zamanlaması: hız (simge/sn) ve görünme oranı (aralığın görünen kısmı) → { aralikMs, gorunurMs, araMs } */
export function simgeZamani(hiz, oran) {
  const aralikMs = 1000 / hiz;
  const gorunurMs = Math.round(aralikMs * oran);
  return { aralikMs, gorunurMs, araMs: Math.round(aralikMs - gorunurMs) };
}
/** Say Bakalım hız kademeleri (simge/sn): doğru sayılan dizide bir üst, yanlışta bir alt kademe. Normal başlangıç 3; 2 ve 2,5 “Hareketi azalt” ve zorlanma için */
export const HIZ_KADEMELERI = Object.freeze([2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10]);
/** Say Bakalım’da bir dizideki çeldirici türü sayısı sınırı (en az 3; 8 canlıdan biri hedef) */
export const CELDIRICI_TUR_SINIRI = Object.freeze([3, 7]);

const kareSayisi = (ms) => Math.round((ms / KARE_MS) * 10) / 10;
const trSayi = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

/** İki parlamanın başı arasındaki süre kurala uyuyor mu → hata metni | null */
export function parlamaHatasi(aralikMs, ne) {
  return aralikMs < PARLAMA.enAzAralikMs
    ? `${ne} ${aralikMs} ms’de bir değişiyor: saniyede ${PARLAMA.saniyede}’ten çok parlama olur (en az ${PARLAMA.enAzAralikMs} ms olmalı).`
    : null;
}

/** Flaş merdiveninin denetimi: en kısa süre kare kuralı, merdiven genişliği ve parlama → { hatalar, uyarilar } */
export function flasDenetle(sure, ne = 'Flaş') {
  const hatalar = [];
  const uyarilar = [];
  if (!sure || typeof sure !== 'object') return { hatalar, uyarilar };
  if (sure.en < EN_KISA_FLAS_MS) hatalar.push(`${ne}: en kısa süre ${EN_KISA_FLAS_MS} ms’den kısa olamaz (60 Hz ekranda 3 kare).`);
  else if (sure.en < RAHAT_FLAS_MS) uyarilar.push(`${ne}: en kısa süre ${sure.en} ms, 60 Hz ekranda yaklaşık ${trSayi(kareSayisi(sure.en))} kare; yarım karelik ölçüm sapması (yaklaşık ${trSayi(KARE_MS / 2)} ms) bu kısa sürede oranca büyüktür. ${RAHAT_FLAS_MS} ms ve üstü önerilir.`);
  if (sure.enCok - sure.en < 100) uyarilar.push(`${ne}: merdiven dar (${sure.en}-${sure.enCok} ms); süre öğrenciye göre yeterince ayarlanamaz, en az 100 ms aralık önerilir.`);
  const h = parlamaHatasi(sure.en + FLAS_MASKE_MS + FLAS_BEKLEME_MS, `${ne} ve maske`);
  if (h) hatalar.push(h);
  return { hatalar, uyarilar };
}

// ---------- Alan yardımcıları ----------
const sec = (...ciftler) => Object.freeze(ciftler.map(([deger, etiket]) => Object.freeze({ deger, etiket })));
const sayi = (ad, etiket, en, enCok, aciklama, ek = {}) => ({ ad, etiket, tur: 'sayi', en, enCok, adim: 1, aciklama, ...ek });
const ms = (ad, etiket, en, enCok, zor, aciklama, adim = 50) => ({ ad, etiket, tur: 'sayi', birim: 'ms', en, enCok, adim, zor, aciklama });
const DENEME = (etiket, en, enCok, aciklama) => sayi('deneme', etiket, en, enCok, aciklama);
const EVET_HAYIR = sec([true, 'Açık'], [false, 'Kapalı']);
const MERDIVEN = (aciklama) => ({ ad: 'sure', etiket: 'Flaş süresi', tur: 'merdiven', birim: 'ms', en: EN_KISA_FLAS_MS, enCok: 1000, adim: 5, aciklama });
const MERDIVEN_NOTU = 'Başlangıç, en kısa ve en uzun süre. Doğru gördükçe flaş kısalır (200 ms üstünde 50, altında 25 ms adımla), zorlanınca uzar. En kısa süre kayıtlı eşikle birlikte bir üst seviyenin önerilmesini belirler.';

export const GOZ_BASAMAK_ADLARI = Object.freeze({
  schulte: Object.freeze(['3×3', '4×4', '5×5', '6×6', '7×7']),
  'nesne-takibi': Object.freeze(['Yavaş', 'Orta', 'Hızlı']),
  'satir-ritmi': Object.freeze(['Kolay', 'Orta', 'Zor']),
  'periferik-flas': Object.freeze(['Yakın', 'Orta', 'Uzak']),
  'grup-flasi': Object.freeze(['2 kelime', '3 kelime', '4 kelime']),
  'kelime-piramidi': Object.freeze(['Kolay', 'Orta', 'Zor']),
  'sekilli-metin': Object.freeze(['Dar', 'Orta', 'Geniş']),
  'fark-bul': Object.freeze(['Kolay', 'Orta', 'Zor']),
  'gorsel-arama': Object.freeze(['Kolay', 'Orta', 'Zor', 'Çok zor']),
  'simge-esle': Object.freeze(['Kolay', 'Orta', 'Zor', 'Çok zor']),
  'ayna-dondur': Object.freeze(['Kolay', 'Orta', 'Zor']),
  'goz-molasi': Object.freeze(['Mola']),
  'kac-tane': Object.freeze(['Zar 1-5', 'İki grup 4-10', 'Dağınık 4-10', 'Seçici 4-10', 'Dizi 6-24', 'Tahmin 20-60']), // S39: oyunda ad desen ve sayıdan
  'say-bakalim': Object.freeze(['Yakın', 'Orta', 'Uzak']), // S39b: basamak merkezden uzaklığı belirler
  'fener-gozu': Object.freeze(['Yatay', 'Dikey', 'Çapraz', '8 yön']), // S40: oyunda ad yön modundan
});

// ---------- S40: Fener Gözü (fener-gozu.js ve panel ortak) ----------
/** Türkçe alfabenin 29 küçük harfi */
export const TR_HARFLER = Object.freeze([...'abcçdefgğhıijklmnoöprsştuüvyz']);
/** Çocuklara uygun olmayan harf dizileri (S40’ta fener-gozu.js’teydi; S55a: Kelime Avı da kullandığı için burada, tek kaynak): gösterilen harf dizisinde hiç olmaz (içinde geçmesi de yetmez) */
export const YASAK_DIZILER = Object.freeze(['am', 'sik', 'sık', 'göt', 'got', 'piç', 'pic', 'amk', 'bok', 'oç', 'oc', 'kıç', 'kic', 'yar', 'mal', 'pis', 'sex', 'meme']);
/** Birbirine karışan harf çiftleri: aynı havuzda yalnız üst basamakta ve 5-8. sınıfta bulunur */
export const KARISAN_CIFTLER = Object.freeze([['b', 'd'], ['ı', 'i'], ['g', 'ğ'], ['o', 'ö'], ['u', 'ü'], ['s', 'ş'], ['c', 'ç']].map(Object.freeze));
const KOLAY_HARFLER = [...'aeklmrtvyz']; // biçimi birbirinden çok farklı; karışan çiftlerin hiçbiri yok
/** Harf havuzları: kolay ⊂ orta ⊂ karışan. Ortada karışan çiftlerin yalnız birer üyesi var (eşi yok) */
export const HARF_HAVUZLARI = Object.freeze({
  kolay: Object.freeze(KOLAY_HARFLER),
  orta: Object.freeze([...KOLAY_HARFLER, ...'fhjnp', ...'bcgiosu']),
  karisan: TR_HARFLER,
});
export const HARF_HAVUZU_ADLARI = Object.freeze({
  kolay: 'Kolay ayırt edilen harfler (10)', orta: 'Daha çok harf, karışan çift yok (22)', karisan: 'Bütün harfler, karışan çiftler dahil (29)',
});
export const FENER_OGELERI = Object.freeze({ harf: 'Tek harf', uclu: 'Harf üçlüsü' });
/** Yön numaraları: 0 sağ, saat yönünde 45° adımla (1 sağ alt … 6 üst, 7 sağ üst) */
export const YON_ADLARI = Object.freeze(['sağ', 'sağ alt', 'alt', 'sol alt', 'sol', 'sol üst', 'üst', 'sağ üst']);
export const FENER_YONLERI = Object.freeze({
  yatay: Object.freeze([0, 4]), dikey: Object.freeze([2, 6]), capraz: Object.freeze([1, 3, 5, 7]), sekiz: Object.freeze([0, 1, 2, 3, 4, 5, 6, 7]),
});
export const FENER_YON_ADLARI = Object.freeze({ yatay: 'Yatay (sağ, sol)', dikey: 'Dikey (üst, alt)', capraz: 'Çapraz (4 köşe)', sekiz: '8 yön' });
/** Kademe kuralı (değişmez ilke): ilkokulda tek harf ve karışan çift yok */
export const FENER_KADEME = Object.freeze({
  ilkokul: Object.freeze({ ogeler: Object.freeze(['harf']), havuzlar: Object.freeze(['kolay', 'orta']) }),
  ortaokul: Object.freeze({ ogeler: Object.freeze(['harf', 'uclu']), havuzlar: Object.freeze(['kolay', 'orta', 'karisan']) }),
});
/** Merdivende uzaklık adımı; görme alanı haritasının halka adları ve varsayılan sınırları (uzaklık 0-1; S40-d: sınırlar panelde, fener-gozu genel alanı halka) */
export const FENER_UZAKLIK_ADIM = 0.05;
export const FENER_HALKA_ADLARI = Object.freeze(['yakın', 'orta', 'uzak']);
export const FENER_HALKA_SINIRI = Object.freeze([0.45, 0.65]);
export const FENER_HALKALARI = Object.freeze(FENER_HALKA_ADLARI.map((ad, i) => Object.freeze({ ad, enCok: FENER_HALKA_SINIRI[i] ?? Infinity })));
const fenerKurali = (sinif) => FENER_KADEME[kademe(sinif)] ?? FENER_KADEME.ortaokul;
/** Basamağın sınıfa uygunluğu → hata metni | null (sınıf yoksa ortaokul) */
export function fenerKademeHatasi(b, sinif) {
  const k = fenerKurali(sinif);
  if (!k.ogeler.includes(b?.oge)) return 'ilkokulda kenarda yalnız tek harf gösterilir (harf üçlüsü 5-8. sınıfta).';
  if (!k.havuzlar.includes(b?.havuz)) return 'ilkokulda karışan harf çiftleri (b-d, ı-i, g-ğ, o-ö, u-ü, s-ş, c-ç) kullanılmaz; “orta” ya da “kolay” havuz seçin.';
  return null;
}
/** Uygulamada: sınıfa uymayan değeri atar (üçlü → tek harf, karışan → orta); bozuk dosyada da kural korunur */
export function fenerKademeUyarla(b, sinif) {
  const k = fenerKurali(sinif);
  return { ...b, oge: k.ogeler.includes(b.oge) ? b.oge : 'harf', havuz: k.havuzlar.includes(b.havuz) ? b.havuz : 'orta' };
}

// ---------- S39: Kaç Tane? (kac-tane.js ve panel ortak) ----------
/** Desenler (panelde seçim adı) */
export const KAC_TANE_DESENLERI = Object.freeze({
  zar: 'Zar ve domino', grup: 'İki grup ya da onluk çerçeve', daginik: 'Dağınık', secici: 'Seçici sayma (iki tür)', dizi: 'Dizi (satır × sütun)', tahmin: 'Tahmin (±%20)',
});
/** Desene göre nesne sayısı sınırı (zar en çok 6 benek; iki grup en çok 5 + 5; seçicide sayılan tür; dizide satır × sütun) */
export const KAC_TANE_SINIRI = Object.freeze({
  zar: Object.freeze([1, 6]), grup: Object.freeze([2, 10]), daginik: Object.freeze([1, 15]), secici: Object.freeze([1, 10]), dizi: Object.freeze([4, 30]), tahmin: Object.freeze([10, 60]),
});
/** Diziler [satır, sütun]: 2-5 satır, satırdan geniş ya da eşit sütun (en çok 6), en çok 30 nesne */
export const KAC_TANE_DIZILERI = Object.freeze([2, 3, 4, 5].flatMap((r) => [2, 3, 4, 5, 6].filter((c) => c >= r && r * c <= 30).map((c) => Object.freeze([r, c]))));
const A = GOZ_BASAMAK_ADLARI;

const FARK_TURLERI = sec(['yok', 'eksik şekil'], ['renk', 'renk'], ['sekil', 'şekil'], ['boyut', 'boyut'], ['don', 'yön (döndürülmüş)'], ['kay', 'yer (kaymış)']);
const ARAMA_TURLERI = sec(['belirgin', 'belirgin (tek tip çeldirici)'], ['renk', 'aynı renk, başka şekil'], ['karisik', 'karışık (aynı renk ya da aynı şekil)'], ['karisik-don', 'karışık + döndürülmüş']);
const ACILAR = sec(...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => [a, `${a}°`]));

export const GOZ_AYARLARI = Object.freeze({
  ad: 'goz',
  etiket: 'Göz egzersizleri',
  adres: 'data/egzersiz-ayarlari/goz.json',
  surum: 1,
  aciklama: 'Göz egzersizlerinin ayarları (S36e; S39: Kaç Tane?; S39b: Say Bakalım, hız simge/sn; S40: Fener Gözü, harf havuzu ve iki eksenli merdiven). Her oyunda genel değerler ve basamak (seviye) ayarları. Süreler ms. Flaş süreleri kare süresi (60 Hz’te en az 3 kare, 50 ms) ve parlama kuralına (saniyede en çok 3) göre denetlenir. Sınıfa göre farklar data/sinif-bantlari.json’daki bantlarla bu değerlerin üstüne yazılır (göz molasının bandı yok). Dosya yoksa ya da hatalıysa oyunlar kod içindeki varsayılanlarla çalışır (js/engine/goz-ayarlari.js). Alanların açıklaması yönetim panelinde.',
  egzersizler: Object.freeze({
    schulte: {
      etiket: 'Schulte Tablosu',
      basamakAdlari: A.schulte,
      genel: [],
      alanlar: [
        sayi('boyut', 'Tablo boyu', 3, 7, 'Tablonun bir kenarındaki kare sayısı (4 → 4×4, 16 sayı). Seviyenin adı bu değerden gelir. En çok 7: 360 piksellik ekranda kareler 44 pikselden küçülmesin.', { zor: 'artar' }),
      ],
      varsayilan: { basamaklar: [3, 4, 5, 6, 7].map((boyut) => ({ boyut })) },
    },
    'nesne-takibi': {
      etiket: 'Nesne Takibi',
      basamakAdlari: A['nesne-takibi'],
      genel: [
        sayi('molaSn', 'Mola süresi', 5, 60, 'Her dakikanın sonundaki kısa molanın süresi; öğrenci “Molayı geç” diyebilir. (Bir blok 1 dakikadır; öğrenci 1-3 dakika seçer.)', { birim: 'sn' }),
      ],
      alanlar: [
        ms('turMs', 'Bir tur süresi', 2000, 15000, 'azalir', 'Noktanın yolu bir kez dolaşma süresi. Kısaldıkça nokta hızlanır.', 100),
        ms('isaretMs', 'İşaretin görünme süresi', 600, 4000, 'azalir', 'Nokta sarı kareye dönüşünce bu süre içinde dokunulmalı; dolarsa “kaçan işaret”.', 100),
        ms('araMin', 'İşaretler arası (en az)', 1000, 15000, 'azalir', 'İki işaret arasındaki bekleme bu ikisi arasından rastgele seçilir (tahmin edilemesin).', 100),
        ms('araMax', 'İşaretler arası (en çok)', 1000, 20000, 'azalir', 'İki işaret arasındaki en uzun bekleme.', 100),
      ],
      bantOzel: [sayi('enCokDakika', 'En uzun süre', 1, 3, 'Bu sınıfta öğrencinin seçebileceği en uzun süre (dakika).', { birim: 'dk' })],
      kontrol: (b) => {
        const hatalar = b.araMin > b.araMax ? ['işaretler arası en az süre en çok süreden büyük olamaz.'] : [];
        const p = parlamaHatasi(b.isaretMs, 'İşaret');
        if (p) hatalar.push(p);
        return { hatalar, uyarilar: b.isaretMs + 500 > b.araMin ? ['işaretin görünme süresi işaretler arası beklemeye çok yakın; işaretler üst üste gelebilir.'] : [] };
      },
      varsayilan: {
        molaSn: 15,
        basamaklar: [
          { turMs: 7000, isaretMs: 1800, araMin: 4500, araMax: 8500 },
          { turMs: 5000, isaretMs: 1500, araMin: 4000, araMax: 8000 },
          { turMs: 3600, isaretMs: 1300, araMin: 3500, araMax: 7000 },
        ],
      },
    },
    'satir-ritmi': {
      etiket: 'Satır Ritmi',
      basamakAdlari: A['satir-ritmi'],
      genel: [DENEME('Sayfa sayısı', 1, 10, 'Turdaki sayfa sayısı. Sınıf bandı ya da alıştırma turu değiştirebilir.')],
      alanlar: [
        sayi('satir', 'Satır sayısı', 2, 8, 'Bir sayfadaki satır sayısı.', { zor: 'artar' }),
        sayi('nokta', 'Satırdaki nokta', 3, 8, 'Işığın bir satırda durduğu nokta sayısı.', { zor: 'artar' }),
        ms('vurusMs', 'Ritim aralığı', PARLAMA.enAzAralikMs + 6, 1500, 'azalir', `Işığın bir noktadan sonrakine geçme süresi. Her adımda bir nokta yanar; parlama kuralı gereği ${PARLAMA.enAzAralikMs} ms’den kısa olamaz.`, 10),
        { ad: 'yildiz', etiket: 'Sayfadaki yıldız', tur: 'aralik', en: 0, enCok: 3, adim: 1, aciklama: 'Her sayfada bu aralıktan rastgele sayıda yıldız. En çok 3: yanıt düğmeleri 0-3.' },
      ],
      bantDeneme: DENEME('Sayfa sayısı', 1, 10, 'Bu basamakta turdaki sayfa sayısı.'),
      kontrol: (b) => ({
        hatalar: [b.yildiz[1] > b.satir * b.nokta ? 'yıldız sayısı sayfadaki nokta sayısından çok olamaz.' : null, parlamaHatasi(b.vurusMs, 'Işık')].filter(Boolean),
      }),
      varsayilan: {
        deneme: 3,
        basamaklar: [
          { satir: 4, nokta: 4, vurusMs: 750, yildiz: [1, 2] },
          { satir: 5, nokta: 5, vurusMs: 600, yildiz: [0, 3] },
          { satir: 6, nokta: 6, vurusMs: 480, yildiz: [0, 3] },
        ],
      },
    },
    'periferik-flas': {
      etiket: 'Periferik Flaş',
      basamakAdlari: A['periferik-flas'],
      genel: [DENEME('Deneme sayısı', 4, 40, 'Turdaki flaş sayısı. Seviye testi, sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        { ad: 'uzaklik', etiket: 'Ortadan uzaklık', tur: 'sayi', en: 0.2, enCok: 0.95, adim: 0.05, zor: 'artar', aciklama: 'Öğenin ortadaki artıya uzaklığı (0,35 = alanın yarı genişliğinin yaklaşık üçte biri). Arttıkça görüş alanının kenarına gider.' },
        { ad: 'yon', etiket: 'Yön sayısı', tur: 'secim', secenekler: sec([4, '4 yön'], [8, '8 yön']), zor: 'artar', aciklama: 'Öğenin belirebileceği yön sayısı (4: sağ, sol, üst, alt; 8: çaprazlar da).' },
        sayi('basamak', 'Sayının basamağı', 2, 5, 'Sayı seçilince gösterilen sayının basamak sayısı.', { zor: 'artar' }),
        { ad: 'harf', etiket: 'Kelimenin harf sayısı', tur: 'aralik', en: 2, enCok: 9, adim: 1, aciklama: 'Kelime seçilince gösterilen kelimenin harf sayısı (sınıfın kelime havuzundan).' },
        MERDIVEN(MERDIVEN_NOTU),
      ],
      bantDeneme: DENEME('Deneme sayısı', 4, 40, 'Bu basamakta turdaki flaş sayısı.'),
      kontrol: (b) => flasDenetle(b.sure),
      varsayilan: {
        deneme: 14,
        basamaklar: [
          { uzaklik: 0.35, yon: 4, basamak: 2, harf: [3, 4], sure: { baslangic: 400, en: 100, enCok: 400 } },
          { uzaklik: 0.6, yon: 8, basamak: 3, harf: [4, 5], sure: { baslangic: 400, en: 100, enCok: 400 } },
          { uzaklik: 0.85, yon: 8, basamak: 4, harf: [5, 6], sure: { baslangic: 400, en: 100, enCok: 400 } },
        ],
      },
    },
    'grup-flasi': {
      etiket: 'Grup Flaşı',
      basamakAdlari: A['grup-flasi'],
      genel: [DENEME('Deneme sayısı', 4, 40, 'Turdaki flaş sayısı. Sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        { ad: 'kelime', etiket: 'Gruptaki kelime', tur: 'secim', secenekler: sec([2, '2 kelime'], [3, '3 kelime'], [4, '4 kelime']), zor: 'artar', aciklama: 'Bir anda gösterilen kelime sayısı. Seviyenin adı bu değerden gelir.' },
        MERDIVEN(MERDIVEN_NOTU),
      ],
      bantDeneme: DENEME('Deneme sayısı', 4, 40, 'Bu basamakta turdaki flaş sayısı.'),
      kontrol: (b) => flasDenetle(b.sure),
      varsayilan: {
        deneme: 12,
        basamaklar: [
          { kelime: 2, sure: { baslangic: 400, en: 100, enCok: 500 } },
          { kelime: 3, sure: { baslangic: 500, en: 150, enCok: 600 } },
          { kelime: 4, sure: { baslangic: 600, en: 200, enCok: 700 } },
        ],
      },
    },
    'kelime-piramidi': {
      etiket: 'Kelime Piramidi',
      basamakAdlari: A['kelime-piramidi'],
      genel: [DENEME('Soru sayısı', 4, 40, 'Turdaki satır (soru) sayısı; piramit sayısı buna göre yuvarlanır. Sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        sayi('satir', 'Piramitteki satır', 2, 5, 'Bir piramidin satır sayısı; her satır bir öncekinden bir kelime geniştir. Dar ekranda kendiliğinden azalabilir.', { zor: 'artar' }),
        ms('sureMs', 'Satırın görünme süresi', 300, 3000, 'azalir', 'Her satır bu süre kadar görünür (flaş), sonra maske gelir.'),
        { ad: 'yan', etiket: 'Yan kelimelerin harfi', tur: 'aralik', en: 2, enCok: 6, adim: 1, aciklama: 'Yan kelimelerin harf sayısı; dar ekranda üst sınır kendiliğinden küçülür.' },
        { ad: 'benzer', etiket: 'Benzer uç kelime', tur: 'secim', secenekler: EVET_HAYIR, aciklama: 'Açıkken farklı uç kelimeler birbirine benzer seçilir (aynı uzunluk, baş harf ya da son ek).' },
      ],
      bantDeneme: DENEME('Soru sayısı', 4, 40, 'Bu basamakta turdaki satır (soru) sayısı.'),
      kontrol: (b) => ({ hatalar: [parlamaHatasi(b.sureMs + FLAS_MASKE_MS + FLAS_BEKLEME_MS, 'Satır ve maske')].filter(Boolean) }),
      varsayilan: {
        deneme: 12,
        basamaklar: [
          { satir: 3, sureMs: 1500, yan: [2, 4], benzer: false },
          { satir: 4, sureMs: 1100, yan: [2, 4], benzer: false },
          { satir: 4, sureMs: 750, yan: [3, 5], benzer: true },
        ],
      },
    },
    'sekilli-metin': {
      etiket: 'Şekilli Metin',
      basamakAdlari: A['sekilli-metin'],
      genel: [
        sayi('enAzKelime', 'Okunan en az kelime', 40, 300, 'Okuma bu sayıdan sonraki ilk cümle sonunda biter. Sınıf bandı değiştirebilir.', { birim: 'kelime', adim: 5 }),
        sayi('enCokKelime', 'Okunan en çok kelime', 60, 400, 'Cümle bitmese de okuma bu sayıda biter.', { birim: 'kelime', adim: 5 }),
      ],
      alanlar: [
        sayi('genislik', 'Şekil genişliği', 10, 40, 'Şeklin en geniş satırı (karakter). Genişledikçe satırın iki yanı göz merkezinden uzaklaşır; yazı boyu ekrana sığacak kadar küçülür.', { birim: 'karakter', zor: 'artar' }),
      ],
      bantOzel: [
        sayi('enAzKelime', 'Okunan en az kelime', 40, 300, 'Bu sınıfta okunan bölümün en az kelimesi.', { birim: 'kelime', adim: 5 }),
        sayi('enCokKelime', 'Okunan en çok kelime', 60, 400, 'Bu sınıfta okunan bölümün en çok kelimesi.', { birim: 'kelime', adim: 5 }),
      ],
      // Genel değerlerin denetimi bir kez (1. basamakta) yazılır
      kontrol: (b, ayar) => ({ hatalar: b === ayar.basamaklar[0] && ayar.enAzKelime > ayar.enCokKelime ? ['okunan en az kelime en çok kelimeden büyük olamaz.'] : [] }),
      varsayilan: {
        enAzKelime: 120,
        enCokKelime: 180,
        basamaklar: [{ genislik: 16 }, { genislik: 24 }, { genislik: 32 }],
      },
    },
    'fark-bul': {
      etiket: 'Farkı Bul',
      basamakAdlari: A['fark-bul'],
      genel: [DENEME('Resim sayısı', 1, 6, 'Turdaki resim çifti sayısı. Sınıf bandı ya da alıştırma turu değiştirebilir.')],
      alanlar: [
        sayi('nesne', 'Nesne sayısı', 3, 21, 'Bir resimdeki şekil sayısı (6×4 hücreye yerleşir; 3 hücre klavye gezinmesi için boş kalır).', { zor: 'artar' }),
        { ad: 'fark', etiket: 'Fark sayısı', tur: 'aralik', en: 1, enCok: 12, adim: 1, aciklama: 'Her resimde bu aralıktan rastgele sayıda fark. Nesne sayısını aşamaz.' },
        { ad: 'boyut', etiket: 'Şekil boyu', tur: 'aralik', birim: 'birim', en: 20, enCok: 50, adim: 1, aciklama: 'Şekillerin boyu (resim 320 × 220 birim). Küçüldükçe farklar zor görülür.' },
        { ad: 'turler', etiket: 'Fark türleri', tur: 'liste', secenekler: FARK_TURLERI, enAz: 1, enCokOge: 6, aciklama: 'Kullanılacak fark türleri. Kolay basamakta yalnız renkle ayırt edilen fark olmaması önerilir (renk ayırt etme güçlüğü).' },
      ],
      bantDeneme: DENEME('Resim sayısı', 1, 6, 'Bu basamakta turdaki resim çifti sayısı.'),
      kontrol: (b) => ({ hatalar: b.fark[1] > b.nesne ? ['fark sayısı nesne sayısından çok olamaz.'] : [] }),
      varsayilan: {
        deneme: 3,
        basamaklar: [
          { nesne: 9, fark: [3, 4], boyut: [36, 46], turler: ['yok', 'sekil', 'boyut'] },
          { nesne: 13, fark: [4, 6], boyut: [30, 40], turler: ['yok', 'renk', 'sekil', 'boyut', 'don'] },
          { nesne: 17, fark: [6, 8], boyut: [26, 36], turler: ['yok', 'renk', 'sekil', 'boyut', 'don', 'kay'] },
        ],
      },
    },
    'gorsel-arama': {
      etiket: 'Görsel Arama',
      basamakAdlari: A['gorsel-arama'],
      genel: [DENEME('Deneme sayısı', 4, 40, 'Turdaki arama sayısı. Sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        sayi('oge', 'Öğe sayısı', 4, 49, 'Kalabalıktaki şekil sayısı (hedef dahil).', { zor: 'artar' }),
        sayi('sutun', 'Sütun sayısı', 3, 7, 'Geniş ekrandaki sütun sayısı; dar ekranda her hücre en az 44 piksel kalacak kadar azalır.'),
        { ad: 'tur', etiket: 'Çeldirici türü', tur: 'secim', secenekler: ARAMA_TURLERI, aciklama: 'Çeldiricilerin hedefe benzerliği. Karışıkta bazıları hedefle aynı renkte, bazıları aynı şekildedir.' },
      ],
      bantDeneme: DENEME('Deneme sayısı', 4, 40, 'Bu basamakta turdaki arama sayısı.'),
      kontrol: (b) => ({ uyarilar: b.oge < b.sutun ? ['öğe sayısı sütun sayısından az; tablo tek satırdan da kısa kalır.'] : [] }),
      varsayilan: {
        deneme: 12,
        basamaklar: [
          { oge: 12, sutun: 4, tur: 'belirgin' },
          { oge: 20, sutun: 5, tur: 'renk' },
          { oge: 30, sutun: 6, tur: 'karisik' },
          { oge: 42, sutun: 7, tur: 'karisik-don' },
        ],
      },
    },
    'simge-esle': {
      etiket: 'Simge Anahtarı',
      basamakAdlari: A['simge-esle'],
      genel: [sayi('sureSn', 'Tur süresi', 30, 120, 'Turun süresi. Alıştırma turu kendi süresini kullanabilir.', { birim: 'sn', adim: 5 })],
      alanlar: [
        sayi('simge', 'Anahtardaki simge', 3, 9, 'Anahtardaki simge (ve yanıt düğmesi) sayısı. En çok 9: her sayıya tek tuş.', { zor: 'artar' }),
        sayi('karistirHer', 'Anahtar değişimi', 0, 30, 'Bu kadar doğrudan sonra anahtardaki sayılar yeniden dağıtılır. 0: anahtar tur boyunca değişmez.', { birim: 'doğru' }),
      ],
      varsayilan: {
        sureSn: 60,
        basamaklar: [
          { simge: 4, karistirHer: 0 },
          { simge: 6, karistirHer: 0 },
          { simge: 8, karistirHer: 0 },
          { simge: 8, karistirHer: 8 },
        ],
      },
    },
    'ayna-dondur': {
      etiket: 'Ayna mı, Döndürme mi?',
      basamakAdlari: A['ayna-dondur'],
      genel: [DENEME('Deneme sayısı', 4, 40, 'Turdaki karar sayısı (yarısı ayna, yarısı döndürme). Sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        sayi('hucre', 'Şekildeki kare', 4, 6, 'Rastgele şeklin kare sayısı. En az 4: aynası kendisine benzemeyen şekil ancak 4 kareyle kurulur.', { zor: 'artar' }),
        { ad: 'acilar', etiket: 'Döndürme açıları', tur: 'liste', secenekler: ACILAR, enAz: 1, enCokOge: 8, aciklama: 'B şekli A’ya göre bu açılardan biriyle döner. 0°: döndürülmez (yalnız ayna farkı). 45°’nin katları en zorudur.' },
        { ad: 'isaret', etiket: 'Köşe işareti', tur: 'secim', secenekler: EVET_HAYIR, aciklama: 'Açıkken şeklin bir karesinde nokta olur; iki şekli eşleştirmeyi kolaylaştırır.' },
      ],
      bantDeneme: DENEME('Deneme sayısı', 4, 40, 'Bu basamakta turdaki karar sayısı.'),
      varsayilan: {
        deneme: 12,
        basamaklar: [
          { hucre: 5, acilar: [0, 90, 270], isaret: true },
          { hucre: 5, acilar: [90, 180, 270], isaret: false },
          { hucre: 6, acilar: [45, 90, 135, 180, 225, 270, 315], isaret: false },
        ],
      },
    },
    // S39: Kaç Tane? (hızlı sayı algısı). Desen ve sayı aralığı basamağı belirler; gösterim süresi merdiveni (doğruda kısalır, yanlışta uzar) ve nesne sayısı (doğruda artar) oyunda
    'kac-tane': {
      etiket: 'Kaç Tane?',
      basamakAdlari: A['kac-tane'],
      genel: [DENEME('Deneme sayısı', 4, 30, 'Turdaki resim sayısı. Sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        { ad: 'desen', etiket: 'Desen', tur: 'secim', secenekler: sec(...Object.entries(KAC_TANE_DESENLERI)), aciklama: 'Nesnelerin diziliş biçimi. Zar ve domino, iki grup ve onluk çerçeve gruplu; dağınıkta düzen yok; seçicide iki tür karışıktır, yalnız biri sayılır; dizide satır × sütun; tahminde ±%20 doğru sayılır. Seviyenin adı desenden ve sayı aralığından gelir.' },
        { ad: 'sayi', etiket: 'Nesne sayısı', tur: 'aralik', en: 1, enCok: 60, adim: 1, aciklama: 'Gösterilen sayının aralığı (seçicide sayılan türün sayısı, dizide satır × sütun). Tur alt uçtan başlar; doğru gördükçe sayı artar, zorlanınca azalır. Desene göre sınır: zar 1-6, iki grup 2-10, dağınık 1-15, seçici 1-10, dizi 4-30, tahmin 10-60.' },
        { ad: 'sure', etiket: 'Gösterim süresi', tur: 'merdiven', birim: 'ms', en: EN_KISA_FLAS_MS, enCok: 3000, adim: 25, aciklama: 'Başlangıç, en kısa ve en uzun gösterim. Doğru gördükçe süre yaklaşık dörtte bir kısalır, zorlanınca uzar. Gösterimden sonra maske gelir; en kısa süre 50 ms (60 Hz ekranda 3 kare).' },
      ],
      bantDeneme: DENEME('Deneme sayısı', 4, 30, 'Bu basamakta turdaki resim sayısı.'),
      kontrol: (b) => {
        const f = flasDenetle(b.sure, 'Gösterim');
        const [en, enCok] = KAC_TANE_SINIRI[b.desen] ?? [1, 60];
        if (b.sayi[0] < en || b.sayi[1] > enCok) f.hatalar.push(`${KAC_TANE_DESENLERI[b.desen]} deseninde nesne sayısı ${en}-${enCok} arasında olmalı.`);
        else if (b.desen === 'dizi' && !KAC_TANE_DIZILERI.some(([r, c]) => r * c >= b.sayi[0] && r * c <= b.sayi[1])) f.hatalar.push('bu sayı aralığında bir dizi (satır × sütun) yok.');
        return f;
      },
      varsayilan: {
        deneme: 10,
        basamaklar: [
          { desen: 'zar', sayi: [1, 5], sure: { baslangic: 2000, en: 300, enCok: 2500 } },
          { desen: 'grup', sayi: [4, 10], sure: { baslangic: 2000, en: 300, enCok: 2500 } },
          { desen: 'daginik', sayi: [4, 10], sure: { baslangic: 2000, en: 300, enCok: 2500 } },
          { desen: 'secici', sayi: [4, 10], sure: { baslangic: 2000, en: 300, enCok: 2500 } },
          { desen: 'dizi', sayi: [6, 24], sure: { baslangic: 2000, en: 300, enCok: 2500 } },
          { desen: 'tahmin', sayi: [20, 60], sure: { baslangic: 2000, en: 300, enCok: 2500 } },
        ],
      },
    },
    // S39b: Say Bakalım (çevrede sıralı sayma). Basamak = merkezden uzaklık (Yakın, Orta, Uzak) + çeldirici türü sayısı; tur içinde hız HIZ_KADEMELERI’nde (doğruda bir üst, yanlışta bir alt) ve hedef sayısı (±1) değişir
    'say-bakalim': {
      etiket: 'Say Bakalım',
      basamakAdlari: A['say-bakalim'],
      genel: [
        DENEME('Dizi sayısı', 2, 12, 'Turdaki dizi (sayma) sayısı. Sınıf bandı ya da alıştırma değiştirebilir.'),
        sayi('baslangicHiz', 'Kayıt yokken başlangıç hızı', SIMGE_HIZI.en, SIMGE_HIZI.enCok, 'O basamakta hiç kaydı olmayan öğrencinin başlangıç hızı (basamağın başlangıcı bundan yüksekse bu kullanılır). Kaydı olan öğrenci son hızının bir kademe altından, en az bu hızdan başlar. “Hareketi azalt” açıkken başlangıç en çok 2.', { birim: 'simge/sn', adim: 0.5 }),
      ],
      alanlar: [
        { ad: 'uzaklik', etiket: 'Merkezden uzaklık', tur: 'aralik', en: 0, enCok: 1, adim: 0.05, aciklama: 'Simgelerin ortadaki artıdan uzaklığı (0: artının hemen yanı, 1: alanın kenarı). Bu basamakta simgeler her zaman bu aralıkta belirir. Seviyenin adı (Yakın, Orta, Uzak) bundan gelir.' },
        sayi('celdiriciTur', 'Çeldirici türü', CELDIRICI_TUR_SINIRI[0], CELDIRICI_TUR_SINIRI[1], 'Bir dizide hedefin yanında beliren başka canlı türü sayısı (en az 3). Her tür kendi rengiyle çizilir.', { birim: 'tür', zor: 'artar' }),
        { ad: 'hedef', etiket: 'Hedef sayısı', tur: 'aralik', en: 1, enCok: 10, adim: 1, aciklama: 'Bir dizide sayılacak hedef simge sayısının aralığı. Tur alt uçtan başlar; doğru saydıkça bir artar, yanlışta bir azalır.' },
        { ad: 'hiz', etiket: 'Simge hızı', tur: 'hiz', birim: 'simge/sn', en: SIMGE_HIZI.en, enCok: SIMGE_HIZI.enCok, adim: 0.5, aciklama: `Başlangıç, en düşük ve en yüksek hız (saniyede beliren simge). Kademeler: ${HIZ_KADEMELERI.map(trSayi).join(' · ')}; doğru sayılan dizide bir üst, yanlışta bir alt kademe. En çok ${SIMGE_HIZI.enCok} (küçük simge istisnası).` },
        { ad: 'gorunme', etiket: 'Görünme oranı', tur: 'sayi', en: 0.3, enCok: 0.8, adim: 0.05, aciklama: 'İki simge arasındaki sürenin simgenin göründüğü kısmı (0,6: saniyede 3 simgede 200 ms görünür, 133 ms boş). En yüksek hızda görünme en az 50 ms, boşluk en az bir kare olmalı.' },
      ],
      bantDeneme: DENEME('Dizi sayısı', 2, 12, 'Bu basamakta turdaki dizi sayısı.'),
      bantOzel: [
        sayi('baslangicHiz', 'Kayıt yokken başlangıç hızı', SIMGE_HIZI.en, SIMGE_HIZI.enCok, 'Bu sınıfta kaydı olmayan öğrencinin başlangıç hızı.', { birim: 'simge/sn', adim: 0.5 }),
        sayi('enCokHiz', 'En yüksek hız', SIMGE_HIZI.en, SIMGE_HIZI.enCok, 'Bu sınıfta hızın çıkabileceği en yüksek kademe (basamağın en yüksek hızından düşükse bu geçer).', { birim: 'simge/sn', adim: 0.5 }),
      ],
      kontrol: (b) => {
        const hatalar = [];
        const uyarilar = [];
        const z = simgeZamani(b.hiz.enCok, b.gorunme);
        if (z.gorunurMs < EN_KISA_FLAS_MS) hatalar.push(`en yüksek hızda (${trSayi(b.hiz.enCok)} simge/sn) simge ${z.gorunurMs} ms görünür; en az ${EN_KISA_FLAS_MS} ms olmalı (60 Hz ekranda 3 kare). Görünme oranını büyütün ya da en yüksek hızı düşürün.`);
        if (z.araMs < SIMGE_ARA_EN_AZ_MS) hatalar.push(`en yüksek hızda iki simge arasındaki boşluk ${z.araMs} ms; en az ${SIMGE_ARA_EN_AZ_MS} ms (bir kare) olmalı, yoksa iki simge art arda tek görüntü gibi görünür. Görünme oranını küçültün.`);
        else if (z.araMs < 2 * SIMGE_ARA_EN_AZ_MS) uyarilar.push(`en yüksek hızda iki simge arasındaki boşluk ${z.araMs} ms (yaklaşık ${trSayi(kareSayisi(z.araMs))} kare); simgeler birbirine karışabilir.`);
        if (b.uzaklik[1] - b.uzaklik[0] < 0.1) uyarilar.push('uzaklık aralığı çok dar; simgeler hep aynı halkada belirir.');
        return { hatalar, uyarilar };
      },
      varsayilan: {
        deneme: 8,
        baslangicHiz: 3,
        basamaklar: [
          { uzaklik: [0, 0.35], celdiriciTur: 3, hedef: [3, 6], hiz: { baslangic: 3, en: 2, enCok: 10 }, gorunme: 0.6 },
          { uzaklik: [0.35, 0.7], celdiriciTur: 4, hedef: [4, 8], hiz: { baslangic: 3, en: 2, enCok: 10 }, gorunme: 0.6 },
          { uzaklik: [0.7, 1], celdiriciTur: 5, hedef: [5, 10], hiz: { baslangic: 3, en: 2, enCok: 10 }, gorunme: 0.6 },
        ],
      },
    },
    // S40: Fener Gözü (merkez + kenar çift görev). Basamak = yön modu, öğe, harf havuzu, uzaklık aralığı ve flaş süresi; tur içinde iki eksenli merdiven (önce uzaklık artar, sonra süre kısalır)
    'fener-gozu': {
      etiket: 'Fener Gözü',
      basamakAdlari: A['fener-gozu'],
      genel: [
        DENEME('Deneme sayısı', 4, 40, 'Turdaki sayılan deneme sayısı (ortadaki simgenin yanlış seçildiği deneme sayılmaz). Sınıf bandı ya da alıştırma değiştirebilir.'),
        { ad: 'halka', etiket: 'Harita halka sınırları', tur: 'aralik', en: 0.1, enCok: 0.9, adim: 0.05, aciklama: 'Görme alanı haritasında uzaklığın halkası: ilk sayıdan yakın olan “yakın”, ikinci sayıdan yakın olan “orta”, gerisi “uzak” halka. Yalnız haritayı etkiler (merdiven ve puan değişmez); değişince önceki turların haritası eski sınırlarla kalır.' },
      ],
      alanlar: [
        { ad: 'oge', etiket: 'Kenardaki öğe', tur: 'secim', secenekler: sec(...Object.entries(FENER_OGELERI)), aciklama: 'Kenarda tek harf ya da harf üçlüsü (üç ayrı harf, normal harf aralığıyla). İlkokulda yalnız tek harf (değişmez ilke; panel başkasını kaydetmez).' },
        { ad: 'yon', etiket: 'Yönler', tur: 'secim', secenekler: sec(...Object.entries(FENER_YON_ADLARI)), aciklama: 'Harfin belirebileceği yönler. Seviyenin adı bundan gelir; son basamakta 8 yön önerilir.' },
        { ad: 'uzaklik', etiket: 'Ortadan uzaklık', tur: 'aralik', en: 0.1, enCok: 0.95, adim: FENER_UZAKLIK_ADIM, aciklama: 'Merdivenin uzaklık ekseni (0: Fener penceresinin hemen yanı, 1: alanın kenarı). Doğru gördükçe harf bu aralıkta 0,05 adımla uzaklaşır; en uzağa varınca süre kısalmaya başlar.' },
        { ad: 'havuz', etiket: 'Harf havuzu', tur: 'secim', secenekler: sec(...Object.entries(HARF_HAVUZU_ADLARI)), aciklama: 'Gösterilen ve seçenek olan harfler. Karışan çiftler (b-d, ı-i, g-ğ, o-ö, u-ü, s-ş, c-ç) yalnız “Bütün harfler”de ve yalnız 5-8. sınıfta; ilkokulda panel kaydetmez, uygulama “orta”ya çevirir.' },
        MERDIVEN('Merdivenin süre ekseni: başlangıç, en kısa ve en uzun flaş. Doğru gördükçe önce uzaklık artar, en uzağa varınca flaş kısalır (200 ms üstünde 50, altında 25 ms adımla); zorlanınca sırayla geri gelir (başlangıçtan uzun süreler en yakın uzaklıkta). En kısa 50 ms, 100 ms altı uyarı.'),
      ],
      bantDeneme: DENEME('Deneme sayısı', 4, 40, 'Bu basamakta turdaki sayılan deneme sayısı.'),
      kontrol: (b) => {
        const f = flasDenetle(b.sure);
        if (b.uzaklik[1] - b.uzaklik[0] < 0.1) f.uyarilar.push('uzaklık aralığı çok dar; merdiven hemen süreye geçer.');
        return f;
      },
      genelKontrol: (ayar) => ({ hatalar: ayar.halka[0] >= ayar.halka[1] ? ['harita halka sınırlarında ilk sayı ikinciden küçük olmalı (yakın halka ortadan dar).'] : [] }),
      // S40: sınıfa göre kural (egzersiz-ayarlari bantlariDenetle her sınıfın etkin basamağında çağırır)
      sinifKontrol: (b, sinif) => ({ hatalar: [fenerKademeHatasi(b, sinif)].filter(Boolean) }),
      varsayilan: {
        deneme: 16,
        halka: [...FENER_HALKA_SINIRI],
        basamaklar: [
          { oge: 'uclu', yon: 'yatay', uzaklik: [0.2, 0.5], havuz: 'kolay', sure: { baslangic: 400, en: 100, enCok: 400 } },
          { oge: 'uclu', yon: 'dikey', uzaklik: [0.2, 0.55], havuz: 'kolay', sure: { baslangic: 400, en: 100, enCok: 400 } },
          { oge: 'uclu', yon: 'capraz', uzaklik: [0.25, 0.7], havuz: 'orta', sure: { baslangic: 400, en: 100, enCok: 400 } },
          { oge: 'uclu', yon: 'sekiz', uzaklik: [0.3, 0.85], havuz: 'karisan', sure: { baslangic: 400, en: 100, enCok: 400 } },
        ],
      },
    },
    'goz-molasi': {
      etiket: '20-20-20 Göz Molası',
      basamakAdlari: A['goz-molasi'],
      bantYok: true, // kaydedilmez, seviyesi yok; her sınıfta aynı
      genel: [],
      alanlar: [
        sayi('secimSn', 'Nokta seçme adımı', 3, 20, 'Uzakta bir nokta seçmek için verilen süre.', { birim: 'sn' }),
        sayi('uzakSn', 'Uzağa bakma adımı', 10, 60, '20-20-20 önerisinde uzağa bakma yaklaşık 20 saniyedir; adım bitince kısa ses çalar.', { birim: 'sn' }),
        sayi('kirpSn', 'Göz kırpma adımı', 3, 30, 'Gözleri kırpma ve omuzları gevşetme adımı.', { birim: 'sn' }),
      ],
      kontrol: (b) => ({ uyarilar: b.uzakSn < 20 ? ['uzağa bakma 20 saniyeden kısa; 20-20-20 önerisi yaklaşık 20 saniyedir.'] : [] }),
      varsayilan: { basamaklar: [{ secimSn: 6, uzakSn: 20, kirpSn: 8 }] },
    },
  }),
});

/** Uygulamada: oyunun ayarı (dosya + varsayılan) → Promise<{ <genel alan>, basamaklar [n] }> */
export const gozAyari = (egzersiz) => oyunAyariYukle(GOZ_AYARLARI, egzersiz);

/** Çerçevenin seviye dizisi: basamak değerleri + ad (adlandir(b, i) verilirse ad ondan; ör. Schulte “4×4”) */
export const gozSeviyeleri = (egzersiz, ayar, adlandir) => basamakSeviyeleri(GOZ_BASAMAK_ADLARI[egzersiz], ayar.basamaklar, adlandir); // S36f: ortak yardımcı
