// Bugünün Görevi kartı (S58: kursta “atlandı” durumu yok, S58 öncesi atlanan ders sırada gösterilir; S37b: ikinci okuma hazırsa Kaybolan Satırlar; bağlantı ?mod=kaybolan ile modu seçili açar; S35c, ana sayfa; S20’nin “Bugün” kartı buna katıldı): günlük hedef çubuğu ve “bugünlük yeter”, XP seviyesi ve seri, veli haftalık hedefi; kurs sürüyorsa bugünkü dersler (sırada/tamam/atlandı), yoksa gün içinde değişmeyen öneri listesi (gorev-veri.js; depo gorev:<profilId>), bekleyen tekrar kartları, kurs karnesi bağlantısı; çocukta ifadeli Fener (mesajsız; ana sayfa balonuyla çakışmaz). S35c-d: kompakt düzen (tek satır başlık ve hedef, ince satırlar), Fener 60 px; S35c-d2: tek sütun, hedef listenin üstünde, seviye ve bağlantılar kurs düğmesinin sağında; S50b: seviye rozetinde numara yerine seviye ikonu (halka yine ilerlemeyi gösterir), seviye bilgisi yeni API’yle (XP + aktif gün); S57: katlanır özet: hedef çubuğunun altında tek “Sıradaki” düğmesi (öneride ilk tamamlanmamış adım, kursta sıradaki ders → kurs sayfası), liste ve not “Tüm adımlar” bölümünde (yerli details, açık/kapalı gorevAcik:<profilId>), başlığın altında seri ve son 7 günün çalışma süresi (ana sayfanın kısa özet kutuları kalktı)
import { el, spriteIkon } from '../../core/ui.js';
import { oku, yaz, sil } from '../../core/storage.js';
import { kayitlariGetir, ozet as kayitOzeti } from '../../core/metrics.js';
import { sayi } from '../../core/utils.js';
import { cocukGorunumuMu } from '../../core/hesap.js';
import { bantlariYukle, okumaBandi, kademe } from '../../core/siniflar.js';
import { fenerCiz } from '../../engine/fener.js';
import { seviyeIkonu } from '../../engine/seviye-ikonlari.js';
import { bugunDurumu, seviyeBilgisi, ilerlemeVerisi, seriDurumu, bugunAnahtari } from '../../engine/motivasyon.js';
import { haftalikDurum } from '../veli/veli-veri.js';
import { egzersizBilgisi, aracBilgisi, modulEgzersizleri } from '../katalog.js';
import {
  GOREV_SURUMU, ALANLAR, DURUM_METNI, VARSAYILAN_WPM, gorevMetinleri, sablon, butceHesapla, tekrarDk, gorevListesiOlustur,
  listeGecerliMi, ogeTamamMi, toplamDk, kaybolanOnerilirMi,
} from './gorev-veri.js';

const ONEK = 'gorev:';
let cizimNo = 0; // üst üste gelen çağrılarda yalnız sonuncusu çizer

// Sonradan yüklenen bilgiler: biri açılamazsa o bölüm atlanır (kart yine çizilir)
const modul = (yukle) => yukle().catch((h) => { console.warn('[gorev]', h); return null; });
const kursModulu = () => modul(() => import('../kurs/kurs-veri.js'));
const srsModulu = () => modul(() => import('../../engine/srs.js'));
const testModulu = () => modul(() => import('../testler/test-veri.js'));
const metinModulu = () => modul(() => import('../../engine/text-bank.js'));
const kaybolanModulu = () => modul(() => import('../../engine/modes/kaybolan.js')); // S37b: öğrencinin kayıtlı hızı

// ---------- Veri toplama ----------
function tekrarBilgisi(srs, pid) {
  try {
    const t = srs?.bugununTekrari({ profilId: pid });
    return t ? { kalan: t.kartlar.length, yapilan: t.yapilan } : null;
  } catch (h) { console.warn('[gorev] tekrar kartları okunamadı:', h); return null; }
}

// Kurs durumu: { plan, tur: 'aktif' | 'donus' | 'bugunTamam', gun } | { plan, tur: null } (kurs yok ya da bitti)
function kursDurumu(kv, profil, bugun) {
  const plan = kv?.kursVerisi(profil.id) ?? null;
  if (!plan || plan.durum?.bitti) return { plan, tur: null };
  if (plan.durum?.yenidenBaslatmaOnerisi || kv.sinifDegisimi?.(plan, profil)) return { plan, tur: 'donus' };
  if (plan.gunler.some((g) => g.tarih === bugun && g.tamamlandi)) return { plan, tur: 'bugunTamam' };
  const gun = plan.gunler[plan.durum.gun - 1] ?? null;
  return gun ? { plan, tur: 'aktif', gun } : { plan, tur: null };
}

// Seviye testindeki gelişim alanı (yalnız ölçülen eksenler, dengeli değilse; test başka kademede yapıldıysa yok sayılır)
function gelisimAlani(tv, profil) {
  try {
    const v = tv?.testVerisi(profil.id);
    const son = v?.final ?? v?.baslangic;
    if (!son?.puanlar || (son.sinif != null && kademe(son.sinif) !== kademe(profil.sinif))) return null;
    const g = tv.guclulukOzeti(son.puanlar);
    return g.gelisim && !g.dengeli ? { eksen: g.gelisim.ad, egzersiz: g.gelisim.egzersiz, etiket: g.gelisim.etiket } : null;
  } catch (h) { console.warn('[gorev] test okunamadı:', h); return null; }
}

// Okuma hızı tahmini: son Oku ve Anla hızı, yoksa sınıf bandının varsayılanı, o da yoksa 150
function wpmTahmini(kayitlar, sinif) {
  for (let i = kayitlar.length - 1; i >= 0; i--) {
    if (kayitlar[i].egzersiz === 'oku-anla' && sayi(kayitlar[i].wpm) > 0) return kayitlar[i].wpm;
  }
  return okumaBandi(sinif)?.varsayilanWpm ?? VARSAYILAN_WPM;
}

// Bugünün öneri listesi: kayıtlıysa o (gün içinde değişmez), değilse kurulur ve kaydedilir
async function oneriListesi(profil, { bugun, kayitlar, durum, tekrarKalan }) {
  const anahtar = ONEK + profil.id;
  const kayitli = oku(anahtar, null);
  if (listeGecerliMi(kayitli, { bugun, sinif: profil.sinif })) return kayitli;
  const [tv, tb, ks] = await Promise.all([testModulu(), metinModulu(), kaybolanModulu(), bantlariYukle()]);
  // S37b: Kaybolan Satırlar ikinci okuma olarak önerilebilir mi (kayıtlı hız, sınıfta açık, son anlama ≥%70)
  let kaybolan = false;
  try { kaybolan = kaybolanOnerilirMi({ hps: ks?.kaybolanDurumu(profil.id)?.hps ?? null, modlar: okumaBandi(profil.sinif)?.modlar ?? null, kayitlar }); } catch (h) { console.warn('[gorev] Kaybolan Satırlar hızı okunamadı:', h); }
  let metinler = [];
  if (tb) {
    try {
      await tb.metinBankasiYukle();
      metinler = tb.tumMetinler(profil.id).filter((m) => m.kaynak === 'banka' && m.sinif === profil.sinif)
        .map((m) => ({ kimlik: m.kimlik, ad: m.ad, kelime: m.kelime, soru: m.sorular.length, okundu: tb.okumaBilgisi(m.kimlik, profil.id)?.son ?? null }));
    } catch (h) { console.warn('[gorev] metinler okunamadı:', h); }
  }
  const { butceDk, istegeBagli } = butceHesapla(durum);
  const ogeler = gorevListesiOlustur({
    sinif: profil.sinif, bugun, kayitlar, butceDk: Math.max(0, butceDk - tekrarDk(tekrarKalan)),
    adaylar: ALANLAR.flatMap((a) => modulEgzersizleri(a, profil.sinif).map((b) => ({ ad: b.ad, modul: b.modul }))),
    gelisim: gelisimAlani(tv, profil), metinler, wpm: wpmTahmini(kayitlar, profil.sinif), tohum: `${profil.id}|${bugun}`, kaybolan,
  });
  const yeni = { surum: GOREV_SURUMU, gun: bugun, sinif: profil.sinif, olusturma: new Date().toISOString(), butceDk, istegeBagli, ogeler };
  yaz(anahtar, yeni); // yazılamazsa liste yine gösterilir; yeniden açılışta aynı girdiyle aynı liste kurulur
  return yeni;
}

// ---------- Çizim parçaları ----------
function maskot(ifade) {
  if (!cocukGorunumuMu()) return el('img', { sinif: 'gorev-karti__maskot', src: 'icons/fener.svg', alt: '', width: '72', height: '72' });
  return el('span', { sinif: 'gorev-karti__maskot gorev-karti__fener', 'aria-hidden': 'true' }, fenerCiz(ifade));
}

// Üst: rozet ve başlık tek satırda (sığmazsa alta kayar); açıklama yalnız gerektiğinde (kursa dönüş, öneri yok, profil yok).
// S57: ilkokul yönergesi (“Birine dokun…”) üstten açılır listenin içine taşındı (özette “Sıradaki” düğmesi kendini anlatır)
// S57-d: başlığın altında seri ve son 7 gün (Fener’in yüksekliği içinde kalır, kartı uzatmaz)
function ustBolum(M, { baslik, alt, ifade, sayilar = null }) {
  return el('div', { sinif: 'gorev-karti__ust' },
    el('div', { sinif: 'gorev-karti__baslik-kap' },
      el('div', { sinif: 'gorev-karti__baslik-satir' },
        el('span', { sinif: 'rozet rozet--gunes', metin: 'Bugünün Görevi' }),
        el('h2', { id: 'gorev-baslik', metin: baslik })),
      sayilar && istatistikBolumu(M, sayilar),
      alt && el('p', { sinif: 'gorev-karti__not', metin: alt })),
    maskot(ifade));
}

// Tek kısa not (“bugünlük yeter” dahil) ve veli haftalık hedefi (S20/S24 “Bugün” kartından taşındı). S57: hedef satırından ayrıldı
function hedefNotu(M, d, h) {
  const not = d.uzun ? M.notUzun : d.hedefTamam ? M.notTamam : d.dk === 0 ? M.notBasla : sablon(M.notKalan, { dk: d.hedefDk - d.dk });
  const hafta = h.hedefDk ? sablon(h.tamam ? M.haftaTamam : M.hafta, { dk: h.dk, hedef: h.hedefDk }) : null;
  return el('p', { sinif: 'gorev-karti__not', 'data-tur': d.uzun ? 'uyari' : null }, not, hafta && ` · ${hafta}`);
}

// Günlük hedef tek satır: etiket, çubuk, dk
function hedefBolumu(d) {
  return el('div', { sinif: 'gorev-karti__hedef' },
    el('div', { sinif: 'gorev-karti__hedef-satir' },
      el('span', { id: 'gorev-hedef-etiket', metin: 'Günlük hedef' }),
      el('div', { sinif: 'ilerleme ilerleme--gunes', role: 'progressbar', 'aria-labelledby': 'gorev-hedef-etiket', 'aria-valuemin': '0', 'aria-valuemax': '100',
        'aria-valuenow': String(d.yuzde), 'aria-valuetext': `${d.hedefDk} dakikalık hedefin ${d.dk} dakikası tamam` },
      el('span', { sinif: 'ilerleme__dolgu', style: `--deger: ${d.yuzde}%` })),
      el('span', { sinif: 'gorev-karti__dk', metin: `${d.dk} / ${d.hedefDk} dk` })));
}

// S57: özetin tek büyük eylemi: “Sıradaki” etiketi, adımın adı ve süresi, ok. Bağlantı tam satırdır (dokunma alanı geniş)
function siradakiDugmesi({ etiket, ad, dk, href, tikla = null }) {
  const sureVar = dk != null && dk > 0;
  return el('a', { sinif: 'gorev-karti__siradaki', href, onclick: tikla },
    el('span', { sinif: 'gorev-karti__siradaki-yazi' },
      el('span', { sinif: 'gorev-karti__siradaki-etiket', metin: etiket }),
      el('span', { sinif: 'gorev-karti__siradaki-ad', metin: ad })),
    sureVar && el('span', { sinif: 'gorev-karti__siradaki-sure', metin: `${dk} dk` }),
    spriteIkon('ok-sag', 'ikon'));
}

// S57: listenin tamamı katlanır bölümde (yerli <details>: klavye ve ekran okuyucu desteği hazır). Açık/kapalı profil başına hatırlanır
const ACIK_ONEK = 'gorevAcik:';
function detayBolumu(profilId, ozet, icerik) {
  const anahtar = ACIK_ONEK + profilId;
  const detay = el('details', { sinif: 'gorev-karti__detay', open: oku(anahtar, false) === true },
    el('summary', { sinif: 'gorev-karti__ozet' }, el('span', { metin: ozet })),
    el('div', { sinif: 'gorev-karti__ana' }, icerik));
  detay.addEventListener('toggle', () => { if (detay.open) yaz(anahtar, true); else sil(anahtar); });
  return detay;
}

// Listenin bir satırı: durum dairesi (numara, ✓, –), ad (bağlantı ya da yazı) ve nedeni, süre; durum ekran okuyucuya yazıyla
function satir(i, { durum, ad, href, neden, dk, tikla }) {
  const isaret = durum === 'tamam' ? '✓' : durum === 'atlandi' ? '–' : String(i + 1);
  const govde = [el('span', { sinif: 'gorev-listesi__ad', metin: ad }), neden && el('span', { sinif: 'gorev-listesi__neden', metin: neden })];
  const sureVar = dk != null && dk > 0;
  return el('li', { 'data-durum': durum },
    el('span', { sinif: 'gorev-listesi__durum', 'aria-hidden': 'true', metin: isaret }),
    href
      ? el('a', { sinif: 'gorev-listesi__metin gorev-listesi__baglanti', href, onclick: tikla ?? null }, govde,
        el('span', { sinif: 'ekran-okuyucu', metin: `${sureVar ? `, yaklaşık ${dk} dakika` : ''}, ${DURUM_METNI[durum]}` }))
      : el('span', { sinif: 'gorev-listesi__metin' }, govde, el('span', { sinif: 'ekran-okuyucu', metin: `, ${DURUM_METNI[durum]}` })),
    sureVar && el('span', { sinif: 'gorev-listesi__sure', 'aria-hidden': href ? 'true' : null, metin: `${dk} dk` }));
}

function tekrarSatiri(M, t, i) {
  if (!t || (!t.kalan && !t.yapilan)) return null;
  const tamam = !t.kalan;
  return satir(i, {
    durum: tamam ? 'tamam' : 'sirada', href: '#/tekrar', dk: tamam ? null : tekrarDk(t.kalan),
    ad: tamam ? sablon(M.tekrarTamam, { n: t.yapilan }) : sablon(M.tekrar, { n: t.kalan }),
    neden: tamam ? null : aracBilgisi('tekrar')?.baslik ?? 'Tekrar Kartları',
  });
}

function nedenMetni(M, oge) {
  const sablonu = M.neden[oge.neden];
  return sablonu ? sablon(sablonu, { alan: oge.gelisimEtiketi ?? '' }) : null;
}

// Öneri öğeleri: tek dokunuşla açılır; okumada metin seçili gelir (text-bank secimAyarla)
function oneriSatirlari(M, liste, tamamMi, tb, ilk = 0) {
  return liste.ogeler.map((o, i) => {
    const bilgi = egzersizBilgisi(o.egzersiz);
    const ad = o.tur === 'okuma' ? `${o.mod === 'kaybolan' ? 'Kaybolan Satırlar' : bilgi?.baslik ?? o.egzersiz}: ${o.metinAd}` : bilgi?.baslik ?? o.egzersiz;
    return satir(ilk + i, {
      durum: tamamMi(o) ? 'tamam' : 'sirada', ad, dk: o.dk, neden: nedenMetni(M, o), href: `#/egzersiz/${o.egzersiz}${o.mod ? `?mod=${encodeURIComponent(o.mod)}` : ''}`,
      tikla: o.tur === 'okuma' && tb ? () => tb.secimAyarla(o.egzersiz, o.metin) : null,
    });
  });
}

// Kurs dersinin adı: tekrar dersi bekleyen kart yoksa yedek egzersizle yapılır (kurs sayfasıyla aynı kural)
function dersAdi(ders, tekrarKalan) {
  if (ders.arac) return (tekrarKalan > 0 ? aracBilgisi(ders.arac)?.baslik : egzersizBilgisi(ders.yedekEgzersiz)?.baslik) ?? ders.arac;
  return egzersizBilgisi(ders.egzersiz)?.baslik ?? ders.egzersiz ?? '';
}
const DERS_DURUMU = Object.freeze({ bekliyor: 'sirada', tamam: 'tamam', atlandi: 'sirada' }); // S58: kursta atlama yok; S58 öncesi atlanan ders de sırada

// S35c-d5: seviye rozeti (çevresindeki halka bir sonraki seviyeye ilerlemeyi gösterir; süs, ekran okuyucuya gizli) + iki satır yazı.
// S50b: rozetin ortasında numara yerine seviyenin ikonu (küçük boyda yıldız halkası çizilmez; Kaptan Yıldızı yazıda); kalan koşul XP’de yoksa aktif gün
function kalanMetni(s) {
  if (s.kaptan) return `${s.kaptan.yildiz} Kaptan Yıldızı`;
  if (s.kalan > 0) return `sonrakine ${s.kalan} XP`;
  return s.kalanGun > 0 ? `sonrakine ${s.kalanGun} aktif gün` : 'sonraki seviye yakın';
}
// S57: seviye yazısı tek satır (dar ekranda kayar). S57-d2: rozet ve yazı tek bağlantı → Seviye ve rozetler sayfası
function seviyeBolumu(s) {
  return el('a', { sinif: 'gorev-karti__seviye', href: '#/ilerleme/seviyeler', 'aria-label': `Seviye ${s.seviye} · ${s.unvan}, ${s.xp} XP (${kalanMetni(s)}). Seviye ve rozetler` },
    el('span', { sinif: 'seviye-rozeti seviye-rozeti--ikon', 'aria-hidden': 'true', style: `--deger: ${Math.max(0, Math.min(100, s.yuzde))}` },
      seviyeIkonu(s.seviye, { denizSira: s.denizSira, deniz: s.deniz, dekoratif: true })),
    el('p', { sinif: 'gorev-karti__seviye-yazi' },
      el('strong', { metin: `Seviye ${s.seviye} · ${s.unvan}` }),
      el('span', { metin: `${s.xp} XP (${kalanMetni(s)})` })));
}

// S57: ana sayfanın kısa özet kutuları kalktı; seri ve son 7 günün çalışma süresi buraya geldi (ikon + değer; yazıyla okunur)
function istatistikBolumu(M, { seriGun, haftaDk }) {
  const oge = (ikon, deger, etiket) => el('li', {},
    spriteIkon(ikon, 'ikon ikon--kucuk'),
    el('strong', { metin: deger }),
    el('span', { metin: etiket }));
  return el('ul', { sinif: 'gorev-karti__istatistik', 'aria-label': 'Kısa özet' },
    oge('alev', sablon(M.seriDeger, { n: seriGun }), M.seriEtiket),
    oge('saat', sablon(M.haftaDeger, { dk: haftaDk }), M.haftaEtiket));
}

// Son satır (S35c-d4: yerler sabit): solda seviye; sağda bağlantılar, “İlerlemem” her zaman en sağda, “Kurs karnen” (kurs varsa) onun solunda. S57: kurs düğmesi “Sıradaki”ye taşındı
function sonSatir(M, { s, plan }) {
  return el('div', { sinif: 'gorev-karti__son' },
    seviyeBolumu(s),
    el('div', { sinif: 'gorev-karti__baglantilar' },
      plan && el('a', { sinif: 'btn btn--kucuk gorev-karti__ikincil', href: '#/ilerleme?bolum=karne' }, spriteIkon('harita', 'ikon ikon--kucuk'), M.karne),
      el('a', { sinif: 'btn btn--kucuk gorev-karti__ikincil', href: '#/ilerleme' }, spriteIkon('grafik', 'ikon ikon--kucuk'), M.ilerleme)));
}

// ---------- Ana çizim ----------
/** Kartı çizer (kap: section#gorev-karti). Profil yoksa kısa bilgi. Async: kurs, tekrar, test ve metin bilgisi sonradan yüklenir */
export async function gorevKartiCiz(kap, profil) {
  if (!kap) return;
  const no = ++cizimNo;
  const M = gorevMetinleri(profil?.sinif);
  if (!profil) {
    kap.removeAttribute('aria-busy');
    kap.replaceChildren(ustBolum(M, { baslik: M.oneriBaslik, alt: M.profilYok, ifade: 'normal' }));
    return;
  }
  const bugun = bugunAnahtari();
  const d = bugunDurumu(profil.id);
  const h = haftalikDurum(profil.id);
  const s = seviyeBilgisi(ilerlemeVerisi(profil.id)); // S50b: yeni API (XP + aktif gün)
  const kayitlar = kayitlariGetir(profil.id);
  const [kv, srs, tb] = await Promise.all([kursModulu(), srsModulu(), metinModulu()]);
  if (no !== cizimNo) return;
  const t = tekrarBilgisi(srs, profil.id);
  const k = kursDurumu(kv, profil, bugun);

  let baslik;
  let alt;
  let satirlar = [];
  let siradaki = null; // S57: özetin tek büyük eylemi (sıradaki adım ya da kurs düğmesi)
  let dokunulabilir = false; // satırlar öneri bağlantısı mı (yalnız kurs yokken ya da bugünkü kurs günü tamamken)
  let toplam = null; // listenin özet yazısı: “İsteğe bağlı · 3 adım · yaklaşık 12 dk · 1 tamam”
  let ozet = M.tumAdimlar;
  let tamamOge = 0;

  if (k.tur === 'aktif') {
    const dersler = k.gun.dersler;
    const tamam = dersler.filter((x) => x.durum === 'tamam').length;
    baslik = sablon(M.kursBaslik, { gun: k.gun.gun, toplam: k.plan.gunler.length });
    satirlar = dersler.map((x, i) => satir(i, { durum: DERS_DURUMU[x.durum] ?? 'sirada', ad: dersAdi(x, t?.kalan ?? 0), dk: x.dk }));
    const bekleyen = dersler.find((x) => x.durum !== 'tamam');
    // Kurs bugün tekrar dersi içeriyorsa ayrı tekrar satırı gösterilmez (aynı iş iki kez görünmesin)
    if (!dersler.some((x) => x.arac === 'tekrar' && x.durum !== 'tamam')) satirlar.push(tekrarSatiri(M, t, satirlar.length));
    // Kurs dersleri tek tek açılmaz: “Sıradaki” kurs sayfasına götürür, sıradaki dersin adını gösterir
    siradaki = bekleyen
      ? siradakiDugmesi({ etiket: M.kursDevam, ad: dersAdi(bekleyen, t?.kalan ?? 0), dk: bekleyen.dk, href: '#/kurs' })
      : siradakiDugmesi({ etiket: M.kursAc, ad: M.kursBitirNot, href: '#/kurs' });
    toplam = sablon(M.toplam, { dk: dersler.reduce((tp, x) => tp + (sayi(x.dk) ?? 0), 0), tamam, n: dersler.length, birim: M.ders });
    ozet = M.tumDersler;
    tamamOge = tamam;
  } else if (k.tur === 'donus') {
    baslik = M.kursDonusBaslik;
    alt = M.kursDonusAlt;
    satirlar = [tekrarSatiri(M, t, 0)];
    siradaki = el('a', { sinif: 'btn btn--gunes', href: '#/kurs' }, M.kursAc, spriteIkon('ok-sag', 'ikon'));
  } else {
    // Kurs yok, bitti ya da bugünkü kurs günü tamam: gün içinde değişmeyen öneri listesi
    const liste = await oneriListesi(profil, { bugun, kayitlar, durum: d, tekrarKalan: t?.kalan ?? 0 });
    if (no !== cizimNo) return;
    const istegeBagli = liste.istegeBagli || d.hedefTamam;
    const okunduZamani = (kimlik) => tb?.okumaBilgisi(kimlik, profil.id)?.son ?? null;
    const tamamMi = (o) => ogeTamamMi(o, { kayitlar, olusturma: liste.olusturma, okunduZamani });
    baslik = k.tur === 'bugunTamam' ? M.kursTamamBaslik : istegeBagli ? M.yeterBaslik : M.oneriBaslik;
    satirlar = [tekrarSatiri(M, t, 0)].filter(Boolean);
    satirlar.push(...oneriSatirlari(M, liste, tamamMi, tb, satirlar.length));
    if (!liste.ogeler.length && !satirlar.length) alt = M.oneriYok;
    tamamOge = liste.ogeler.filter(tamamMi).length;
    dokunulabilir = satirlar.length > 0;
    if (liste.ogeler.length) toplam = `${istegeBagli || k.tur === 'bugunTamam' ? `${M.istege} · ` : ''}${sablon(M.toplam, { dk: toplamDk(liste.ogeler), tamam: tamamOge, n: liste.ogeler.length, birim: M.adim })}`;
    // Sıradaki: bekleyen tekrar kartları önce (listede de ilk satır), sonra ilk tamamlanmamış öneri
    const ilkOneri = liste.ogeler.find((o) => !tamamMi(o));
    if (t?.kalan) {
      siradaki = siradakiDugmesi({ etiket: M.siradaki, ad: sablon(M.tekrar, { n: t.kalan }), dk: tekrarDk(t.kalan), href: '#/tekrar' });
    } else if (ilkOneri) {
      const bilgi = egzersizBilgisi(ilkOneri.egzersiz);
      siradaki = siradakiDugmesi({
        etiket: M.siradaki,
        ad: ilkOneri.tur === 'okuma' ? `${ilkOneri.mod === 'kaybolan' ? 'Kaybolan Satırlar' : bilgi?.baslik ?? ilkOneri.egzersiz}: ${ilkOneri.metinAd}` : bilgi?.baslik ?? ilkOneri.egzersiz,
        dk: ilkOneri.dk,
        href: `#/egzersiz/${ilkOneri.egzersiz}${ilkOneri.mod ? `?mod=${encodeURIComponent(ilkOneri.mod)}` : ''}`,
        tikla: ilkOneri.tur === 'okuma' && tb ? () => tb.secimAyarla(ilkOneri.egzersiz, ilkOneri.metin) : null,
      });
    }
  }

  // Fener’in yüzü (yalnız çocuk görünümü; mesaj yok: ana sayfa balonu konuşur)
  const ifade = d.hedefTamam || k.tur === 'bugunTamam' ? 'sevinc' : tamamOge > 0 || d.dk > 0 ? 'cesaret' : 'normal';
  const liste = satirlar.filter(Boolean);
  // S57: not (hedef, haftalık hedef) özetin içinde; yalnız uyarıda, hedef tamamken ya da sıradaki adım yokken dışarıda görünür
  const not = hedefNotu(M, d, h);
  const notDista = d.uzun || d.hedefTamam || !siradaki;
  kap.removeAttribute('aria-busy');
  // S57: katlanır özet: başlık → hedef → sıradaki adım → “Tüm adımlar” (kapalı; liste, not, yönerge içinde) → seviye ve bağlantılar
  kap.replaceChildren(...[
    ustBolum(M, { baslik, alt, ifade, sayilar: { seriGun: seriDurumu(profil.id).seri, haftaDk: kayitOzeti(profil.id).haftaDk } }),
    hedefBolumu(d),
    notDista && not,
    siradaki,
    liste.length > 0 && detayBolumu(profil.id, toplam ? `${ozet} · ${toplam}` : ozet, [
      !notDista && not,
      dokunulabilir && M.yonerge && el('p', { sinif: 'gorev-karti__yonerge', metin: M.yonerge }),
      el('ol', { sinif: 'gorev-listesi', 'aria-label': 'Bugünün adımları' }, liste),
    ]),
    sonSatir(M, { s, plan: k.plan }),
  ].filter(Boolean)); // replaceChildren false’u yazı olarak ekler; boş parçalar atılır
}
