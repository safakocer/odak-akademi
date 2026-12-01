// Dikkat oyunlarının ayar tanımı (S36d): data/egzersiz-ayarlari/dikkat.json’daki her alanın açıklaması (etiket, birim, en, en çok, adım, ne işe yaradığı, zorluk yönü) ve kod içi varsayılanlar (dosya yoksa ya da bozuksa bunlar kullanılır; S36d öncesi oyun dosyalarındaki değerlerin aynısı). Oyunlar ayarını dikkatAyari() ile okur; panel aynı tanımla form çizer
import { oyunAyariYukle } from './egzersiz-ayarlari.js';

export const DIKKAT_BASAMAK_ADLARI = Object.freeze(['Isınma', 'Kolay', 'Orta', 'Zor', 'Usta']); // attention-core BASAMAK_ADLARI
export const HIZLI_DOKUN_SEVIYELERI = Object.freeze(['Kolay', 'Orta', 'Zor']); // Hızlı Dokun 3 seviyeli, süreli oyun (dikkatOyunu değil)

const sec = (...ciftler) => Object.freeze(ciftler.map(([deger, etiket]) => Object.freeze({ deger, etiket })));
const ms = (ad, etiket, en, enCok, zor, aciklama, adim = 50) => ({ ad, etiket, tur: 'sayi', birim: 'ms', en, enCok, adim, zor, aciklama });
const oran = (ad, etiket, en, enCok, zor, aciklama) => ({ ad, etiket, tur: 'sayi', en, enCok, adim: 0.05, zor, aciklama });
const geriMs = (en, enCok, adim, aciklama) => ({ ad: 'geriMs', etiket: 'Geri bildirim süresi', tur: 'sayi', birim: 'ms', en, enCok, adim, aciklama });
const ARA = (aciklama) => ({ ad: 'araMs', etiket: 'Bekleme arası', tur: 'aralik', birim: 'ms', en: 200, enCok: 3000, adim: 50, aciklama });

// Şekil adları algi.js SEKILLER’deki anahtarlardır; etiketler panel içindir (oyun ekranda kendi adını kullanır)
const SEKIL_ETIKETI = { yildiz: 'yıldız', kalp: 'kalp', daire: 'daire', kare: 'kare', ucgen: 'üçgen', arti: 'artı', elmas: 'elmas', altigen: 'altıgen', damla: 'damla' };
const sekiller = (adlar) => sec(...adlar.map((a) => [a, SEKIL_ETIKETI[a]]));

/** Hedef Avı sembolleri: kod → { sekil, aci, etiket, ad? } (ad varsa oyunda bu ad, yoksa SEKILLER’deki ad) */
export const IPTAL_SEMBOLLERI = Object.freeze(Object.fromEntries([
  ['yildiz', 'yildiz', 0], ['kalp', 'kalp', 0], ['daire', 'daire', 0], ['kare', 'kare', 0], ['ucgen', 'ucgen', 0],
  ['arti', 'arti', 0], ['elmas', 'elmas', 0], ['altigen', 'altigen', 0],
  ['ok-sag', 'ok', 0, 'sağa bakan ok'], ['ok-sol', 'ok', 180, 'sola bakan ok'], ['ok-yukari', 'ok', 270, 'yukarı bakan ok'], ['ok-asagi', 'ok', 90, 'aşağı bakan ok'],
  ['ucgen-yukari', 'ucgen', 0, 'yukarı bakan üçgen'], ['ucgen-asagi', 'ucgen', 180, 'aşağı bakan üçgen'], ['ucgen-sag', 'ucgen', 90, 'sağa bakan üçgen'],
].map(([kod, sekil, aci, ad]) => [kod, Object.freeze({ sekil, aci, etiket: ad ?? SEKIL_ETIKETI[sekil], ...(ad ? { ad } : {}) })])));
const IPTAL_SECENEKLERI = sec(...Object.entries(IPTAL_SEMBOLLERI).map(([k, s]) => [k, s.etiket]));
const sembolKodu = (k) => `${IPTAL_SEMBOLLERI[k]?.sekil}-${IPTAL_SEMBOLLERI[k]?.aci}`;

const DENEME_BANDI = (en, enCok, aciklama) => ({ ad: 'deneme', etiket: 'Deneme sayısı', tur: 'sayi', en, enCok, adim: 1, aciklama });

export const DIKKAT_AYARLARI = Object.freeze({
  ad: 'dikkat',
  etiket: 'Dikkat oyunları',
  adres: 'data/egzersiz-ayarlari/dikkat.json',
  surum: 1,
  aciklama: 'Dikkat oyunlarının ayarları (S36d). Her oyunda genel değerler ve basamak (seviye) ayarları; Hızlı Dokun 3 seviyeli, diğerleri 5 basamaklı (Isınma, Kolay, Orta, Zor, Usta). Süreler ms. Sınıfa göre farklar data/sinif-bantlari.json’daki bantlarla bu değerlerin üstüne yazılır. Dosya yoksa ya da hatalıysa oyunlar kod içindeki varsayılanlarla çalışır (js/engine/dikkat-ayarlari.js). Alanların açıklaması yönetim panelinde.',
  egzersizler: Object.freeze({
    'hizli-dokun': {
      etiket: 'Hızlı Dokun',
      basamakAdlari: HIZLI_DOKUN_SEVIYELERI,
      genel: [
        { ad: 'sureSn', etiket: 'Tur süresi', tur: 'sayi', birim: 'sn', en: 15, enCok: 120, adim: 5, aciklama: 'Turun süresi. Dikkat oyunları içinde süre sınırı olan tek oyundur.' },
      ],
      alanlar: [
        { ad: 'boyut', etiket: 'Işık boyu', tur: 'sayi', birim: 'px', en: 44, enCok: 120, adim: 1, zor: 'azalir', aciklama: 'Işığın ve sis karesinin boyu. Küçüldükçe yakalamak zorlaşır; 44 pikselin altına inmez (dokunma hedefi).' },
        ms('omurMs', 'Işığın ömrü', 600, 4000, 'azalir', 'Işığın ekranda kalma süresi; dolunca söner ve “kaçan ışık” sayılır. Sis karesi bunun 1,3 katı kalır.'),
        ms('aralikMs', 'Yeni öğe aralığı', 300, 3000, 'azalir', 'Yeni ışık ya da sis karesinin çıkma aralığı. Kısaldıkça ekran kalabalıklaşır.'),
        oran('sis', 'Sis oranı', 0, 0.5, 'artar', 'Çıkan öğelerin sis karesi olma olasılığı (0,2 = %20). Sise dokunmamak beklemeyi çalıştırır.'),
      ],
      varsayilan: {
        sureSn: 30,
        basamaklar: [
          { boyut: 76, omurMs: 1700, aralikMs: 900, sis: 0 },
          { boyut: 64, omurMs: 1300, aralikMs: 750, sis: 0.2 },
          { boyut: 54, omurMs: 1000, aralikMs: 600, sis: 0.3 },
        ],
      },
    },
    stroop: {
      etiket: 'Renk mi, Kelime mi?',
      basamakAdlari: DIKKAT_BASAMAK_ADLARI,
      genel: [
        { ad: 'deneme', etiket: 'Deneme sayısı', tur: 'sayi', en: 4, enCok: 60, adim: 1, aciklama: 'Turdaki kelime sayısı. Sınıf bandı ya da alıştırma turu değiştirebilir.' },
        geriMs(100, 2000, 50, 'Yanıttan sonra geri bildirimin ekranda kalma süresi.'),
      ],
      alanlar: [
        { ad: 'renk', etiket: 'Renk sayısı', tur: 'secim', secenekler: sec([3, '3 renk'], [4, '4 renk']), zor: 'artar', aciklama: 'Seçenek sayısı. 3 renk: kırmızı, mavi, sarı (renk körlüğünde en kolay ayrışanlar); 4 renkte yeşil de var.' },
        oran('uyumsuz', 'Uyumsuz oranı', 0, 0.8, 'artar', 'Kelime ile yazı renginin farklı olduğu denemelerin oranı (0,5 = yarısı). Arttıkça oyun zorlaşır.'),
        ms('pencereMs', 'Yanıt süresi', 800, 6000, 'azalir', 'Kelime göründükten sonra yanıt için tanınan süre; dolarsa “süre doldu” sayılır.'),
        { ...ms('uyaranMs', 'Kelimenin görünme süresi', 300, 5000, 'azalir', 'Kelime bu süre sonunda gizlenir. “Sürekli”: yanıt süresi boyunca görünür.'), tur: 'surekli' },
        ARA('İki kelime arasındaki bekleme; her denemede bu aralıktan rastgele seçilir (tahmin edilemesin).'),
      ],
      bantDeneme: DENEME_BANDI(4, 60, 'Bu basamakta turdaki kelime sayısı.'),
      bantOzel: [{ ad: 'ipucu', etiket: 'Şekil ipucu baştan açık', tur: 'secim', secenekler: sec([true, 'Açık'], [false, 'Kapalı']), aciklama: 'Renk ve şekil ipucu bu sınıfta baştan seçili gelir; öğrenci değiştirebilir.' }],
      kontrol: (b) => ({ uyarilar: Number.isFinite(b.uyaranMs) && b.uyaranMs > b.pencereMs ? ['kelimenin görünme süresi yanıt süresinden uzun; yanıt süresi dolunca gizlenir.'] : [] }),
      varsayilan: {
        deneme: 24,
        geriMs: 350,
        basamaklar: [
          { renk: 3, uyumsuz: 0.25, pencereMs: 3000, uyaranMs: null, araMs: [500, 900] },
          { renk: 3, uyumsuz: 0.4, pencereMs: 2600, uyaranMs: null, araMs: [450, 850] },
          { renk: 4, uyumsuz: 0.5, pencereMs: 2300, uyaranMs: null, araMs: [450, 800] },
          { renk: 4, uyumsuz: 0.5, pencereMs: 2000, uyaranMs: 1200, araMs: [400, 750] },
          { renk: 4, uyumsuz: 0.6, pencereMs: 1800, uyaranMs: 800, araMs: [400, 700] },
        ],
      },
    },
    'git-dur': {
      etiket: 'Dokun ya da Bekle',
      basamakAdlari: DIKKAT_BASAMAK_ADLARI,
      genel: [
        { ad: 'deneme', etiket: 'Deneme sayısı', tur: 'sayi', en: 10, enCok: 80, adim: 1, aciklama: 'Turdaki şekil sayısı (yıldız ve bekle şekilleri birlikte). Seviye testi, sınıf bandı ya da alıştırma değiştirebilir.' },
        geriMs(100, 2000, 50, 'Yanıttan sonra geri bildirimin ekranda kalma süresi.'),
      ],
      alanlar: [
        oran('hedefOrani', 'Yıldız oranı', 0.3, 0.9, 'artar', 'Yıldızın (dokunulacak şeklin) olasılığı. Arttıkça dokunma alışkanlığı güçlenir, beklemek zorlaşır.'),
        ms('uyaranMs', 'Şeklin görünme süresi', 200, 3000, 'azalir', 'Şekil bu süre sonunda gizlenir.'),
        ms('pencereMs', 'Yanıt süresi', 300, 4000, 'azalir', 'Şekil göründükten sonra dokunmak için süre; bekle şekillerinde bu süre boyunca dokunmamak gerekir.'),
        ARA('İki şekil arasındaki bekleme; her denemede bu aralıktan rastgele seçilir.'),
        { ad: 'celdirici', etiket: 'Bekle şekilleri', tur: 'ciftler', secenekler: sekiller(['kare', 'daire', 'ucgen', 'elmas', 'altigen', 'arti', 'kalp', 'damla']),
          secenekler2: sec(['mavi', 'mavi'], ['mercan', 'mercan'], ['sarı', 'sarı'], ['yeşil', 'yeşil']), enAz: 1, enCokOge: 6,
          aciklama: 'Dokunulmayacak şekiller (şekil ve renk). Kural şekle dayanır; sarı şekiller yıldıza benzediği için beklemeyi zorlaştırır. Bekle denemelerine eşit dağılır.' },
      ],
      bantDeneme: DENEME_BANDI(10, 80, 'Bu basamakta turdaki şekil sayısı.'),
      kontrol: (b) => ({ uyarilar: b.uyaranMs > b.pencereMs ? ['şeklin görünme süresi yanıt süresinden uzun; yanıt süresi dolunca gizlenir.'] : [] }),
      varsayilan: {
        deneme: 40,
        geriMs: 250,
        basamaklar: [
          { hedefOrani: 0.6, uyaranMs: 1100, pencereMs: 1400, araMs: [700, 1300], celdirici: [['kare', 'mavi']] },
          { hedefOrani: 0.65, uyaranMs: 950, pencereMs: 1250, araMs: [600, 1200], celdirici: [['kare', 'mavi'], ['daire', 'mercan']] },
          { hedefOrani: 0.7, uyaranMs: 800, pencereMs: 1100, araMs: [550, 1100], celdirici: [['kare', 'mavi'], ['daire', 'sarı'], ['elmas', 'mercan']] },
          { hedefOrani: 0.75, uyaranMs: 650, pencereMs: 950, araMs: [500, 1000], celdirici: [['altigen', 'sarı'], ['daire', 'sarı'], ['elmas', 'yeşil'], ['kare', 'mercan']] },
          { hedefOrani: 0.8, uyaranMs: 500, pencereMs: 800, araMs: [450, 900], celdirici: [['altigen', 'sarı'], ['arti', 'sarı'], ['elmas', 'sarı'], ['kalp', 'sarı']] },
        ],
      },
    },
    'iptal-testi': {
      etiket: 'Hedef Avı',
      basamakAdlari: DIKKAT_BASAMAK_ADLARI,
      genel: [
        { ad: 'hucre', etiket: 'Satırdaki sembol sayısı', tur: 'secim', secenekler: sec([6, '6'], [8, '8'], [10, '10'], [12, '12']), aciklama: 'Dar ekranda iki sıraya bölünür. Sınıf bandı daha az verebilir (en çok 12).' },
        geriMs(500, 4000, 100, 'Satır sonu geri bildiriminin süresi; kaçan ya da fazla işaret varsa 0,7 sn daha uzun.'),
      ],
      alanlar: [
        { ad: 'satir', etiket: 'Satır sayısı', tur: 'sayi', en: 1, enCok: 12, adim: 1, zor: 'artar', aciklama: 'Turdaki satır sayısı.' },
        { ad: 'hedefAdet', etiket: 'Satırdaki hedef sayısı', tur: 'aralik', en: 1, enCok: 5, adim: 1, aciklama: 'Her satırda bu aralıktan rastgele. En çok 5: 6 sembollük satırda da çeldirici kalsın.' },
        { ad: 'satirMs', etiket: 'Satır süresi', tur: 'sayi', birim: 'ms', en: 5000, enCok: 60000, adim: 1000, zor: 'azalir', aciklama: 'Dolunca satır kendiliğinden geçer. Cömert tutulur; doğruluk önce gelir.' },
        { ad: 'hedef', etiket: 'Hedef semboller', tur: 'liste', secenekler: IPTAL_SECENEKLERI, enAz: 1, enCokOge: 2, aciklama: 'İşaretlenecek semboller (satırda eşit dağılır).' },
        { ad: 'celdirici', etiket: 'Çeldirici semboller', tur: 'liste', secenekler: IPTAL_SECENEKLERI, enAz: 1, enCokOge: 6, aciklama: 'İşaretlenmeyecek, hedefe benzeyen semboller. Hedeflerle aynı sembol olamaz (ör. üçgen ile yukarı bakan üçgen aynıdır).' },
      ],
      bantOzel: [{ ad: 'hucre', etiket: 'Satırdaki sembol sayısı', tur: 'secim', secenekler: sec([6, '6'], [8, '8'], [10, '10'], [12, '12']), aciklama: 'Bu sınıfta satırdaki sembol sayısı.' }],
      kontrol: (b) => {
        const h = new Set(b.hedef.map(sembolKodu));
        return { hatalar: b.celdirici.some((c) => h.has(sembolKodu(c))) ? ['hedef ve çeldirici semboller aynı sembolü içeriyor.'] : [] };
      },
      varsayilan: {
        hucre: 12,
        geriMs: 1300,
        basamaklar: [
          { satir: 6, hedefAdet: [3, 4], satirMs: 20000, hedef: ['yildiz'], celdirici: ['daire', 'kare'] },
          { satir: 6, hedefAdet: [3, 4], satirMs: 18000, hedef: ['yildiz'], celdirici: ['daire', 'kare', 'ucgen', 'arti'] },
          { satir: 7, hedefAdet: [3, 5], satirMs: 17000, hedef: ['yildiz', 'kalp'], celdirici: ['daire', 'elmas', 'altigen', 'arti'] },
          { satir: 8, hedefAdet: [3, 5], satirMs: 15000, hedef: ['ok-sag'], celdirici: ['ok-sol', 'ok-yukari', 'ok-asagi'] },
          { satir: 8, hedefAdet: [4, 5], satirMs: 14000, hedef: ['ok-sag', 'ucgen-yukari'], celdirici: ['ok-sol', 'ok-yukari', 'ok-asagi', 'ucgen-asagi', 'ucgen-sag'] },
        ],
      },
    },
    'surekli-dikkat': {
      etiket: 'Gece Nöbeti',
      basamakAdlari: DIKKAT_BASAMAK_ADLARI,
      genel: [
        geriMs(100, 2000, 50, 'Hilal yakalanınca ya da kaçınca bir sonraki akışa geçmeden önceki bekleme.'),
      ],
      alanlar: [
        { ad: 'hedef', etiket: 'Hilal sayısı', tur: 'sayi', en: 4, enCok: 30, adim: 1, zor: 'artar', aciklama: 'Nöbetteki hilal sayısı; iki yarıya bölünür. Alıştırma turu değiştirebilir.' },
        ms('akisMs', 'Akış süresi', 500, 3000, 'azalir', 'Şekiller arası süre. Kısaldıkça akış hızlanır.'),
        ms('uyaranMs', 'Şeklin görünme süresi', 200, 2500, 'azalir', 'Her şeklin görünme süresi; akış süresinden kısa olmalı.'),
        ms('pencereMs', 'Yanıt süresi', 500, 4000, 'azalir', 'Hilal göründükten sonra dokunmak için süre.'),
        { ad: 'adim', etiket: 'İki hilal arası', tur: 'aralik', birim: 'şekil', en: 1, enCok: 30, adim: 1, aciklama: 'İki hilal arasındaki şekil sayısı; bu aralıktan tahmin edilemez sırayla. Üst sınır nöbeti uzatır.' },
        { ad: 'celdirici', etiket: 'Öteki şekiller', tur: 'liste', secenekler: sekiller(['yildiz', 'kare', 'ucgen', 'daire', 'elmas', 'arti', 'kalp', 'damla', 'altigen']), enAz: 1, enCokOge: 6, aciklama: 'Akışta gelen, dokunulmayacak şekiller. Hilal olamaz.' },
      ],
      kontrol: (b) => {
        const hatalar = b.uyaranMs >= b.akisMs ? ['şeklin görünme süresi akış süresinden kısa olmalı (yoksa şekiller birbirine karışır).'] : [];
        const sn = Math.round((b.hedef * ((b.adim[0] + b.adim[1]) / 2 + 1) * b.akisMs) / 1000);
        return { hatalar, uyarilar: sn > 240 ? [`nöbet yaklaşık ${Math.round(sn / 60)} dakika sürer; 4 dakikayı aşmaması önerilir.`] : [] };
      },
      varsayilan: {
        geriMs: 450,
        basamaklar: [
          { hedef: 12, akisMs: 1200, uyaranMs: 800, pencereMs: 1600, adim: [3, 12], celdirici: ['yildiz', 'kare', 'ucgen'] },
          { hedef: 12, akisMs: 1100, uyaranMs: 700, pencereMs: 1500, adim: [3, 13], celdirici: ['yildiz', 'kare', 'arti', 'elmas'] },
          { hedef: 14, akisMs: 1000, uyaranMs: 650, pencereMs: 1400, adim: [3, 14], celdirici: ['yildiz', 'daire', 'kalp', 'elmas'] },
          { hedef: 14, akisMs: 950, uyaranMs: 550, pencereMs: 1300, adim: [3, 15], celdirici: ['daire', 'damla', 'kalp', 'yildiz'] },
          { hedef: 16, akisMs: 900, uyaranMs: 500, pencereMs: 1200, adim: [3, 16], celdirici: ['daire', 'damla', 'kalp', 'altigen'] },
        ],
      },
    },
  }),
});

/** Uygulamada: oyunun ayarı (dosya + varsayılan; uyaranMs “sürekli” → Infinity) → Promise<{ <genel alan>, basamaklar [n] }> */
export const dikkatAyari = (egzersiz) => oyunAyariYukle(DIKKAT_AYARLARI, egzersiz);
