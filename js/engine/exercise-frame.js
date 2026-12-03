// Egzersiz çerçevesi (S56: sonuçta ödül sırası celebrate.js odulGoster: seviye ve rozet kartları iki görünümde (profesyonelde sade), rekor ve hedef çocukta kart, profesyonelde rekor konfetisi; ilk kartın sesi burada; S55d-e: başlık ikonu önce katalogdaki kartın ikonu (tek kaynak), yoksa tanim.ikon, yoksa modülün ikonu; S55d-d: degerlendir dönüşünde isteğe bağlı kayitsiz (metin): o tur kaydedilmez, XP ve rekor yok, sonuçta bu metin yazar (ör. bulmacanın çoğu ipucuyla dolduysa); S55a: tanımda isteğe bağlı sureGizli (süre sayacı gösterilmez; süre yalnız kayıtta; Kelime Avı); S54: tam ekran düğmesi js/core/tam-ekran.js ile; uygulama zaten tam ekrandaysa düğme basılı görünür ve tam ekrandan çıkarır; S53: hazırlık ekranında “Ne yapacaksın?” kutusundan ayrı, varsayılan kapalı “Ne işe yarar?” kutusu; metin katalog.js amacMetni(egzersiz, sınıf), kartta yoksa kutu çizilmez; S52: çocuk görünümünde Fener açıklama ekranında başlangıç ya da mola, sonuçta başarı ya da “henüz”, mola ekranında mola ifadesi söyler (js/core/fener-ipucu.js; dosya yoksa söz eklenmez; duyurular değişmez); S41-d5: bütün egzersizlerde yönerge (ilkokulda kısa yönerge ve görsel örnek de) “Nasıl oynanır?” / “Ne yapacaksın?” açılır kutusunda, varsayılan kapalı; tanım yonergeAcik (bool | () → bool) verirse açık gelir; alıştırma düğmesi dışarıda kalır; S41-d4: hazirlik isterse { ana, yan } döner: geniş ekranda iki sütun, yan sütun (seçim kartı, hata, Başla) yapışkan; S39b: tanımda isteğe bağlı puanBicimle(n) → metin (ondalıklı puan, ör. 2,3 simge/sn) ve sonrakiHedef(puan) → metin|null (rekor satırındaki bir sonraki hedef; null: cümle yazılmaz); yoksa davranış aynı; S37a: degerlendir dönüşünde isteğe bağlı tekrarEtiketi, sonuçtaki “Tekrar dene” düğmesinin adı; S36f-d: süre notu seçili seviyeye göre (tanim.sureNotuYaz; sınıf bandının deneme sayısı da görünür); S35b: “Eski seviyeni dene”: kurs başındaki seviyede tek turluk, kaydedilmeyen deneme ve kısa karşılaştırma; S34-son: kayıtta rekor kademesi, ortaokulda da alıştırma turu (kademe bandı), ilkokulda ilk girişte alıştırma öne çıkar, ctx.alistirma.sureSn; S34e: sınıf bandı (enCok, başlangıç, basamak ayarları), ilkokulda kısa yönerge + görsel örnek + kaydedilmeyen alıştırma turu; S29: sonuç sesi kutlama türüne göre: rozet, seviye, rekor, hedef ya da bitti; S28: çocuk görünümünde sonuçta Fener ve kutlama ekranı; S20: sonuçta XP, yeni rozet ve “bugünlük yeter”; D06: kayitYok egzersiz seviye de yazmaz; S19: kurs dersi bandı, ctx.kurs, ekstra.kurs, “Sonraki derse geç”): açıklama → geri sayım → çalışma → sonuç yaşam döngüsü; başlık ikonu, duraklat/çık, tam ekran, seviye (S09: otomatik seviye), hazırlık ayarları, metrics kaydı, mola önerisi (S10: Ayarlar'dan kapatılabilir; mola egzersizi sayacı sıfırlar; S36f: eşik, mola ve sıfırlama süresi data/egzersiz-ayarlari/okuma.json’dan, gelene kadar kod içi varsayılan)
import { odakTuzagi, odakla, duyur, molaRehberiAcikMi } from '../core/a11y.js';
import { kayitEkle, sonSeviye, sonSeviyeKaydet, modulKayitlari, kayitlariGetir, rekorAlani, ILKOKUL_ETIKETI } from '../core/metrics.js';
import { el, spriteIkon } from '../core/ui.js';
import { sesCal } from '../core/sound.js';
import { sureBicimle, sureMetni, dakikaMetni, yuzdeBicimle, sinirla, sayi, tarihMetni } from '../core/utils.js';
import { kutla, kutlamaSec, odulKartlari, odulGoster } from './celebrate.js';
import { cocukGorunumuMu } from '../core/hesap.js';
import { fenerCiz, fenerBalonu } from './fener.js';
import { fenerIfadesi } from '../core/fener-ipucu.js';
import { dinle, OLAYLAR, etkinProfil } from '../core/store.js';
import { bantlariYukle, egzersizBandi, seviyeleriUyarla, ilkokulMu } from '../core/siniflar.js';
import { kazanimAl, bugunlukMesaji } from './motivasyon.js';
import { amacMetni, egzersizBilgisi } from '../modules/katalog.js';
import { tamEkranDugmesiBagla, tamEkranOgesi, tamEkranKapat } from '../core/tam-ekran.js';

const UYGULAMA_ADI = 'Odak Akademi';
const VARSAYILAN_SEVIYELER = Object.freeze([{ ad: 'Kolay' }, { ad: 'Orta' }, { ad: 'Zor' }]);
const ILERLEME_ESIGI = 80;                // % isabet: bir üst seviye önerilir (otomatik seviyede: yükselir)
const GERILEME_ESIGI = 50;                // S09: otomatik seviyede bu isabetin altında bir alt seviyeye iner
let molaSuresiSn = 60;
let molaSifirlamaMs = 10 * 60 * 1000; // bu kadar ara verildiyse aralıksız süre sıfırlanır
let uzakBakmaSn = 20; // mola ekranındaki uzağa bakma önerisi (okuma göz molasıyla aynı süre)
// Başlık ikonu (S55d-e): katalogdaki kartın ikonu, yoksa tanim.ikon, yoksa modülün ana sayfadaki ikonu (index.html sprite'ı)
const MODUL_IKON = Object.freeze({
  kurs: 'harita', oku: 'kitap', goz: 'goz', dikkat: 'hedef', hafiza: 'ampul', testler: 'test', kutuphane: 'kitaplar', rehber: 'pusula',
});

let molaEsigiSn = 12 * 60; // aralıksız bu kadar çalışınca mola önerilir
let molaEsigiElle = false; // geliştirici eşiği değiştirdiyse ayar dosyası ezmez
// S36f: çalışma molası ayarı sonradan yüklenir (bu dosya açılış zincirinde; okuma-ayarlari.js değil). Mola yalnız önerilir
import('./okuma-ayarlari.js').then((m) => m.okumaAyarlari()).then((ayar) => {
  const a = ayar['calisma-molasi'];
  if (!molaEsigiElle) molaEsigiSn = a.esikDk * 60;
  molaSuresiSn = a.molaSn;
  molaSifirlamaMs = a.sifirlamaDk * 60 * 1000;
  uzakBakmaSn = ayar['okuma-molasi'].molaSn;
}).catch((h) => console.warn('[egzersiz] Mola ayarı okunamadı; varsayılanlar kullanılıyor.', h));
const molaSuresiYazisi = () => (molaSuresiSn % 60 === 0 ? `${molaSuresiSn / 60} dakika` : `${molaSuresiSn} saniye`);
let molasizSn = 0;
let sonBitis = 0;
let cssSozu = null;
let acik = null; // aynı anda tek egzersiz açık olur
// Aralıksız çalışma süresi öğrenciye aittir: profil değişince sıfırlanır
dinle(OLAYLAR.PROFIL_DEGISTI, () => { molasizSn = 0; sonBitis = 0; });

/** Mola önerisi eşiğini değiştirir (deneme için). Güncel eşiği döndürür. */
export function molaEsiginiAyarla(sn) {
  const s = sayi(sn);
  if (s !== undefined && s >= 0) { molaEsigiSn = s; molaEsigiElle = true; }
  return molaEsigiSn;
}

/**
 * Hazırlık ekranı için seçenek grubu (radyo listesi; stil: exercise.css .okuma-ayar__*).
 * secenekler: [{ deger, etiket, aciklama? }] → <fieldset>; seçim değişince degisince(deger)
 */
export function hazirlikSecimi({ ad, baslik, secenekler, secili, degisince }) {
  return el('fieldset', {}, el('legend', { metin: baslik }),
    el('div', { sinif: 'okuma-ayar__liste' }, secenekler.map((s) => el('label', { sinif: 'okuma-ayar__secenek' },
      el('input', { type: 'radio', name: ad, value: String(s.deger), checked: s.deger === secili, onchange: () => degisince?.(s.deger) }),
      el('span', {}, el('strong', { metin: s.etiket }), s.aciklama && ` (${s.aciklama})`)))));
}

/**
 * S34e: Açıklama ekranındaki görsel örnek için liste (tanim.ornek bunu döndürür; çerçeve “Örnek” başlıklı kutuya koyar).
 * ogeler: [{ cizim: Node (ekran okuyucuya gizli), metin: kendi başına anlaşılır kısa yazı }]
 */
export function ornekListesi(ogeler) {
  return el('ul', { sinif: 'egz-ornek__liste' }, ogeler.map((o) => el('li', { sinif: 'egz-ornek__oge' },
    el('span', { sinif: 'egz-ornek__cizim', 'aria-hidden': 'true' }, o.cizim), el('span', { metin: o.metin }))));
}

/** Açık egzersizi kaydetmeden kapatır (sayfa değişince yönlendirici çağırır). */
export function egzersiziKapat() { acik?.kapat({ bildir: false }); }
export function egzersizAcikMi() { return !!acik; }

// ---------- Küçük yardımcılar ----------
// Çizgi ikonu: sprite'taki semboller görünsün diye çizgi ayarları dış svg'ye verilir (içerideki semboller miras alır)
function cizgiIkon(ad, kalinlik = '2.5') {
  const ikon = spriteIkon(ad);
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': kalinlik,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) ikon.setAttribute(k, v);
  return ikon;
}

// Üst çubuk düğmesi: sprite ikonu (duraklat | devam | tam-ekran | kapat) + dar ekranda gizlenen yazı
function ustDugme(metin, ikonAd, fn) {
  return el('button', { type: 'button', sinif: 'btn btn--hayalet egz__ust-dugme', onclick: fn },
    cizgiIkon(ikonAd), el('span', { sinif: 'egz__etiket', metin }));
}

// Duraklatılabilir zamanlayıcı: duraklayınca kalan süreler saklanır, devam edince kaldığı yerden sürer
function zamanlayiciOlustur() {
  const isler = new Set();
  let durdu = false;
  let bitti = false;
  const kur = (is) => { is.basla = performance.now(); is.id = setTimeout(() => calistir(is), is.kalan); };
  function calistir(is) {
    if (is.aralik) { is.kalan = is.aralik; kur(is); } else isler.delete(is);
    is.fn();
  }
  function ekle(fn, ms, aralik) {
    if (bitti) return () => {};
    const is = { fn, kalan: Math.max(0, ms), aralik };
    isler.add(is);
    if (!durdu) kur(is);
    return () => { clearTimeout(is.id); isler.delete(is); };
  }
  return {
    sonra: (fn, ms) => ekle(fn, ms, 0),
    her: (fn, ms) => ekle(fn, ms, Math.max(16, ms)),
    durdur() {
      if (durdu) return;
      durdu = true;
      const t = performance.now();
      isler.forEach((is) => { clearTimeout(is.id); is.kalan = Math.max(0, is.kalan - (t - is.basla)); });
    },
    surdur() { if (!durdu || bitti) return; durdu = false; isler.forEach(kur); },
    temizle() { bitti = true; isler.forEach((is) => clearTimeout(is.id)); isler.clear(); },
  };
}

// Çerçeve stili ilk açılışta bir kez yüklenir (index.html'e dokunmadan)
function cssYukle() {
  cssSozu ??= new Promise((coz) => {
    if (document.querySelector('link[data-egzersiz-css]')) { coz(); return; }
    const link = el('link', { rel: 'stylesheet', href: new URL('../../css/exercise.css', import.meta.url).href, 'data-egzersiz-css': true });
    link.onload = link.onerror = () => coz();
    document.head.append(link);
  });
  return cssSozu;
}

// Egzersize özel stil (tanim.stil) bir kez eklenir
function stilEkle(tanim) {
  if (!tanim.stil || document.querySelector(`style[data-egz-stil="${tanim.egzersiz}"]`)) return;
  document.head.append(el('style', { 'data-egz-stil': tanim.egzersiz }, tanim.stil));
}

function tanimDenetle(t) {
  if (!t || typeof t.baslat !== 'function') throw new TypeError('Egzersiz tanımında baslat(ctx) fonksiyonu yok.');
  for (const alan of ['modul', 'egzersiz', 'ad']) {
    if (typeof t[alan] !== 'string' || !t[alan]) throw new TypeError(`Egzersiz tanımında "${alan}" eksik.`);
  }
  if (!/^[a-z0-9-]+$/.test(t.egzersiz)) throw new TypeError('"egzersiz" küçük harf, rakam ve tireden oluşmalı.');
  if (!Array.isArray(t.nasil) || t.nasil.length !== 3) console.warn('[egzersiz] "nasil" 3 adım olmalı:', t.egzersiz);
}

// S20: kaydın kazanımı (XP, seviye, yeni rozet) ve günlük süre mesajı; kurs dersinde yalnız uzun çalışma uyarısı
function kazanimBolumu(k, kurs) {
  if (!k) return null;
  const mesaj = bugunlukMesaji(k.bugun, { kurs: !!kurs });
  return el('div', { sinif: 'egz-kazanim' },
    el('p', { sinif: 'egz-kazanim__xp' },
      el('span', { sinif: 'rozet rozet--birincil', metin: `+${k.xp} XP` }),
      el('span', { metin: k.seviyeAtladi
        ? `Yeni seviye: ${k.seviye.seviye} (${k.seviye.unvan}).`
        : `Seviye ${k.seviye.seviye}; bir sonrakine ${k.seviye.kalan} XP.` })),
    k.xpSinirDoldu && el('p', { sinif: 'egz-kazanim__not', metin: 'Bugünlük XP sınırına ulaştın; XP yarın yeniden başlar.' }),
    k.yeniRozetler.length > 0 && el('p', {}, el('strong', { metin: k.yeniRozetler.length > 1 ? 'Yeni rozetler: ' : 'Yeni rozet: ' }),
      k.yeniRozetler.map((r) => r.ad).join(', '), '. İlerleme sayfasında görebilirsin.'),
    mesaj && el('div', { sinif: `bildirim bildirim--${mesaj.tur}` }, el('p', {}, el('strong', { metin: `${mesaj.baslik}. ` }), mesaj.metin)));
}

// S28: çocuk görünümünde sonuç ekranındaki Fener ifadesi (yalnız görsel; metinler ve duyurular aynı)
function sonucIfadesi(tanim, deg, yeniRekor, kazanim) {
  if (tanim.molaMi) return 'mola';
  if (yeniRekor || deg.ilerle || kazanim?.seviyeAtladi || kazanim?.hedefYeni || kazanim?.yeniRozetler?.length) return 'sevinc';
  if (!tanim.sayacYok && deg.dogru + deg.yanlis === 0) return 'dusunme';
  return 'cesaret';
}
// S52: sonuç ifadesine göre Fener’in sözü: sevinç → basari; yanıt yok → henuz; isabet eşiğin altındaysa henuz, değilse basari
function sonucSozDurumu(tanim, deg, ifade) {
  if (ifade === 'sevinc') return 'basari';
  if (ifade === 'dusunme') return 'henuz';
  return !tanim.sayacYok && deg.isabet < ILERLEME_ESIGI ? 'henuz' : 'basari';
}
// Fener ve çevresinde açılıp yavaşça ışıldayan küçük yıldızlar; S55e-d: iyi sonuçta (sevinç) Fener’in ışığı 4 tur döner (yalnız CSS, cocuk.css; ekran okuyucuya gizli; hareketi azaltta yıldız çizilmez, Fener durur)
function sonucSahnesi(ifade) {
  const yildizli = ifade === 'sevinc' || ifade === 'cesaret';
  return el('div', { sinif: 'egz-sonuc__fener', 'aria-hidden': 'true' },
    fenerCiz(ifade),
    yildizli && Array.from({ length: 6 }, (_, i) => el('span', { sinif: `egz-sonuc__yildiz egz-sonuc__yildiz--${i + 1}` })));
}

function geriBildirim({ dogru, yanlis, isabet, ilerle }, enUst) {
  if (dogru + yanlis === 0) return 'Bu turda hiç yanıt olmadı. Hazır olduğunda yeniden dene.';
  if (ilerle) {
    return enUst
      ? 'İsabetin çok iyi. En üst seviyedesin; şimdiki hedefin kendi rekorunu geçmek.'
      : 'İsabetin çok iyi. Hazır hissediyorsan bir üst seviyeyi dene.';
  }
  return `İsabetin henüz %${ILERLEME_ESIGI}’in altında. Acele etmeden doğru hedeflere odaklan; hız arkasından gelir.`;
}

// S35b: “Eski seviyeni dene” için kurs verisi yalnız gerekince yüklenir (kurs dosyaları açılış zincirinde değil)
async function kursVerisiYukle() {
  try { return await import('../modules/kurs/kurs-veri.js'); } catch (h) { console.warn('[egzersiz] kurs verisi okunamadı:', h); return null; }
}

/**
 * S35b: Kurs başındaki seviye: kursun bu egzersizdeki ilk kaydının (yoksa kurs öncesi son kaydın) seviyesi; aynı rekor kademesinde.
 * Döner: { seviye, kayit, alan, karsilastir(deger) → değişim | null } | null (kurs yok, kayıt yok ya da seviye bantta yok)
 */
function eskiSeviyeBul(kv, egzersiz, kademeAdi, enCok) {
  try {
    const plan = kv?.kursVerisi();
    const kayit = plan ? kv.kursBasiKaydi(plan, egzersiz, kayitlariGetir(), kademeAdi) : null;
    const s = sayi(kayit?.zorluk);
    const alan = kayit && rekorAlani(kayit);
    if (!kayit || !alan || s === undefined || s < 1 || s > enCok) return null;
    return { seviye: s, kayit, alan, karsilastir: (deger) => kv.karneDegisimi(alan, kayit[alan], deger) };
  } catch (h) {
    console.warn('[egzersiz] eski seviye bulunamadı:', h);
    return null;
  }
}

// S09: otomatik seviyeli egzersizde sonuç mesajı (seviye adı: bir sonraki turun seviyesi)
function seviyeMesaji({ dogru, yanlis }, yeni, eski, enUst, ad) {
  if (dogru + yanlis === 0) return 'Bu turda hiç yanıt olmadı. Hazır olduğunda yeniden dene.';
  if (yeni > eski) return `Çok iyi gidiyorsun. Bir sonraki tur ${ad} seviyede.`;
  if (yeni < eski) return `Bir sonraki tur ${ad} seviyede; önce rahatça doğru görmeye odaklan. Hazır olunca seviye yine yükselir.`;
  return enUst
    ? 'En üst seviyedesin; şimdiki hedefin kendi rekorunu geçmek.'
    : 'Bu seviyede biraz daha çalış; sonuçların iyileşince seviye kendiliğinden yükselir.';
}

/**
 * Egzersizi tam ekran katmanda açar.
 * tanim: { modul, egzersiz, ad, nasil:[3 adım], baslat(ctx), sureSn?, seviyeler?, kisaAciklama?, etiketler?,
 *          puanEtiketi?, puanAciklama?, alanEtiketi?, stil?, degerlendir?(ham) → { puan?, satirlar?, mesaj?, ek? (Node), wpm?, anlamaYuzde?, eoh?, tekrarEtiketi? (S37a), ... },
 *          hazirlik?({seviye}) → açıklama ekranına eklenecek ayar düğümü, hazirlikDenetle?() → hata metni | {mesaj, odak},
 *          sayacYok? (doğru/yanlış/isabet gösterilmez; satırlar yalnızca degerlendir'den), kayitYok? (sonuç kaydedilmez), kayitYokMetni?,
 *          ikon? (başlıktaki sprite ikonu; yoksa modülün ikonu),
 *          otomatikSeviye? (S09: isabet ≥%80 → bir üst, <%50 → bir alt seviye; degerlendir'in sonrakiSeviye'si bunu ezer),
 *          molaMi? (S10: mola egzersizi; bitince aralıksız çalışma sayacı sıfırlanır, mola önerisi çıkmaz),
 *          ornek?({ seviye, bant }) → Node (S34e: kısa yönergeli açıklamada görsel örnek; ornekListesi ile),
 *          sureNotuYaz?({ seviye, bant }) → metin (S36f-d: süre notu seçili seviyeye göre; bant.sureNotu önce gelir, sonra bu, sonra sureNotu),
 *          puanBicimle?(n) → metin (S39b: sonuçtaki puan yazısı; yoksa String), sonrakiHedef?(puan) → metin | null (S39b: rekor satırındaki hedef; yoksa puan + 1),
 *          sureGizli? (S55a: süresiz egzersizde geçen süre gösterilmez; sayacYok ile birlikte üst gösterge hiç çıkmaz, süre yine kayda yazılır) }
 * S34e sınıf bandı (siniflar.js egzersizBandi; etkin profilin sınıfı): seviyeler banda göre uyarlanır (enCok’ta kesilir), kaydı yoksa
 * baslangic basamağı; bant.yonerge varsa açıklamada kisaAciklama + nasil yerine kısa yönerge ve örnek; bant.alistirma varsa
 * “Önce alıştırma yap” (1. seviye + alistirma.ayar, ctx.alistirma { deneme?, sureSn? }, süreli egzersizde süre alistirma.sureSn; kaydedilmez, seviye değişmez).
 * S34-son: kademe bandı (ortaokulda yalnız alıştırma) da gelir; kısa yönergeli bantta egzersizin hiç kaydı yoksa alıştırma birincil düğmedir.
 * İlkokulda kaydın ekstrasına kademe: 'ilkokul' yazılır (rekor kademe içinde; degerlendir ham.ekstra.kademe'yi görür).
 * ctx.bant: bant ya da null; hazirlik({ seviye, kurs, bant }).
 * S35b “Eski seviyeni dene”: kurs dersi dışında, seviyeli ve kaydedilen egzersizde, kurs başındaki seviye şimdiki seviyeden düşükse açıklamada düğme;
 * tek tur o seviyede çalışır; kaydedilmez (rekor, XP, otomatik seviye ve seçili seviye değişmez); sonuçta kurs başındaki kayıtla kısa karşılaştırma.
 * Rekor alanını metrics.js seçer: eoh > puan > dogru.
 * secenekler: { zorluk?, kapaninca?({ turBitti, devam }), kurs? }  → Döner: { kapat() }
 * S19 kurs: { gun, sira, toplam, baslik, yonerge, ayar, sonDers } → açıklamada bant, hazirlik({ seviye, kurs }), ctx.kurs,
 * kayıtta ekstra.kurs { gun, sira }; sonuçta “Sonraki derse geç” (kapaninca({ turBitti: true, devam: true }))
 */
export async function egzersizAc(tanim, { zorluk, kapaninca, kurs } = {}) {
  tanimDenetle(tanim);
  acik?.kapat({ bildir: false });
  // bantlar açılışta yüklenmiş olur; yüklenemezse egzersiz kendi ayarlarıyla açılır. S35b: kurs verisi yalnız eski seviye denemesi olabilecek egzersizde
  const eskiDenenebilir = !kurs && !tanim.kayitYok && (tanim.seviyeler?.length ?? VARSAYILAN_SEVIYELER.length) > 1;
  const [, , kursVeri] = await Promise.all([cssYukle(), bantlariYukle(), eskiDenenebilir ? kursVerisiYukle() : null]);
  stilEkle(tanim);

  const profilSinif = etkinProfil()?.sinif;
  const bant = egzersizBandi(tanim.egzersiz, profilSinif); // S34e (S34-son: kademe bandıyla birleşmiş)
  const kademeEki = ilkokulMu(profilSinif) ? { kademe: ILKOKUL_ETIKETI } : {}; // S34-son: rekor kademesi
  const seviyeler = seviyeleriUyarla(tanim.seviyeler?.length ? tanim.seviyeler : VARSAYILAN_SEVIYELER, bant);
  const kisaYonerge = !!bant?.yonerge?.length;
  const alistirmaAyari = bant?.alistirma ?? null;
  // S35b: kurs başındaki seviye (aynı kademe; ilkokul kaydı ortaokulda kullanılmaz)
  const eskiSeviye = eskiDenenebilir && seviyeler.length > 1
    ? eskiSeviyeBul(kursVeri, tanim.egzersiz, ilkokulMu(profilSinif) ? ILKOKUL_ETIKETI : 'ortaokul', seviyeler.length) : null;
  const etiket = { dogru: 'Doğru', yanlis: 'Yanlış', ...tanim.etiketler };
  const puanEtiketi = tanim.puanEtiketi ?? 'Puan';
  // S39b: puan yazısı ve bir sonraki hedef egzersize göre (ör. Say Bakalım’da 2,3 simge/sn); yoksa eski davranış
  const puanMetni = (n) => { try { return tanim.puanBicimle?.(n) ?? String(n); } catch { return String(n); } };
  const hedefCumlesi = (n) => {
    let h = n + 1;
    if (tanim.sonrakiHedef) { try { h = tanim.sonrakiHedef(n); } catch { h = null; } }
    return h == null ? '' : ` Bir sonraki hedef: ${typeof h === 'number' ? puanMetni(h) : h}.`;
  };
  // S19: pekiştirme dersinde zorluk bir alt seviyeden başlar (kayıtlı seviye seçimi değişmez)
  const zorlukFarki = sayi(kurs?.ayar?.zorlukFarki) ?? 0;
  let seviye = sinirla(Math.round(sayi(zorluk) ?? (sonSeviye(tanim.egzersiz) ?? bant?.baslangic ?? 1) + zorlukFarki), 1, seviyeler.length);
  let turBitti = false; // S19: en az bir tur sonuç ekranına ulaştı mı (kurs dersi tamam sayılır)
  let durum = '';          // aciklama | gerisayim | calisma | sonuc | mola
  let duraklatildi = false;
  let zaman = null;        // tur başına zamanlayıcı
  let temizlikler = [];
  let sayac = { dogru: 0, yanlis: 0 };
  let ekstra = {};
  let alistirmaTuru = false;   // S34e: bu tur alıştırma mı (kaydedilmez)
  let eskiTuru = false;        // S35b: bu tur eski seviye denemesi mi (kaydedilmez)
  let turSureSn = tanim.sureSn; // S34e: alıştırmada alistirma.sureSn
  const saat = { birikmis: 0, son: null };
  let fenerGiris = null; // S52: açıklama ekranındaki söz (egzersiz açıkken bir kez seçilir)

  // ---------- İskelet ----------
  const duraklatDugme = ustDugme('Duraklat', 'duraklat', () => (duraklatildi ? devamEt() : duraklat()));
  const tamEkranDugme = ustDugme('Tam ekran', 'tam-ekran', null); // S54: tıklama tamEkranDugmesiBagla’da
  const cikDugme = ustDugme('Çık', 'kapat', cikIstegi);

  const sureDeger = el('span');
  const sureEl = el('span', { sinif: 'egz__sure', role: 'timer', 'aria-live': 'off', hidden: !!tanim.sureGizli && !tanim.sureSn }, // S55a
    el('span', { sinif: 'ekran-okuyucu', metin: tanim.sureSn ? 'Kalan süre: ' : 'Geçen süre: ' }), sureDeger);
  const puanEl = el('span', { sinif: 'egz__puan', hidden: !!tanim.sayacYok });
  const dolgu = el('span', { sinif: 'ilerleme__dolgu' });
  const alistirmaEl = el('span', { sinif: 'rozet rozet--gunes egz__alistirma', metin: 'Alıştırma turu · kaydedilmez', hidden: true });
  const gosterge = el('div', { sinif: 'egz__gosterge', hidden: true }, alistirmaEl, sureEl,
    el('div', { sinif: 'ilerleme ilerleme--ince', 'aria-hidden': 'true', hidden: !tanim.sureSn }, dolgu), puanEl);

  const govde = el('div', { sinif: 'egz__govde' });
  const panelDevam = el('button', { type: 'button', sinif: 'btn btn--birincil btn--blok', metin: 'Devam et', onclick: () => devamEt() });
  const panelCik = el('button', { type: 'button', sinif: 'btn btn--ikincil btn--blok', metin: 'Çık', onclick: () => kapat() });
  // Hazırlık ayarı olan egzersizde (ör. okuma modu seçimi) tur bırakılıp açıklama ekranına dönülebilir
  const panelAyar = tanim.hazirlik && el('button', { type: 'button', sinif: 'btn btn--hayalet btn--blok', metin: 'Ayarları değiştir', onclick: () => aciklamaGoster() });
  const panel = el('div', { sinif: 'egz-panel', hidden: true },
    el('div', { sinif: 'egz-panel__ic', role: 'group', 'aria-labelledby': 'egz-panel-baslik' },
      el('h3', { id: 'egz-panel-baslik', metin: 'Duraklatıldı' }),
      el('p', { metin: 'Süre durdu. Çıkarsan bu tur kaydedilmez.' }),
      panelDevam, panelAyar, panelCik));

  const kok = el('div', { sinif: 'egz', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'egz-baslik', 'data-modul': tanim.modul },
    el('header', { sinif: 'egz__ust' },
      el('span', { sinif: 'egz__ikon', 'aria-hidden': 'true' }, cizgiIkon(egzersizBilgisi(tanim.egzersiz)?.ikon ?? tanim.ikon ?? MODUL_IKON[tanim.modul] ?? 'hedef', '2')),
      el('h2', { id: 'egz-baslik', sinif: 'egz__baslik', metin: tanim.ad }),
      el('div', { sinif: 'egz__eylemler' }, duraklatDugme, tamEkranDugme, cikDugme)),
    gosterge,
    el('div', { sinif: 'egz__icerik' }, govde, panel));

  // Sayfanın geri kalanı erişilemez olur (canlı duyuru alanları hariç)
  const kardesler = [...document.body.children]
    .filter((o) => !o.inert && !o.matches('script, [aria-live], [role="status"], [role="alert"]'));
  document.body.append(kok);
  kardesler.forEach((o) => { o.inert = true; });
  document.documentElement.classList.add('egz-acik');
  const tuzakKaldir = odakTuzagi(kok, { esc: escBasildi });
  const gorunurluk = () => { if (document.hidden) duraklat(); };
  const tamEkranBagiKaldir = tamEkranDugmesiBagla(tamEkranDugme, { oge: kok }); // S54
  document.addEventListener('visibilitychange', gorunurluk);
  document.title = `${tanim.ad} | ${UYGULAMA_ADI}`;

  const denetim = { kapat };
  acik = denetim;
  aciklamaGoster();
  return denetim;

  // ---------- Durum ve saat ----------
  function durumAyarla(yeni) {
    durum = yeni;
    kok.dataset.durum = yeni;
    const tur = yeni === 'gerisayim' || yeni === 'calisma';
    duraklatDugme.hidden = !tur;
    gosterge.hidden = yeni !== 'calisma' || (sureEl.hidden && puanEl.hidden && alistirmaEl.hidden); // S55a: gösterecek bir şey yoksa çubuk da yok
    if (!tur) { duraklatildi = false; panel.hidden = true; govde.inert = false; duraklatDugmesiniGuncelle(); }
  }

  function ekranGoster(dugum, odak) {
    govde.replaceChildren(dugum);
    govde.scrollTop = 0;
    if (odak) odakla(odak);
  }

  function turuTemizle() {
    zaman?.temizle();
    zaman = null;
    const liste = temizlikler;
    temizlikler = [];
    liste.forEach((fn) => { try { fn(); } catch (h) { console.error('[egzersiz] temizlik hatası:', h); } });
  }

  function saatBaslat() { if (saat.son == null) saat.son = performance.now(); }
  function saatDurdur() { if (saat.son != null) { saat.birikmis += performance.now() - saat.son; saat.son = null; } }
  function gecenMs() { return saat.birikmis + (saat.son != null ? performance.now() - saat.son : 0); }

  function gostergeGuncelle() {
    const gecen = gecenMs() / 1000;
    if (turSureSn) {
      sureDeger.textContent = sureBicimle(Math.ceil(Math.max(0, turSureSn - gecen)));
      dolgu.style.setProperty('--deger', `${Math.min(100, (gecen / turSureSn) * 100)}%`);
    } else {
      sureDeger.textContent = sureBicimle(gecen);
    }
    puanEl.textContent = `${etiket.dogru}: ${sayac.dogru}`;
  }

  // ---------- 1) Açıklama: nasıl oynanır + seviye ----------
  function aciklamaGoster() {
    turuTemizle();
    durumAyarla('aciklama');
    const baslik = el('h3', { metin: kisaYonerge ? 'Ne yapacaksın?' : 'Nasıl oynanır?' });
    let hazirlikDugumu = null;
    let hazirlikYan = null; // S41-d4: { ana, yan } dönerse yan sütun
    try {
      const h = tanim.hazirlik?.({ seviye, kurs: kurs ? { ...kurs } : null, bant }) ?? null;
      if (h instanceof Node || h == null) hazirlikDugumu = h;
      else { hazirlikDugumu = h.ana instanceof Node ? h.ana : null; hazirlikYan = h.yan instanceof Node ? h.yan : null; }
    } catch (h) { console.error('[egzersiz] hazırlık hatası:', h); }
    // S41-d5: yönerge her egzersizde katlanır, varsayılan kapalı (kullanıcı kararı: merak eden açar; ilkokulda da). Tanım açık isterse hazırlıktan sonra sorulur
    let yonergeAcik = false;
    try { yonergeAcik = !!(typeof tanim.yonergeAcik === 'function' ? tanim.yonergeAcik() : tanim.yonergeAcik); } catch { yonergeAcik = false; }
    // S34e: kısa yönergede görsel örnek (egzersiz verirse)
    let ornek = null;
    if (kisaYonerge) {
      try { ornek = tanim.ornek?.({ seviye: { ...seviyeler[seviye - 1] }, bant }) ?? null; } catch (h) { console.error('[egzersiz] örnek hatası:', h); }
    }
    const hataEl = el('p', { sinif: 'egz-aciklama__hata', role: 'alert', hidden: true });
    // S36f-d: süre notu seçili seviyeye göre (ör. sınıf bandı bu basamakta deneme sayısını değiştirir); seviye değişince yenilenir
    const sureNotuMetni = (sv) => {
      if (tanim.sureSn) return `Süre: ${sureMetni(tanim.sureSn)}. İstediğin an duraklatabilirsin.`;
      if (bant?.sureNotu) return bant.sureNotu;
      try { const m = tanim.sureNotuYaz?.({ seviye: { ...seviyeler[sv - 1] }, bant }); if (m) return m; } catch (h) { console.error('[egzersiz] süre notu hatası:', h); }
      return tanim.sureNotu ?? 'Süre sınırı yok. İstediğin an duraklatabilirsin.';
    };
    const sureNotuEl = el('p', { sinif: 'egz-aciklama__not', metin: sureNotuMetni(seviye) });
    // S34-son: kısa yönergeli (ilkokul) egzersizin hiç kaydı yoksa alıştırma öne çıkar; asıl tur yine bir dokunuşla başlar
    const ilkGiris = kisaYonerge && !!alistirmaAyari && !modulKayitlari(tanim.modul, { egzersiz: tanim.egzersiz }).length;
    // S59-d3 (kullanıcı kararı): alıştırma düğmesi Başla’dan küçük, ikincil; Başla her zaman ana düğme. İlk girişte alıştırma yine önerilir (yazıyla).
    const alistirmaDugme = alistirmaAyari && el('button', { type: 'button',
      sinif: 'btn btn--ikincil btn--kucuk egz-aciklama__alistirma', onclick: () => basla(true) },
    ilkGiris ? 'İlk kez mi? Önce alıştırma yap' : 'Önce alıştırma yap', el('small', { metin: ' · kaydedilmez' }));
    // S35b: eski seviyeni dene (yalnız kurs başındaki seviye şimdikinden düşükse)
    const eskiAd = eskiSeviye && seviyeler[eskiSeviye.seviye - 1]?.ad;
    const eskiKutu = eskiSeviye && eskiSeviye.seviye < seviye && el('div', { sinif: 'egz-eski-seviye', role: 'group', 'aria-labelledby': 'egz-eski-baslik' },
      el('p', { id: 'egz-eski-baslik', sinif: 'egz-eski-seviye__baslik', metin: 'Eski seviyeni dene' }),
      el('p', { metin: `Kursun başında bu çalışmayı ${eskiAd} seviyede yapıyordun. O seviyeyi bir tur dene, farkı gör. Bu tur kaydedilmez; rekorun ve seviyen değişmez.` }),
      el('button', { type: 'button', sinif: 'btn btn--ikincil btn--blok', onclick: () => basla('eski') }, `Eski seviyeni dene (${eskiAd})`));
    const kursBandi = kurs && el('div', { sinif: 'egz-kurs-bandi', role: 'note' },
      el('strong', { metin: `Kurs · Gün ${kurs.gun} · Ders ${kurs.sira}/${kurs.toplam}${kurs.baslik ? ` · ${kurs.baslik}` : ''}` }),
      kurs.yonerge && el('p', { metin: kurs.yonerge }));
    const adimlar = el('ol', { sinif: 'egz-adimlar' }, (kisaYonerge ? bant.yonerge : tanim.nasil ?? []).map((a) => el('li', { metin: a })));
    // el() çocukları yalnız bir kat düzleştirir: yönerge parçaları listeye açılarak eklenir
    const ornekKutu = ornek instanceof Node && el('figure', { sinif: 'egz-ornek' }, el('figcaption', { metin: 'Örnek' }), ornek);
    const adimVar = (kisaYonerge ? bant.yonerge : tanim.nasil ?? []).length > 0;
    // Adım da örnek de yoksa (ör. yönergesiz mola egzersizi) yalnız başlık durur
    const yonerge = adimVar || ornekKutu
      ? [el('details', { sinif: 'egz-yonerge', open: yonergeAcik }, el('summary', {}, baslik), adimVar && adimlar, ornekKutu)]
      : [baslik];
    // S53: “Ne işe yarar?”: egzersizin amacı (katalogdaki tek kaynak, kademeye göre); yönergeden ayrı, varsayılan kapalı
    const amac = amacMetni(tanim.egzersiz, profilSinif);
    const amacKutu = amac && el('details', { sinif: 'egz-yonerge egz-amac' },
      el('summary', {}, el('h3', { metin: 'Ne işe yarar?' })),
      el('p', { sinif: 'egz-amac__metin', metin: amac }));
    // S52: çocuk görünümünde Fener kısa bir söz söyler (mola egzersizinde mola sözü)
    if (cocukGorunumuMu()) fenerGiris ??= fenerIfadesi(tanim.molaMi ? 'mola' : 'baslangic');
    const fenerSozu = cocukGorunumuMu() && fenerGiris
      && fenerBalonu({ ifade: tanim.molaMi ? 'mola' : 'cesaret', mesaj: fenerGiris, sinif: 'fener-balon--egz' });
    const ustBolum = [
      fenerSozu,
      kursBandi,
      !kisaYonerge && tanim.kisaAciklama && el('p', { sinif: 'egz-aciklama__giris', metin: tanim.kisaAciklama }),
      ...yonerge,
      amacKutu,
      el('fieldset', { sinif: 'grup', hidden: seviyeler.length < 2 },
        el('legend', { metin: 'Seviye' }),
        el('div', { sinif: 'segment' }, seviyeler.map((s, i) => el('label', {},
          el('input', { type: 'radio', name: 'seviye', value: String(i + 1), checked: i + 1 === seviye }),
          el('span', { metin: s.ad }))))),
      hazirlikDugumu,
    ];
    const altBolum = [
      hazirlikYan,
      eskiKutu,
      hataEl,
      sureNotuEl,
      el('button', { type: 'submit', sinif: 'btn btn--birincil btn--buyuk btn--blok', metin: 'Başla' }),
      alistirmaDugme,
    ];
    // S41-d4: yan sütun varsa iki bölüm (dar ekranda alt alta; geniş ekranda yan yana, sağdaki yapışkan)
    const form = hazirlikYan
      ? el('form', { sinif: 'egz-ekran egz-aciklama egz-aciklama--genis' },
        el('div', { sinif: 'egz-aciklama__ana' }, ustBolum),
        el('div', { sinif: 'egz-aciklama__yan' }, altBolum))
      : el('form', { sinif: 'egz-ekran egz-aciklama' }, ustBolum, altBolum);
    form.addEventListener('change', (e) => {
      if (e.target?.name === 'seviye') sureNotuEl.textContent = sureNotuMetni(sinirla(Number(e.target.value) || 1, 1, seviyeler.length));
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      basla(false);
    });
    // S34e: asıl tur ya da alıştırma (S35b: ya da 'eski' seviye denemesi); hepsinde hazırlık denetlenir
    function basla(alistirma) {
      let sorun;
      try { sorun = tanim.hazirlikDenetle?.(); } catch (h) { console.error('[egzersiz] hazırlık denetimi hatası:', h); }
      if (sorun) {
        hataEl.textContent = typeof sorun === 'string' ? sorun : sorun.mesaj;
        hataEl.hidden = false;
        if (sorun.odak) odakla(sorun.odak);
        return;
      }
      hataEl.hidden = true;
      seviye = sinirla(Number(form.elements.seviye?.value) || 1, 1, seviyeler.length);
      turBaslat(alistirma);
    }
    ekranGoster(form, baslik);
  }

  // ---------- 2) Geri sayım ----------
  // tur: false (asıl tur) | true (S34e alıştırma) | 'eski' (S35b eski seviye denemesi)
  function turBaslat(tur = false) {
    turuTemizle();
    zaman = zamanlayiciOlustur();
    eskiTuru = tur === 'eski' && !!eskiSeviye;
    alistirmaTuru = tur === true && !!alistirmaAyari;
    turSureSn = alistirmaTuru && tanim.sureSn ? (alistirmaAyari.sureSn ?? tanim.sureSn) : tanim.sureSn;
    alistirmaEl.hidden = !alistirmaTuru && !eskiTuru;
    alistirmaEl.textContent = eskiTuru ? 'Eski seviye denemesi · kaydedilmez' : 'Alıştırma turu · kaydedilmez';
    if (!alistirmaTuru && !eskiTuru && !tanim.kayitYok && !zorlukFarki) sonSeviyeKaydet(tanim.egzersiz, seviye); // tur yarıda kalsa da seçim hatırlansın (D06: kaydedilmeyen egzersiz depoya yazmaz)
    sayac = { dogru: 0, yanlis: 0 };
    ekstra = {};
    saat.birikmis = 0;
    saat.son = null;
    durumAyarla('gerisayim');
    const halka = el('div', { sinif: 'egz-gerisayim__halka', 'aria-hidden': 'true' });
    const kutu = el('div', { sinif: 'egz-gerisayim', tabindex: '-1' },
      el('p', { sinif: 'egz-gerisayim__etiket', metin: alistirmaTuru ? 'Alıştırma turu. Hazır ol!'
        : eskiTuru ? `Eski seviye denemesi: ${seviyeler[eskiSeviye.seviye - 1].ad}. Hazır ol!`
          : seviyeler.length > 1 ? `${seviyeler[seviye - 1].ad} seviye. Hazır ol!` : 'Hazır ol!' }), halka);
    ekranGoster(kutu, kutu);
    duyur('Üç saniye içinde başlıyor.');
    let kalan = 3;
    const adim = () => {
      if (kalan === 0) { sesCal('basla'); calismaBaslat(); return; }
      halka.replaceChildren(el('span', { sinif: 'egz-gerisayim__sayi', metin: String(kalan) }));
      sesCal('bip');
      kalan -= 1;
      zaman.sonra(adim, 1000);
    };
    adim();
  }

  // ---------- 3) Çalışma: egzersiz kendi alanına çizer ----------
  function calismaBaslat() {
    durumAyarla('calisma');
    const alan = el('div', { sinif: 'egz-alan', tabindex: '0', role: 'application', 'aria-label': tanim.alanEtiketi ?? `${tanim.ad} alanı` });
    ekranGoster(alan, alan);
    saatBaslat();
    const z = zaman;
    const guvenli = (fn) => () => { try { fn(); } catch (h) { console.error('[egzersiz]', h); } };
    const turSeviye = alistirmaTuru ? 1 : eskiTuru ? eskiSeviye.seviye : seviye; // S34e: alıştırma en kolay basamakta; S35b: eski seviye denemesi kurs başındaki seviyede
    const ctx = {
      alan,
      zorluk: turSeviye,
      seviye: { ...seviyeler[turSeviye - 1], ...(alistirmaTuru ? alistirmaAyari.ayar : null) },
      ekstra,
      bant, // S34e: sınıf bandı (egzersize özel alanlar) ya da null
      alistirma: alistirmaTuru ? { deneme: alistirmaAyari.deneme, sureSn: alistirmaAyari.sureSn } : undefined,
      kurs: kurs ? { gun: kurs.gun, sira: kurs.sira, ayar: { ...kurs.ayar } } : undefined,
      sonra: (fn, ms) => z.sonra(guvenli(fn), ms),
      her: (fn, ms) => z.her(guvenli(fn), ms),
      aktifMi: () => z === zaman && durum === 'calisma' && !duraklatildi,
      dogru(n = 1, ses = 'dogru') { if (!ctx.aktifMi()) return; sayac.dogru += n; sesCal(ses); gostergeGuncelle(); },
      yanlis(n = 1, ses = 'yanlis') { if (!ctx.aktifMi()) return; sayac.yanlis += n; sesCal(ses); },
      sayac: () => ({ ...sayac }),
      gecenSn: () => gecenMs() / 1000,
      ses: (tur) => sesCal(tur),
      bitir: () => { if (z === zaman) turBitir(); },
      temizlenince: (fn) => { if (typeof fn === 'function') temizlikler.push(fn); },
    };
    if (turSureSn) {
      z.sonra(turBitir, turSureSn * 1000);
      if (turSureSn > 20) z.sonra(() => duyur('Son 10 saniye.'), (turSureSn - 10) * 1000);
    }
    z.her(gostergeGuncelle, 250);
    gostergeGuncelle();
    try {
      tanim.baslat(ctx);
    } catch (h) {
      console.error('[egzersiz] başlatılamadı:', h);
      hataGoster();
    }
  }

  function turBitir() {
    if (durum !== 'calisma') return;
    saatDurdur();
    const ham = { dogru: sayac.dogru, yanlis: sayac.yanlis, sureSn: Math.round(gecenMs() / 1000), zorluk: eskiTuru ? eskiSeviye.seviye : seviye, ekstra: { ...ekstra, ...kademeEki } };
    turuTemizle();
    if (alistirmaTuru) alistirmaSonucu(ham);
    else if (eskiTuru) eskiSeviyeSonucu(ham);
    else sonucGoster(ham);
  }

  // ---------- S34e: alıştırma sonucu (kayıt, rekor, XP ve seviye değişimi yok) ----------
  function alistirmaSonucu(ham) {
    durumAyarla('sonuc');
    alistirmaEl.hidden = true;
    if (!tanim.molaMi) { molasizSn += ham.sureSn; sonBitis = Date.now(); }
    const e = ham.ekstra ?? {};
    const deneme = sayi(e.deneme);
    const dogru = sayi(e.dogru) ?? ham.dogru;
    const ozet = deneme ? `Alıştırmada ${dogru}/${deneme} doğru.`
      : ham.dogru + ham.yanlis ? `Alıştırmada ${etiket.dogru.toLocaleLowerCase('tr-TR')}: ${ham.dogru}, ${etiket.yanlis.toLocaleLowerCase('tr-TR')}: ${ham.yanlis}.`
        : 'Alıştırmada henüz yanıt olmadı.';
    const baslik = el('h3', { id: 'egz-sonuc-baslik', sinif: 'egz-sonuc__baslik', metin: 'Alıştırma bitti' });
    const ekran = el('section', { sinif: 'egz-ekran egz-sonuc', 'aria-labelledby': 'egz-sonuc-baslik' },
      cocukGorunumuMu() && el('div', { sinif: 'egz-sonuc__puan' }, sonucSahnesi('cesaret')),
      baslik,
      el('p', { metin: ozet }),
      el('p', { metin: 'Kuralı anladıysan asıl tura geç. Alıştırma kaydedilmez.' }),
      el('div', { sinif: 'egz-sonuc__eylemler' },
        el('button', { type: 'button', sinif: 'btn btn--birincil', metin: 'Asıl tura başla', onclick: () => turBaslat() }),
        el('button', { type: 'button', sinif: 'btn btn--ikincil', metin: 'Bir alıştırma daha', onclick: () => turBaslat(true) }),
        el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: kurs ? 'Kurs sayfasına dön' : 'Bitir', onclick: () => kapat() })));
    ekranGoster(ekran, baslik);
    sesCal('bitti');
    duyur(`Alıştırma bitti. ${ozet}`);
  }

  // ---------- S35b: eski seviye denemesinin sonucu (kayıt, rekor, XP, seviye değişimi yok; kurs başındaki kayıtla karşılaştırma) ----------
  function eskiSeviyeSonucu(ham) {
    durumAyarla('sonuc');
    alistirmaEl.hidden = true;
    eskiTuru = false;
    if (!tanim.molaMi) { molasizSn += ham.sureSn; sonBitis = Date.now(); }
    const toplam = ham.dogru + ham.yanlis;
    const deg = { dogru: ham.dogru, yanlis: ham.yanlis, isabet: toplam ? Math.round((ham.dogru * 100) / toplam) : 0 };
    try { Object.assign(deg, tanim.degerlendir?.(ham)); } catch (h) { console.error('[egzersiz] değerlendirme hatası:', h); }
    deg.puan ??= deg.dogru;
    const { alan, kayit: ref } = eskiSeviye;
    const simdi = sayi({ eoh: deg.eoh, puan: deg.puan, dogru: deg.dogru }[alan]);
    const d = simdi === undefined ? null : eskiSeviye.karsilastir(simdi);
    const olcu = alan === 'eoh' ? 'Etkin okuma hızı' : alan === 'dogru' ? etiket.dogru : puanEtiketi;
    const ad = seviyeler[ham.zorluk - 1]?.ad ?? '';
    const farkMetni = d ? `${d.fark > 0 ? '+' : d.fark < 0 ? '−' : ''}${puanMetni(Math.abs(d.fark))}` : '';
    let karsiMetni;
    if (!d) karsiMetni = 'Bu turda karşılaştırılacak bir sonuç oluşmadı. Hazır olduğunda kendi seviyende devam edebilirsin.';
    else if (d.yon === 'artti') karsiMetni = `Kurs başında bu seviyede ${puanMetni(d.once)} almıştın; bugün ${puanMetni(d.sonra)} (${farkMetni}). Çalışmanın izi burada!`;
    else if (d.yon === 'benzer') karsiMetni = `Kurs başında bu seviyede ${puanMetni(d.once)} almıştın; bugün ${puanMetni(d.sonra)}. Sonucun kurs başındakine yakın.`;
    else karsiMetni = `Kurs başında bu seviyede ${puanMetni(d.once)} almıştın; bugün ${puanMetni(d.sonra)}. Henüz o sonucun altında; tek tur günden güne değişebilir, bu bir sınav değil.`;
    const satirlar = tanim.sayacYok
      ? (deg.satirlar?.length ? deg.satirlar : [['Süre', sureMetni(ham.sureSn)]])
      : [[etiket.dogru, deg.dogru], [etiket.yanlis, deg.yanlis], ...(deg.satirlar ?? []), ['İsabet', yuzdeBicimle(deg.isabet)], ['Süre', sureMetni(ham.sureSn)]];
    const baslik = el('h3', { id: 'egz-sonuc-baslik', sinif: 'egz-sonuc__baslik', metin: 'Eski seviye denemesi bitti' });
    const ekran = el('section', { sinif: 'egz-ekran egz-sonuc', 'aria-labelledby': 'egz-sonuc-baslik' },
      baslik,
      el('div', { sinif: 'egz-sonuc__puan' },
        cocukGorunumuMu() && sonucSahnesi(d?.yon === 'artti' ? 'sevinc' : 'cesaret'),
        el('strong', { metin: puanMetni(simdi ?? 0) }),
        el('span', { metin: `${olcu}, ${ad} seviye` })),
      el('div', { sinif: 'egz-eski-karsi', 'data-yon': d?.yon ?? '' },
        el('p', { metin: karsiMetni }),
        el('p', { sinif: 'egz-eski-karsi__not', metin: `Karşılaştırılan sonuç: ${tarihMetni(ref.tarih)}, aynı seviye. Bu deneme kaydedilmedi; rekorun ve seviyen değişmedi.` })),
      el('ul', { sinif: 'egz-sonuc__liste' }, satirlar.map(([a, v]) => el('li', {}, el('span', { metin: a }), el('strong', { metin: String(v) })))),
      el('div', { sinif: 'egz-sonuc__eylemler' },
        el('button', { type: 'button', sinif: 'btn btn--birincil', metin: `Kendi seviyende başla (${seviyeler[seviye - 1].ad})`, onclick: () => turBaslat() }),
        el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: 'Bitir', onclick: () => kapat() })));
    ekranGoster(ekran, baslik);
    sesCal('bitti');
    duyur(`Eski seviye denemesi bitti. ${karsiMetni}`);
  }

  // ---------- 4) Sonuç: puan, kişisel rekor, geri bildirim, mola önerisi ----------
  function sonucGoster(ham) {
    durumAyarla('sonuc');
    const toplam = ham.dogru + ham.yanlis;
    const deg = { dogru: ham.dogru, yanlis: ham.yanlis, isabet: toplam ? Math.round((ham.dogru * 100) / toplam) : 0 };
    try { Object.assign(deg, tanim.degerlendir?.(ham)); } catch (h) { console.error('[egzersiz] değerlendirme hatası:', h); }
    deg.puan ??= deg.dogru;
    const turSeviyesi = seviye;
    const enUst = seviye >= seviyeler.length;
    const yeniSeviye = sonrakiSeviyeBul(deg); // S09: undefined = otomatik seviye yok
    deg.ilerle ??= !tanim.sayacYok && deg.dogru + deg.yanlis > 0 && deg.isabet >= ILERLEME_ESIGI;
    deg.mesaj ??= tanim.sayacYok ? ''
      : yeniSeviye !== undefined ? seviyeMesaji(deg, yeniSeviye, turSeviyesi, enUst, seviyeler[yeniSeviye - 1].ad)
        : geriBildirim(deg, enUst);

    // S55d-d: egzersiz bu turu kaydetmemeyi isteyebilir (deg.kayitsiz metni): kayıt, XP, rekor ve seviye önerisi yok
    const kayitsiz = typeof deg.kayitsiz === 'string' && deg.kayitsiz ? deg.kayitsiz : null;
    if (kayitsiz) deg.ilerle = false;
    // Kayıt ve rekor kararı metrics.js'te (aynı egzersiz, aynı seviye; eoh > puan > dogru)
    const { kayit, kaydedildi, hata, rekor } = tanim.kayitYok || kayitsiz ? { kaydedildi: false, hata: kayitsiz ? 'kayitsiz' : 'kayit-yok' } : kayitEkle({
      modul: tanim.modul, egzersiz: tanim.egzersiz, sureSn: ham.sureSn, zorluk: seviye,
      dogru: deg.dogru, yanlis: deg.yanlis, puan: deg.puan, wpm: deg.wpm, anlamaYuzde: deg.anlamaYuzde, eoh: deg.eoh,
      ekstra: { ...ham.ekstra, ...deg.ekstra, isabet: deg.isabet, ...kademeEki, ...(kurs ? { kurs: { gun: kurs.gun, sira: kurs.sira } } : {}) },
    });
    const kazanim = kaydedildi ? kazanimAl(kayit?.id) : null; // S20
    const puan = rekor?.deger ?? sayi(deg.eoh ?? deg.puan) ?? 0;
    const oncekiDeger = rekor?.onceki;
    // Rekor bölümü olan egzersizde (dikkat) rekor kararı degerlendir'den gelir
    const yeniRekor = tanim.rekorBolumuVar ? kaydedildi && !!deg.yeniRekor : !!rekor?.yeni;
    let rekorMetni;
    if (hata === 'kayitsiz') rekorMetni = kayitsiz;
    if (hata === 'kayit-yok') rekorMetni = tanim.kayitYokMetni ?? 'Bu tur kaydedilmez.';
    else if (hata === 'profil') rekorMetni = 'Bir profil açık olmadığı için bu sonuç kaydedilmedi.';
    else if (hata === 'kota') rekorMetni = 'Cihazdaki kayıt alanı dolu olduğu için bu sonuç kaydedilemedi. Ayarlar’dan yedek indirip yer açabilirsin.';
    else if (!kaydedildi) rekorMetni = 'Bu sonuç kaydedilemedi. Sayfayı yenileyip yeniden dene.';
    else if (tanim.rekorBolumuVar) rekorMetni = ''; // karşılaştırma egzersizin sonuç bölümünde
    else if (oncekiDeger === undefined) rekorMetni = 'Bu seviyedeki ilk sonucun kaydedildi. Bundan sonra kendi sonuçlarınla karşılaştıracağız.';
    else if (yeniRekor) rekorMetni = `Önceki en iyi sonucun ${puanMetni(oncekiDeger)} idi.`;
    else if (puan === oncekiDeger) rekorMetni = `Rekoruna ulaştın.${hedefCumlesi(oncekiDeger)}`;
    else rekorMetni = `Bu seviyedeki rekorun ${puanMetni(oncekiDeger)}.${hedefCumlesi(puan)}`;

    // Mola: kısa aralarla art arda yapılan turların toplam süresi. S10: mola egzersizi sayacı sıfırlar; öneri Ayarlar'dan kapatılabilir
    if (tanim.molaMi) molasizSn = 0;
    else {
      if (sonBitis && Date.now() - ham.sureSn * 1000 - sonBitis > molaSifirlamaMs) molasizSn = 0;
      molasizSn += ham.sureSn;
    }
    sonBitis = Date.now();
    const molaKarti = !tanim.molaMi && molaRehberiAcikMi() && molasizSn >= molaEsigiSn && el('div', { sinif: 'bildirim egz-mola-onerisi' },
      el('p', {}, el('strong', { metin: 'Kısa bir mola zamanı. ' }),
        `Bir süredir aralıksız çalışıyorsun (toplam ${dakikaMetni(molasizSn)}). ${molaSuresiYazisi()} ekrandan uzaklaşmak iyi gelir.`),
      el('button', { type: 'button', sinif: 'btn btn--gunes', metin: `${molaSuresiYazisi()} mola ver`, onclick: molaGoster }),
      el('p', { sinif: 'egz-mola-onerisi__not', metin: 'Bu öneriyi Ayarlar’daki “Mola hatırlatıcısı” ile kapatabilirsin.' }));

    // S09: otomatik seviye: bir sonraki tur ve sonraki açılış yeni seviyeyle başlar; öğrenci aynı seviyede kalmayı seçebilir
    let seviyeNotu = null;
    if (yeniSeviye !== undefined) {
      seviye = yeniSeviye;
      if (!tanim.kayitYok && !zorlukFarki) sonSeviyeKaydet(tanim.egzersiz, seviye);
      if (seviye !== turSeviyesi) {
        seviyeNotu = el('p', { sinif: 'egz-sonuc__seviye',
          metin: `Seviye kendiliğinden ayarlandı: ${seviyeler[turSeviyesi - 1].ad} → ${seviyeler[seviye - 1].ad}.` });
      }
    }

    const baslik = el('h3', { id: 'egz-sonuc-baslik', sinif: 'egz-sonuc__baslik', metin: yeniRekor ? 'Yeni kişisel rekor!' : 'Tur bitti' });
    const satirlar = tanim.sayacYok
      ? (deg.satirlar?.length ? deg.satirlar : [['Süre', sureMetni(ham.sureSn)]]) // süre satırını egzersiz verir
      : [[etiket.dogru, deg.dogru], [etiket.yanlis, deg.yanlis], ...(deg.satirlar ?? []),
        ['İsabet', yuzdeBicimle(deg.isabet)], ['Süre', sureMetni(ham.sureSn)]];
    const otomatik = yeniSeviye !== undefined;
    const degisti = otomatik && seviye !== turSeviyesi;
    const oneriVar = !otomatik && deg.ilerle && !enUst;
    const sonraki = !otomatik && !enUst && el('button', { type: 'button', sinif: `btn ${oneriVar ? 'btn--birincil' : 'btn--ikincil'}`,
      metin: 'Sonraki seviye', onclick: () => { seviye += 1; turBaslat(); } });
    const tekrar = el('button', { type: 'button', sinif: `btn ${oneriVar ? 'btn--ikincil' : 'btn--birincil'}`,
      metin: degisti ? `Devam et (${seviyeler[seviye - 1].ad})` : deg.tekrarEtiketi ?? 'Tekrar dene', onclick: () => turBaslat() }); // S37a: degerlendir tekrarEtiketi verebilir (ör. “Sıradaki metni oku”)
    const ayniSeviye = degisti && el('button', { type: 'button', sinif: 'btn btn--ikincil', metin: 'Aynı seviyede tekrar',
      onclick: () => { seviye = turSeviyesi; turBaslat(); } });
    const bitir = el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: kurs ? 'Kurs sayfasına dön' : 'Bitir', onclick: () => kapat() });
    turBitti = true;
    // S19: kurs dersinde ana eylem bir sonraki derse geçmektir
    const kursDevam = kurs && el('button', { type: 'button', sinif: 'btn btn--gunes btn--buyuk', onclick: () => kapat({ devam: true }) },
      kurs.sonDers ? 'Günü tamamla' : 'Sonraki derse geç', spriteIkon('ok-sag', 'ikon'));
    const ayarlar = tanim.hazirlik && el('button', { type: 'button', sinif: 'btn btn--ikincil', metin: 'Ayarları değiştir', onclick: () => aciklamaGoster() });

    const cocuk = cocukGorunumuMu(); // S28
    const fenerIfade = cocuk ? sonucIfadesi(tanim, deg, yeniRekor, kazanim) : null;
    const fenerSoz = cocuk && !tanim.molaMi ? fenerIfadesi(sonucSozDurumu(tanim, deg, fenerIfade)) : null; // S52
    const ekran = el('section', { sinif: 'egz-ekran egz-sonuc', 'aria-labelledby': 'egz-sonuc-baslik' },
      baslik,
      el('div', { sinif: 'egz-sonuc__puan' },
        cocuk && sonucSahnesi(fenerIfade),
        yeniRekor && el('span', { sinif: 'rozet rozet--gunes', metin: 'Kişisel rekor' }),
        el('strong', { metin: puanMetni(puan) }),
        el('span', { metin: seviyeler.length > 1 ? `${puanEtiketi}, ${seviyeler[turSeviyesi - 1].ad} seviye` : puanEtiketi }),
        tanim.puanAciklama && el('small', { metin: tanim.puanAciklama })),
      el('ul', { sinif: 'egz-sonuc__liste' }, satirlar.map(([ad, deger]) => el('li', {}, el('span', { metin: ad }), el('strong', { metin: String(deger) })))),
      rekorMetni && el('p', { sinif: 'egz-sonuc__rekor', metin: rekorMetni }),
      deg.mesaj && el('p', { metin: deg.mesaj }),
      fenerSoz && el('p', { sinif: 'egz-sonuc__fener-soz', metin: fenerSoz }),
      seviyeNotu,
      deg.ek instanceof Node ? deg.ek : null, // S06: egzersize özel sonuç bölümü (ör. katman özeti, gözden geçirme)
      kazanimBolumu(kazanim, kurs),
      molaKarti,
      kursDevam && el('div', { sinif: 'egz-sonuc__eylemler egz-sonuc__kurs' }, kursDevam),
      el('div', { sinif: 'egz-sonuc__eylemler' }, oneriVar ? [sonraki, tekrar] : [tekrar, sonraki], ayniSeviye, ayarlar, bitir));
    ekranGoster(ekran, baslik);
    // S56: ödül sırası (seviye > rozetler; rekor ve hedef çip); ilk kartın sesi burada, sonrakiler kartla. Kart yoksa S29 sesi (rekor > hedef, yoksa bitti)
    const kartlar = odulKartlari({ yeniRekor, kazanim });
    const buyuk = kartlar.some((k) => k.tur === 'seviye' || k.tur === 'rozet');
    sesCal(kartlar[0]?.tur ?? kutlamaSec({ yeniRekor, kazanim })?.tur ?? 'bitti');
    if (cocuk || buyuk) odulGoster(kok, kartlar); // profesyonelde yalnız seviye ve rozet kartları (sade)
    else if (yeniRekor) kutla(kok);
    duyur(`${puanEtiketi}: ${puanMetni(puan)}. ${rekorMetni}`);
  }

  // S09: bir sonraki turun seviyesi (otomatik seviye yoksa undefined). Yanıt yoksa seviye değişmez
  function sonrakiSeviyeBul(deg) {
    const istenen = sayi(deg.sonrakiSeviye);
    if (istenen === undefined && !tanim.otomatikSeviye) return undefined;
    if (deg.dogru + deg.yanlis === 0) return seviye;
    const hedef = istenen ?? (deg.isabet >= ILERLEME_ESIGI ? seviye + 1 : deg.isabet < GERILEME_ESIGI ? seviye - 1 : seviye);
    return sinirla(Math.round(hedef), 1, seviyeler.length);
  }

  // ---------- Mola ekranı ----------
  function molaGoster() {
    turuTemizle();
    durumAyarla('mola');
    molasizSn = 0;
    zaman = zamanlayiciOlustur();
    let kalan = molaSuresiSn;
    const baslik = el('h3', { metin: 'Mola' });
    const sure = el('p', { sinif: 'egz-mola__sure', role: 'timer', 'aria-live': 'off', metin: sureBicimle(kalan) });
    const bitirDugme = el('button', { type: 'button', sinif: 'btn btn--birincil btn--buyuk btn--blok', metin: 'Molayı bitir', onclick: () => aciklamaGoster() });
    const molaSozu = cocukGorunumuMu() && fenerIfadesi('mola'); // S52
    ekranGoster(el('section', { sinif: 'egz-ekran egz-mola' }, baslik,
      molaSozu && fenerBalonu({ ifade: 'mola', mesaj: molaSozu, sinif: 'fener-balon--egz' }),
      el('p', { metin: `${molaSuresiYazisi()} ekrandan uzaklaş:` }),
      el('ul', { sinif: 'egz-mola__liste' },
        el('li', { metin: `Yaklaşık ${uzakBakmaSn} saniye pencereden ya da odanın en uzak köşesine bak${uzakBakmaSn === 20 ? ' (20-20-20)' : ''}.` }),
        el('li', { metin: 'Ayağa kalk, omuzlarını birkaç kez geriye çevir.' }),
        el('li', { metin: 'Bir bardak su iç.' })),
      sure, bitirDugme), baslik);
    zaman.her(() => {
      kalan -= 1;
      sure.textContent = sureBicimle(Math.max(0, kalan));
      if (kalan > 0) return;
      zaman.temizle();
      sesCal('bitti');
      bitirDugme.textContent = 'Devam et';
      duyur('Mola bitti. Hazır olduğunda devam edebilirsin.');
    }, 1000);
  }

  function hataGoster() {
    turuTemizle();
    durumAyarla('sonuc');
    const baslik = el('h3', { metin: 'Egzersiz açılamadı' });
    ekranGoster(el('section', { sinif: 'egz-ekran' }, baslik,
      el('p', { metin: 'Bir sorun oldu. Çıkıp sayfayı yeniledikten sonra yeniden dene.' }),
      el('button', { type: 'button', sinif: 'btn btn--birincil', metin: 'Çık', onclick: () => kapat() })), baslik);
  }

  // ---------- Duraklat / devam / çık ----------
  function duraklat(odak = 'devam') {
    if (!['gerisayim', 'calisma'].includes(durum) || duraklatildi || !zaman) return;
    duraklatildi = true;
    zaman.durdur();
    saatDurdur();
    govde.inert = true;
    panel.hidden = false;
    duraklatDugmesiniGuncelle();
    duyur('Duraklatıldı. Süre durdu.');
    (odak === 'cik' ? panelCik : panelDevam).focus();
  }

  function devamEt() {
    if (!duraklatildi) return;
    duraklatildi = false;
    panel.hidden = true;
    govde.inert = false;
    if (durum === 'calisma') saatBaslat();
    zaman?.surdur();
    duraklatDugmesiniGuncelle();
    odakla(govde.firstElementChild);
  }

  function duraklatDugmesiniGuncelle() {
    duraklatDugme.querySelector('.egz__etiket').textContent = duraklatildi ? 'Devam et' : 'Duraklat';
    duraklatDugme.querySelector('use')?.setAttribute('href', duraklatildi ? '#devam' : '#duraklat');
  }

  // Tur sürerken "Çık" önce duraklatır ve onay ister; diğer ekranlarda hemen kapatır
  function cikIstegi() {
    if (durum === 'gerisayim' || durum === 'calisma') {
      if (duraklatildi) panelCik.focus();
      else duraklat('cik');
    } else kapat();
  }

  function escBasildi() {
    if (duraklatildi) devamEt();
    else if (durum === 'gerisayim' || durum === 'calisma') duraklat();
    else kapat();
  }

  // ---------- Kapat ----------
  function kapat({ bildir = true, devam = false } = {}) {
    if (acik !== denetim) return;
    acik = null;
    turuTemizle();
    saatDurdur();
    if (tamEkranOgesi() === kok) tamEkranKapat(); // S54: yalnız egzersiz katmanı tam ekrandaysa; sayfa tam ekranı sürer
    document.removeEventListener('visibilitychange', gorunurluk);
    tamEkranBagiKaldir();
    kok.remove();
    kardesler.forEach((o) => { o.inert = false; });
    document.documentElement.classList.remove('egz-acik');
    tuzakKaldir();
    if (bildir) kapaninca?.({ turBitti, devam });
  }
}
