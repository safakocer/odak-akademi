// Seviye sistemi hesabı (S49; saf: depo, DOM, saat ve ağ yok): 20 seviye / 4 deniz tablosu ve denetimi, etkin gün, kayıt XP’si (günlük yumuşak sınır, aynı egzersizin tekrarına azalan XP), günün ilk çalışması ve haftada 5 gün ek XP’si, seviye durumu (asla düşmez), Kaptan Yıldızı, “bir sonraki hedef” metni. S50: arayüzde “puan” yerine yine XP (kullanıcı kararı; dosyada alan adı puan kalır), seviyenin bir cümlelik açıklaması (aciklama), XP ve etkin gün ilerlemesi ayrı (xpYuzde, gunYuzde)
// Eşikler ve adlar data/seviyeler.json’dadır (motivasyon.js veri-yukle.js ile okur); dosya bozuksa VARSAYILAN_TABLO. Puan formülü bu dosyada (PUAN).

export const SEVIYE_SAYISI = 20;
export const DENIZ_SAYISI = 4;
export const AD_SINIRI = Object.freeze([2, 30]); // seviye ve deniz adı karakter sınırı
export const ACIKLAMA_SINIRI = Object.freeze([10, 120]); // S50: seviyenin isteğe bağlı bir cümlelik açıklaması (karakter)

/**
 * Puan formülü (S20 XP’sinin devamı; kayıtta alan adı yine xp):
 * tur 5 (20 sn altı 1) + çalışılan her dakika 2 (tur başına en çok 10 dk) + anlama %70 ve üstü 5;
 * bu üçü günün yumuşak sınırıyla (25 dk’ya kadar tam, 25-40 dk arası azalır, 40 dk sonra %10) ve aynı egzersizin aynı gündeki tekrarıyla (1, 1, 0,75, 0,5, sonra 0,25) çarpılır.
 * Ek puanlar çarpılmaz: günün ilk çalışması 10 (20 sn ve üstü ilk tur), günlük hedef bir kez 20, haftanın 5. etkin günü bir kez 30 (hafta pazartesi başlar).
 * gunlukGuvenlik: hiçbir günde aşılmayan üst sınır (yumuşak sınırla pratikte ulaşılmaz).
 */
export const PUAN = Object.freeze({
  tur: 5, kisaTur: 1, kisaTurSn: 20, dakika: 2, enCokDakika: 10, anlama: 5, anlamaEsigi: 70,
  hedefBonusu: 20, ilkCalisma: 10, haftaBonusu: 30, haftaGun: 5,
  yumusak: Object.freeze({ tamDk: 25, azDk: 40, enAzCarpan: 0.1 }),
  tekrar: Object.freeze([1, 1, 0.75, 0.5, 0.25]),
  gunlukGuvenlik: 250,
});

// Kod içi varsayılan tablo (data/seviyeler.json ile aynı). Puan eşiği = 40 × etkin gün eşiği:
// günde ~10 dk çalışan öğrenci günde 45-50, ~15-20 dk çalışan 80-100 puan alır; yani düzenli çalışanda eşiği etkin gün belirler,
// puan eşiği yalnız çok kısa geçen günlerin üst üste birikmesini yavaşlatır.
const AD_GUN = [
  ['Kıyı Gözcüsü', 0], ['İskele Çırağı', 1], ['Düğüm Çırağı', 2], ['Sandal Kürekçisi', 4], ['Martı Dostu', 6],
  ['Pusula Okuyucusu', 9], ['Rüzgâr Yakalayan', 12], ['Direk Gözcüsü', 16], ['Genç Dümenci', 20], ['Rota Çizeri', 24],
  ['Dalga Aşan', 29], ['Tayfa Başı', 34], ['Deniz Haritacısı', 39], ['Akıntı Ustası', 45], ['Yıldız Okuyucu', 51],
  ['Okyanus Kâşifi', 57], ['Fener Bekçisi', 63], ['Ufuk Yolcusu', 70], ['Usta Denizci', 77], ['Bilge Kaptan', 85],
];
// S50: seviye yolundaki bir cümlelik açıklamalar (dosyada yoksa aynı numaranın açıklaması buradan)
export const SEVIYE_ACIKLAMALARI = Object.freeze([
  'Yolculuk kıyıda başlar; ilk adım merak etmektir.',
  'İskeleye vardın; kısa çalışmalar yolu açar.',
  'Düğüm atmayı öğreniyorsun; her gün bir ilmek daha.',
  'Küreklere geçtin; düzenli çekiş sandalı ilerletir.',
  'Martılar sana eşlik ediyor; Kıyı’nın son seviyesi.',
  'Limana girdin; pusula yönünü bulmana yardım eder.',
  'Yelkenini rüzgâra açmayı öğreniyorsun.',
  'Direğin tepesinden daha uzağı görüyorsun.',
  'Dümen artık sende; rotayı sen tutuyorsun.',
  'Haritaya kendi rotanı çiziyorsun; Liman’ın son seviyesi.',
  'Açık denizdesin; dalgalar seni yavaşlatsa da durdurmaz.',
  'Gemide düzeni sen kuruyorsun; alışkanlıkların güçleniyor.',
  'Geçtiğin denizleri haritaya işliyorsun.',
  'Akıntıyı okuyup ondan yararlanmayı biliyorsun.',
  'Gece yönünü yıldızlardan buluyorsun; Açık Deniz’in son seviyesi.',
  'Okyanustasın; sabırla sürdürülen uzun bir yolculuk.',
  'Fenerin ışığını yakıyorsun; yolunu kendin aydınlatıyorsun.',
  'Ufka doğru adım adım ilerliyorsun.',
  'Deneyimin her çalışmanda görünüyor.',
  'Bütün denizleri geçtin; şimdi sırada Kaptan Yıldızları var.',
]);
export const VARSAYILAN_VERI = Object.freeze({
  surum: 1,
  aciklama: 'Seviye adları, açıklamaları ve eşikleri (S49; S50: açıklama). Bir seviyeye geçmek için iki koşul birlikte gerekir: XP eşiği (puan alanı) ve etkin gün eşiği. Seviye hiç düşmez.',
  etkinGun: { enAzDk: 10, enAzEtkinlik: 2 },
  kaptanYildizi: { gun: 20 },
  denizler: [
    { ad: 'Kıyı', seviyeler: [1, 5] }, { ad: 'Liman', seviyeler: [6, 10] },
    { ad: 'Açık Deniz', seviyeler: [11, 15] }, { ad: 'Okyanus', seviyeler: [16, 20] },
  ],
  seviyeler: AD_GUN.map(([ad, gun], i) => ({ no: i + 1, ad, aciklama: SEVIYE_ACIKLAMALARI[i], puan: gun * 40, gun })),
});

const tamSayiMi = (v, en, enCok) => Number.isInteger(v) && v >= en && v <= enCok;
const adGecerli = (s) => typeof s === 'string' && s.trim() === s && [...s].length >= AD_SINIRI[0] && [...s].length <= AD_SINIRI[1];
const aciklamaGecerli = (s) => typeof s === 'string' && s.trim() === s && [...s].length >= ACIKLAMA_SINIRI[0] && [...s].length <= ACIKLAMA_SINIRI[1];

/** data/seviyeler.json denetimi → [hata metni] (boş = geçerli). Panel ve uygulama aynı kuralı kullanır */
export function seviyeTablosuDenetle(v) {
  const h = [];
  if (!v || typeof v !== 'object' || Array.isArray(v)) return ['dosya bir nesne olmalı'];
  if (v.surum !== 1) h.push('surum 1 olmalı');
  if (!tamSayiMi(v.etkinGun?.enAzDk, 1, 60)) h.push('etkinGun.enAzDk 1-60 arası tam sayı olmalı');
  if (!tamSayiMi(v.etkinGun?.enAzEtkinlik, 1, 10)) h.push('etkinGun.enAzEtkinlik 1-10 arası tam sayı olmalı');
  if (!tamSayiMi(v.kaptanYildizi?.gun, 5, 60)) h.push('kaptanYildizi.gun 5-60 arası tam sayı olmalı');
  const s = v.seviyeler;
  if (!Array.isArray(s) || s.length !== SEVIYE_SAYISI) {
    h.push(`seviyeler ${SEVIYE_SAYISI} öğeli bir liste olmalı`);
  } else {
    const adlar = new Set();
    s.forEach((x, i) => {
      const y = `seviyeler[${i}]`;
      if (!x || typeof x !== 'object') { h.push(`${y} nesne olmalı`); return; }
      if (x.no !== i + 1) h.push(`${y}.no ${i + 1} olmalı`);
      if (!adGecerli(x.ad)) h.push(`${y}.ad ${AD_SINIRI[0]}-${AD_SINIRI[1]} karakter olmalı (baş ve sonda boşluk yok)`);
      else if (adlar.has(x.ad.toLocaleLowerCase('tr-TR'))) h.push(`${y}.ad başka bir seviyede de var`);
      else adlar.add(x.ad.toLocaleLowerCase('tr-TR'));
      if (x.aciklama !== undefined && !aciklamaGecerli(x.aciklama)) h.push(`${y}.aciklama ${ACIKLAMA_SINIRI[0]}-${ACIKLAMA_SINIRI[1]} karakter olmalı (baş ve sonda boşluk yok)`); // S50: isteğe bağlı
      if (!tamSayiMi(x.puan, 0, 100000)) h.push(`${y}.puan 0 ya da daha büyük tam sayı olmalı`);
      if (!tamSayiMi(x.gun, 0, 2000)) h.push(`${y}.gun 0 ya da daha büyük tam sayı olmalı`);
      if (i === 0 && (x.puan !== 0 || x.gun !== 0)) h.push('1. seviyenin puan ve gün eşiği 0 olmalı');
      const o = s[i - 1];
      if (i > 0 && o && Number.isInteger(o.gun) && Number.isInteger(x.gun) && x.gun <= o.gun) h.push(`${y}.gun öncekinden büyük olmalı`);
      if (i > 0 && o && Number.isInteger(o.puan) && Number.isInteger(x.puan) && x.puan <= o.puan) h.push(`${y}.puan öncekinden büyük olmalı`);
    });
  }
  const d = v.denizler;
  if (!Array.isArray(d) || d.length !== DENIZ_SAYISI) {
    h.push(`denizler ${DENIZ_SAYISI} öğeli bir liste olmalı`);
  } else {
    let beklenen = 1;
    d.forEach((x, i) => {
      const y = `denizler[${i}]`;
      if (!adGecerli(x?.ad)) h.push(`${y}.ad ${AD_SINIRI[0]}-${AD_SINIRI[1]} karakter olmalı`);
      const [en, enCok] = Array.isArray(x?.seviyeler) ? x.seviyeler : [];
      if (en !== beklenen || !Number.isInteger(enCok) || enCok < en) h.push(`${y}.seviyeler [${beklenen}, …] olmalı (denizler arka arkaya, boşluksuz)`);
      if (Number.isInteger(enCok)) beklenen = enCok + 1; // hata olsa da sonraki deniz bu denizin sonuna göre denetlenir (tek hata, zincir değil)
    });
    if (beklenen !== SEVIYE_SAYISI + 1 && !h.some((m) => m.startsWith('denizler'))) h.push(`denizler 1-${SEVIYE_SAYISI}. seviyelerin hepsini kapsamalı`);
  }
  return h;
}

/** Tabloyu kullanıma hazırlar (dondurulmuş; her seviyede deniz adı ve denizdeki sırası; S50: açıklama, dosyada yoksa kod içinden). Geçersizse varsayılan */
export function tabloHazirla(v) {
  const kaynak = seviyeTablosuDenetle(v).length ? VARSAYILAN_VERI : v;
  const denizler = kaynak.denizler.map((d, i) => Object.freeze({ ad: d.ad, sira: i + 1, seviyeler: Object.freeze([...d.seviyeler]) }));
  const seviyeler = kaynak.seviyeler.map((s) => {
    const deniz = denizler.find((d) => s.no >= d.seviyeler[0] && s.no <= d.seviyeler[1]);
    return Object.freeze({ no: s.no, ad: s.ad, aciklama: s.aciklama ?? SEVIYE_ACIKLAMALARI[s.no - 1], puan: s.puan, gun: s.gun, deniz: deniz.ad, denizSira: deniz.sira });
  });
  return Object.freeze({
    etkinGun: Object.freeze({ ...kaynak.etkinGun }),
    kaptanYildizi: Object.freeze({ ...kaynak.kaptanYildizi }),
    denizler: Object.freeze(denizler),
    seviyeler: Object.freeze(seviyeler),
  });
}
export const VARSAYILAN_TABLO = tabloHazirla(VARSAYILAN_VERI);

// ---------- Gün anahtarları (YYYY-AA-GG; takvim hesabı UTC’de, saat dilimi etkisiz) ----------
const gunNo = (g) => { const [y, a, d] = g.split('-').map(Number); return Math.round(Date.UTC(y, a - 1, d) / 86400000); };
const noGun = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
/** Haftanın pazartesisi */
export function haftaBasiGunu(g) {
  const n = gunNo(g);
  return noGun(n - ((new Date(n * 86400000).getUTCDay() + 6) % 7));
}
/** Haftanın 7 günü (pazartesiden pazara) */
export const haftaGunleri = (g) => { const b = gunNo(haftaBasiGunu(g)); return Array.from({ length: 7 }, (_, i) => noGun(b + i)); };
/** Geriye giden tarih sayılmaz: aday gün son işlenen günden önceyse son gün kullanılır */
export const gunSec = (aday, son) => (!son || aday > son ? aday : son);

// ---------- Etkin gün ----------
/** Gün kaydı {sn, kayit, tam?}: en az enAzDk dakika ya da enAzEtkinlik bitmiş etkinlik (20 sn ve üstü tur; eski kayıtta tam yoksa kayit) */
export function etkinGunMu(g, tablo = VARSAYILAN_TABLO) {
  if (!g) return false;
  const tam = Number.isFinite(g.tam) ? g.tam : (g.kayit ?? 0);
  return (g.sn ?? 0) >= tablo.etkinGun.enAzDk * 60 || tam >= tablo.etkinGun.enAzEtkinlik;
}
/** gunler {gün: kayıt} içindeki etkin gün sayısı + ek (budanan eski günler) */
export function etkinGunSayisi(gunler, tablo = VARSAYILAN_TABLO, ek = 0) {
  return Object.values(gunler ?? {}).filter((g) => etkinGunMu(g, tablo)).length + (Number.isFinite(ek) ? ek : 0);
}

// ---------- Kayıt puanı ----------
/** Günün o anki toplam süresine (sn) göre çarpan: 25 dk’ya kadar 1, 40 dk’ya kadar doğrusal azalır, sonra enAzCarpan */
export function yumusakCarpan(gunSn, P = PUAN) {
  const { tamDk, azDk, enAzCarpan } = P.yumusak;
  const dk = Math.max(0, gunSn) / 60;
  if (dk <= tamDk) return 1;
  if (dk >= azDk) return enAzCarpan;
  return 1 - ((dk - tamDk) / (azDk - tamDk)) * (1 - enAzCarpan);
}
/** [basSn, basSn + sureSn] aralığında çarpanın integrali (çarpanlı saniye) */
export function yumusakSaniye(basSn, sureSn, P = PUAN) {
  const { tamDk, azDk, enAzCarpan } = P.yumusak;
  const a = Math.max(0, basSn);
  const b = a + Math.max(0, sureSn);
  const t1 = tamDk * 60;
  const t2 = azDk * 60;
  const parca = (x, y) => Math.max(0, Math.min(b, y) - Math.max(a, x));
  const tam = parca(0, t1);
  const ara = parca(t1, t2);
  const sonra = parca(t2, Infinity);
  let orta = 0;
  if (ara > 0) { // doğrusal kısım: ortalama çarpan × süre
    const x = Math.max(a, t1);
    const y = Math.min(b, t2);
    orta = ((yumusakCarpan(x, P) + yumusakCarpan(y, P)) / 2) * (y - x);
  }
  return tam + orta + sonra * enAzCarpan;
}
/** Aynı egzersizin bugünkü n. turu (1’den) için çarpan */
export function tekrarCarpani(n, P = PUAN) {
  const t = P.tekrar;
  return t[Math.max(1, Math.floor(n)) - 1] ?? t[t.length - 1];
}
/** Bir turun puanı (ek puanlar hariç) → { tur, dakika, anlama, toplam } (toplam tam sayı) */
export function kayitPuani({ sureSn = 0, anlamaYuzde, gunSnOnce = 0, tekrarSirasi = 1 } = {}, P = PUAN) {
  const sn = Math.max(0, Number(sureSn) || 0);
  const c = yumusakCarpan(gunSnOnce, P) * tekrarCarpani(tekrarSirasi, P);
  const tur = (sn >= P.kisaTurSn ? P.tur : P.kisaTur) * c;
  const dakika = ((yumusakSaniye(gunSnOnce, Math.min(sn, P.enCokDakika * 60), P) * P.dakika) / 60) * tekrarCarpani(tekrarSirasi, P);
  const anlama = Number.isFinite(anlamaYuzde) && anlamaYuzde >= P.anlamaEsigi ? P.anlama * c : 0;
  return { tur, dakika, anlama, toplam: Math.max(0, Math.round(tur + dakika + anlama)) };
}

/**
 * Bir kaydı ilerleme verisinin gününe işler (veri nesnesini değiştirir; depo ve saat yok).
 * veri: { gunlukHedefDk, xp, gunler {gün: {sn, kayit, tam, xp, hedef?, ilk?, hafta?, egz?}} }; kayit: { egzersiz, sureSn, anlamaYuzde? }; gun: işlenecek gün (çağıran gunSec ile seçer).
 * Döner: { xp, puan {tur, dakika, anlama, ilk, hedef, hafta}, hedefYeni, ilkYeni, haftaYeni, etkinYeni, xpSinirDoldu (günün yumuşak sınırı aşıldı) }
 */
export function gunePuanIsle(veri, kayit, { gun, tablo = VARSAYILAN_TABLO, P = PUAN } = {}) {
  const g = (veri.gunler[gun] ??= { sn: 0, kayit: 0, tam: 0, xp: 0 });
  g.tam ??= g.kayit;
  const sn = Math.max(0, Number(kayit?.sureSn) || 0);
  const oncekiEtkin = etkinGunMu(g, tablo);
  const egz = (g.egz ??= {});
  const ad = String(kayit?.egzersiz ?? '');
  egz[ad] = (egz[ad] ?? 0) + 1;
  for (const [k, d] of Object.entries(veri.gunler)) if (k !== gun && d.egz) delete d.egz; // tekrar sayacı yalnız işlenen günde tutulur
  const p = kayitPuani({ sureSn: sn, anlamaYuzde: kayit?.anlamaYuzde, gunSnOnce: g.sn, tekrarSirasi: egz[ad] }, P);
  g.sn += sn;
  g.kayit += 1;
  if (sn >= P.kisaTurSn) g.tam += 1;
  const ek = { ilk: 0, hedef: 0, hafta: 0 };
  let ilkYeni = false;
  let hedefYeni = false;
  let haftaYeni = false;
  if (!g.ilk && sn >= P.kisaTurSn) { g.ilk = true; ilkYeni = true; ek.ilk = P.ilkCalisma; }
  if (!g.hedef && g.sn >= (veri.gunlukHedefDk ?? 15) * 60) { g.hedef = true; hedefYeni = true; ek.hedef = P.hedefBonusu; }
  const etkinYeni = !oncekiEtkin && etkinGunMu(g, tablo);
  if (etkinYeni) {
    const hafta = haftaGunleri(gun).map((x) => veri.gunler[x]).filter(Boolean);
    if (!hafta.some((x) => x.hafta) && hafta.filter((x) => etkinGunMu(x, tablo)).length >= P.haftaGun) { g.hafta = true; haftaYeni = true; ek.hafta = P.haftaBonusu; }
  }
  const ham = p.toplam + ek.ilk + ek.hedef + ek.hafta;
  const xp = Math.max(0, Math.min(ham, P.gunlukGuvenlik - g.xp));
  g.xp += xp;
  veri.xp = (veri.xp ?? 0) + xp;
  return {
    xp, puan: { tur: p.tur, dakika: p.dakika, anlama: p.anlama, ...ek }, hedefYeni, ilkYeni, haftaYeni, etkinYeni,
    xpSinirDoldu: g.sn >= P.yumusak.azDk * 60,
  };
}

// ---------- Seviye ----------
/** İki koşulu birlikte sağlayan en yüksek seviye (1-20) */
export function seviyeHesapla(puan, etkinGun, tablo = VARSAYILAN_TABLO) {
  let no = 1;
  for (const s of tablo.seviyeler) if (puan >= s.puan && etkinGun >= s.gun) no = s.no;
  return no;
}

const sinirla01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Seviye durumu. kayitliSeviye: öğrencinin ulaştığı en yüksek seviye (seviye hiç düşmez; eşikler sonradan yükselse de);
 * kaptanBas: 20. seviyeye ulaşıldığı andaki etkin gün sayısı (yoksa ve seviye 20 ise son seviyenin gün eşiği).
 * Döner: { seviye, ad, aciklama, deniz, denizSira, puan, etkinGun, alt, ust, altGun, ustGun, sonraki {no, ad, deniz, puan, gun, kalanPuan, kalanGun}|null,
 *   yuzde (iki koşuldan geride olanın ilerlemesi), xpYuzde, gunYuzde (S50: koşullar ayrı; son seviyede Kaptan Yıldızı günü), kaptan {yildiz, kalanGun, gun}|null, hedefMetni }
 */
export function seviyeDurumu({ puan = 0, etkinGun = 0, kayitliSeviye = 1, kaptanBas = null } = {}, tablo = VARSAYILAN_TABLO) {
  const hesap = seviyeHesapla(puan, etkinGun, tablo);
  const no = Math.min(SEVIYE_SAYISI, Math.max(1, Math.floor(kayitliSeviye) || 1, hesap));
  const s = tablo.seviyeler[no - 1];
  const n = tablo.seviyeler[no] ?? null;
  let sonraki = null;
  let yuzde = 100;
  let xpYuzde = 100;
  let gunYuzde = 100;
  if (n) {
    sonraki = { no: n.no, ad: n.ad, deniz: n.deniz, puan: n.puan, gun: n.gun, kalanPuan: Math.max(0, n.puan - puan), kalanGun: Math.max(0, n.gun - etkinGun) };
    const py = sinirla01((puan - s.puan) / Math.max(1, n.puan - s.puan));
    const gy = sinirla01((etkinGun - s.gun) / Math.max(1, n.gun - s.gun));
    yuzde = Math.round(Math.min(py, gy) * 100);
    xpYuzde = Math.round(py * 100);
    gunYuzde = Math.round(gy * 100);
  }
  let kaptan = null;
  if (no === SEVIYE_SAYISI) {
    const adim = tablo.kaptanYildizi.gun;
    const bas = Number.isFinite(kaptanBas) ? kaptanBas : s.gun;
    const gecen = Math.max(0, etkinGun - bas);
    kaptan = { yildiz: Math.floor(gecen / adim), kalanGun: adim - (gecen % adim), gun: adim };
    yuzde = Math.round(((gecen % adim) / adim) * 100);
    gunYuzde = yuzde;
  }
  const d = {
    seviye: no, ad: s.ad, aciklama: s.aciklama ?? SEVIYE_ACIKLAMALARI[no - 1], deniz: s.deniz, denizSira: s.denizSira, puan, etkinGun,
    alt: s.puan, ust: n?.puan ?? s.puan, altGun: s.gun, ustGun: n?.gun ?? s.gun, sonraki, yuzde, xpYuzde, gunYuzde, kaptan,
  };
  d.hedefMetni = sonrakiHedefMetni(d);
  return d;
}

/** Yalnız ileriye bakan, kısa “bir sonraki hedef” cümlesi (karşılaştırma ve kayıp dili yok) */
export function sonrakiHedefMetni(d) {
  if (d?.kaptan) {
    const k = d.kaptan;
    return `Bir sonraki hedef: ${k.yildiz + 1}. Kaptan Yıldızı. ${k.kalanGun} etkin gün daha.`;
  }
  const n = d?.sonraki;
  if (!n) return '';
  const parca = [];
  if (n.kalanGun > 0) parca.push(`${n.kalanGun} etkin gün`);
  if (n.kalanPuan > 0) parca.push(`${n.kalanPuan} XP`); // S50: arayüzde XP
  return `Bir sonraki hedef: ${n.ad} (${n.no}. seviye).${parca.length ? ` ${parca.join(' ve ')} daha.` : ''}`;
}
