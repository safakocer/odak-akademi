// S59: Ada haritasının saf hesapları (DOM yok, içe aktarım yok). Çocuk görünümünde Akıllı Kurs’un her günü bir adadır:
// gün → ada türü, haritadaki konum, gün durumları ve sis, ertesi gün yolculuğu kararı, pusula iğnesi açısı, etiket ve duyuru metinleri.
// Gün sayısı her zaman plandan gelir (plan.gunler.length); 21 sabit yazılmaz. Çizimler ada-cizimleri.js’te, harita kurs-haritasi.js’te.

/** Ada türleri. aynalanir:false → yazılı ya da yüzlü çizim, yansıtılmaz. */
export const ADA_TURLERI = Object.freeze({
  palmiye: Object.freeze({ ad: 'Palmiye Kumsalı', aynalanir: true }),
  kale: Object.freeze({ ad: 'Kumdan Kale Koyu', aynalanir: true }),
  mercan: Object.freeze({ ad: 'Mercan Resifi', aynalanir: true }),
  marti: Object.freeze({ ad: 'Martı Tepesi', aynalanir: true }),
  orman: Object.freeze({ ad: 'Yeşil Orman Adası', aynalanir: true }),
  kaplumbaga: Object.freeze({ ad: 'Kaplumbağa Adası', aynalanir: false }),
  kaya: Object.freeze({ ad: 'Yengeç Kayalığı', aynalanir: true }),
  selale: Object.freeze({ ad: 'Şelale Adası', aynalanir: true }),
  balina: Object.freeze({ ad: 'Balina Koyu', aynalanir: false }),
  degirmen: Object.freeze({ ad: 'Yel Değirmeni Adası', aynalanir: true }),
  hamak: Object.freeze({ ad: 'Dinlenme Koyu', aynalanir: true }),
  pusula: Object.freeze({ ad: 'Pusula Adası', aynalanir: false }),
  gozcu: Object.freeze({ ad: 'Gözcü Kulesi Adası', aynalanir: true }),
  liman: Object.freeze({ ad: 'Varış Limanı', aynalanir: false }),
});

/** Ders günlerinin sırayla dönen adaları */
export const DERS_SIRASI = Object.freeze(['palmiye', 'kale', 'mercan', 'marti', 'orman', 'kaplumbaga', 'kaya', 'selale', 'balina', 'degirmen']);
const OLCUM_SIRASI = Object.freeze(['pusula', 'gozcu']);

/** Harita ölçüleri (SVG birimi) */
export const HARITA = Object.freeze({ genislik: 420, aralik: 178, ust: 300, alt: 130, genlik: 104, kenar: 100, olcek: 0.95, limanOlcek: 1.1 });

/** Plan günlerinden ada türü dizisi: son gün liman; ölçüm günleri (son gün hariç) pusula/gözcü dönüşümlü; pekiştirme hamak; ders günleri DERS_SIRASI */
export function adaSirasi(gunler) {
  let ders = 0;
  let olcum = 0;
  return gunler.map((g, i) => {
    if (i === gunler.length - 1) return 'liman';
    if (g.tur === 'olcum') return OLCUM_SIRASI[olcum++ % OLCUM_SIRASI.length];
    if (g.tur === 'pekistirme') return 'hamak';
    return DERS_SIRASI[ders++ % DERS_SIRASI.length];
  });
}

/** Tohumlu rastgele sayı üreteci (mulberry32): aynı tohum her açılışta aynı ada çizimini verir */
export function tohumluRastgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Haritanın toplam yüksekliği */
export const haritaYuksekligi = (toplam) => HARITA.ust + HARITA.alt + (toplam - 1) * HARITA.aralik;

/** Adanın merkezi: 1. gün en altta, son gün en üstte; x bir sinüs dalgası üstünde, günün tohumuyla biraz kayık */
export function adaKonumu(gun, toplam) {
  const { genislik, aralik, alt, genlik, kenar } = HARITA;
  const i = gun - 1;
  const y = haritaYuksekligi(toplam) - alt - i * aralik;
  const x = genislik / 2 + genlik * Math.sin(i * 1.22 + 0.5) + (tohumluRastgele(gun)() - 0.5) * 24;
  return { x: Math.round(Math.min(genislik - kenar, Math.max(kenar, x))), y };
}

/** Kayığın yanaştığı nokta: limanda iskelenin ucu, öbür adalarda haritanın ortasına bakan kıyı */
export function iskeleNoktasi(gun, toplam) {
  const { x, y } = adaKonumu(gun, toplam);
  if (gun === toplam) return { x: x + 64, y: y + 22 };
  return { x: x + (x > HARITA.genislik / 2 ? -46 : 46), y: y - 6 };
}

/** Önceki günün iskelesinden bu günün iskelesine rota (SVG yol tanımı) */
export function rotaYolu(gun, toplam) {
  const a = iskeleNoktasi(gun - 1, toplam);
  const b = iskeleNoktasi(gun, toplam);
  const k = HARITA.aralik * 0.6;
  return `M${a.x} ${a.y} C${a.x} ${a.y - k} ${b.x} ${b.y + k} ${b.x} ${b.y}`;
}

/**
 * Günlerin harita durumu. bugunTamam: bugünün dersleri bitti (durum.gun zaten bir sonraki güne geçti).
 * Gün bitince avatar bitmiş adada kalır, sıradaki ada sisli ve “yarın” olur; yolculuk ertesi gün girişte oynar.
 * Döner: { avatarGun, gunler: [{ gun, durum: 'tamam'|'bugun'|'yarin'|'kilitli', sisli }] }
 */
export function gunDurumlari(plan, bugunTamam) {
  const toplam = plan.gunler.length;
  if (plan.durum.bitti) return { avatarGun: toplam, gunler: plan.gunler.map((g) => ({ gun: g.gun, durum: 'tamam', sisli: false })) };
  const d = plan.durum.gun;
  const bugun = bugunTamam ? null : d;
  const yarin = bugunTamam ? d : d + 1;
  const gunler = plan.gunler.map((g) => {
    const durum = g.gun < d ? 'tamam' : g.gun === bugun ? 'bugun' : g.gun === yarin ? 'yarin' : 'kilitli';
    return { gun: g.gun, durum, sisli: (durum === 'yarin' || durum === 'kilitli') && g.gun !== toplam };
  });
  return { avatarGun: bugunTamam ? Math.max(1, d - 1) : d, gunler };
}

/**
 * Bir kursu öbürlerinden ayıran kimlik (yeni kurs başlayınca yolculuk kaydı geçersiz olur). Yeni kurs eskisini geçmişe ekler,
 * bu yüzden geçmiş sayısı yeter. Tarih kullanılmaz: deneme yardımcısı (kursGeriAl) ve ara verme tarihleri kaydırabilir.
 */
export const kursKimligi = (plan) => `kurs#${plan.gecmis?.length ?? 0}/${plan.gunler?.length ?? 0}`;

/** Ertesi gün yolculuğu oynasın mı? Yalnız aynı kursta ve avatar bir önceki gösterilen adadan bir ileri geçtiyse. */
export function yolculukKarari(kayit, kimlik, avatarGun) {
  const oynat = !!kayit && kayit.kurs === kimlik && avatarGun === kayit.sonGun + 1;
  return { oynat, nereden: oynat ? kayit.sonGun : null };
}

/** Pusula iğnesi açısı (derece; kuzey 0, saat yönünde). onceki verilirse en kısa yoldan dönecek değer döner. */
export function ibreAcisi(merkez, hedef, onceki = 0) {
  let a = Math.atan2(hedef.x - merkez.x, -(hedef.y - merkez.y)) * 180 / Math.PI;
  while (a - onceki > 180) a -= 360;
  while (a - onceki < -180) a += 360;
  return a;
}

/** Adanın altındaki etiket: { ust, alt } */
export function etiketMetni({ gun, durum, tur, son, sonuc, hedefWpm }) {
  if (durum === 'tamam') return { ust: `Gün ${gun}`, alt: sonuc ? `✓ ${sonuc.wpm} k/dk · %${sonuc.anlamaYuzde}` : '✓' };
  if (durum === 'bugun') return { ust: `Bugün · Gün ${gun}`, alt: hedefWpm ? `Hedef ${hedefWpm} k/dk` : '' };
  if (durum === 'yarin') return { ust: `Gün ${gun}`, alt: 'Yarın açılır' };
  if (son) return { ust: `Gün ${gun}`, alt: '⚓ Varış' };
  return { ust: `Gün ${gun}`, alt: { olcum: '◆ Ölçüm günü', pekistirme: '↻ Tekrar günü' }[tur] ?? '' };
}

const DURUM_OKUNUR = Object.freeze({ tamam: 'tamamlandı', bugun: 'bugün', yarin: 'yarın açılır', kilitli: 'henüz kilitli' });

/** Adanın ekran okuyucu adı */
export function adaOkunurAdi({ gun, durum, sisli, turAdi, sonuc }) {
  const ek = durum === 'tamam' && sonuc ? `, ${sonuc.wpm} kelime/dk, anlama %${sonuc.anlamaYuzde}` : '';
  return `Gün ${gun}, ${sisli ? 'henüz keşfedilmedi' : turAdi}: ${DURUM_OKUNUR[durum]}${ek}`;
}

/** Yönelme eki: “Yeşil Orman Adası’na”, “Mercan Resifi’ne” */
export function yonelme(ad) {
  const u = [...ad].reverse().find((h) => 'aeıioöuü'.includes(h));
  return ad + ('aıou'.includes(u) ? '’na' : '’ne');
}

/** Limana varış (son gün açılınca) balonu */
export const LIMAN_VARIS_SOZU = Object.freeze(['Limana vardın!', 'Son derslerini yap, birlikte kutlayalım.']);

/** Kurs bitişi kutlamasında balonun sırayla gösterdiği sözler */
export function kutlamaSozleri(gunSayisi) {
  const ilk = ['Limana hoş geldin!', `${gunSayisi} günlük yolculuğu tamamladın.`];
  return [ilk, [`${gunSayisi} gün, ${gunSayisi} ada!`, 'Hepsini tek tek gezdin.'], ['Tebrikler, kaptan!', '“Limana Varış” rozeti senin.'], ilk];
}
