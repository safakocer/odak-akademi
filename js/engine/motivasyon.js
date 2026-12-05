// Sağlıklı oyunlaştırma (S20; S60: 28 rozet, 4 kademe (ROZET_KADEMELERI), kademe ve doruk rozetDurumu’nda; S56: kazanımda onceki seviye ve rozet ölçütü, ödül sırası için; S50b: geliştirici denemesi seviyeDenemesi: yalnız ekrandaki seviye bilgisi, kayıt değişmez): esnek seri (dinlenme hakkı), puan (XP) ve seviye (S49: 20 seviye / 4 deniz, puan + aktif gün, seviye düşmez, Kaptan Yıldızı; hesap seviye-hesap.js’te, eşikler data/seviyeler.json’da), 21 rozet (S35b: puandan bağımsız kurs bitirme rozeti, olayla verilir: rozetVer), günlük hedef ve “bugünlük yeter”; veri ilerleme:<profilId>
import { oku, yaz } from '../core/storage.js';
import { dinle, OLAYLAR, etkinProfil } from '../core/store.js';
import { kayitlariGetir } from '../core/metrics.js';
import { sayi, gunAnahtari } from '../core/utils.js';
import { simdi } from '../core/sunucu-saati.js';
import {
  PUAN, VARSAYILAN_TABLO, tabloHazirla, seviyeTablosuDenetle, kayitPuani, gunePuanIsle, gunSec, etkinGunMu, etkinGunSayisi, seviyeDurumu, SEVIYE_SAYISI,
} from './seviye-hesap.js';

const ONEK = 'ilerleme:';
export const ILERLEME_SURUMU = 2; // S49: seviye, seviyeGunu, kaptanBas, sonGun, eskiEtkinGun; gün kaydında tam, ilk, hafta, egz (surum 1 okunur, geçiş gerekmez)
export const HEDEF_SECENEKLERI = Object.freeze([10, 15, 20, 30]); // günlük hedef (dk)
export const VARSAYILAN_HEDEF_DK = 15;
// Seri: başta 1 dinlenme hakkı; her 7 çalışma gününde +1, en çok 2. Hak yokken çalışılmayan gün seriyi sıfırlar
export const SERI = Object.freeze({ baslangicHak: 1, enCokHak: 2, hakIcinGun: 7 });
// XP (S49: puan formülü seviye-hesap.js PUAN’da; bu nesne eski adlarla aynı değerleri verir): tur 5 (20 sn altı 1), dakika başına 2 (tur başına en çok 10 dk), anlama %70+ ise +5;
// günün yumuşak sınırı (25 dk tam, 40 dk sonra %10) ve aynı egzersizin tekrarı (azalan); ek: günün ilk çalışması +10, günlük hedef bir kez +20, haftanın 5. aktif günü +30
export const XP = Object.freeze({
  tur: PUAN.tur, kisaTur: PUAN.kisaTur, kisaTurSn: PUAN.kisaTurSn, dakika: PUAN.dakika, enCokDakika: PUAN.enCokDakika, anlama: PUAN.anlama, anlamaEsigi: PUAN.anlamaEsigi,
  hedefBonusu: PUAN.hedefBonusu, ilkCalisma: PUAN.ilkCalisma, haftaBonusu: PUAN.haftaBonusu, haftaGun: PUAN.haftaGun,
  tamDk: PUAN.yumusak.tamDk, azDk: PUAN.yumusak.azDk, gunlukSinir: PUAN.gunlukGuvenlik,
});
// “Bugünlük yeter” uyarısı: hedefin 2 katı ve en az 40 dk
export const YETER = Object.freeze({ katsayi: 2, enAzDk: 40 });
const EN_COK_GUN = 800;
const DIKKAT_OYUNLARI = ['hizli-dokun', 'stroop', 'git-dur', 'iptal-testi', 'surekli-dikkat'];
const ANA_ALANLAR = ['oku', 'goz', 'dikkat', 'hafiza'];

// ---------- Gün yardımcıları (yerel tarih, YYYY-AA-GG) ----------
function tarihten(anahtar) {
  const [y, a, g] = anahtar.split('-').map(Number);
  return new Date(y, a - 1, g);
}
export function gunKaydir(anahtar, n) {
  const t = tarihten(anahtar);
  t.setDate(t.getDate() + n);
  return gunAnahtari(t);
}
/** S49: bugün sunucu saatinden (çevrimiçi), yoksa cihaz saatinden (js/core/sunucu-saati.js) */
export function bugunAnahtari() { return gunAnahtari(new Date(simdi())); }

// ---------- S49: seviye tablosu (data/seviyeler.json; okunana kadar ve dosya bozuksa kod içi tablo, değerler aynı) ----------
export const SEVIYE_ADRESI = 'data/seviyeler.json';
let tablo = VARSAYILAN_TABLO;
/** Dosya okununca (ya da varsayılana düşülünce) çözülür → kaynak: 'dosya' | 'varsayilan' */
export const seviyeTablosuHazir = import('../core/veri-yukle.js')
  .then((m) => m.veriYukle(SEVIYE_ADRESI, { denetle: seviyeTablosuDenetle }))
  .then(({ veri, kaynak }) => { if (kaynak === 'dosya') tablo = tabloHazirla(veri); return kaynak; })
  .catch((h) => { console.warn('[seviye] Tablo okunamadı; kod içi tablo kullanılıyor.', h); return 'varsayilan'; });
/** Kullanılan seviye tablosu (dondurulmuş) */
export const seviyeTablosu = () => tablo;

// ---------- Ölçü okuyucular (ilerleme-veri.js de kullanır) ----------
/** Dikkat doğruluğu %: çerçevenin ekstra.isabet alanı, yoksa doğru ÷ (doğru + yanlış) */
export function dikkatIsabet(k) {
  const i = sayi(k?.ekstra?.isabet);
  if (i !== undefined) return i;
  const d = sayi(k?.dogru) ?? 0;
  const y = sayi(k?.yanlis) ?? 0;
  return d + y > 0 ? Math.round((d * 100) / (d + y)) : undefined;
}
/** Hafıza dizi uzunluğu: ekstra.enIyi, yoksa puan (hafıza oyunlarında puan = enIyi) */
export function hafizaDuzey(k) { return sayi(k?.ekstra?.enIyi) ?? sayi(k?.puan); }

// ---------- Esnek seri (saf) ----------
/**
 * aktifGunler: Set<'YYYY-AA-GG'>. Döner: { seri, hak, enUzun, bugunCalisildi, dinlenmeKullanildi, dinlenmeSonrasiDevam, durumlar: Map<gün, calisti|dinlenme|bos|bekliyor> }
 * Bugün çalışılmadıysa ceza yoktur (gün bitmedi); seri dünde biter.
 */
export function seriHesapla(aktifGunler, bugun = bugunAnahtari()) {
  const s = {
    seri: 0, hak: SERI.baslangicHak, enUzun: 0, aktifSayac: 0, dinlenmeKullanildi: 0, dinlenmeSonrasiDevam: 0,
    bugunCalisildi: aktifGunler.has(bugun), durumlar: new Map(),
  };
  const sirali = [...aktifGunler].filter((g) => g <= bugun).sort();
  if (!sirali.length) return s;
  let dinlenmeVar = false;
  for (let g = sirali[0]; g <= bugun; g = gunKaydir(g, 1)) {
    if (aktifGunler.has(g)) {
      s.seri += 1;
      s.aktifSayac += 1;
      if (s.aktifSayac % SERI.hakIcinGun === 0) s.hak = Math.min(SERI.enCokHak, s.hak + 1);
      if (dinlenmeVar) { s.dinlenmeSonrasiDevam += 1; dinlenmeVar = false; }
      s.enUzun = Math.max(s.enUzun, s.seri);
      s.durumlar.set(g, 'calisti');
    } else if (g === bugun) {
      s.durumlar.set(g, 'bekliyor');
    } else if (s.seri > 0 && s.hak > 0) {
      s.hak -= 1;
      s.dinlenmeKullanildi += 1;
      dinlenmeVar = true;
      s.durumlar.set(g, 'dinlenme');
    } else {
      s.seri = 0;
      s.hak = SERI.baslangicHak;
      s.aktifSayac = 0;
      dinlenmeVar = false;
      s.durumlar.set(g, 'bos');
    }
  }
  return s;
}

// ---------- XP ve seviye ----------
/** Turun yalın puanı (günün ilk turu gibi; yumuşak sınır, tekrar ve ek puanlar hariç) */
export function xpHesapla(kayit) {
  return kayitPuani({ sureSn: sayi(kayit?.sureSn) ?? 0, anlamaYuzde: sayi(kayit?.anlamaYuzde) }).toplam;
}

/** n. seviyenin puan eşiği (S49: tablodan; tablo dışı n → null) */
export function seviyeEsigi(n) { return tablo.seviyeler[n - 1]?.puan ?? null; }

/** Profilin ilerleme verisinden toplam aktif gün (budanan eski günler dahil) */
export function etkinGunToplami(veri) { return etkinGunSayisi(veri?.gunler, tablo, veri?.eskiEtkinGun ?? 0); }

function seviyeOzeti(veri) {
  const d = seviyeDurumu({ puan: veri.xp, etkinGun: etkinGunToplami(veri), kayitliSeviye: veri.seviye, kaptanBas: veri.kaptanBas }, tablo);
  return {
    ...d, unvan: d.ad, xp: veri.xp, kalan: d.sonraki?.kalanPuan ?? 0, kalanGun: d.sonraki?.kalanGun ?? d.kaptan?.kalanGun ?? 0,
    seviyeGunu: veri.seviyeGunu ?? null,
  };
}

// S50b: geliştirici denemesi (yalnız app.js odakDeneme’den, yerel sunucuda): seviyeBilgisi() ekranda bu seviyeyi gösterir.
// Bellekte durur, hiçbir şey kaydedilmez; seviye atlama, rozet ve veri hesabı (seviyeOzeti) gerçek veriyle sürer; sayfa yenilenince kalkar
let deneme = null; // { no 1-20, kaptan ≥0 } | null
/** Denemeyi açar (no 1-20, 20. seviyede kaptan = Kaptan Yıldızı sayısı) ya da argümansız kapatır. Döner: { no, kaptan } | null */
export function seviyeDenemesi(no, kaptan = 0) {
  const n = Math.floor(Number(no));
  deneme = Number.isInteger(n) && n >= 1 && n <= SEVIYE_SAYISI ? { no: n, kaptan: n === SEVIYE_SAYISI ? Math.max(0, Math.floor(Number(kaptan)) || 0) : 0 } : null;
  return deneme ? { ...deneme } : null;
}
// Denemedeki seviye: eşikleri tam karşılanmış gibi (20. seviyede yıldız sayısı kadar aktif gün eklenir); deneme: true
function denemeOzeti(veri) {
  const t = tablo.seviyeler[deneme.no - 1];
  const kaptanGun = tablo.kaptanYildizi.gun;
  const sahte = {
    ...veri, xp: Math.max(veri.xp ?? 0, t.puan), seviye: deneme.no, kaptanBas: deneme.no === SEVIYE_SAYISI ? t.gun : null,
    gunler: {}, eskiEtkinGun: t.gun + (deneme.no === SEVIYE_SAYISI ? deneme.kaptan * kaptanGun + Math.floor(kaptanGun / 2) : 0),
  };
  return { ...seviyeOzeti(sahte), deneme: true };
}

/**
 * S49: Seviye bilgisi. arg: ilerleme verisi (önerilen), ya da yok (etkin profil / profilId). Eski çağrı seviyeBilgisi(xp) da çalışır: etkin profilin (ya da profilId’nin) verisi o puanla hesaplanır.
 * Döner: { seviye, ad, unvan (= ad), deniz, denizSira, puan, xp, etkinGun, alt, ust, kalan (puan), kalanGun, sonraki|null, yuzde, kaptan|null, hedefMetni, seviyeGunu }
 */
export function seviyeBilgisi(arg, profilId) {
  const ozet = deneme ? denemeOzeti : seviyeOzeti; // S50b: geliştirici denemesi yalnız gösterilen bilgiyi değiştirir
  if (arg && typeof arg === 'object') return ozet(arg);
  const veri = ilerlemeVerisi(profilId);
  const xp = sayi(arg);
  return ozet(xp === undefined ? veri : { ...veri, xp });
}

// ---------- Rozetler (S60: 28 rozet, 4 kademe × 7; yaygından nadire; dizideki sıra sayfadaki sıradır) ----------
/** S35b: Akıllı Kurs bitirme rozeti: kayıtlardan denetlenmez, kurs bitince rozetVer() ile verilir (puan, hız ya da anlama şartı yok) */
export const KURS_ROZETI = 'limana-varis';
/** S60: rozet kademeleri (1 yaygın … 4 çok nadir); çerçeve rengi tokens.css --rz-*; son seviyenin rozeti doruk: true (gradyan çerçeve) */
export const ROZET_KADEMELERI = Object.freeze([
  { no: 1, ad: 'Yaygın' }, { no: 2, ad: 'Az bulunur' }, { no: 3, ad: 'Nadir' }, { no: 4, ad: 'Çok nadir' },
]);
const okumaAnlamalari = (b) => b.kayitlar.filter((k) => k.modul === 'oku' && sayi(k.anlamaYuzde) !== undefined);
const ort = (dizi) => dizi.reduce((t, v) => t + v, 0) / dizi.length;
const ulasilan = (b) => b.veri.seviye ?? 1; // S49: ulaşılan seviye (düşmez)
const denizBasi = (sira) => tablo.denizler[sira - 1]?.seviyeler[0] ?? Infinity; // S60: seviye tablosundan (panel değiştirebilir)
const rakamGunleri = (b, uzunluk) => new Set(b.kayitlar.filter((k) => k.egzersiz === 'rakam-dizisi' && (hafizaDuzey(k) ?? 0) >= uzunluk).map((k) => gunAnahtari(k.tarih))).size;

export const ROZETLER = Object.freeze([
  // 1. kademe: yaygın (gri)
  { id: 'ilk-isik', kademe: 1, ad: 'İlk Işık', ikon: 'rz-mum', olcut: 'İlk çalışmanı tamamla.', kontrol: (b) => b.toplamOturum >= 1 },
  { id: 'kivilcim', kademe: 1, ad: 'Kıvılcım', ikon: 'rz-kibrit', olcut: 'Serin 3 güne ulaşsın.', kontrol: (b) => b.seri.enUzun >= 3 },
  { id: 'gunun-hedefi', kademe: 1, ad: 'Günün Hedefi', ikon: 'rz-bayrak', olcut: 'Günlük hedefini ilk kez tamamla.', kontrol: (b) => b.hedefGun >= 1 },
  { id: 'kasif', kademe: 1, ad: 'Kâşif', ikon: 'rz-canta', olcut: '5 farklı egzersiz dene.', kontrol: (b) => b.egzersizler.size >= 5 },
  { id: 'dort-yon', kademe: 1, ad: 'Dört Yön', ikon: 'rz-tabela', olcut: 'Okuma, Göz ve Algı, Dikkat ve Hafıza alanlarının her birinde çalış.', kontrol: (b) => ANA_ALANLAR.every((m) => b.moduller.has(m)) },
  { id: 'dikkatli-okur', kademe: 1, ad: 'Dikkatli Okur', ikon: 'rz-gozluk', olcut: 'Bir okumada anlama sorularında %70 ya da üstü al.', kontrol: (b) => okumaAnlamalari(b).some((k) => k.anlamaYuzde >= 70) },
  { id: 'teknik-ciragi', kademe: 1, ad: 'Teknik Çırağı', ikon: 'rz-cekic', olcut: 'Bir Hafıza Teknikleri dersini tamamla.', kontrol: (b) => b.kayitlar.some((k) => k.egzersiz.startsWith('teknik-')) },
  // 2. kademe: az bulunur (mavi)
  { id: 'haftanin-feneri', kademe: 2, ad: 'Haftanın Feneri', ikon: 'rz-gokkusagi', olcut: 'Serin 7 güne ulaşsın.', kontrol: (b) => b.seri.enUzun >= 7 },
  { id: 'dinlenmeyi-bilen', kademe: 2, ad: 'Dinlenmeyi Bilen', ikon: 'rz-yastik', olcut: 'Bir dinlenme gününden sonra çalışmaya dön; serin sürsün.', kontrol: (b) => b.seri.dinlenmeSonrasiDevam >= 1 },
  { id: 'odak-bekcisi', kademe: 2, ad: 'Odak Bekçisi', ikon: 'rz-kalkan', olcut: '5 dikkat oyununun hepsini en az bir kez oyna.', kontrol: (b) => DIKKAT_OYUNLARI.every((e) => b.egzersizler.has(e)) },
  { id: 'tarama-ustasi', kademe: 2, ad: 'Tarama Ustası', ikon: 'rz-periskop', olcut: 'Sayı tablosunu (Schulte) 5×5 ya da daha büyük boyutta tamamla.', kontrol: (b) => b.kayitlar.some((k) => k.egzersiz === 'schulte' && (sayi(k.zorluk) ?? 0) >= 3) },
  { id: 'tam-anlama', kademe: 2, ad: 'Tam Anlama', ikon: 'rz-yapboz', olcut: 'Bir okumada soruların hepsini doğru yanıtla.', kontrol: (b) => okumaAnlamalari(b).some((k) => k.anlamaYuzde >= 100) },
  { id: 'isik-yolcusu', kademe: 2, ad: 'Işık Yolcusu', ikon: 'rz-lamba', olcut: '5. seviyeye ulaş.', kontrol: (b) => ulasilan(b) >= 5 },
  { id: 'duzenli-rota', kademe: 2, ad: 'Düzenli Rota', ikon: 'rz-iz', olcut: 'Günlük hedefini 10 farklı günde tamamla.', kontrol: (b) => b.hedefGun >= 10 },
  // 3. kademe: nadir (mor)
  { id: 'sabirli-dalga', kademe: 3, ad: 'Sabırlı Dalga', ikon: 'rz-kaplumbaga', olcut: 'Serin 14 güne ulaşsın.', kontrol: (b) => b.seri.enUzun >= 14 },
  { id: 'keskin-dikkat', kademe: 3, ad: 'Keskin Dikkat', ikon: 'rz-elmas', olcut: 'Bir dikkat oyununda en az 15 denemede %90 ya da üstü doğruluk yakala.',
    kontrol: (b) => b.kayitlar.some((k) => k.modul === 'dikkat' && (dikkatIsabet(k) ?? 0) >= 90
      && (sayi(k.ekstra?.deneme) ?? (sayi(k.dogru) ?? 0) + (sayi(k.yanlis) ?? 0)) >= 15) },
  { id: 'blok-mimari', kademe: 3, ad: 'Blok Mimarı', ikon: 'rz-kule', olcut: 'Işıklı Bloklar’da 5 ya da daha uzun bir sırayı hatırla.', kontrol: (b) => b.kayitlar.some((k) => k.egzersiz === 'corsi-bloklari' && (hafizaDuzey(k) ?? 0) >= 5) },
  { id: 'hafiza-zinciri', kademe: 3, ad: 'Hafıza Zinciri', ikon: 'rz-zincir', olcut: 'Rakam Dizisi’nde 6 ya da daha uzun bir diziyi hatırla.', kontrol: (b) => rakamGunleri(b, 6) >= 1 },
  { id: 'akici-adim', kademe: 3, ad: 'Akıcı Adım', ikon: 'rz-tuy', olcut: 'Son 3 okumanın etkin okuma hızı ortalaması ilk 3 okumanınkinden en az %10 yüksek olsun.',
    kontrol: (b) => {
      const e = b.kayitlar.map((k) => sayi(k.eoh)).filter((v) => v !== undefined && v > 0);
      return e.length >= 6 && ort(e.slice(-3)) >= ort(e.slice(0, 3)) * 1.1;
    } },
  // S35b: olaya bağlı (ozel): kontrol hep false; kurs sayfası kurs bitince verir
  { id: KURS_ROZETI, kademe: 3, ad: 'Limana Varış', ikon: 'rz-simit', olcut: 'Akıllı Kurs’un 21 gününü tamamla. Puanların ne olursa olsun kazanılır.', ozel: true, kontrol: () => false },
  { id: 'buyuk-kasif', kademe: 3, ad: 'Büyük Kâşif', ikon: 'rz-kure', olcut: '20 farklı egzersiz dene.', kontrol: (b) => b.egzersizler.size >= 20 },
  // 4. kademe: çok nadir (altın); sonuncusu son seviyenin rozeti (gradyan)
  { id: 'uzun-yol', kademe: 4, ad: 'Uzun Yol', ikon: 'rz-dag', olcut: 'Serin 30 güne ulaşsın.', kontrol: (b) => b.seri.enUzun >= 30 },
  { id: 'acik-deniz', kademe: 4, ad: 'Açık Deniz', ikon: 'rz-balik', olcut: 'Açık Deniz’e ulaş (seviye yolunun üçüncü denizi).', kontrol: (b) => ulasilan(b) >= denizBasi(3) },
  { id: 'hafiza-ustasi', kademe: 4, ad: 'Hafıza Ustası', ikon: 'rz-baykus', olcut: 'Rakam Dizisi’nde 6 ya da daha uzun bir diziyi 5 farklı günde hatırla.', kontrol: (b) => rakamGunleri(b, 6) >= 5 },
  { id: 'okuma-ustasi', kademe: 4, ad: 'Okuma Ustası', ikon: 'rz-tomar', olcut: '10 okumada soruların hepsini doğru yanıtla.', kontrol: (b) => okumaAnlamalari(b).filter((k) => k.anlamaYuzde >= 100).length >= 10 },
  { id: 'elli-isik', kademe: 4, ad: 'Elli Işık', ikon: 'rz-fisek', olcut: '50 aktif güne ulaş.', kontrol: (b) => etkinGunToplami(b.veri) >= 50 },
  { id: 'okyanus-yolu', kademe: 4, ad: 'Okyanus Yolu', ikon: 'rz-kuyruk', olcut: 'Okyanus’a ulaş (seviye yolunun son denizi).', kontrol: (b) => ulasilan(b) >= denizBasi(4) },
  { id: 'denizlerin-hakimi', kademe: 4, doruk: true, ad: 'Denizlerin Hâkimi', ikon: 'rz-mizrak', olcut: 'Son seviyeye ulaş.', kontrol: (b) => ulasilan(b) >= tablo.seviyeler.length },
]);
const ROZET_IDLERI = new Set(ROZETLER.map((r) => r.id));

// ---------- Veri ----------
function bosVeri(hedef = VARSAYILAN_HEDEF_DK) {
  return {
    surum: ILERLEME_SURUMU, gunlukHedefDk: hedef, xp: 0, gunler: {}, rozetler: {},
    seviye: 1, seviyeGunu: null, kaptanBas: null, sonGun: null, eskiEtkinGun: 0, // S49
  };
}
const GUN_DESENI = /^\d{4}-\d{2}-\d{2}$/;

function veriDuzelt(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const sonuc = bosVeri(HEDEF_SECENEKLERI.includes(v.gunlukHedefDk) ? v.gunlukHedefDk : VARSAYILAN_HEDEF_DK);
  sonuc.xp = Math.max(0, Math.round(sayi(v.xp) ?? 0));
  if (v.gunler && typeof v.gunler === 'object') {
    for (const [g, d] of Object.entries(v.gunler)) {
      if (!GUN_DESENI.test(g) || !d || typeof d !== 'object') continue;
      const kayit = Math.max(0, sayi(d.kayit) ?? 0);
      const gun = { sn: Math.max(0, sayi(d.sn) ?? 0), kayit, tam: Math.min(kayit, Math.max(0, sayi(d.tam) ?? kayit)), xp: Math.max(0, sayi(d.xp) ?? 0) };
      for (const b of ['hedef', 'ilk', 'hafta']) if (d[b] === true) gun[b] = true;
      if (d.egz && typeof d.egz === 'object' && !Array.isArray(d.egz)) {
        gun.egz = Object.fromEntries(Object.entries(d.egz).filter(([, n]) => Number.isInteger(n) && n > 0).slice(0, 60));
      }
      sonuc.gunler[g] = gun;
    }
  }
  // S49: ulaşılan seviye (1-20), ulaşıldığı gün, 20. seviyeye ulaşıldığındaki aktif gün, son işlenen gün, budanan eski aktif günler
  const sv = sayi(v.seviye);
  sonuc.seviye = Number.isInteger(sv) ? Math.min(SEVIYE_SAYISI, Math.max(1, sv)) : 1;
  sonuc.seviyeGunu = typeof v.seviyeGunu === 'string' && GUN_DESENI.test(v.seviyeGunu) ? v.seviyeGunu : null;
  sonuc.kaptanBas = Number.isInteger(v.kaptanBas) && v.kaptanBas >= 0 ? v.kaptanBas : null;
  sonuc.sonGun = typeof v.sonGun === 'string' && GUN_DESENI.test(v.sonGun) ? v.sonGun : null;
  sonuc.eskiEtkinGun = Math.max(0, Math.round(sayi(v.eskiEtkinGun) ?? 0));
  if (v.rozetler && typeof v.rozetler === 'object') {
    for (const [id, t] of Object.entries(v.rozetler)) if (ROZET_IDLERI.has(id) && typeof t === 'string') sonuc.rozetler[id] = t;
  }
  return sonuc;
}

function pidBul(profilId) { return profilId ?? etkinProfil()?.id ?? null; }

// Budanan eski günlerin etkin olanları eskiEtkinGun’a eklenir (S49: aktif gün toplamı ve seviye bundan etkilenmez)
function veriYaz(pid, veri) {
  const gunler = Object.keys(veri.gunler).sort();
  if (gunler.length > EN_COK_GUN) {
    gunler.slice(0, gunler.length - EN_COK_GUN).forEach((g) => {
      if (etkinGunMu(veri.gunler[g], tablo)) veri.eskiEtkinGun += 1;
      delete veri.gunler[g];
    });
  }
  return yaz(ONEK + pid, veri);
}

// S49: ulaşılan seviye yalnız yükselir; 20. seviyeye ulaşıldığı andaki aktif gün Kaptan Yıldızı sayacının başlangıcıdır
function seviyeGuncelle(veri, gun) {
  const once = seviyeOzeti(veri);
  if (once.seviye > veri.seviye) {
    veri.seviye = once.seviye;
    veri.seviyeGunu = gun;
  }
  if (veri.seviye === SEVIYE_SAYISI && veri.kaptanBas === null) veri.kaptanBas = once.etkinGun;
  return seviyeOzeti(veri);
}

// Bir kaydı güne işler (S49: puan seviye-hesap.js gunePuanIsle ile; gün geriye gitmez, son işlenen günden önceki tarih son güne yazılır)
function gunIsle(veri, kayit, aday) {
  const gun = gunSec(aday, veri.sonGun);
  veri.sonGun = gun;
  return { gun, ...gunePuanIsle(veri, kayit, { gun, tablo }) };
}

function aktifGunler(veri) {
  return new Set(Object.entries(veri.gunler).filter(([, d]) => d.kayit > 0).map(([g]) => g));
}

function baglam(veri, kayitlar, bugun) {
  const gunler = Object.values(veri.gunler);
  return {
    veri, kayitlar,
    seri: seriHesapla(aktifGunler(veri), bugun),
    toplamOturum: gunler.reduce((t, d) => t + d.kayit, 0),
    hedefGun: gunler.filter((d) => d.hedef).length,
    egzersizler: new Set(kayitlar.map((k) => k.egzersiz)),
    moduller: new Set(kayitlar.map((k) => k.modul)),
  };
}

// Kazanılmamış rozetleri denetler; kazanılanları tarihle işler ve döndürür
function rozetleriDenetle(veri, kayitlar, bugun) {
  const b = baglam(veri, kayitlar, bugun);
  const yeni = [];
  for (const r of ROZETLER) {
    if (veri.rozetler[r.id]) continue;
    let tamam = false;
    try { tamam = !!r.kontrol(b); } catch (h) { console.error('[rozet]', r.id, h); }
    if (tamam) { veri.rozetler[r.id] = bugun; yeni.push(r); }
  }
  return yeni;
}

// S20 öncesi kayıtlar ya da yeni yüklenen yedek: veri metrics kayıtlarından bir kez kurulur
function kayitlardanKur(pid, haricId, hedef) {
  const veri = bosVeri(hedef);
  const kayitlar = kayitlariGetir(pid).filter((k) => k.id !== haricId).sort((a, b) => a.tarih.localeCompare(b.tarih));
  kayitlar.forEach((k) => { const { gun } = gunIsle(veri, k, gunAnahtari(k.tarih)); seviyeGuncelle(veri, gun); });
  rozetleriDenetle(veri, kayitlar, bugunAnahtari());
  return veri;
}

/** Profilin ilerleme verisi (yoksa kayıtlardan kurulur ve yazılır) */
export function ilerlemeVerisi(profilId) {
  const pid = pidBul(profilId);
  if (!pid) return bosVeri();
  let veri = veriDuzelt(oku(ONEK + pid));
  if (!veri) { veri = kayitlardanKur(pid); veriYaz(pid, veri); }
  return veri;
}

export function gunlukHedefAyarla(dk, profilId) {
  const pid = pidBul(profilId);
  if (!pid || !HEDEF_SECENEKLERI.includes(dk)) return false;
  const veri = ilerlemeVerisi(pid);
  veri.gunlukHedefDk = dk;
  return veriYaz(pid, veri);
}

function bugunHesapla(veri, bugun) {
  const g = veri.gunler[bugun] ?? { sn: 0, kayit: 0, tam: 0, xp: 0 };
  const hedefDk = veri.gunlukHedefDk;
  const yeterDk = Math.max(hedefDk * YETER.katsayi, YETER.enAzDk);
  return {
    bugun, sn: g.sn, dk: Math.floor(g.sn / 60), kayit: g.kayit, hedefDk, yeterDk,
    yuzde: Math.min(100, Math.round((g.sn * 100) / (hedefDk * 60))),
    hedefTamam: g.sn >= hedefDk * 60, uzun: g.sn >= yeterDk * 60,
    xp: g.xp, xpSinirDoldu: g.sn >= XP.azDk * 60, // S49: yumuşak sınır aşıldı (bundan sonra puan çok az)
    etkin: etkinGunMu(g, tablo), // S49: bugün aktif gün sayıldı mı
  };
}

// S49: cihaz saati geri alındıysa “bugün” son işlenen gündür
const veriBugunu = (veri) => gunSec(bugunAnahtari(), veri.sonGun);
export function bugunDurumu(profilId) { const v = ilerlemeVerisi(profilId); return bugunHesapla(v, veriBugunu(v)); }
export function seriDurumu(profilId) { const v = ilerlemeVerisi(profilId); return seriHesapla(aktifGunler(v), veriBugunu(v)); }

/** Rozet listesi: [{ ...tanım, kazanildi: 'YYYY-AA-GG' | null }] */
// S60-d2: geliştirici denemesi (yalnız app.js odakDeneme ve geliştirici kutusundan): ekranda bütün rozetler kazanılmış görünür.
// Bellekte durur, hiçbir şey kaydedilmez; rozet denetimi ve veri gerçek kalır; sayfa yenilenince kalkar
let rozetDenemesiAcik = false;
/** Denemeyi açar (true) ya da kapatır; döner: açık mı */
export function rozetDenemesi(acik = true) { rozetDenemesiAcik = !!acik; return rozetDenemesiAcik; }
export function rozetDurumu(profilId) {
  const veri = ilerlemeVerisi(profilId);
  const deneme = rozetDenemesiAcik ? bugunAnahtari() : null;
  return ROZETLER.map((r) => ({ id: r.id, ad: r.ad, ikon: r.ikon, olcut: r.olcut, kademe: r.kademe, doruk: !!r.doruk, kazanildi: veri.rozetler[r.id] ?? deneme })); // S60: kademe ve doruk
}

/** Günlük süre mesajı: uzun çalışmada “bugünlük yeter”, hedef dolunca kutlama + yeter (kurs dersinde yalnız uzun çalışma uyarısı) */
export function bugunlukMesaji(d, { kurs = false } = {}) {
  if (!d) return null;
  if (d.uzun) {
    return { tur: 'uyari', baslik: 'Bugünlük yeter',
      metin: `Bugün ${d.dk} dakika çalıştın; bu, günlük hedefinin epey üstünde. Şimdi ara verme zamanı. Dinlenmek de öğrenmenin bir parçası, yarın devam edersin.` };
  }
  if (d.hedefTamam && !kurs) {
    return { tur: 'basari', baslik: 'Bugünkü hedefin tamam',
      metin: `${d.hedefDk} dakikalık hedefine ulaştın. Bugünlük yeter diyebilirsin; istersen kısa bir tur daha yap, ama şart değil.` };
  }
  return null;
}

/** “Sonuçları sil”: XP, seri günleri ve rozetler silinir; günlük hedef seçimi kalır */
export function ilerlemeSonuclariniSil(profilId) {
  const pid = pidBul(profilId);
  if (!pid) return false;
  const eski = veriDuzelt(oku(ONEK + pid));
  return yaz(ONEK + pid, bosVeri(eski?.gunlukHedefDk));
}

/**
 * S35b: Olaya bağlı rozeti verir (ROZETLER’de ozel: true olanlar; ör. kurs bitirme). Kazanılmışsa yeniden yazmaz.
 * Döner: { yeni: true|false, rozet: { id, ad, ikon }, kazanildi } | null (profil yok, rozet bilinmiyor ya da kaydedilemedi)
 */
export function rozetVer(id, profilId) {
  const pid = pidBul(profilId);
  const r = ROZETLER.find((x) => x.id === id && x.ozel);
  if (!pid || !r) return null;
  const veri = ilerlemeVerisi(pid);
  const rozet = { id: r.id, ad: r.ad, ikon: r.ikon, olcut: r.olcut }; // S56: ölçüt ödül kartında
  if (veri.rozetler[id]) return { yeni: false, rozet, kazanildi: veri.rozetler[id] };
  veri.rozetler[id] = bugunAnahtari();
  return veriYaz(pid, veri) ? { yeni: true, rozet, kazanildi: veri.rozetler[id] } : null;
}

// ---------- Kayıt eklenince: XP, rozet, günlük durum (çerçeve sonucu kazanimAl ile okur) ----------
const kazanimlar = new Map();

function kayitIsle(kayit) {
  const pid = kayit?.profilId;
  if (!pid || typeof kayit.tarih !== 'string') return null;
  const okunan = veriDuzelt(oku(ONEK + pid));
  const veri = okunan ?? kayitlardanKur(pid, kayit.id);
  const onceki = seviyeOzeti(veri);
  const g = gunIsle(veri, kayit, bugunAnahtari()); // S49: kaydın günü sunucu (ya da cihaz) saatinden, geriye gitmez
  const seviye = seviyeGuncelle(veri, g.gun);
  const yeniRozetler = rozetleriDenetle(veri, kayitlariGetir(pid), g.gun);
  veriYaz(pid, veri);
  return {
    xp: g.xp, hedefYeni: g.hedefYeni, xpSinirDoldu: g.xpSinirDoldu, seviye, seviyeAtladi: seviye.seviye > onceki.seviye,
    ilkYeni: g.ilkYeni, haftaYeni: g.haftaYeni, etkinYeni: g.etkinYeni, // S49
    kaptanYildiziYeni: !!seviye.kaptan && seviye.kaptan.yildiz > (onceki.kaptan?.yildiz ?? 0), // S49
    // S56: ödül sırasında çubuk önceki yüzdeden dolar, ikon önceki seviyeden dönüşür
    onceki: { seviye: onceki.seviye, yuzde: onceki.yuzde, denizSira: onceki.denizSira, deniz: onceki.deniz, kaptan: onceki.kaptan?.yildiz ?? 0 },
    yeniRozetler: yeniRozetler.map((r) => ({ id: r.id, ad: r.ad, ikon: r.ikon, olcut: r.olcut })), // S56: ölçüt ödül kartında
    bugun: bugunHesapla(veri, g.gun),
  };
}

dinle(OLAYLAR.KAYIT_EKLENDI, (kayit) => {
  try {
    const k = kayitIsle(kayit);
    if (!k) return;
    kazanimlar.set(kayit.id, k);
    if (kazanimlar.size > 20) kazanimlar.delete(kazanimlar.keys().next().value);
  } catch (h) { console.error('[motivasyon]', h); }
});

/** Kaydın kazanımı (bir kez okunur): { xp, hedefYeni, xpSinirDoldu, seviye (seviyeBilgisi), seviyeAtladi, ilkYeni, haftaYeni, etkinYeni, kaptanYildiziYeni,
 *  onceki { seviye, yuzde, denizSira, deniz, kaptan } (S56: kayıttan önceki seviye), yeniRozetler [{ id, ad, ikon, olcut }], bugun } | null */
export function kazanimAl(kayitId) {
  const k = kazanimlar.get(kayitId) ?? null;
  kazanimlar.delete(kayitId);
  return k;
}
