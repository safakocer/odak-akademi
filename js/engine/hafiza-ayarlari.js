// Hafıza oyunlarının ayar tanımı (S36f): data/egzersiz-ayarlari/hafiza.json’daki her alanın açıklaması (etiket, birim, sınırlar, adım, ne işe yaradığı, zorluk yönü), kod içi varsayılanlar (dosya yoksa ya da bozuksa bunlar kullanılır; S36f öncesi oyun dosyalarındaki değerlerin aynısı). Oyunlar ayarını hafizaAyari() ile okur; panel aynı tanımla form çizer. Merdiven kuralı (1 doğruda +1, üst üste 2 yanlışta −1), n-geri geçme eşiği (%80) ve hedef oranı, eşleştirmede hedef hamle (2 × çift) kodda kalır
import { oyunAyariYukle, basamakSeviyeleri } from './egzersiz-ayarlari.js';

// ---------- Alan yardımcıları ----------
const sec = (...ciftler) => Object.freeze(ciftler.map(([deger, etiket]) => Object.freeze({ deger, etiket })));
const sayi = (ad, etiket, en, enCok, aciklama, ek = {}) => ({ ad, etiket, tur: 'sayi', en, enCok, adim: 1, aciklama, ...ek });
const ms = (ad, etiket, en, enCok, aciklama, adim = 50) => ({ ad, etiket, tur: 'sayi', birim: 'ms', en, enCok, adim, zor: 'azalir', aciklama });
const sinir = (birim, en, enCok, aciklama) => ({ ad: 'sinir', etiket: 'Düzey sınırı', tur: 'sinir', birim, en, enCok, adim: 1, aciklama });
const DENEME = (etiket, en, enCok, aciklama) => sayi('deneme', etiket, en, enCok, aciklama);
const YON_SABIT = (aciklama) => ({ ad: 'yonSabit', etiket: 'Tek yön', tur: 'secim', secenekler: sec([true, 'Evet, yalnız ilk seçenek'], [false, 'Hayır, öğrenci seçer']), aciklama });
// Alt sınırlar parlama kuralını korur: gösterim + ara en az 400 ms (saniyede 3 parlamanın altında)
const GOSTER = (aciklama, en = 300, enCok = 3000) => ms('gosterMs', 'Gösterim süresi', en, enCok, aciklama);
const ARA = (aciklama, en = 100, enCok = 1500) => ms('araMs', 'İki öğe arası', en, enCok, aciklama);

export const HAFIZA_BASAMAK_ADLARI = Object.freeze({
  'rakam-dizisi': Object.freeze(['Rahat', 'Orta', 'Hızlı']),
  'corsi-bloklari': Object.freeze(['Rahat', 'Orta', 'Hızlı']),
  'n-geri': Object.freeze(['Rahat', 'Orta', 'Hızlı']),
  'kelime-listesi': Object.freeze(['Rahat', 'Orta', 'Hızlı']),
  eslestirme: Object.freeze(['Kolay', 'Orta', 'Zor']),
});
const A = HAFIZA_BASAMAK_ADLARI;

/** Başlangıç düzeyi düzey sınırının dışındaysa uyarı (oyun sınıra çeker); 1. basamağın sınırına göre */
function baslangicUyarisi(adlar) {
  return (ayar) => {
    const s = ayar.basamaklar[0]?.sinir;
    if (!s) return {};
    const disarida = adlar.filter(([alan]) => ayar[alan] < s.en || ayar[alan] > s.enCok).map(([, ad]) => ad);
    return { uyarilar: disarida.length ? [`${disarida.join(' ve ')} 1. basamağın düzey sınırı (${s.en}-${s.enCok}) dışında; oyun sınıra çeker.`] : [] };
  };
}

export const HAFIZA_AYARLARI = Object.freeze({
  ad: 'hafiza',
  etiket: 'Hafıza oyunları',
  adres: 'data/egzersiz-ayarlari/hafiza.json',
  surum: 1,
  aciklama: 'Hafıza oyunlarının ayarları (S36f). Her oyunda genel değerler (deneme sayısı, başlangıç düzeyi) ve basamak (seviye) ayarları: gösterim süreleri ve düzey sınırı. Süreler ms. Düzey merdivenle uyarlanır (1 doğruda +1, üst üste 2 yanlışta −1; kodda). Sınıfa göre farklar data/sinif-bantlari.json’daki bantlarla bu değerlerin üstüne yazılır. Dosya yoksa ya da hatalıysa oyunlar kod içindeki varsayılanlarla çalışır (js/engine/hafiza-ayarlari.js). Alanların açıklaması yönetim panelinde.',
  egzersizler: Object.freeze({
    'rakam-dizisi': {
      etiket: 'Rakam Dizisi',
      basamakAdlari: A['rakam-dizisi'],
      genel: [
        DENEME('Dizi sayısı', 4, 30, 'Turdaki dizi sayısı. Seviye testi, sınıf bandı ya da alıştırma değiştirebilir.'),
        sayi('baslangicIleri', 'Başlangıç (ileri)', 2, 12, 'Kaydı olmayan öğrencinin ileri yöndeki ilk dizi uzunluğu. Sonraki turlar önceki turun bittiği düzeyin bir altından başlar.', { birim: 'rakam' }),
        sayi('baslangicGeri', 'Başlangıç (geri)', 2, 12, 'Kaydı olmayan öğrencinin geri yöndeki ilk dizi uzunluğu.', { birim: 'rakam' }),
      ],
      alanlar: [
        GOSTER('Her rakamın ekranda kalma süresi. Seviyenin temposudur.'),
        ARA('Bir rakam kaybolduktan sonra sıradaki görünene kadar geçen süre.'),
        sinir('rakam', 2, 12, 'Merdivenin en kısa ve en uzun dizisi. Seviye testindeki hafıza ölçeği 2-9 rakamdır.'),
      ],
      bantDeneme: DENEME('Dizi sayısı', 4, 30, 'Bu basamakta turdaki dizi sayısı.'),
      bantOzel: [YON_SABIT('Açıkken yön seçimi gösterilmez, yalnız ileri yön çalışılır (ör. 2. sınıf).')],
      genelKontrol: baslangicUyarisi([['baslangicIleri', 'İleri başlangıç'], ['baslangicGeri', 'Geri başlangıç']]),
      varsayilan: {
        deneme: 12,
        baslangicIleri: 3,
        baslangicGeri: 2,
        basamaklar: [
          { gosterMs: 1000, araMs: 300, sinir: { en: 2, enCok: 9 } },
          { gosterMs: 800, araMs: 250, sinir: { en: 2, enCok: 9 } },
          { gosterMs: 600, araMs: 200, sinir: { en: 2, enCok: 9 } },
        ],
      },
    },
    'corsi-bloklari': {
      etiket: 'Işıklı Bloklar',
      basamakAdlari: A['corsi-bloklari'],
      genel: [
        DENEME('Yol sayısı', 4, 30, 'Turdaki yol (dizi) sayısı. Sınıf bandı ya da alıştırma değiştirebilir.'),
        sayi('baslangicIleri', 'Başlangıç (ileri)', 2, 9, 'Kaydı olmayan öğrencinin ileri yöndeki ilk yol uzunluğu.', { birim: 'blok' }),
        sayi('baslangicGeri', 'Başlangıç (geri)', 2, 9, 'Kaydı olmayan öğrencinin geri yöndeki ilk yol uzunluğu.', { birim: 'blok' }),
      ],
      alanlar: [
        GOSTER('Bir bloğun yanık kalma süresi.'),
        ARA('Bir blok söndükten sonra sıradakinin yanmasına kadar geçen süre.'),
        sinir('blok', 2, 9, 'Merdivenin en kısa ve en uzun yolu. En çok 9: ızgarada 9 blok var, bir yolda aynı blok iki kez yanmaz.'),
      ],
      bantDeneme: DENEME('Yol sayısı', 4, 30, 'Bu basamakta turdaki yol sayısı.'),
      bantOzel: [YON_SABIT('Açıkken yön seçimi gösterilmez, yalnız ileri yön çalışılır.')],
      genelKontrol: baslangicUyarisi([['baslangicIleri', 'İleri başlangıç'], ['baslangicGeri', 'Geri başlangıç']]),
      varsayilan: {
        deneme: 12,
        baslangicIleri: 3,
        baslangicGeri: 2,
        basamaklar: [
          { gosterMs: 900, araMs: 350, sinir: { en: 2, enCok: 9 } },
          { gosterMs: 700, araMs: 300, sinir: { en: 2, enCok: 9 } },
          { gosterMs: 500, araMs: 250, sinir: { en: 2, enCok: 9 } },
        ],
      },
    },
    'n-geri': {
      etiket: 'Aynı mı? (n-geri)',
      basamakAdlari: A['n-geri'],
      genel: [DENEME('Blok sayısı', 2, 10, 'Turdaki blok sayısı. Sınıf bandı ya da alıştırma değiştirebilir.')],
      alanlar: [
        GOSTER('Her öğenin ekranda kalma süresi.'),
        ms('araMs', 'Yanıt penceresi', 800, 5000, 'Öğe kaybolduktan sonra sıradaki gelene kadar geçen süre; yanıt bu süre içinde verilir.', 100),
        sinir('geri', 1, 2, 'En düşük ve en yüksek n (1-geri, 2-geri). Bir blokta en az %80 doğruyla n bir artar (kodda). En çok 2: oyun 3-geri sunmaz.'),
        sayi('blokOge', 'Bloktaki öğe', 6, 24, 'Bir blokta yanıt beklenen öğe sayısı; üçte biri “aynı” (kodda). Alıştırma turu kısa blokla oynar.', { birim: 'öğe' }),
      ],
      bantDeneme: DENEME('Blok sayısı', 2, 10, 'Bu basamakta turdaki blok sayısı.'),
      varsayilan: {
        deneme: 5,
        basamaklar: [
          { gosterMs: 1000, araMs: 2000, sinir: { en: 1, enCok: 2 }, blokOge: 12 },
          { gosterMs: 800, araMs: 1700, sinir: { en: 1, enCok: 2 }, blokOge: 12 },
          { gosterMs: 600, araMs: 1400, sinir: { en: 1, enCok: 2 }, blokOge: 12 },
        ],
      },
    },
    'kelime-listesi': {
      etiket: 'Kelime Listesi',
      basamakAdlari: A['kelime-listesi'],
      genel: [
        DENEME('Liste sayısı', 2, 20, 'Turdaki liste sayısı. Sınıf bandı ya da alıştırma değiştirebilir.'),
        sayi('baslangicSec', 'Başlangıç (seçerek)', 3, 12, 'Kaydı olmayan öğrencinin seçerek hatırlamadaki ilk liste uzunluğu.', { birim: 'kelime' }),
        sayi('baslangicYaz', 'Başlangıç (yazarak)', 3, 12, 'Kaydı olmayan öğrencinin yazarak hatırlamadaki ilk liste uzunluğu.', { birim: 'kelime' }),
      ],
      alanlar: [
        GOSTER('Her kelimenin ekranda kalma süresi. Küçük sınıflarda kelimeyi okumaya yetecek kadar uzun olmalı.', 500, 4000),
        ARA('Bir kelime kaybolduktan sonra sıradaki görünene kadar geçen süre.'),
        sinir('kelime', 3, 12, 'Merdivenin en kısa ve en uzun listesi. Seçerek hatırlamada liste kadar çeldirici eklenir.'),
      ],
      bantDeneme: DENEME('Liste sayısı', 2, 20, 'Bu basamakta turdaki liste sayısı.'),
      bantOzel: [YON_SABIT('Açıkken hatırlama biçimi seçilmez, yalnız seçerek hatırlanır (ör. 2. sınıf).')],
      genelKontrol: baslangicUyarisi([['baslangicSec', 'Seçerek başlangıç'], ['baslangicYaz', 'Yazarak başlangıç']]),
      varsayilan: {
        deneme: 8,
        baslangicSec: 4,
        baslangicYaz: 3,
        basamaklar: [
          { gosterMs: 1500, araMs: 500, sinir: { en: 3, enCok: 10 } },
          { gosterMs: 1200, araMs: 400, sinir: { en: 3, enCok: 10 } },
          { gosterMs: 900, araMs: 300, sinir: { en: 3, enCok: 10 } },
        ],
      },
    },
    eslestirme: {
      etiket: 'Eşleştirme Kartları',
      basamakAdlari: A.eslestirme,
      genel: [
        DENEME('Tahta sayısı', 2, 10, 'Turdaki tahta sayısı. Sınıf bandı ya da alıştırma değiştirebilir.'),
        sayi('baslangic', 'Başlangıç', 2, 12, 'Kaydı olmayan öğrencinin ilk tahtasındaki çift sayısı.', { birim: 'çift' }),
      ],
      alanlar: [
        { ad: 'celdirici', etiket: 'Kartların benzerliği', tur: 'secim', secenekler: sec(['kolay', 'farklı şekil ve renk'], ['orta', 'farklı şekil, tek renk'], ['zor', 'aynı şekiller, farklı yönler']), aciklama: 'Kartların birbirine ne kadar benzediği. Kolayda renk de ipucudur; ortada ve zorda yalnız şekil.' },
        ms('acikMs', 'Açık kalma süresi', 500, 3000, 'Eşleşmeyen iki kartın kapanmadan önce açık kaldığı süre.', 100),
        sinir('çift', 2, 12, 'Merdivenin en küçük ve en büyük tahtası (çift sayısı). En çok 12: şekil sayısı ve 360 piksellik ekranda kart boyu.'),
      ],
      bantDeneme: DENEME('Tahta sayısı', 2, 10, 'Bu basamakta turdaki tahta sayısı.'),
      genelKontrol: baslangicUyarisi([['baslangic', 'Başlangıç']]),
      varsayilan: {
        deneme: 5,
        baslangic: 4,
        basamaklar: [
          { celdirici: 'kolay', acikMs: 1300, sinir: { en: 3, enCok: 6 } },
          { celdirici: 'orta', acikMs: 1100, sinir: { en: 4, enCok: 8 } },
          { celdirici: 'zor', acikMs: 1000, sinir: { en: 4, enCok: 10 } },
        ],
      },
    },
  }),
});

/** Uygulamada: oyunun ayarı (dosya + varsayılan) → Promise<{ <genel alan>, basamaklar [n] }> */
export const hafizaAyari = (egzersiz) => oyunAyariYukle(HAFIZA_AYARLARI, egzersiz);

/** Çerçevenin seviye dizisi: basamak değerleri + ad */
export const hafizaSeviyeleri = (egzersiz, ayar) => basamakSeviyeleri(HAFIZA_BASAMAK_ADLARI[egzersiz], ayar.basamaklar);
