// Okuma ekranlarının ayar tanımı (S37b: Kaybolan Satırlar’da hızlanma yavaşlama basamağını aşamaz (hata), sınıf bandında izinli görünümler (ilkokulda yalnız Boyanan); S37a: Kaybolan Satırlar bölümü (hızlanma, yavaşlama basamağı, varsayılan görünüm, solma süresi), 2-3. sınıfta kaybolan modu da; S36f): data/egzersiz-ayarlari/okuma.json (kademeli hız, okumada göz molası, çalışma molası önerisi; kod içi varsayılanlar S36f öncesi sabitlerle aynı) ve sınıf bantlarındaki okuma bölümünün denetimi (varsayılan ve en yüksek hız, izinli modlar, kademeli hız). Kural sınırları kodda: hız 30-500, anlama %70’in altındaysa hız artmaz, mola yalnız önerilir (kapatılamaz; çerçeve 8-20, okuma 10-30 dk)
import { oyunAyariYukle, ayarlariYukle, degerHatasi } from './egzersiz-ayarlari.js';
import { SINIFLAR, OKUMA_MODLARI, KAYBOLAN_GORUNUMLERI, KAYBOLAN_KADEME_GORUNUMLERI, kademe } from '../core/siniflar.js';

/** Değişmez kural: okuma hızı sınırı (kelime/dk); reader-engine WPM_SINIR bunu kullanır */
export const OKUMA_HIZ_SINIRI = Object.freeze({ en: 30, enCok: 500 });
/** Değişmez kural: son anlama bunun altındaysa kademeli hız çalışmaz (panele açılmaz) */
export const ANLAMA_HIZ_ESIGI = 70;

const sayi = (ad, etiket, en, enCok, aciklama, ek = {}) => ({ ad, etiket, tur: 'sayi', en, enCok, adim: 1, aciklama, ...ek });

export const OKUMA_AYARLARI = Object.freeze({
  ad: 'okuma',
  etiket: 'Okuma ekranları',
  ogeEtiketi: 'Bölüm',
  adres: 'data/egzersiz-ayarlari/okuma.json',
  surum: 1,
  aciklama: 'Okuma ekranlarının ayarları (S36f): kademeli hız artışı, okumada göz molası önerisi, çalışma molası önerisi ve (S37a) Kaybolan Satırlar. Sınıfa göre varsayılan ve en yüksek hız, izinli okuma modları ve kademeli hızın açılabilmesi data/sinif-bantlari.json’da (okuma bölümü). Kodda kalan kurallar: hız 30-500 kelime/dk, anlama %70’in altındaysa hız artmaz, mola yalnız önerilir. Dosya yoksa ya da hatalıysa kod içindeki varsayılanlar kullanılır (js/engine/okuma-ayarlari.js).',
  egzersizler: Object.freeze({
    'kademeli-hiz': {
      etiket: 'Kademeli hız artışı',
      basamakAdlari: [],
      genel: [
        sayi('adimKelime', 'Artış aralığı', 20, 100, 'Okurken bu kadar kelimede bir hız bir kademe artar. Yalnız öğrenci açarsa ve tempolu modlarda; kayıtlı hız değişmez.', { birim: 'kelime', adim: 10 }),
        { ad: 'oran', etiket: 'Artış oranı', tur: 'sayi', en: 0.01, enCok: 0.08, adim: 0.01, aciklama: 'Her kademede hızın artma oranı (0,04 = %4). “Yavaşlat” aynı oranda düşürür.' },
        { ad: 'tavanOran', etiket: 'Tavan', tur: 'sayi', en: 1.05, enCok: 1.5, adim: 0.05, aciklama: 'Bir turda hız en çok başlangıç hızının bu katına çıkar (1,25 = %25 fazlası); sınıfın en yüksek hızını da aşmaz.' },
      ],
      alanlar: [],
      genelKontrol: (a) => ({ uyarilar: a.oran >= 0.06 ? ['artış oranı yüksek; hızlanma anlamayı zorlayabilir. %4 ve altı önerilir.'] : [] }),
      varsayilan: { adimKelime: 40, oran: 0.04, tavanOran: 1.25, basamaklar: [] },
    },
    'okuma-molasi': {
      etiket: 'Okumada göz molası',
      basamakAdlari: [],
      genel: [
        sayi('esikDk', 'Öneri eşiği', 10, 30, 'Bu kadar dakika okuyunca okuma durur ve kısa bir göz molası önerilir; öğrenci “Okumaya devam et” diyebilir. Kapatılamaz (öğrenci okuma ayarlarından ya da Ayarlar’dan kapatabilir).', { birim: 'dk' }),
        sayi('molaSn', 'Uzağa bakma', 10, 60, 'Önerilen molanın süresi (“… saniye mola ver”). 20-20-20 önerisinde yaklaşık 20 saniyedir.', { birim: 'sn' }),
        sayi('sifirlamaDk', 'Sıfırlama arası', 5, 30, 'Okumaya bu kadar dakika ara verilirse biriken okuma süresi sıfırlanır.', { birim: 'dk' }),
      ],
      alanlar: [],
      genelKontrol: (a) => ({ uyarilar: a.molaSn < 20 ? ['uzağa bakma 20 saniyeden kısa; 20-20-20 önerisi yaklaşık 20 saniyedir.'] : [] }),
      varsayilan: { esikDk: 20, molaSn: 20, sifirlamaDk: 10, basamaklar: [] },
    },
    'calisma-molasi': {
      etiket: 'Çalışma molası önerisi',
      basamakAdlari: [],
      genel: [
        sayi('esikDk', 'Öneri eşiği', 8, 20, 'Egzersizlerde kısa aralarla bu kadar dakika aralıksız çalışılınca sonuç ekranında mola önerilir; zorlanmaz.', { birim: 'dk' }),
        sayi('molaSn', 'Mola süresi', 30, 180, 'Mola ekranındaki geri sayım (“… mola ver”).', { birim: 'sn', adim: 10 }),
        sayi('sifirlamaDk', 'Sıfırlama arası', 5, 30, 'İki tur arasında bu kadar dakika ara verilirse aralıksız çalışma süresi sıfırlanır.', { birim: 'dk' }),
      ],
      alanlar: [],
      varsayilan: { esikDk: 12, molaSn: 60, sifirlamaDk: 10, basamaklar: [] },
    },
    // S37a: Kaybolan Satırlar (Oku ve Anla modu). Ölçüm eşikleri kodda (modes/kaybolan.js): anlama ≥%80 hızlanır, %70-79 aynı, <%70 bir basamak yavaş
    'kaybolan-satirlar': {
      etiket: 'Kaybolan Satırlar',
      basamakAdlari: [],
      genel: [
        { ad: 'artisOrani', etiket: 'Hızlanma', tur: 'sayi', en: 0.01, enCok: 0.1, adim: 0.01, aciklama: 'Anlama %80 ve üstündeyse sıradaki metin bu oranda hızlı olur (0,05 = %5). Anlama %70’in altındayken hız hiç artmaz (kural).' },
        { ad: 'basamakOrani', etiket: 'Yavaşlama basamağı', tur: 'sayi', en: 0.05, enCok: 0.25, adim: 0.01, aciklama: 'Anlama %70’in altındaysa sıradaki metin, öğrenci “Biraz yavaşlat”a basarsa o an hız bir basamak düşer (0,10 = hız ÷ 1,1, yaklaşık %9 yavaş). Hızlanma bundan büyük olamaz.' },
        { ad: 'gorunum', etiket: 'Varsayılan görünüm', tur: 'secim', secenekler: Object.freeze([Object.freeze({ deger: 'solan', etiket: 'Solan' }), Object.freeze({ deger: 'silinen', etiket: 'Silinen' }), Object.freeze({ deger: 'boyanan', etiket: 'Boyanan' })]), aciklama: 'Ortaokulda ilk seçili görünüm; öğrenci değiştirebilir. Sınıf bandında bu görünüm kapalıysa o sınıfta bandın ilk görünümü seçili gelir. 2-4. sınıfta her zaman Boyanan (yazı kaybolmaz).' },
        sayi('solmaMs', 'Solma süresi', 200, 1500, 'Solan görünümde okunan kelimenin kaybolma süresi. Hareketi azalt açıkken solma olmaz; okunan satır bütün olarak gizlenir.', { birim: 'ms', adim: 50 }),
      ],
      alanlar: [],
      // S37b: anlama %70’in altına düştükten sonra tek bir iyi okuma hızı o düşük okumadan öncekinin üstüne çıkaramaz (değişmez ilke; kaydedilmez)
      genelKontrol: (a) => ({
        hatalar: a.artisOrani > a.basamakOrani
          ? [`hızlanma (%${Math.round(a.artisOrani * 100)}) yavaşlama basamağından (%${Math.round(a.basamakOrani * 100)}) büyük olamaz; yoksa anlama %70’in altına düştükten sonra tek bir iyi okuma hızı o okumadan öncekinin üstüne çıkarır.`]
          : [],
        uyarilar: [
          ...(a.artisOrani > 0.05 ? ['hızlanma %5’ten yüksek; hızlanma anlamayı zorlayabilir.'] : []),
          ...(a.gorunum === 'silinen' ? ['varsayılan görünüm Silinen; ilk kez okuyan için Solan daha rahattır (2-4. sınıfta yine Boyanan).'] : []),
        ],
      }),
      varsayilan: { artisOrani: 0.05, basamakOrani: 0.1, gorunum: 'solan', solmaMs: 600, basamaklar: [] },
    },
  }),
});

/** Uygulamada: bütün bölümlerin ayarı (bir kez okunur) → Promise<{ 'kademeli-hiz', 'okuma-molasi', 'calisma-molasi', 'kaybolan-satirlar' (S37a) }> */
export const okumaAyarlari = () => ayarlariYukle(OKUMA_AYARLARI);
/** Tek bölümün ayarı (bağımsız kopya) */
export const okumaAyari = (bolum) => oyunAyariYukle(OKUMA_AYARLARI, bolum);

// ---------- Sınıf bantlarının okuma bölümü (data/sinif-bantlari.json siniflar.<s>.okuma; okuyan siniflar.js okumaDuzelt) ----------
/** Mod adlarının ekrandaki adları (js/engine/modes/<ad>.js etiket ile aynı; tests.html denetler) */
export const OKUMA_MODU_ETIKETLERI = Object.freeze({
  rehber: 'Rehberli işaretçi', 'kelime-grubu': 'Kelime grubu', serbest: 'Serbest okuma', rsvp: 'Tek nokta (RSVP denemesi)', kaybolan: 'Kaybolan Satırlar',
});
/** S34 kuralı (değişmez ilke): bu sınıflarda yalnız bu modlar. S37a: + kaybolan (ilkokulda yalnız Boyanan görünüm; yazı kaybolmaz) */
export const SINIRLI_MODLAR = Object.freeze({ 2: Object.freeze(['rehber', 'serbest', 'kaybolan']), 3: Object.freeze(['rehber', 'serbest', 'kaybolan']) });
// “a, b ve c” biçiminde liste metni
const listeMetni = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ve ${l.at(-1)}` : l.join(''));
/** Kurs ölçümleri ve anlama dersi bu modları kullanır; bantta yoksa kurs dersi yine bunlarla açılır */
const KURS_MODLARI = Object.freeze(['rehber', 'serbest']);

export const OKUMA_BANT_ALANLARI = Object.freeze({
  varsayilanWpm: sayi('varsayilanWpm', 'Varsayılan hız', OKUMA_HIZ_SINIRI.en, OKUMA_HIZ_SINIRI.enCok, 'Öğrencinin kayıtlı okuma hızı yoksa başlangıç hızı.', { birim: 'kelime/dk', adim: 5 }),
  ustWpm: sayi('ustWpm', 'En yüksek hız', OKUMA_HIZ_SINIRI.en, OKUMA_HIZ_SINIRI.enCok, 'Okuma ekranlarında hız sürgüsünün ve kademeli artışın en yüksek değeri; varsayılan hızdan küçük olamaz. Yazılmazsa 500. Akıllı Kurs hedefinin üst sınırıyla (course-rules.json) aynı olması önerilir.', { birim: 'kelime/dk', adim: 5 }),
  modlar: { ad: 'modlar', etiket: 'İzinli okuma modları', tur: 'liste', secenekler: Object.freeze(OKUMA_MODLARI.map((m) => Object.freeze({ deger: m, etiket: OKUMA_MODU_ETIKETLERI[m] }))), enAz: 1, enCokOge: OKUMA_MODLARI.length, aciklama: 'Hızlı Oku ve Oku ve Anla’da sunulan modlar (Oku ve Anla’da RSVP hiç yoktur; Kaybolan Satırlar yalnız Oku ve Anla’dadır; Akıllı Kurs da bu listeye uyar). Yazılmazsa hepsi. 2-3. sınıfta yalnız rehber, serbest ve Kaybolan Satırlar.' },
  // S37b: Kaybolan Satırlar’ın bu sınıfta sunulan görünümleri (yalnız Oku ve Anla); ilkokulda yalnız Boyanan (değişmez ilke)
  kaybolanGorunumler: { ad: 'kaybolanGorunumler', etiket: 'Kaybolan Satırlar görünümleri', tur: 'liste', secenekler: Object.freeze(KAYBOLAN_GORUNUMLERI.map((g) => Object.freeze({ deger: g, etiket: { solan: 'Solan', silinen: 'Silinen', boyanan: 'Boyanan' }[g] }))), enAz: 1, enCokOge: KAYBOLAN_GORUNUMLERI.length, aciklama: 'Öğrencinin seçebileceği görünümler (sıra önemli değil; okuma ayarındaki varsayılan görünüm listede yoksa ilk görünüm seçili gelir). Yazılmazsa ortaokulda üçü, 2-4. sınıfta yalnız Boyanan. 2-4. sınıfta Solan ve Silinen açılamaz (yazı kaybolmaz).' },
  kademeli: { ad: 'kademeli', etiket: 'Kademeli hız', tur: 'secim', secenekler: Object.freeze([Object.freeze({ deger: true, etiket: 'Öğrenci açabilir' }), Object.freeze({ deger: false, etiket: 'Kapalı (satır gizlenir)' })]), aciklama: 'Kademeli hız artışı bu sınıfta açılabilir mi. Açılabilse de anlama %70’in altındaysa çalışmaz.' },
});
const BANT_ALAN_ADLARI = Object.keys(OKUMA_BANT_ALANLARI);
const nesneMi = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Sınıf bantlarındaki okuma bölümlerini denetler (siniflar.js’in sessizce attığı alanlar burada hata olur).
 * kursUstHizi?(sinif) → Akıllı Kurs hız hedefinin üst sınırı (panel course-rules.json’dan verir); farklıysa uyarı.
 * S37b: kaybolanVarsayilan → okuma.json’daki varsayılan görünüm (verilirse, bantta kapalıysa uyarı).
 * Döner: { hatalar: [{ alan, mesaj }], uyarilar: [{ alan, mesaj }] }
 */
export function okumaBantlariDenetle(veri, { kursUstHizi, kaybolanVarsayilan } = {}) {
  const hatalar = [];
  const uyarilar = [];
  if (!nesneMi(veri?.siniflar)) return { hatalar, uyarilar }; // dosya biçimi egzersiz bantlarıyla birlikte denetlenir
  for (const s of SINIFLAR) {
    const o = veri.siniflar[String(s)]?.okuma;
    const yol = `siniflar.${s}.okuma`;
    const on = `${s}. sınıf okuma bandı: `;
    if (o === undefined) { uyarilar.push({ alan: yol, mesaj: `${on}yok; varsayılan hız 150, bütün modlar, kademeli hız açılabilir.` }); continue; }
    if (!nesneMi(o)) { hatalar.push({ alan: yol, mesaj: `${on}nesne olmalı.` }); continue; }
    for (const k of Object.keys(o)) if (!BANT_ALAN_ADLARI.includes(k)) hatalar.push({ alan: `${yol}.${k}`, mesaj: `${on}“${k}” okuma bandı alanı değil (yazım yanlışı olabilir).` });
    let gecerli = true;
    for (const [k, a] of Object.entries(OKUMA_BANT_ALANLARI)) {
      if (o[k] === undefined) continue;
      const h = degerHatasi(a, o[k]);
      if (h) { hatalar.push({ alan: `${yol}.${k}`, mesaj: `${on}${a.etiket}: ${h}.` }); gecerli = false; }
    }
    if (!gecerli) continue;
    const ust = o.ustWpm ?? OKUMA_HIZ_SINIRI.enCok;
    if (o.ustWpm !== undefined && o.varsayilanWpm !== undefined && o.ustWpm < o.varsayilanWpm) hatalar.push({ alan: `${yol}.ustWpm`, mesaj: `${on}en yüksek hız (${o.ustWpm}) varsayılan hızdan (${o.varsayilanWpm}) küçük olamaz.` });
    const modlar = o.modlar ?? OKUMA_MODLARI;
    const sinirli = SINIRLI_MODLAR[s];
    if (sinirli && modlar.some((m) => !sinirli.includes(m))) hatalar.push({ alan: `${yol}.modlar`, mesaj: `${on}${s}. sınıfta yalnız ${listeMetni(sinirli.map((m) => OKUMA_MODU_ETIKETLERI[m]))} sunulur (S34 kuralı).` });
    const eksik = KURS_MODLARI.filter((m) => !modlar.includes(m));
    if (eksik.length) uyarilar.push({ alan: `${yol}.modlar`, mesaj: `${on}${eksik.map((m) => OKUMA_MODU_ETIKETLERI[m]).join(' ve ')} yok; Akıllı Kurs anlama ve ölçüm derslerinde bu modu yine kullanır.` });
    // S37b: Kaybolan Satırlar görünümleri
    const gl = o.kaybolanGorunumler;
    if (Array.isArray(gl)) {
      const izinli = KAYBOLAN_KADEME_GORUNUMLERI[kademe(s)] ?? KAYBOLAN_KADEME_GORUNUMLERI.ortaokul;
      const gEtiket = (g) => OKUMA_BANT_ALANLARI.kaybolanGorunumler.secenekler.find((x) => x.deger === g)?.etiket ?? g;
      const yasak = gl.filter((g) => !izinli.includes(g));
      if (yasak.length) hatalar.push({ alan: `${yol}.kaybolanGorunumler`, mesaj: `${on}${s}. sınıfta ${yasak.map(gEtiket).join(' ve ')} görünümü açılamaz; ilkokulda yazı kaybolmaz, yalnız Boyanan.` });
      if (!modlar.includes('kaybolan')) uyarilar.push({ alan: `${yol}.kaybolanGorunumler`, mesaj: `${on}Kaybolan Satırlar bu sınıfın modlarında yok; görünüm listesi kullanılmaz.` });
      else if (!yasak.length && typeof kaybolanVarsayilan === 'string' && !gl.includes(kaybolanVarsayilan) && kademe(s) !== 'ilkokul') {
        uyarilar.push({ alan: `${yol}.kaybolanGorunumler`, mesaj: `${on}okuma ayarındaki varsayılan görünüm (${gEtiket(kaybolanVarsayilan)}) bu sınıfta kapalı; ilk seçili görünüm ${gEtiket(gl[0])} olur.` });
      }
    }
    const kurs = kursUstHizi?.(s);
    if (Number.isFinite(kurs) && kurs !== ust) uyarilar.push({ alan: `${yol}.ustWpm`, mesaj: `${on}en yüksek hız ${ust}, Akıllı Kurs hız hedefinin üst sınırı ${kurs}; ikisinin aynı olması önerilir.` });
  }
  return { hatalar, uyarilar };
}
