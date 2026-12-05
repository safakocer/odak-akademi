// İlerleme paneli (S20, #/ilerleme): seviye (S49: seviyenin adı ve “bir sonraki hedef” metni; S50: seviye ikonu, XP ve aktif gün çubukları, “Seviye ve rozetler” sayfasına bağlantı; arayüzde yine XP), esnek seri, günlük hedef (S24: veli önerisi ve haftalık hedef), haftalık/aylık grafikler, S35b: kurs karnesi (ilk gün ve bugün; S35c: ?bolum=karne ile açılınca karneye kaydırır); S50: rozetler ve seviye yolu #/ilerleme/seviyeler’de (seviye-yolu.js; rozet listesi, koşul çubukları ve “nasıl işler” buradan dışa açılır); yazdırılabilir veli raporu (#/ilerleme/rapor; S24: Veli/Öğretmen alanı başka profil için de çizer)
import { el, spriteIkon, toastGoster } from '../../core/ui.js';
import { duyur, hareketAzaltilmisMi } from '../../core/a11y.js';
import { etkinProfil } from '../../core/store.js';
import { kayitlariGetir } from '../../core/metrics.js';
import { egzersizBilgisi, modulBilgisi, sinifaUygunMu } from '../katalog.js';
import { testDurumOzeti } from '../testler/test-veri.js';
import { cizgiGrafik } from '../../engine/grafik.js';
import {
  ilerlemeVerisi, seriDurumu, bugunDurumu, seviyeBilgisi, rozetDurumu, gunlukHedefAyarla, bugunlukMesaji,
  bugunAnahtari, gunKaydir, HEDEF_SECENEKLERI, SERI, XP, ROZETLER, ROZET_KADEMELERI, seviyeTablosu,
} from '../../engine/motivasyon.js';
import { DONEMLER, OLCULER, gunListesi, olcuSerileri, donemOzeti } from './ilerleme-veri.js';
import { veliHedefi, haftalikDurum } from '../veli/veli-veri.js';
import { kursVerisi } from '../kurs/kurs-veri.js';
import { karneBolumu } from '../kurs/kurs-karne.js';
import { seviyeIkonu } from '../../engine/seviye-ikonlari.js';

const YAZDIR_SINIFI = 'yazdir-ilerleme';
const RAPOR_GUN = 30;
let donem = 'hafta'; // oturum boyunca hatırlanır

// ---------- Tarih ve metin yardımcıları ----------
function tarih(anahtar) {
  const [y, a, g] = anahtar.split('-').map(Number);
  return new Date(y, a - 1, g);
}
const bicim = (ops) => new Intl.DateTimeFormat('tr-TR', ops);
const GUN_KISA = bicim({ weekday: 'short' });
const AY_KISA = bicim({ day: 'numeric', month: 'short' });
const UZUN = bicim({ day: 'numeric', month: 'long', weekday: 'long' });
const TAM = bicim({ day: 'numeric', month: 'long', year: 'numeric' });
const tarihMetni = (anahtar, f = TAM) => f.format(tarih(anahtar));

function sayfaUst(baslik, aciklama) {
  return el('div', { sinif: 'sayfa-ust' },
    el('span', { sinif: 'kart__ikon', 'aria-hidden': 'true', style: '--m-zemin: var(--modul-test); --m-ikon: var(--modul-test-ikon)' }, spriteIkon('grafik', 'ikon')),
    el('div', {}, el('h1', { metin: baslik }), el('p', { sinif: 'soluk', metin: aciklama })));
}

function cubuk(yuzde, etiketId, metin, tur = 'basari') {
  return el('div', { sinif: `ilerleme ilerleme--${tur}`, role: 'progressbar', 'aria-labelledby': etiketId,
    'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(yuzde), 'aria-valuetext': metin },
  el('span', { sinif: 'ilerleme__dolgu', style: `--deger: ${yuzde}%` }));
}

// Ölçü değeri metni: yüzde Türkçe yazımla önde (%80), diğerleri birimle (120 k/dk)
const degerMetni = (o, v) => (v == null ? '—' : o.yuzde ? `%${v}` : `${v} ${o.birim}`);
const serilerinAdi = (s) => s.etiket ?? egzersizBilgisi(s.egzersiz)?.baslik ?? s.ad;

// ---------- Özet kartları ----------
/**
 * S50: seviyenin iki koşulu ayrı çubukla (XP ve aktif gün; ikisi birlikte gerekir). Son seviyede Kaptan Yıldızı’na kalan aktif gün.
 * s: seviyeBilgisi(); onek: etiket kimliklerinin öneki (sayfada tekil olsun). seviye-yolu.js de kullanır
 */
export function seviyeKosullari(s, onek = 'sv') {
  if (s.kaptan) {
    const k = s.kaptan;
    const gecen = k.gun - k.kalanGun;
    return el('div', { sinif: 'sv-kosullar' },
      el('div', {},
        el('div', { sinif: 'ilerleme-etiket' }, el('span', { id: `${onek}-kaptan-etiket`, metin: `${k.yildiz + 1}. Kaptan Yıldızı` }), el('span', { metin: `${gecen} / ${k.gun} aktif gün` })),
        cubuk(s.gunYuzde, `${onek}-kaptan-etiket`, `${k.gun} aktif günün ${gecen} günü tamam`, 'gunes')));
  }
  const xpMetni = `${s.xp} / ${s.ust} XP`;
  const gunMetni = `${s.etkinGun} / ${s.ustGun} aktif gün`;
  return el('div', { sinif: 'sv-kosullar' },
    el('div', {},
      el('div', { sinif: 'ilerleme-etiket' }, el('span', { id: `${onek}-xp-etiket`, metin: 'XP' }), el('span', { metin: xpMetni })),
      cubuk(s.xpYuzde, `${onek}-xp-etiket`, `${xpMetni}; bir sonraki seviyeye ${s.kalan} XP kaldı`)),
    el('div', {},
      el('div', { sinif: 'ilerleme-etiket' }, el('span', { id: `${onek}-gun-etiket`, metin: 'Aktif gün' }), el('span', { metin: gunMetni })),
      cubuk(s.gunYuzde, `${onek}-gun-etiket`, `${gunMetni}; bir sonraki seviyeye ${s.kalanGun} aktif gün kaldı`, 'gunes')));
}

// S50: seviye ikonu, numara ve ad, deniz, XP ve aktif gün çubukları, “bir sonraki hedef”, Seviye ve rozetler bağlantısı
function seviyeKarti(veri) {
  const s = seviyeBilgisi(veri);
  const rozetler = rozetDurumu();
  const kazanilan = rozetler.filter((r) => r.kazanildi).length;
  return el('section', { sinif: 'kart ilerleme-kart', 'aria-labelledby': 'il-seviye-baslik' },
    el('h2', { id: 'il-seviye-baslik', sinif: 'ilerleme-kart__baslik', metin: 'Seviye' }),
    el('div', { sinif: 'ilerleme-kart__seviye' },
      seviyeIkonu(s.seviye, { denizSira: s.denizSira, deniz: s.deniz, kaptan: s.kaptan?.yildiz ?? 0 }),
      el('p', { sinif: 'ilerleme-kart__deger' }, el('strong', { metin: String(s.seviye) }),
        el('span', {}, s.ad, el('span', { sinif: 'ilerleme-kart__deniz', metin: s.deniz })))),
    seviyeKosullari(s, 'il'),
    el('p', { sinif: 'ilerleme-kart__not', metin: s.hedefMetni }),
    el('a', { sinif: 'btn btn--ikincil btn--kucuk', href: '#/ilerleme/seviyeler' },
      spriteIkon('harita', 'ikon ikon--kucuk'), `Seviye yolu ve rozetler (${kazanilan} / ${rozetler.length})`));
}

function seriMesaji(s, dun) {
  if (s.seri === 0) return 'Bugün çalışınca yeni bir seri başlar.';
  if (s.bugunCalisildi) return 'Bugün çalıştın, serin sürüyor.';
  if (s.durumlar.get(dun) === 'dinlenme') return 'Dün dinlenme günündü; hakkın serini korudu.';
  return s.hak > 0
    ? 'Bugün ara verirsen bir dinlenme hakkı kullanılır, serin bozulmaz.'
    : 'Dinlenme hakkın şu an yok; bugün kısa bir çalışma serini sürdürür.';
}

const GUN_DURUMLARI = {
  calisti: 'çalıştın', dinlenme: 'dinlenme günü (hak kullanıldı)', bos: 'çalışma yok', bekliyor: 'bugün, henüz çalışma yok',
};

function seriSeridi(s) {
  const bugun = bugunAnahtari();
  return el('ol', { sinif: 'seri-serit', 'aria-label': 'Son 7 gün' }, gunListesi(7, bugun).map((g) => {
    const durum = s.durumlar.get(g) ?? (g === bugun ? 'bekliyor' : 'bos');
    return el('li', { sinif: 'seri-serit__gun', 'data-durum': durum },
      el('span', { sinif: 'seri-serit__isaret', 'aria-hidden': 'true' }, durum === 'calisti' ? spriteIkon('onay', 'ikon ikon--kucuk')
        : durum === 'dinlenme' ? spriteIkon('ay', 'ikon ikon--kucuk') : null),
      el('span', { sinif: 'seri-serit__ad', 'aria-hidden': 'true', metin: GUN_KISA.format(tarih(g)) }),
      el('span', { sinif: 'ekran-okuyucu', metin: `${tarihMetni(g, UZUN)}: ${GUN_DURUMLARI[durum]}` }));
  }));
}

function seriKarti() {
  const s = seriDurumu();
  const dun = gunKaydir(bugunAnahtari(), -1);
  return el('section', { sinif: 'kart ilerleme-kart', 'aria-labelledby': 'il-seri-baslik' },
    el('h2', { id: 'il-seri-baslik', sinif: 'ilerleme-kart__baslik', metin: 'Çalışma serisi' }),
    el('p', { sinif: 'ilerleme-kart__deger' }, el('strong', { metin: String(s.seri) }), el('span', { metin: 'gün' })),
    seriSeridi(s),
    el('p', { sinif: 'ilerleme-kart__not', metin: seriMesaji(s, dun) }),
    el('p', { sinif: 'ilerleme-kart__alt' },
      el('span', {}, spriteIkon('ay', 'ikon ikon--kucuk'), ` Dinlenme hakkı: ${s.hak} / ${SERI.enCokHak}`),
      el('span', { metin: `En uzun seri: ${s.enUzun} gün` })));
}

// S24: veli/öğretmenin haftalık hedefi (yoksa gösterilmez)
function haftaBilgisi(h) {
  if (!h.hedefDk) return null;
  const metin = `Bu hafta ${h.dk} / ${h.hedefDk} dk`;
  return el('div', {},
    el('div', { sinif: 'ilerleme-etiket' }, el('span', { id: 'il-hafta-etiket', metin: 'Haftalık hedef' }), el('span', { metin: `${h.dk} / ${h.hedefDk} dk` })),
    cubuk(h.yuzde, 'il-hafta-etiket', metin, 'gunes'),
    el('p', { sinif: 'ilerleme-kart__not', metin: h.tamam ? 'Bu haftanın hedefi tamam.' : 'Hafta pazartesi başlar; günlere yaymak tek günde yetiştirmekten iyidir.' }));
}

function bugunKarti() {
  const d = bugunDurumu();
  const mesaj = bugunlukMesaji(d);
  const veliDk = veliHedefi().gunlukDk; // S24: belirlendiyse öğrenci değiştiremez
  const kart = el('section', { sinif: 'kart ilerleme-kart', 'aria-labelledby': 'il-bugun-baslik' },
    el('h2', { id: 'il-bugun-baslik', sinif: 'ilerleme-kart__baslik', metin: 'Bugün' }),
    el('p', { sinif: 'ilerleme-kart__deger' }, el('strong', { metin: String(d.dk) }), el('span', { metin: `/ ${d.hedefDk} dk` })),
    el('div', { sinif: 'ilerleme-etiket' }, el('span', { id: 'il-hedef-etiket', metin: 'Günlük hedef' }), el('span', { metin: `%${d.yuzde}` })),
    cubuk(d.yuzde, 'il-hedef-etiket', `${d.hedefDk} dakikalık hedefin ${d.dk} dakikası tamam`),
    mesaj
      ? el('div', { sinif: `bildirim bildirim--${mesaj.tur}` }, el('p', {}, el('strong', { metin: `${mesaj.baslik}. ` }), mesaj.metin))
      : el('p', { sinif: 'ilerleme-kart__not', metin: d.dk === 0 ? 'Kısa bir çalışma yeterli; hedefin günde birkaç kısa tur.' : `Hedefe ${d.hedefDk - d.dk} dakika kaldı.` }),
    haftaBilgisi(haftalikDurum()),
    el('fieldset', { sinif: 'grup', disabled: !!veliDk, 'aria-describedby': veliDk ? 'il-hedef-veli' : null },
      el('legend', { metin: 'Günlük hedefim' }),
      el('div', { sinif: 'segment' }, HEDEF_SECENEKLERI.map((dk) => el('label', {},
        el('input', { type: 'radio', name: 'gunluk-hedef', value: String(dk), checked: dk === d.hedefDk,
          onchange: () => hedefDegisti(kart, dk) }),
        el('span', { metin: `${dk} dk` })))),
      veliDk && el('p', { sinif: 'alan__ipucu', id: 'il-hedef-veli', metin: `Günlük hedefini ailen ya da öğretmenin ${veliDk} dakika olarak belirledi.` })));
  return kart;
}

function hedefDegisti(kart, dk) {
  if (!gunlukHedefAyarla(dk)) { toastGoster('Hedef kaydedilemedi; yeniden dene.', { tur: 'uyari' }); return; }
  const yeni = bugunKarti();
  kart.replaceWith(yeni);
  yeni.querySelector(`input[value="${dk}"]`)?.focus();
  duyur(`Günlük hedef ${dk} dakika oldu.`);
}

// ---------- Grafikler ----------
function grafikEtiketleri(gunler, uzunDonem) {
  return {
    etiketler: gunler.map((g) => (uzunDonem ? AY_KISA : GUN_KISA).format(tarih(g))),
    uzunEtiketler: gunler.map((g) => tarihMetni(g, UZUN)),
  };
}

function olcuKarti(olcu, kayitlar, gunler, donemEtiketi, uzunDonem) {
  const { seriler, bos } = olcuSerileri(olcu, kayitlar, gunler);
  if (bos) {
    return el('div', { sinif: 'kart grafik-kart' },
      el('h3', { sinif: 'grafik-kart__bos-baslik', metin: olcu.baslik }),
      el('p', { sinif: 'bos-durum', metin: `${donemEtiketi.toLocaleLowerCase('tr-TR')} için ölçüm yok. ${olcu.bos}` }),
      el('a', { sinif: 'btn btn--hayalet btn--kucuk yazdirma-yok', href: olcu.adres, metin: olcu.adresMetni }));
  }
  const adlar = seriler.map((s) => ({ ...s, etiket: serilerinAdi(s) }));
  const ozetler = adlar.filter((s) => s.olcumGunu).map((s) => (s.olcumGunu === 1
    ? `${adlar.length > 1 ? `${s.etiket}: ` : ''}bu dönemde 1 ölçüm günü (${degerMetni(olcu, s.son)})`
    : `${adlar.length > 1 ? `${s.etiket}: ` : ''}ilk ölçüm günü ${degerMetni(olcu, s.ilk)}, son ölçüm günü ${degerMetni(olcu, s.son)}`));
  const { etiketler, uzunEtiketler } = grafikEtiketleri(gunler, uzunDonem);
  return el('div', { sinif: 'kart grafik-kart' },
    cizgiGrafik({
      baslik: olcu.baslik, aciklama: olcu.aciklama, birim: olcu.birim, yuzde: !!olcu.yuzde, etiketler, uzunEtiketler,
      seriler: adlar, ozet: `${olcu.baslik}, ${donemEtiketi.toLocaleLowerCase('tr-TR')}: ${ozetler.join('; ')}.`,
    }),
    el('p', { sinif: 'grafik-kart__not', metin: `${ozetler.join('. ')}.` }));
}

function grafikleriCiz(alan, kayitlar) {
  const d = DONEMLER[donem];
  const gunler = gunListesi(d.gun);
  alan.replaceChildren(...OLCULER.map((o) => olcuKarti(o, kayitlar, gunler, d.etiket, d.gun > 7)));
}

function grafikBolumu(kayitlar) {
  const baslik = el('h2', { id: 'il-grafik-baslik', metin: 'Gelişim grafikleri' });
  if (!kayitlar.length) {
    return el('section', { sinif: 'yigin', 'aria-labelledby': 'il-grafik-baslik', style: '--yigin-bosluk: var(--b-3)' }, baslik,
      el('div', { sinif: 'bos-durum ilerleme-bos' },
        el('p', { metin: 'Henüz kayıtlı bir çalışman yok. İlk egzersizini bitirdiğinde okuma, anlama, dikkat ve hafıza grafiklerin burada oluşmaya başlar.' }),
        el('a', { sinif: 'btn btn--birincil', href: '#/egzersizler', metin: 'Egzersizlere göz at' })));
  }
  const alan = el('div', { sinif: 'grafik-izgara' });
  const secim = el('fieldset', { sinif: 'grup donem-secimi' },
    el('legend', { sinif: 'ekran-okuyucu', metin: 'Dönem' }),
    el('div', { sinif: 'segment' }, Object.entries(DONEMLER).map(([ad, d]) => el('label', {},
      el('input', { type: 'radio', name: 'il-donem', value: ad, checked: ad === donem,
        onchange: () => { donem = ad; grafikleriCiz(alan, kayitlar); duyur(`${d.etiket} gösteriliyor.`); } }),
      el('span', { metin: d.etiket })))));
  grafikleriCiz(alan, kayitlar);
  return el('section', { sinif: 'yigin', 'aria-labelledby': 'il-grafik-baslik', style: '--yigin-bosluk: var(--b-3)' },
    el('div', { sinif: 'bolum-baslik ilerleme-bolum-baslik' }, baslik, secim),
    el('p', { sinif: 'soluk', metin: 'Her nokta bir günü gösterir; çalışmadığın günler boş kalır. Günden güne iniş çıkışlar olağandır, uzun dönemdeki yöne bak.' }),
    alan);
}

// ---------- Rozetler (S50: sayfası #/ilerleme/seviyeler; veli raporu da kullanır) ----------
// S60: rozet altıgen çerçevede (seviye ikonları yuvarlak; karışmasın). Çerçeve rengi kademeden (tokens.css --rz-*), son seviyenin rozeti ışıltılı (S60-d3).
// Kilitli rozet kesik çizgili gri altıgen, kendi ikonu soluk (kazanılınca tarih yazılır; durum yalnız renkle gösterilmez)
const SVG_NS = 'http://www.w3.org/2000/svg';
/** Sivri tepeli düzgün altıgenin köşeleri (viewBox 0 0 100 100, merkez 50 50) (saf) */
export function altigenNoktalari(r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}
function svgEl(ad, oz = {}) {
  const d = document.createElementNS(SVG_NS, ad);
  for (const [k, v] of Object.entries(oz)) d.setAttribute(k, v);
  return d;
}
// S60-d3: kazanılmış doruk rozetinde (Denizlerin Hâkimi) çerçeve SVG’de değil: arkadaki .rozet-altigen__isik (CSS conic-gradient, altıgen kırpılmış,
// yavaş döner; hareketi azaltta durur); SVG yalnız iç altıgeni çizer. Renkleri yalnız bu rozette (tokens.css --rz-doruk-*), altın ya da kademe rengi yok
function rozetCercevesi(r) {
  const svg = svgEl('svg', { class: 'rozet-altigen__cerceve', viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' });
  if (!(r.doruk && r.kazanildi)) {
    svg.append(svgEl('polygon', { class: 'rozet-altigen__kenar', points: altigenNoktalari(47) }),
      svgEl('polygon', { class: 'rozet-altigen__dis', points: altigenNoktalari(43) }));
  }
  svg.append(svgEl('polygon', { class: 'rozet-altigen__ic', points: altigenNoktalari(35) }));
  return svg;
}
function altigen(r) {
  return el('span', { sinif: 'rozet-altigen', 'data-kademe': r.doruk ? 'doruk' : String(r.kademe ?? 1), 'aria-hidden': 'true' },
    r.doruk && r.kazanildi && el('span', { sinif: 'rozet-altigen__isik' }), rozetCercevesi(r), spriteIkon(r.ikon, 'ikon rozet-altigen__ikon'));
}
function rozetKarti(r, { kademeYaz = false } = {}) {
  const kademe = ROZET_KADEMELERI.find((k) => k.no === r.kademe);
  return el('li', { sinif: `madalya rozet-karti${r.kazanildi ? '' : ' madalya--kilitli'}` },
    altigen(r),
    el('span', { sinif: 'rozet-karti__ad' }, r.kazanildi ? null : el('span', { sinif: 'ekran-okuyucu', metin: 'Henüz kazanılmadı: ' }), r.ad),
    kademeYaz && kademe && el('span', { sinif: 'rozet-karti__kademe', metin: r.doruk ? 'En nadir' : kademe.ad }),
    el('span', { sinif: 'rozet-karti__olcut', metin: r.olcut }),
    r.kazanildi && el('span', { sinif: 'rozet-karti__tarih', metin: tarihMetni(r.kazanildi, AY_KISA) }));
}
const kademeAdi = (r) => (r.doruk ? 'En nadir' : ROZET_KADEMELERI.find((k) => k.no === r.kademe)?.ad ?? '');


// S60-d: dar alanda (telefon) yana kaydırma yok: sırada 7 küçük altıgen yan yana (adsız), dokunulan rozetin ayrıntısı sıranın altında açılır
function rozetDetayi(detay, r) {
  detay.classList.toggle('madalya--kilitli', !r.kazanildi);
  detay.replaceChildren(altigen(r),
    el('div', { sinif: 'rozet-detay__metin' },
      el('strong', { sinif: 'rozet-detay__ad', metin: r.ad }),
      el('span', { sinif: 'rozet-karti__kademe', metin: kademeAdi(r) }),
      el('span', { sinif: 'rozet-karti__olcut', metin: r.olcut }),
      r.kazanildi ? el('span', { sinif: 'rozet-karti__tarih', metin: `Kazanıldı: ${tarihMetni(r.kazanildi, AY_KISA)}` })
        : el('span', { sinif: 'rozet-detay__henuz', metin: 'Henüz kazanılmadı' })));
}
function darSira(k, sira, baslik) {
  const detayId = `rozet-detay-${k.no}`;
  const detay = el('div', { sinif: 'rozet-detay madalya', id: detayId, hidden: true });
  const dugmeler = sira.map((r) => el('button', {
    type: 'button', sinif: `rozet-petek__dugme${r.kazanildi ? '' : ' madalya--kilitli'}`, 'aria-expanded': 'false', 'aria-controls': detayId,
    'aria-label': `${r.ad}${r.kazanildi ? '' : ', henüz kazanılmadı'}`,
    onclick: (o) => {
      const d = o.currentTarget;
      const acik = d.getAttribute('aria-expanded') === 'true';
      dugmeler.forEach((x) => x.setAttribute('aria-expanded', 'false'));
      if (acik) { detay.hidden = true; return; }
      d.setAttribute('aria-expanded', 'true');
      rozetDetayi(detay, r);
      detay.hidden = false;
    },
  }, altigen(r)));
  return el('div', { sinif: 'rozet-sira', 'data-kademe': String(k.no) },
    el('h3', { sinif: 'rozet-sira__baslik' }, ...baslik),
    el('ul', { sinif: 'rozet-petek' }, dugmeler.map((d) => el('li', {}, d))),
    detay);
}

/** S60: kilitliler açıkken 4 sıra (kademe başına 7 rozet). S60-d: iki düzen birlikte kurulur, CSS kap sorgusuyla biri görünür:
 *  geniş alanda kartlar (ad, ölçüt, tarih), dar alanda altıgen peteği + dokununca ayrıntı. Veli raporunda yalnız kazanılanlar, düz liste ve kademe yazılı */
export function rozetListesi(rozetler, { kilitliler = true } = {}) {
  if (!kilitliler) return el('ul', { sinif: 'rozet-izgara' }, rozetler.filter((r) => r.kazanildi).map((r) => rozetKarti(r, { kademeYaz: true })));
  const siralar = ROZET_KADEMELERI.map((k) => ({ k, sira: rozetler.filter((r) => (r.kademe ?? 1) === k.no) })).filter((x) => x.sira.length);
  const baslik = (k, sira) => [`${k.no}. sıra · ${k.ad}`, el('span', { sinif: 'rozet-sira__sayi', metin: ` (${sira.filter((r) => r.kazanildi).length} / ${sira.length})` })];
  return el('div', { sinif: 'rozet-siralar' },
    el('div', { sinif: 'rozet-siralar__genis' }, siralar.map(({ k, sira }) => el('div', { sinif: 'rozet-sira', 'data-kademe': String(k.no) },
      el('h3', { sinif: 'rozet-sira__baslik' }, ...baslik(k, sira)),
      el('ul', { sinif: 'rozet-izgara rozet-izgara--sira' }, sira.map((r) => rozetKarti(r)))))),
    el('div', { sinif: 'rozet-siralar__dar' }, el('p', { sinif: 'soluk rozet-siralar__ipucu', metin: 'Ölçütünü görmek için bir rozete dokun.' }),
      siralar.map(({ k, sira }) => darSira(k, sira, baslik(k, sira)))));
}

export function rozetBolumu() {
  const rozetler = rozetDurumu();
  const kazanilan = rozetler.filter((r) => r.kazanildi).length;
  return el('section', { sinif: 'yigin', 'aria-labelledby': 'il-rozet-baslik', style: '--yigin-bosluk: var(--b-3)' },
    el('div', { sinif: 'bolum-baslik' }, el('h2', { id: 'il-rozet-baslik', metin: `Rozetler (${kazanilan} / ${rozetler.length})` })),
    el('p', { sinif: 'soluk', metin: kazanilan
      ? 'Her rozet bir alışkanlığı ya da kendi sonucundaki bir adımı gösterir.'
      : 'Henüz rozetin yok. İlk çalışmanı bitirince ilk rozetin gelir; her rozetin bir ölçütü var.' }),
    rozetListesi(rozetler));
}

// S50: arayüzde yine XP (kullanıcı kararı); seviye-yolu.js de kullanır
export function nasilIsler() {
  return el('details', { sinif: 'kart ilerleme-nasil' },
    el('summary', { metin: 'XP, seviye ve seri nasıl işler?' }),
    el('ul', {},
      el('li', { metin: `Bitirdiğin her tur ${XP.tur} XP (${XP.kisaTurSn} saniyeden kısa turlar ${XP.kisaTur} XP), çalıştığın her dakika ${XP.dakika} XP getirir (tur başına en çok ${XP.enCokDakika} dakika). Okumada anlama %${XP.anlamaEsigi} ve üstündeyse +${XP.anlama} XP.` }),
      el('li', { metin: `Günün ilk çalışması +${XP.ilkCalisma} XP, günlük hedefini tamamladığın gün bir kez +${XP.hedefBonusu} XP, haftada ${XP.haftaGun} gün çalıştığında bir kez +${XP.haftaBonusu} XP.` }),
      el('li', { metin: `Günün ilk ${XP.tamDk} dakikası tam XP getirir; sonra azalır, ${XP.azDk} dakikadan sonra çok azdır. Aynı çalışmayı aynı gün çok kez tekrarlamak da daha az XP getirir. Kısa ve düzenli çalışmak yeterli.` }),
      el('li', { metin: `Bir sonraki seviye için iki şey birlikte gerekir: XP ve aktif gün. Aktif gün, en az ${seviyeTablosu().etkinGun.enAzDk} dakika çalıştığın ya da en az ${seviyeTablosu().etkinGun.enAzEtkinlik} çalışmayı bitirdiğin gündür. Ulaştığın seviye hiç düşmez; ara verirsen kaldığın yerden sürer.` }),
      el('li', { metin: `${seviyeTablosu().seviyeler.length}. seviyeden sonra her ${seviyeTablosu().kaptanYildizi.gun} aktif günde bir Kaptan Yıldızı kazanırsın.` }),
      el('li', { metin: `Seri, çalıştığın ardışık günleri sayar. Başta ${SERI.baslangicHak} dinlenme hakkın var; her ${SERI.hakIcinGun} çalışma gününde bir hak daha kazanırsın (en çok ${SERI.enCokHak}). Çalışmadığın bir günde hak varsa serin bozulmaz.` })));
}

// S35b: kurs karnesi (kurs varsa; sürerken “ilk gün ve bugün”, bitince “ilk gün ve son gün”)
function karneKarti(p, kayitlar) {
  const plan = kursVerisi(p.id);
  return plan ? karneBolumu({ plan, profil: p, kayitlar, bosBaglanti: true, id: 'il-karne-baslik' }) : null;
}

// S35c: “Bugünün Görevi”ndeki “Kurs karnen” bağlantısı (#/ilerleme?bolum=karne): çizimden sonra karne başlığına kaydırır ve odaklar
function karneyeGit(kap) {
  const baslik = kap.querySelector('#il-karne-baslik');
  if (!baslik) return;
  baslik.tabIndex = -1;
  requestAnimationFrame(() => {
    baslik.scrollIntoView({ block: 'start', behavior: hareketAzaltilmisMi() ? 'auto' : 'smooth' });
    baslik.focus({ preventScroll: true });
  });
}

// S57-d3: Seviye testi bağlantısı (ana sayfadaki Testler kartı kalktı); Veli raporu bölümüyle aynı biçim, durum yazısıyla
function testBaglantisi(p) {
  if (!sinifaUygunMu('testler', p.sinif)) return null;
  const o = testDurumOzeti(p.id);
  return el('section', { sinif: 'kart ilerleme-rapor-karti', 'aria-labelledby': 'il-test-baslik' },
    el('div', {}, el('h2', { id: 'il-test-baslik', metin: 'Seviye testi' }),
      el('p', { sinif: 'soluk' }, el('strong', { metin: o.etiket }), ` · ${o.metin}`)),
    el('a', { sinif: 'btn btn--ikincil', href: '#/testler' }, spriteIkon('test', 'ikon'), o.dugme));
}

/** #/ilerleme. S35c: sorgu.bolum === 'karne' ise kurs karnesine gider */
export function ilerlemeSayfasiCiz(kap, sorgu = {}) {
  document.documentElement.classList.remove(YAZDIR_SINIFI);
  const ust = sayfaUst('İlerleme', 'Gelişimin yalnızca kendi geçmişinle karşılaştırılır.');
  const p = etkinProfil();
  if (!p) {
    kap.replaceChildren(ust, el('p', { sinif: 'bos-durum', metin: 'İlerlemeni görmek için önce bir profil oluştur.' }));
    return;
  }
  const veri = ilerlemeVerisi(p.id);
  const kayitlar = kayitlariGetir(p.id);
  kap.replaceChildren(...[ust,
    el('div', { sinif: 'ilerleme-ozet' }, seviyeKarti(veri), seriKarti(), bugunKarti()),
    grafikBolumu(kayitlar),
    karneKarti(p, kayitlar),
    testBaglantisi(p), // S57-d3
    el('section', { sinif: 'kart ilerleme-rapor-karti', 'aria-labelledby': 'il-rapor-baslik' },
      el('div', {}, el('h2', { id: 'il-rapor-baslik', metin: 'Veli raporu' }),
        el('p', { sinif: 'soluk', metin: `Son ${RAPOR_GUN} günün özeti; yazdırılabilir ya da PDF olarak kaydedilebilir.` })),
      el('a', { sinif: 'btn btn--ikincil', href: '#/ilerleme/rapor' }, spriteIkon('test', 'ikon'), 'Raporu aç')),
    nasilIsler()].filter(Boolean)); // S35b: kurs yoksa karne bölümü yok
  if (sorgu?.bolum === 'karne') karneyeGit(kap);
}

// ---------- Veli raporu ----------
/** S24: Veli/Öğretmen alanı ek bölümlerinde de kullanılır */
export function raporTablosu(baslik, sutunlar, satirlar) {
  return el('div', { sinif: 'rapor-tablo-kap' }, el('table', { sinif: 'rapor-tablo' },
    el('caption', { metin: baslik }),
    el('thead', {}, el('tr', {}, sutunlar.map((s) => el('th', { scope: 'col', metin: s })))),
    el('tbody', {}, satirlar.map(([ilk, ...diger]) => el('tr', {}, el('th', { scope: 'row', metin: ilk }), diger.map((v) => el('td', { metin: String(v) })))))));
}

const AILE_NOTLARI = [
  'Bu rapor yalnızca bu cihazdaki çalışmalardan hazırlanır; bir sınav sonucu ya da tanı değildir.',
  'Günde 10-20 dakikalık kısa ve düzenli çalışma, seyrek ve uzun çalışmadan genellikle daha yararlıdır.',
  'Hızdan önce anlamaya bakın: uygulama, anlama %70’in altındayken okuma hızını artırmaz.',
  'Çocuğunuzu başkalarıyla değil, kendi önceki sonuçlarıyla karşılaştırın; sonuçtan çok çabayı ve düzeni takdir edin.',
  'Tek günlük düşüşler olağandır (yorgunluk, metnin zorluğu). Birkaç haftalık yöne bakmak daha anlamlıdır.',
];

/**
 * #/ilerleme/rapor. S24: { profil (vars. etkin profil), geriAdres, geriMetni, ekBolumler [Node] } ile Veli/Öğretmen alanı
 * başka bir profilin raporunu çizer; ek bölümler rozetlerin önüne eklenir.
 */
export function ilerlemeRaporuCiz(kap, { profil = etkinProfil(), geriAdres = '#/ilerleme', geriMetni = 'İlerlemeye dön', ekBolumler = [] } = {}) {
  document.documentElement.classList.add(YAZDIR_SINIFI);
  const geri = el('a', { sinif: 'btn btn--hayalet btn--kucuk geri-baglanti yazdirma-yok', href: geriAdres },
    spriteIkon('ok-sag', 'ikon ikon--kucuk ikon--ters'), geriMetni);
  const p = profil;
  if (!p) {
    kap.replaceChildren(geri, el('p', { sinif: 'bos-durum', metin: 'Rapor için önce bir profil oluştur.' }));
    return;
  }
  const bugun = bugunAnahtari();
  const gunler = gunListesi(RAPOR_GUN, bugun);
  const veri = ilerlemeVerisi(p.id);
  const kayitlar = kayitlariGetir(p.id);
  const ozet = donemOzeti(veri, kayitlar, gunler);
  const seri = seriDurumu(p.id);
  const sev = seviyeBilgisi(veri);
  const donemMetni = `${tarihMetni(gunler[0])} – ${tarihMetni(bugun)}`;

  const parcalar = [
    geri,
    el('header', { sinif: 'rapor-ust' },
      el('div', {},
        el('h1', { metin: 'Veli raporu' }),
        el('p', { sinif: 'rapor-ust__kim', metin: `${p.takmaAd}, ${p.sinif}. sınıf` }),
        el('p', { sinif: 'soluk', metin: `Dönem: ${donemMetni} (son ${RAPOR_GUN} gün). Hazırlanma: ${tarihMetni(bugun)}.` })),
      el('button', { type: 'button', sinif: 'btn btn--birincil yazdirma-yok', onclick: () => window.print() }, spriteIkon('indir', 'ikon'), 'Yazdır')),
  ];

  if (!ozet.calisilanGun) {
    parcalar.push(el('p', { sinif: 'bos-durum', metin: `Son ${RAPOR_GUN} günde kayıtlı bir çalışma yok. Çalışmalar yapıldıkça bu rapor kendiliğinden dolar.` }));
  } else {
    parcalar.push(raporTablosu('Genel bakış', ['Bilgi', 'Değer'], [
      ['Çalışılan gün', `${ozet.calisilanGun} / ${RAPOR_GUN}`],
      ['Toplam çalışma süresi', `${ozet.toplamDk} dk`],
      ['Çalışılan gün başına ortalama', `${ozet.ortDk} dk`],
      ['Günlük hedefin tutulduğu gün', `${ozet.hedefGun} (hedef şu an ${veri.gunlukHedefDk} dk)`],
      ['Şu anki çalışma serisi', `${seri.seri} gün (en uzun ${seri.enUzun} gün)`],
      ['Seviye', `${sev.seviye}, ${sev.ad}, ${sev.deniz} (${veri.xp} XP, ${sev.etkinGun} aktif gün${sev.kaptan?.yildiz ? `, ${sev.kaptan.yildiz} Kaptan Yıldızı` : ''})`],
    ]));
    const alanSatirlari = Object.entries(ozet.alanlar).sort((a, b) => b[1].sn - a[1].sn)
      .map(([m, a]) => [modulBilgisi(m)?.baslik ?? m, a.oturum, `${Math.round(a.sn / 60)} dk`]);
    if (alanSatirlari.length) parcalar.push(raporTablosu('Alanlara göre çalışma', ['Alan', 'Tur', 'Süre'], alanSatirlari));

    const olcuSatirlari = [];
    const grafikler = [];
    const { etiketler, uzunEtiketler } = grafikEtiketleri(gunler, true);
    for (const o of OLCULER) {
      const { seriler, bos } = olcuSerileri(o, kayitlar, gunler);
      const adlar = seriler.map((s) => ({ ...s, etiket: serilerinAdi(s) }));
      adlar.forEach((s) => olcuSatirlari.push([adlar.length > 1 ? `${o.baslik}: ${s.etiket}` : o.baslik,
        degerMetni(o, s.ilk), degerMetni(o, s.son), s.olcumGunu]));
      if (!bos) {
        grafikler.push(el('div', { sinif: 'kart grafik-kart' }, cizgiGrafik({
          baslik: o.baslik, aciklama: o.aciklama, birim: o.birim, yuzde: !!o.yuzde, etiketler, uzunEtiketler, seriler: adlar,
          ozet: `${o.baslik}, son ${RAPOR_GUN} gün: ${adlar.filter((s) => s.olcumGunu).map((s) => `${s.etiket} ilk ${degerMetni(o, s.ilk)}, son ${degerMetni(o, s.son)}`).join('; ')}.`,
        })));
      }
    }
    parcalar.push(raporTablosu('Ölçümler (günlük değerler)', ['Ölçü', 'İlk ölçüm günü', 'Son ölçüm günü', 'Ölçüm günü'], olcuSatirlari),
      el('p', { sinif: 'alan__ipucu', metin: 'Okuma ve dikkat için günün ortalaması, hafıza için günün en uzun dizisi alınır. Ölçüm günü az olan satırlar henüz bir eğilim göstermez.' }));
    if (grafikler.length) {
      parcalar.push(el('section', { sinif: 'yigin', 'aria-labelledby': 'rapor-grafik-baslik', style: '--yigin-bosluk: var(--b-3)' },
        el('h2', { id: 'rapor-grafik-baslik', metin: 'Grafikler' }), el('div', { sinif: 'grafik-izgara' }, grafikler)));
    }
  }

  parcalar.push(...ekBolumler.filter(Boolean));

  const rozetler = rozetDurumu(p.id);
  const kazanilan = rozetler.filter((r) => r.kazanildi);
  parcalar.push(el('section', { sinif: 'yigin', 'aria-labelledby': 'rapor-rozet-baslik', style: '--yigin-bosluk: var(--b-3)' },
    el('h2', { id: 'rapor-rozet-baslik', metin: `Kazanılan rozetler (${kazanilan.length} / ${ROZETLER.length})` }),
    kazanilan.length ? rozetListesi(rozetler, { kilitliler: false }) : el('p', { sinif: 'soluk', metin: 'Henüz kazanılan rozet yok.' })));

  parcalar.push(el('section', { sinif: 'kart rapor-notlar', 'aria-labelledby': 'rapor-not-baslik' },
    el('h2', { id: 'rapor-not-baslik', metin: 'Aileler için notlar' }),
    el('ul', {}, AILE_NOTLARI.map((n) => el('li', { metin: n })))));
  kap.replaceChildren(...parcalar);
}

/** Sayfadan çıkınca yazdırma sınıfı kaldırılır */
export function ilerlemeSayfasiniKapat() {
  document.documentElement.classList.remove(YAZDIR_SINIFI);
}
