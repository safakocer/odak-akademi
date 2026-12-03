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

/**
 * Harita ölçüleri (SVG birimi). S59-d2: genişlik haritanın sayfadaki alanına göre (420-1000 birim; alan / 1,1), böylece adalar her
 * ekranda aşağı yukarı aynı boyda kalır (yaklaşık 1-1,1 kat), geniş ekranda harita genişler ve adalar iki yana daha çok açılır.
 * HARITA en dar (telefon) ölçüdür.
 */
export function haritaOlcusu(alanGenisligi) {
  const genislik = Math.round(Math.min(1000, Math.max(420, (alanGenisligi || 0) / 1.1)) / 10) * 10;
  const t = (genislik - 420) / 580;
  return Object.freeze({
    genislik, aralik: Math.round(210 + 40 * t), ust: 300, alt: 130,
    kenar: Math.round(108 + 32 * t), genlik: Math.round(100 + 220 * t), olcek: 0.95, limanOlcek: 1.1,
  });
}
export const HARITA = haritaOlcusu(0);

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
export const haritaYuksekligi = (toplam, o = HARITA) => o.ust + o.alt + (toplam - 1) * o.aralik;

/** Adanın merkezi: 1. gün en altta, son gün en üstte; adalar sırayla sola ve sağa geçer (zikzak), günün tohumuyla biraz kayık */
export function adaKonumu(gun, toplam, o = HARITA) {
  const { genislik, aralik, alt, genlik, kenar } = o;
  const i = gun - 1;
  const y = haritaYuksekligi(toplam, o) - alt - i * aralik;
  const yon = i % 2 === 0 ? -1 : 1;
  const x = genislik / 2 + yon * genlik * (0.82 + 0.18 * tohumluRastgele(gun)());
  return { x: Math.round(Math.min(genislik - kenar, Math.max(kenar, x))), y };
}

/** Kayığın yanaştığı nokta: limanda iskelenin ucu, öbür adalarda haritanın ortasına bakan kıyı */
export function iskeleNoktasi(gun, toplam, o = HARITA) {
  const { x, y } = adaKonumu(gun, toplam, o);
  if (gun === toplam) return { x: x + (x > o.genislik / 2 ? -64 : 64), y: y + 22 };
  return { x: x + (x > o.genislik / 2 ? -46 : 46), y: y - 6 };
}

/**
 * Önceki günün iskelesinden bu günün iskelesine rota (SVG yol tanımı). S59-d3: düz çizgi yerine doğal kıvrım: iki kübik parça,
 * yolun ortasında hafif S; kıvrım yönü ve genliği günün tohumundan (her rota biraz farklı, her açılışta aynı).
 */
export function rotaYolu(gun, toplam, o = HARITA) {
  const a = iskeleNoktasi(gun - 1, toplam, o);
  const b = iskeleNoktasi(gun, toplam, o);
  const r = tohumluRastgele(gun * 977 + 3);
  const dx = b.x - a.x; const dy = b.y - a.y; const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L; const ny = dx / L; // yola dik birim yön
  const w = (r() < 0.5 ? -1 : 1) * L * (0.1 + 0.06 * r()); // kıvrım genliği: yolun %10-16’sı
  const p = (t, k) => `${Math.round(a.x + dx * t + nx * k)} ${Math.round(a.y + dy * t + ny * k)}`;
  return `M${a.x} ${a.y} C${p(0.18, w * 0.9)} ${p(0.34, w)} ${p(0.5, w * 0.15)} S${p(0.82, -w * 0.8)} ${b.x} ${b.y}`;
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

/** Kurs bitişi kutlamasında balonun sırayla gösterdiği sözler. yeni: rozet bu kursta mı kazanıldı (ikinci kursta false) */
export function kutlamaSozleri(gunSayisi, { rozetAdi = 'Limana Varış', yeni = true } = {}) {
  const ilk = ['Limana hoş geldin!', `${gunSayisi} günlük yolculuğu tamamladın.`];
  const tebrik = ['Tebrikler, kaptan!', yeni ? `“${rozetAdi}” rozeti senin.` : 'Bir yolculuğu daha tamamladın.'];
  return [ilk, [`${gunSayisi} gün, ${gunSayisi} ada!`, 'Hepsini tek tek gezdin.'], tebrik, ilk];
}
