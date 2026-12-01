// Oku ve Anla (S41-d9: Başla’nın üstünde okuma görünümü özeti ve Ayarlar kısayolu; S41-d7: metin Kütüphane’den gelir (Bugünün Görevi, kurs, “Sıradaki metni oku” da seçimi yazar), ekranda metin listesi yok: solda metin kartı (metnin başı gösterilmez) ve okuma modu, sağda hız ayarları ve Başla; S41-d6: “sorularda metne bak” seçeneği kaldırıldı (sorular sırasında metin hiç görünmez); ayar kutusunda yalnız hız ve gruplama, yazı ve renk Ayarlar’da; S41-d5: sade hazırlık: solda metin listesi, sağda seçili metin kartı (metnin başı gösterilmez: ölçüm koşulu değişmez), okuma modu, Kaybolan Satırlar kutusu, kapalı “Hız, görünüm ve sorular” kutusu ve Başla; S37b: kurs dersinde Kaybolan Satırlar kurs hızıyla ve öğrencinin görünümüyle (hız merdiveni ve hız kaydı değişmez); Bugünün Görevi bağlantısındaki ?mod= seçili gelir; S19: kurs dersinde mod ve hedef hız kurstan gelir; S34a: modlar ve kademeli hız sınıf bandına göre; S34b: soru sayısı metne göre 3-6; S35b: sonuçta soru yolculuğu, zor basamaktaki doğrular kazanım; S37a: Kaybolan Satırlar modu: ilk metinde hız ölçümü, sonra hız merdiveni, 3 soru, sıradaki metin, sonuçta en yüksek anlayarak hız ve grafik): kütüphaneden (ya da kendi sorulu metinlerinden) metin seç, seçilen modla oku, ardından anlama soruları; sonuçta hız, anlama %, EOH, katman yolculuğu ve gözden geçirme
import { el } from '../../core/ui.js';
import { duyur } from '../../core/a11y.js';
import { sayiBicimle, sureMetni, yuzdeBicimle } from '../../core/utils.js';
import { eohHesapla, sonAnlamaYuzde, modulKayitlari, kayitKademesi } from '../../core/metrics.js';
import { etkinProfil } from '../../core/store.js';
import { okumaAyarlariniGetir, okumaAyarlariniKaydet, okumaAyarDenetle, tahminiSureSn, ustWpm, etkinOkumaBandi } from '../../engine/reader-engine.js';
import { modlariYukle, okumaSahnesiKur, modSeciciOlustur, sinifaUygunModlar, kademeliSatiriniGizle } from '../../engine/reader-modes.js';
import { bantlariYukle } from '../../core/siniflar.js';
import { okumaAyarPaneliOlustur, okumaGorunumKisayolu } from '../../engine/reader-panel.js';
import { hazirlikSecimi } from '../../engine/exercise-frame.js';
import { soruOturumuKur, katmanOzetiOlustur, gozdenGecirmeOlustur, zorKatmanKazanimlari, KATMANLAR, ANLAMA_ESIGI } from '../../engine/quiz-engine.js';
import { metinBankasiYukle, okunduIsaretle, tumMetinler, metinleriSuz, okumaBilgisi, secimAyarla, profilSinifi } from '../../engine/text-bank.js';
import { seciliMetinAl, metinSecimHatasi, seciliMetinKarti } from '../../engine/text-picker.js';
import {
  kaybolanTanimi, kaybolanDurumu, kaybolanDurumuKaydet, kaybolanSifirla, gorunumSecenekleri, gorunumSec, GORUNUMLER, KAYBOLAN_ESIKLERI,
  metinOlcusu, harfSaniye, hpsKarsiligi, uygulanacakWpm, merdivenKarari, ucSoruSec, hpsMetni, kaybolanOzeti, sonucBolumu, SORU_SAYISI,
} from '../../engine/modes/kaybolan.js';

// RSVP (tek nokta) burada yok: anlamayı düşürebildiği için anlama ölçümüne uygun değil. S37a: Kaybolan Satırlar yalnız burada (sorularla)
const TUM_MODLAR = await modlariYukle(['rehber', 'kelime-grubu', 'serbest', 'kaybolan']);
await bantlariYukle(); // S34a: sınıf bantları (varsayılan hız, izinli modlar, kademeli hız)
let MODLAR = TUM_MODLAR; // S34a: her hazırlıkta etkin profilin sınıfına göre süzülür
await metinBankasiYukle(); // S07: metinler data/texts/sinif<N>.json'dan (S34c’den beri 2-8. sınıfın hepsi); yüklenemezse yalnız kendi sorulu metinleri seçilebilir
const soruluMu = (m) => m.sorular.length > 0;

const secim = { mod: 'serbest' }; // S41-d6: sorularda metne bakma yok
let ayar = okumaAyarDenetle();
let sonDetay = null; // ayrıntılı cevaplar yalnızca bellekte; kayda özet yazılır
let metin = null;     // seçili metin paketi (text-bank.js)
let turMetni = null;  // turu başlayan metin (sonuç ekranı için)
let secici = null;
let kaybolanTur = null; // S37a: { asama: olcum|okuma, gorunum, olcu, hps? } bu tur Kaybolan Satırlar ise

let kursDersi = false; // S19: kurs dersinde metne bakma kapalı
let kursMod = null; // S19: kurs dersinde mod kurstan gelir (öğrencinin kendi mod seçimi korunur)
const seciliMod = () => MODLAR.find((t) => t.ad === (kursMod ?? secim.mod)) ?? MODLAR[0];
const kaybolanMi = () => !kursDersi && seciliMod()?.ad === 'kaybolan';
const profilSinifNo = () => etkinProfil()?.sinif ?? null;
const kaybolanGorunumu = () => gorunumSec(kaybolanDurumu().gorunum, profilSinifNo());
// S37a: ayar önizlemesinde Kaybolan Satırlar seçili görünümle çizilir
const paneleTanim = (t) => (t?.ad === 'kaybolan' ? kaybolanTanimi(kaybolanGorunumu()) : t);
const kaybolanHizYazisi = (wpm, olcu) => `Hız: saniyede ${hpsMetni(hpsKarsiligi(wpm, olcu))} harf (dakikada ${wpm} kelime)`;

// S37b: Bugünün Görevi bağlantısı (#/egzersiz/oku-anla?mod=kaybolan) modu seçili açar; aynı adres için bir kez (sonra öğrencinin seçimi geçer)
let sonAdresOnerisi = null;
function adresModu() {
  try {
    const h = String(globalThis.location?.hash ?? '');
    return h.includes('?') ? { adres: h, mod: new URLSearchParams(h.slice(h.indexOf('?') + 1)).get('mod') } : { adres: h, mod: null };
  } catch { return { adres: '', mod: null }; }
}

// S37b: kurs dersinde Kaybolan Satırlar öğrencinin görünümüyle (ilkokulda Boyanan); hız kurs hedefinden
const okumaTanimi = (t) => (t?.ad === 'kaybolan' ? kaybolanTanimi(kaybolanGorunumu()) : t);

// S19: kurs dersi: mod ve hedef hız kurstan gelir, ekranda değiştirilemez (metni kurs sayfası önceden seçer)
function kursAyariniUygula(kurs) {
  kursMod = null;
  kursDersi = !!kurs?.ayar;
  if (!kurs?.ayar) return false;
  kursMod = MODLAR.some((t) => t.ad === kurs.ayar.okumaModu) ? kurs.ayar.okumaModu : null;
  ayar = okumaAyarDenetle({ ...ayar, ...(typeof kurs.ayar.wpm === 'number' ? { wpm: kurs.ayar.wpm } : {}), kademeli: false });
  return true;
}

function hazirlik({ kurs } = {}) {
  MODLAR = sinifaUygunModlar(TUM_MODLAR);
  ayar = okumaAyarlariniGetir();
  const kursta = kursAyariniUygula(kurs);
  if (!kursta) {
    const { adres, mod } = adresModu();
    if (mod && adres !== sonAdresOnerisi && MODLAR.some((t) => t.ad === mod)) secim.mod = mod;
    sonAdresOnerisi = mod ? adres : null;
    secim.mod = seciliMod()?.ad ?? secim.mod;
  }
  // S41-d5: ölçümlü okuma; metnin başı önceden gösterilmez. S41-d7: metin listesi yok; Kütüphane’den gelen sorulu metin (yoksa sınıfına uygun ilk okunmamış)
  const kart = seciliMetinKarti({ kimlik: 'oa', onizleme: false, degistir: !kursta });
  metin = seciliMetinAl({ egzersiz: 'oku-anla', suzgec: soruluMu });
  secici = { secili: () => metin, odak: () => kart.odak() }; // metinSecimHatasi için

  // Okuma modu: ortak seçici
  const modSecici = modSeciciOlustur(MODLAR, {
    kimlik: 'oa', secili: secim.mod,
    degisince(t) { secim.mod = t.ad; panel.modAyarla(paneleTanim(t)); kademeliSatiriniGizle(panel.kok); kaybolanCiz(); ozetYaz(); },
  });

  const panel = okumaAyarPaneliOlustur({
    ayar, tanim: paneleTanim(seciliMod()), kimlik: 'oa',
    degisince(yeni, { kaydet }) {
      ayar = yeni;
      ozetYaz();
      if (kaydet) okumaAyarlariniKaydet(yeni);
    },
  });

  kademeliSatiriniGizle(panel.kok); // S34a: sınıf bandı izin vermezse kademeli hız satırı gizlenir (S34a-d’den beri her sınıfta öğrenci isterse açar)

  // S37a: Kaybolan Satırlar: görünüm seçimi (ilkokulda yalnız Boyanan), hız durumu, “Hızımı yeniden ölç”
  const kaybolanKutu = el('div', { sinif: 'kaybolan-ayar', hidden: true });
  function kaybolanCiz() {
    const acik = kaybolanMi();
    kaybolanKutu.hidden = !acik;
    if (!acik) { kaybolanKutu.replaceChildren(); return; }
    const sinif = profilSinifNo();
    const d = kaybolanDurumu();
    const liste = gorunumSecenekleri(sinif);
    const g = kaybolanGorunumu();
    const gorunumDugumu = liste.length > 1
      ? hazirlikSecimi({
        ad: 'oa-kaybolan-gorunum', baslik: 'Görünüm', secili: g,
        secenekler: liste.map((x) => ({ deger: x, etiket: GORUNUMLER[x].etiket, aciklama: GORUNUMLER[x].aciklama })),
        degisince(yeni) { kaybolanDurumuKaydet({ gorunum: yeni }); panel.modAyarla(paneleTanim(seciliMod())); },
      })
      : el('p', { sinif: 'okuma-ayar__not' }, el('strong', { metin: `Görünüm: ${GORUNUMLER[g].etiket}. ` }), GORUNUMLER[g].aciklama);
    const durum = d.hps
      ? `Şu anki hızın: saniyede ${hpsMetni(d.hps)} harf. Hız harf sayısıyla ölçülür; uzun kelimeli metinde dakikadaki kelime sayısı biraz düşük görünür.`
      : 'İlk metinde kendi hızında okursun ve hızın ölçülür. Sonraki metinlerde yazı bu hızda ilerler.';
    kaybolanKutu.replaceChildren(
      el('fieldset', { sinif: 'grup' }, el('legend', { metin: 'Kaybolan Satırlar' }),
        gorunumDugumu,
        el('p', { sinif: 'okuma-ayar__not', metin: durum }),
        el('p', { sinif: 'okuma-ayar__not', metin: `Her metinden sonra ${SORU_SAYISI} soru gelir. Anlaman %${KAYBOLAN_ESIKLERI.hizlan} ve üstündeyse sıradaki metin biraz hızlanır; %${KAYBOLAN_ESIKLERI.ayni}’in altındaysa yavaşlar.` }),
        d.hps && el('button', {
          type: 'button', sinif: 'btn btn--ikincil', metin: 'Hızımı yeniden ölç',
          onclick: () => { kaybolanSifirla(); kaybolanCiz(); ozetYaz(); duyur('Sıradaki metinde hızın yeniden ölçülecek.'); },
        })));
  }

  const ozet = el('p', { sinif: 'okuma-ayar__ozet' });
  // S41-d5: hız ayarları ilk açılışta kapalı kutuda; başlıkta şimdiki hız. S41-d6: yalnız hız ve gruplama; hız ya da grup ayarı olmayan modda (serbest, Kaybolan Satırlar) kutu görünmez
  const ayarOzeti = el('span', { sinif: 'okuma-ayar__katla-ozet' });
  const ayarKutusu = el('details', { sinif: 'okuma-ayar__katla' },
    el('summary', {}, el('span', { metin: 'Hız ve Gruplama' }), ayarOzeti), panel.kok); // S41-d13: düğme adı büyük harfle
  function ayarOzetiYaz() {
    const k = kaybolanMi() ? [] : seciliMod()?.kontroller ?? [];
    ayarKutusu.hidden = !k.includes('wpm') && !k.includes('grup');
    ayarOzeti.textContent = k.includes('wpm') ? `dakikada ${ayar.wpm} kelime` : '';
  }
  function ozetYaz() {
    const tanim = seciliMod();
    kart.guncelle(metin);
    ayarOzetiYaz();
    if (!metin) { ozet.textContent = 'Okumak için Kütüphane’den sorulu bir metin seç.'; return; }
    const kendi = metin.kaynak === 'kendi' ? ' (soruları sen yazdın)' : '';
    if (kaybolanMi()) {
      const d = kaybolanDurumu();
      const soru = Math.min(SORU_SAYISI, metin.sorular.length);
      if (!d.hps) { ozet.textContent = `“${metin.ad}” · ${sayiBicimle(metin.kelime)} kelime. Hız ölçümü: bu metni kendi hızında oku; ardından ${soru} soru gelir${kendi}.`; return; }
      const olcu = metinOlcusu(metin.metin);
      const w = uygulanacakWpm(d.hps, olcu, ustWpm(etkinOkumaBandi()));
      ozet.textContent = `“${metin.ad}” · ${sayiBicimle(metin.kelime)} kelime. Yazı saniyede ${hpsMetni(hpsKarsiligi(w, olcu))} harf hızla ilerler (bu metinde dakikada ${w} kelime, yaklaşık ${sureMetni(tahminiSureSn(metin.kelime, w))}); ardından ${soru} soru gelir${kendi}.`;
      return;
    }
    const hiz = kursta ? `${tanim?.etiket ?? ''} modunda ${ayar.wpm} kelime/dk (kurs hedefi). ` : '';
    const sure = tanim?.motor === 'serbest' ? `${kursta ? `${tanim.etiket} modunda k` : 'K'}endi hızında okursun` : `${hiz}Bu hızda okuma yaklaşık ${sureMetni(tahminiSureSn(metin.kelime, ayar.wpm))} sürer`;
    ozet.textContent = `“${metin.ad}” · ${sayiBicimle(metin.kelime)} kelime. ${sure}; ardından ${metin.sorular.length} soru gelir${kendi}.`;
  }

  // S19: kurs dersinde mod, hız ve metne bakma kilitli (ölçüm adil kalsın); yalnız metin seçilebilir. S41-d5: liste ana sütunda, seçim ve ayarlar yan sütunda
  // S41-d7: solda metin kartı, okuma modu ve Kaybolan Satırlar bölümü; sağda hız ayarları, özet ve Başla
  const ana = kursta
    ? el('div', { sinif: 'okuma-ayar okuma-ayar--metin' }, kart.kok)
    : el('div', { sinif: 'okuma-ayar okuma-ayar--metin' }, kart.kok, modSecici.kok, kaybolanKutu);
  // S41-d9: görünüm özeti ve Ayarlar kısayolu (dönüşte aynı metin ve modla açılır; kursta kurs sayfasına dönülür)
  const kisayol = okumaGorunumKisayolu({ kimlik: 'oa', don: kursta ? '/kurs' : '/egzersiz/oku-anla' });
  const yan = kursta
    ? el('div', { sinif: 'okuma-ayar okuma-ayar--yan' }, ozet, kisayol)
    : el('div', { sinif: 'okuma-ayar okuma-ayar--yan' }, ayarKutusu, ozet, kisayol);
  if (!kursta) kaybolanCiz();
  ozetYaz();
  return { ana, yan };
}

function hazirlikDenetle() {
  if (!MODLAR.length) return 'Okuma modları yüklenemedi. Sayfayı yenileyip yeniden dene.';
  return metinSecimHatasi(secici, { sorulu: true });
}

// Okuma bitince (ctx.bitir yerine) sorular gelir; son anlama %70 altındaysa kademeli hız kendiliğinden kapalıdır
function baslat(ctx) {
  sonDetay = null;
  turMetni = metin;
  kaybolanTur = null;
  const a = okumaAyarDenetle(ayar);
  const ekstra = { metin: turMetni.kimlik, kaynak: turMetni.kaynak, sinif: turMetni.sinif };
  if (kaybolanMi()) { kaybolanBaslat(ctx, a, ekstra); return; }
  okumaSahnesiKur(ctx, {
    tanim: okumaTanimi(seciliMod()), metin: turMetni.metin, ayar: a, anlamaYuzde: sonAnlamaYuzde({ modul: 'oku' }),
    ekstra,
    bitince: () => sorulariBaslat(ctx, a),
  });
}

// S37a: hız kaydı yoksa ölçüm turu (serbest okuma), varsa yazı kaydedilen harf/saniyede ilerler (kademeli hız kapalı; hız merdivenden)
function kaybolanBaslat(ctx, a, ekstra) {
  const d = kaybolanDurumu();
  const gorunum = kaybolanGorunumu();
  const olcu = metinOlcusu(turMetni.metin);
  const ayarK = { ...a, kademeli: false };
  if (!d.hps) {
    kaybolanTur = { asama: 'olcum', gorunum, olcu };
    okumaSahnesiKur(ctx, {
      tanim: TUM_MODLAR.find((t) => t.ad === 'serbest'), metin: turMetni.metin, ayar: ayarK, anlamaYuzde: null,
      ekstra, bitince: () => sorulariBaslat(ctx, ayarK),
    });
    return;
  }
  const wpm = uygulanacakWpm(d.hps, olcu, ustWpm(etkinOkumaBandi()));
  const ayarT = okumaAyarDenetle({ ...ayarK, wpm });
  kaybolanTur = { asama: 'okuma', gorunum, olcu, hps: d.hps };
  okumaSahnesiKur(ctx, {
    tanim: kaybolanTanimi(gorunum), metin: turMetni.metin, ayar: ayarT, anlamaYuzde: null,
    ekstra, hizYazisi: (h) => kaybolanHizYazisi(h, olcu),
    bitince: () => sorulariBaslat(ctx, ayarT),
  });
}

function sorulariBaslat(ctx, a) {
  ctx.alan.replaceChildren();
  ctx.alan.setAttribute('aria-label', 'Anlama soruları');
  const oturum = soruOturumuKur(ctx.alan, {
    sorular: kaybolanTur ? ucSoruSec(turMetni.sorular) : turMetni.sorular,
    aktifMi: ctx.aktifMi, // S41-d6: sorular sırasında metin görünmez
    bitince(sonuc) {
      sonDetay = sonuc;
      const { anlama } = sonuc;
      ctx.ekstra.anlama = {
        yuzde: anlama.yuzde, puan: anlama.puan, soru: anlama.soruSayisi, dogru: anlama.dogruSayisi,
        katman: Object.fromEntries(Object.entries(anlama.katmanlar).map(([k, d]) => [k, d.yuzde])),
      };
      ctx.bitir();
    },
  });
  ctx.temizlenince(() => oturum.iptal());
}

// S37a: sıradaki sorulu metin: öğrencinin sınıfındaki okunmamış ilk metin; yoksa en uzun süredir okunmayan (şimdiki hariç)
function siradakiMetin(simdiki) {
  const liste = tumMetinler().filter((m) => soruluMu(m) && m.kimlik !== simdiki?.kimlik);
  const sinif = profilSinifi() ?? simdiki?.sinif ?? '';
  const okunmamis = metinleriSuz(liste, { sinif, durum: 'okunmadi' });
  if (okunmamis.length) return okunmamis[0];
  const sinifta = metinleriSuz(liste, { sinif });
  const son = (m) => okumaBilgisi(m.kimlik)?.son ?? '';
  return [...(sinifta.length ? sinifta : liste)].sort((x, y) => String(son(x)).localeCompare(String(son(y))))[0] ?? null;
}

// S37a: Kaybolan Satırlar sonucu: merdiven kararı ve kayıt, satırlar, mesaj, sıradaki metin ve sonuç bölümü
const KARAR_METNI = Object.freeze({
  olcum: (h, w) => `Hızın ölçüldü: saniyede ${h} harf (dakikada ${w} kelime). Sıradaki metinde yazı bu hızda ilerleyecek.`,
  hizlan: () => `Anlaman %${KAYBOLAN_ESIKLERI.hizlan} ve üstünde. Sıradaki metinde hız biraz artacak.`,
  ayni: () => `Anlaman %${KAYBOLAN_ESIKLERI.ayni}-${KAYBOLAN_ESIKLERI.hizlan - 1} arasında. Sıradaki metin aynı hızda; bir sonraki hedef anlamayı %${KAYBOLAN_ESIKLERI.hizlan}’e taşımak.`,
  yavasla: () => `Anlaman henüz %${KAYBOLAN_ESIKLERI.ayni}’in altında. Sıradaki metin biraz daha yavaş; acele yok, önce anlamak gelir.`,
});

function kaybolanDegerlendir(ham, s, anlama, eoh, satirlar) {
  const k = kaybolanTur;
  const olcum = k.asama === 'olcum';
  const ust = ustWpm(etkinOkumaBandi());
  const tavanHps = hpsKarsiligi(ust, k.olcu);
  // Karar tabanı: ölçümde gerçek harf/sn; okumada son hız (“Biraz yavaşlat” dahil)
  const taban = olcum ? harfSaniye(k.olcu.harf, s.sureMs) : hpsKarsiligi(s.hedefWpm ?? s.wpm, k.olcu);
  const karar = merdivenKarari({ hps: tavanHps ? Math.min(taban ?? 0, tavanHps) : taban, anlama, olcum });
  if (karar.sonraki) kaybolanDurumuKaydet({ hps: karar.sonraki, gorunum: k.gorunum, ...(olcum ? { olcumTarih: new Date().toISOString() } : {}) });
  const ortHps = hpsKarsiligi(s.wpm, k.olcu); // bu metindeki ortalama hız
  const siradaki = siradakiMetin(turMetni);
  if (siradaki) { secimAyarla('oku-anla', siradaki.kimlik); metin = siradaki; }
  const sonrakiWpm = siradaki && karar.sonraki ? uygulanacakWpm(karar.sonraki, metinOlcusu(siradaki.metin), ust) : null;

  satirlar[1] = ['Okuma hızı', `${s.wpm} kelime/dk · saniyede ${hpsMetni(ortHps)} harf`];
  satirlar[satirlar.findIndex(([ad]) => ad === 'Okuma modu')] = ['Okuma modu', olcum ? 'Kaybolan Satırlar · hız ölçümü (serbest okuma)' : `Kaybolan Satırlar · ${GORUNUMLER[k.gorunum].etiket}`];
  if (!olcum && s.yavaslatma) satirlar.push(['Biraz yavaşlat', `${s.yavaslatma} kez`]);
  if (karar.sonraki) satirlar.push(['Sıradaki metnin hızı', `saniyede ${hpsMetni(karar.sonraki)} harf${sonrakiWpm ? ` (“${siradaki.ad}”: dakikada ${sonrakiWpm} kelime)` : ''}`]);

  const kodMetni = olcum && karar.kod === 'olcum' ? KARAR_METNI.olcum(hpsMetni(karar.sonraki), s.wpm) : (KARAR_METNI[karar.kod] ?? KARAR_METNI.ayni)();
  const mesaj = `${kodMetni}${!olcum && s.yavaslatma ? ' Gerektiğinde yavaşlatman çok iyi; rahat okuduğun hızı sen seçtin.' : ''}${siradaki ? ` Sıradaki metin: “${siradaki.ad}”.` : ''}`;
  const kademeAdi = kayitKademesi({ ekstra: ham.ekstra });
  const ozet = kaybolanOzeti(modulKayitlari('oku', { egzersiz: 'oku-anla' }), {
    kademeAdi, simdiki: { tarih: new Date().toISOString(), wpm: s.wpm, anlamaYuzde: anlama, eoh, harfSn: ortHps },
  });
  return {
    mesaj,
    bolum: sonucBolumu({ ozet, eoh }),
    ekstra: { kaybolan: { asama: k.asama, gorunum: olcum ? undefined : k.gorunum, harfSn: ortHps, karar: karar.kod, sonraki: karar.sonraki } },
    tekrarEtiketi: siradaki ? 'Sıradaki metni oku' : 'Yeniden oku',
  };
}

function degerlendir(ham) {
  const s = ham.ekstra ?? {};
  const d = sonDetay;
  if (typeof s.wpm !== 'number' || !d) return { puan: 0, ilerle: false, mesaj: 'Tur tamamlanmadı. Hazır olduğunda yeniden dene.' };
  const anlama = d.anlama.yuzde;
  const eoh = eohHesapla(s.wpm, anlama);
  const n = d.anlama.soruSayisi;
  const tanim = TUM_MODLAR.find((t) => t.ad === s.mod);
  const dusuk = anlama < ANLAMA_ESIGI;

  okunduIsaretle(s.metin, { anlamaYuzde: anlama }); // kütüphanede “okundu” ve en iyi anlama
  const satirlar = [
    ['Metin', turMetni?.ad ?? '—'],
    ['Okuma hızı', `${s.wpm} kelime/dk`],
    ['Anlama', yuzdeBicimle(anlama)],
    ['EOH hesabı', `${s.wpm} × ${yuzdeBicimle(anlama)} = ${eoh}`],
    ['Soru puanı', `${sayiBicimle(d.anlama.puan, 1)} / ${n}`],
    ['Okuma süresi', sureMetni(s.sureMs / 1000)],
    ['Toplam süre', sureMetni(ham.sureSn)],
    ['Okuma modu', tanim?.etiket ?? s.mod],
  ];
  const kb = kaybolanTur ? kaybolanDegerlendir(ham, s, anlama, eoh, satirlar) : null;

  // S35b: zor basamaktaki (çıkarım, yorum) doğrular, anlama düşük olsa da kazanım olarak söylenir; soruların zorluğu değişmez
  const kazanimlar = zorKatmanKazanimlari(d.anlama);
  const kazanimMetni = kazanimlar.length
    ? ` Zor basamakta kazanımın var: ${kazanimlar.map((x) => `${KATMANLAR[x.katman].etiket.toLocaleLowerCase('tr-TR')} sorularında ${x.dogru} doğru`).join(', ')}.`
    : '';
  const mesaj = (kb ? kb.mesaj : dusuk
    ? `Anlaman henüz %${ANLAMA_ESIGI}’in altında. Bu çok normal; aşağıdaki ipuçlarıyla bir sonraki okumada daha iyi anlayabilirsin.`
    : 'Anlaman %70 ve üstünde. Bir sonraki hedef: aynı anlamayı koruyarak biraz daha akıcı okumak.') + kazanimMetni;
  const oneri = dusuk && el('div', { sinif: 'anlama-oneri', role: 'note' },
    el('p', {}, el('strong', { metin: 'Bir sonraki hedef: hızı artırma, anlamayı güçlendir. ' })),
    el('ul', {},
      el('li', { metin: kb ? 'Okurken zorlanırsan “Biraz yavaşlat”a bas; bu bir ceza değil.' : 'Bir sonraki okumada hızını biraz düşür ya da Serbest okumayı seç.' }),
      el('li', { metin: 'Her paragraftan sonra kısa dur ve “Burada ne anlatıldı?” diye kendine sor.' }),
      el('li', { metin: kb ? `Kaybolan Satırlar’da anlaman %${ANLAMA_ESIGI}’in altındayken hız artmaz.` : `Kademeli hız artışı, anlaman yeniden %${ANLAMA_ESIGI}’e ulaşana kadar kendiliğinden kapalı kalır.` })));
  const ek = el('div', { sinif: 'anlama-sonuc' }, oneri, kb?.bolum, katmanOzetiOlustur(d.anlama), gozdenGecirmeOlustur(d));
  kaybolanTur = null;

  return {
    puan: eoh, wpm: s.wpm, anlamaYuzde: anlama, eoh,
    dogru: d.anlama.dogruSayisi, yanlis: n - d.anlama.dogruSayisi, isabet: anlama,
    satirlar, mesaj, ek, ilerle: false,
    ...(kb ? { ekstra: kb.ekstra, tekrarEtiketi: kb.tekrarEtiketi } : {}),
  };
}

export default {
  modul: 'oku',
  egzersiz: 'oku-anla',
  ad: 'Oku ve Anla',
  kisaAciklama: 'Metni anlayarak oku, sonra soruları yanıtla. Hız ve anlama birlikte ölçülür.',
  nasil: [
    'Bir okuma modu seç ve “Başla”ya bas. Hızı istersen “Hız ve Gruplama”dan değiştir; yazı ve renk Ayarlar’da. Başka bir metin için Kütüphane’ye dön.',
    'Metni oku. Bitince sınıfına göre 3-6 soru gelir; sorular sırasında metin görünmez (Kaybolan Satırlar’da 3): çoktan seçmeli, doğru/yanlış, boşluk doldurma, sıralama ve kısa cevap. Kendi metninde senin yazdığın sorular gelir.',
    'Sonuçta okuma hızın, anlama yüzden ve Etkin Okuma Hızın (EOH) görünür. Yanlışlarını açıklamalarıyla gözden geçirebilirsin.',
  ],
  seviyeler: [{ ad: 'Oku ve Anla' }],
  alanEtiketi: 'Okuma alanı',
  puanEtiketi: 'Etkin Okuma Hızı (EOH)',
  puanAciklama: 'EOH = okuma hızı × anlama oranı',
  sayacYok: true,
  hazirlik,
  hazirlikDenetle,
  baslat,
  degerlendir,
};
