// Hızlı Oku (deneme; S41-d9: Başla’nın üstünde okuma görünümü özeti ve Ayarlar kısayolu; S41-d7: metin Kütüphane’den gelir, ekranda metin listesi yok: kart (metnin başı ve “Başka metin seç”), okuma modu, hız ve gruplama; S19: kurs hız dersinde mod ve hız kurstan gelir): kütüphaneden ya da kendi metinlerinden metin seçimi (ortak metin seçici), okuma modu (Rehberli işaretçi, Kelime grubu, Serbest okuma, RSVP denemesi), ayar paneli, okuma ve hız ölçümü (S41-d6: ayar kutusunda yalnız hız, gruplama ve kademeli hız; yazı, renk ve göz molası Ayarlar’da; hız ya da grup ayarı olmayan modda kutu görünmez; S41-d5: yönerge her zaman kapalı gelir (çerçeve); S41-d4: sade hazırlık: sağ sütunda seçili metin kartı + mod + kapalı “Hız ve görünüm ayarları” + Başla; S34a: modlar ve kademeli hız sınıf bandına göre; 2-3. sınıfta rehber ve serbest)
import { el } from '../../core/ui.js';
import { sayiBicimle, sureMetni } from '../../core/utils.js';
import { metniGrupla, okumaAyarlariniGetir, okumaAyarlariniKaydet, okumaAyarDenetle, tahminiSureSn } from '../../engine/reader-engine.js';
import { modlariYukle, etkinGruplama, okumaSahnesiKur, modSeciciOlustur, sinifaUygunModlar, kademeliSatiriniGizle } from '../../engine/reader-modes.js';
import { bantlariYukle } from '../../core/siniflar.js';
import { okumaAyarPaneliOlustur, okumaGorunumKisayolu } from '../../engine/reader-panel.js';
import { sonAnlamaYuzde } from '../../core/metrics.js';
import { metinBankasiYukle, okunduIsaretle } from '../../engine/text-bank.js';
import { seciliMetinAl, metinSecimHatasi, seciliMetinKarti } from '../../engine/text-picker.js';

const COK_HIZLI_SERBEST = 350; // serbest okumada bunun üstü göz gezdirme olabilir; nazik not gösterilir

// Bu ekranda sunulan modlar (js/engine/modes/<ad>.js). Yeni mod: dosyasını yaz, adını buraya ekle
const TUM_MODLAR = await modlariYukle(['rehber', 'kelime-grubu', 'serbest', 'rsvp']);
await bantlariYukle(); // S34a: sınıf bantları (varsayılan hız, izinli modlar, kademeli hız)
let MODLAR = TUM_MODLAR; // S34a: her hazırlıkta etkin profilin sınıfına göre süzülür

await metinBankasiYukle(); // S07: metinler kütüphaneden (data/texts) ve öğrencinin kendi metinlerinden

// Tur ve oturum boyunca korunan seçimler (hız ve görünüm ayarları ayrıca okuma:<profilId> anahtarına kaydedilir)
const secim = { mod: 'rehber' };
let ayar = okumaAyarDenetle();
let metin = null;    // seçili metin paketi (text-bank.js)
let turMetni = null; // turu başlayan metin
let secici = null;

const seciliMetin = () => metin?.metin ?? '';
let kursMod = null; // S19: kurs dersinde mod kurstan gelir (öğrencinin kendi mod seçimi korunur)
const seciliMod = () => MODLAR.find((t) => t.ad === (kursMod ?? secim.mod)) ?? MODLAR[0];

// S19: kurs dersi: mod ve hedef hız kurstan gelir, ekranda değiştirilemez (metni kurs sayfası önceden seçer)
function kursAyariniUygula(kurs) {
  kursMod = null;
  if (!kurs?.ayar) return false;
  kursMod = MODLAR.some((t) => t.ad === kurs.ayar.okumaModu) ? kurs.ayar.okumaModu : null;
  ayar = okumaAyarDenetle({ ...ayar, ...(typeof kurs.ayar.wpm === 'number' ? { wpm: kurs.ayar.wpm } : {}), kademeli: false });
  return true;
}
const toplamKelime = (gruplar) => gruplar.reduce((t, g) => t + g.kelime, 0);
const dakikaKisa = (sn) => `${Math.round(sn / 60)} dk`;

// Açıklama ekranına eklenen ayarlar (çerçevenin formunun içinde)
function hazirlik({ kurs } = {}) {
  MODLAR = sinifaUygunModlar(TUM_MODLAR);
  ayar = okumaAyarlariniGetir();
  const kursta = kursAyariniUygula(kurs);
  if (!kursta) secim.mod = seciliMod()?.ad ?? secim.mod;
  // S41-d7: metin listesi yok; Kütüphane’den (ya da kurstan) gelen metin, yoksa sınıfına uygun ilk okunmamış metin
  const kart = seciliMetinKarti({ kimlik: 'ok', cumle: 3, degistir: !kursta });
  metin = seciliMetinAl({ egzersiz: 'hizli-oku' });
  secici = { secili: () => metin, odak: () => kart.odak() }; // metinSecimHatasi için

  // Okuma modu: ortak seçici (uyarısı olan mod seçilince uyarı görünür)
  const modSecici = modSeciciOlustur(MODLAR, {
    kimlik: 'ok', secili: secim.mod,
    degisince(t) { secim.mod = t.ad; panel.modAyarla(t); kademeliSatiriniGizle(panel.kok); ozetYaz(); },
  });

  // Ayar paneli: hız, gruplar, kademeli hız, yazı, renk, göz molası + canlı önizleme; değişince profile kaydedilir
  const panel = okumaAyarPaneliOlustur({
    ayar, tanim: seciliMod(), kimlik: 'ok',
    degisince(yeni, { kaydet }) {
      ayar = yeni;
      ozetYaz();
      if (kaydet) okumaAyarlariniKaydet(yeni);
    },
  });

  kademeliSatiriniGizle(panel.kok); // S34a: sınıf bandı izin vermezse kademeli hız satırı gizlenir (S34a-d’den beri her sınıfta öğrenci isterse açar)
  const ozet = el('p', { sinif: 'okuma-ayar__ozet' });
  // S41-d4: ayarlar ilk açılışta kapalı; başlıkta şimdiki hız görünür (değerler zaten kayıtlı ve sınıf bandından). S41-d6: yalnız hız ve gruplama
  const ayarOzeti = el('span', { sinif: 'okuma-ayar__katla-ozet' });
  const ayarKutusu = el('details', { sinif: 'okuma-ayar__katla' },
    el('summary', {}, el('span', { metin: 'Hız ve Gruplama' }), ayarOzeti), panel.kok); // S41-d13: düğme adı büyük harfle
  // S19: kurs dersinde mod ve hız kilitli. S41-d7: solda metin kartı ve okuma modu, sağda hız ayarları, özet ve Başla
  const ana = kursta
    ? el('div', { sinif: 'okuma-ayar okuma-ayar--metin' }, kart.kok)
    : el('div', { sinif: 'okuma-ayar okuma-ayar--metin' }, kart.kok, modSecici.kok);
  // S41-d9: görünüm özeti ve Ayarlar kısayolu (dönüşte aynı metin ve modla açılır; kursta kurs sayfasına dönülür)
  const kisayol = okumaGorunumKisayolu({ kimlik: 'ok', don: kursta ? '/kurs' : '/egzersiz/hizli-oku' });
  const yan = kursta
    ? el('div', { sinif: 'okuma-ayar okuma-ayar--yan' }, ozet, kisayol)
    : el('div', { sinif: 'okuma-ayar okuma-ayar--yan' }, ayarKutusu, ozet, kisayol);

  function ozetYaz() {
    const tanim = seciliMod();
    kart.guncelle(metin);
    const k = tanim?.kontroller ?? [];
    ayarKutusu.hidden = !k.includes('wpm') && !k.includes('grup'); // S41-d6: ör. serbest okumada ayarlanacak bir şey yok
    ayarOzeti.textContent = k.includes('wpm') ? `dakikada ${ayar.wpm} kelime` : '';
    const gruplar = metniGrupla(seciliMetin(), tanim ? etkinGruplama(tanim, ayar) : ayar);
    const kelime = toplamKelime(gruplar);
    const grupBilgisi = tanim?.kontroller.includes('grup') ? `, ${sayiBicimle(gruplar.length)} grup` : '';
    if (!kelime) { ozet.textContent = 'Okumak için Kütüphane’den bir metin seç.'; return; }
    if (tanim?.motor === 'serbest') { ozet.textContent = `“${metin.ad}” · ${sayiBicimle(kelime)} kelime. Süre, “Bitirdim” düğmesine basınca durur.`; return; }
    const sn = tahminiSureSn(kelime, ayar.wpm);
    const sinir = tanim?.sureSiniriSn;
    let bilgi = `${sayiBicimle(kelime)} kelime${grupBilgisi}. Bu hızda yaklaşık ${sureMetni(sn)} sürer`;
    if (sinir && sn > sinir) bilgi = `${sayiBicimle(kelime)} kelime. Deneme en çok ${dakikaKisa(sinir)} sürer; metnin bir kısmını okursun`;
    else if (ayar.kademeli) bilgi += ' (kademeli artışla biraz daha kısa)';
    ozet.textContent = `“${metin.ad}” · ${kursta ? `${tanim?.etiket ?? ''} modunda ${ayar.wpm} kelime/dk (kurs hedefi). ` : ''}${bilgi}.`;
  }
  ozetYaz();
  return { ana, yan };
}

function hazirlikDenetle() {
  if (!MODLAR.length) return 'Okuma modları yüklenemedi. Sayfayı yenileyip yeniden dene.';
  return metinSecimHatasi(secici);
}

// Son ölçülen anlama (Oku ve Anla) %70'in altındaysa kademeli artış kendiliğinden kapanır
function baslat(ctx) {
  turMetni = metin;
  okumaSahnesiKur(ctx, { tanim: seciliMod(), metin: turMetni.metin, ayar: okumaAyarDenetle(ayar), anlamaYuzde: sonAnlamaYuzde({ modul: 'oku' }), ekstra: { metin: turMetni.kimlik } });
}

function degerlendir(ham) {
  const s = ham.ekstra ?? {};
  if (typeof s.wpm !== 'number') return { puan: 0, ilerle: false, mesaj: 'Okuma tamamlanmadı.' };
  const tanim = TUM_MODLAR.find((t) => t.ad === s.mod);
  const serbest = s.motor === 'serbest';
  const yarim = s.kelime < s.toplamKelime;
  if (!yarim) okunduIsaretle(s.metin); // sonuna kadar okunduysa kütüphanede “okundu”
  const satirlar = [
    ['Metin', turMetni?.ad ?? '—'],
    ['Okuma modu', tanim?.etiket ?? s.mod],
    ['Okunan kelime', yarim ? `${sayiBicimle(s.kelime)} / ${sayiBicimle(s.toplamKelime)}` : sayiBicimle(s.kelime)],
    ['Ölçülen okuma süresi', `${sayiBicimle(s.sureMs / 1000, 1)} saniye`],
  ];
  if (!serbest) {
    if (s.baslangicWpm !== undefined && s.hedefWpm !== s.baslangicWpm) {
      satirlar.push(['Başlangıç hızı', `${s.baslangicWpm} kelime/dk`], ['Son hız', `${s.hedefWpm} kelime/dk`]);
    } else satirlar.push(['Ayarlanan hız', `${s.hedefWpm} kelime/dk`]);
    if (s.kademeli) satirlar.push(['Kademeli artış', 'Açık']);
    if (s.yavaslatma) satirlar.push(['Yavaşlatma', sayiBicimle(s.yavaslatma)]);
  }
  if (tanim?.kontroller.includes('grup')) satirlar.push(['Grup sayısı', sayiBicimle(s.grupSayisi)]);
  if (s.duraklatma) satirlar.push(['Duraklatma', sayiBicimle(s.duraklatma)]);

  let mesaj;
  if (s.mod === 'rsvp') {
    mesaj = `${s.sureSiniri ? `Deneme süresi (${dakikaKisa(tanim?.sureSiniriSn ?? 180)}) doldu, okuma burada durdu. ` : ''}Tek nokta modu yalnızca bir denemedir: anlamayı düşürebilir. Asıl çalışmanı diğer modlarla yap.`;
  } else if (serbest && s.wpm > COK_HIZLI_SERBEST) mesaj = 'Bu hız çok yüksek görünüyor. Metni atlamadan okuduğundan emin ol; anlamak hızdan önce gelir.';
  else if (serbest) mesaj = 'Bu, bu metindeki kendi okuma hızın. Asıl hedef anlayarak okumak: okuduğunu iki cümleyle birine anlatmayı dene.';
  else mesaj = 'Vurgu ayarladığın hızda ilerledi. Hız tek başına hedef değil; anladığın kadar hızlanmak önemli. Anlamanı ölçmek için “Oku ve Anla” çalışmasını dene.';
  if (!serbest && s.yavaslatma) mesaj += ' Gerektiğinde yavaşlatman çok iyi: rahat okuduğun hızı sen belirledin.';
  return { puan: s.wpm, wpm: s.wpm, satirlar, mesaj, ilerle: false };
}

export default {
  modul: 'oku',
  egzersiz: 'hizli-oku',
  ad: 'Hızlı Oku (deneme)',
  kisaAciklama: 'Okuma modlarını dene. Acele etme; anlayarak okumak hızdan önemlidir.',
  nasil: [
    'Metnin başına göz at, bir okuma modu seç ve “Başla”ya bas. Hızı istersen “Hız ve Gruplama”dan değiştir; yazı ve renk Ayarlar’da. Başka bir metin için Kütüphane’ye dön.',
    'Vurgulu modlarda gözünle işaretçiyi ya da parlayan grubu izle; hızlı gelirse “Yavaşlat”a bas. Serbest okumada kendi hızında oku, bitince “Bitirdim”e bas.',
    'Metin bitince süren ve dakikadaki kelime sayın gösterilir. Üstteki düğmeyle istediğin an duraklatabilirsin.',
  ],
  seviyeler: [{ ad: 'Deneme' }],
  alanEtiketi: 'Okuma alanı',
  puanEtiketi: 'Kelime/dakika',
  puanAciklama: 'Ölçülen okuma hızı',
  sayacYok: true,
  kayitYok: true,
  kayitYokMetni: 'Bu deneme turu kaydedilmez.',
  hazirlik,
  hazirlikDenetle,
  baslat,
  degerlendir,
};
