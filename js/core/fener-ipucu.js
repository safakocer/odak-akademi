// Fener’in temalı / sade ifade seçicisi (S52; S52-d: ayar yok, temalı söz her zaman ara sıra): data/fener-ipuclari.json’u yükler; son gösterilen ifadeleri ve günün ana sayfa seçimini profil başına storage.js ile saklar (anahtar fener:<profilId>). Seçim kuralı saf hâliyle fener-mesajlari.js’te (ipucuSec, temaliSozSec).
// Dosya yoksa ya da hatalıysa seçiciler null döner: çağıran kendi eski metnini gösterir (ya da hiçbir şey eklemez).
import { oku, yaz } from './storage.js';
import { etkinProfil } from './store.js';
import { gunAnahtari } from './utils.js';
import {
  IPUCU_ADRESI, SON_TEKRAR_YOK, fenerIpuclariDenetle, ipucuSec, temaliSozSec, ipucuSinifaUygun, ipucuMetniDoldur, sablonYerleri,
} from '../engine/fener-mesajlari.js';

let ifadeler = Object.freeze([]);
let yuklemeSozu = null;
let bellek = { son: [], gunluk: null }; // profil yokken (depoya yazılmaz)

const depoAnahtari = (p) => `fener:${p.id}`;

// Kayıt şeması: { son: [kimlik] (en eski → en yeni, en çok 5), gunluk: { gun, secim: { anahtar: kimlik | '' } } | null } ('' = o gün söz yok)
// S52’de yazılan tarz alanı okunmaz (S52-d: ayar kaldırıldı)
function kayitDuzelt(k) {
  const a = k && typeof k === 'object' ? k : {};
  const g = a.gunluk;
  return {
    son: Array.isArray(a.son) ? a.son.filter((x) => typeof x === 'string').slice(-SON_TEKRAR_YOK) : [],
    gunluk: g && typeof g.gun === 'string' && g.secim && typeof g.secim === 'object' ? { gun: g.gun, secim: { ...g.secim } } : null,
  };
}
function kayitOku() {
  const p = etkinProfil();
  return kayitDuzelt(p ? oku(depoAnahtari(p)) : bellek);
}
function kayitYaz(k) {
  const p = etkinProfil();
  if (p) yaz(depoAnahtari(p), k);
  else bellek = k;
}

/** Geçerli dosyanın ifadelerini etkin yapar (testler de kullanır). Hatalı dosya kullanılmaz. Döner: true | false */
export function fenerIpuclariniKullan(veri) {
  if (fenerIpuclariDenetle(veri).length) return false;
  ifadeler = Object.freeze(veri.ifadeler.map((i) => Object.freeze({ ...i, metin: i.metin.trim() })));
  return true;
}

/** Dosyayı bir kez yükler (app.js açılışta çağırır). Döner: Promise<true | false> */
export function fenerIpuclariYukle() {
  yuklemeSozu ??= import('./veri-yukle.js')
    .then((m) => m.veriYukle(IPUCU_ADRESI, { denetle: fenerIpuclariDenetle }))
    .then(({ veri }) => (veri ? fenerIpuclariniKullan(veri) : false))
    .catch((h) => { console.warn('[fener] İfade dosyası okunamadı; Fener eski metinleriyle konuşur.', h); return false; });
  return yuklemeSozu;
}

export const fenerIpuclariHazirMi = () => ifadeler.length > 0;

/** Son gösterilen ifade kimlikleri (en eski → en yeni) */
export const sonGosterilenler = () => [...kayitOku().son];

// Ortak akış: günlük seçim (varsa) → yeni seçim → son 5’e ve günlüğe yazma. sec(son) → ifade | null
function secVeKaydet(anahtar, sec, { gunluk, degerler, onizleme, sinif }) {
  if (!ifadeler.length) return null;
  const k = kayitOku();
  const bugun = gunAnahtari();
  const gunSecimi = k.gunluk?.gun === bugun;
  if (gunluk && gunSecimi && Object.hasOwn(k.gunluk.secim, anahtar)) {
    const id = k.gunluk.secim[anahtar];
    if (id === '') return null; // bugün bu durumda söz yok (ön söz ve ipucu için)
    const eski = ifadeler.find((i) => i.id === id && ipucuSinifaUygun(i, sinif));
    if (eski && sablonYerleri(eski.metin).every((a) => degerler[a] != null)) return ipucuMetniDoldur(eski.metin, degerler);
  }
  const secilen = sec(k.son);
  if (!onizleme) {
    const yeni = { ...k, son: secilen ? [...k.son.filter((x) => x !== secilen.id), secilen.id].slice(-SON_TEKRAR_YOK) : k.son };
    if (gunluk) yeni.gunluk = { gun: bugun, secim: { ...(gunSecimi ? k.gunluk.secim : {}), [anahtar]: secilen?.id ?? '' } };
    if (secilen || gunluk) kayitYaz(yeni);
  }
  return secilen ? ipucuMetniDoldur(secilen.metin, degerler) : null;
}

/**
 * Durum için bir ifade seçer (≈1/3 deniz, son 5 tekrar etmez) ve son gösterilenlere yazar. Döner: metin | null (dosya yok ya da uygun ifade yok)
 * durum: selamlama | baslangic | mola | basari | henuz | seri | veda
 * gunluk: true → aynı gün aynı ifade (ana sayfa; “gün içinde aynı mesaj”) · degerler: şablon yerleri ({ n } yalnız seri)
 * onizleme: true → hiçbir şey kaydedilmez · sinif: verilmezse etkin profilden · enCok: en çok karakter
 */
export function fenerIfadesi(durum, { gunluk = false, degerler = {}, onizleme = false, rastgele = Math.random, sinif, enCok } = {}) {
  const s = sinif ?? etkinProfil()?.sinif ?? null;
  return secVeKaydet(durum, (son) => ipucuSec(ifadeler, { durum, sinif: s, son, degerler, enCok, rastgele }),
    { gunluk, degerler, onizleme, sinif: s });
}

/**
 * S52-d: yalnız deniz sözü olan durumlar: giris (ana sayfada bilgi mesajının önüne) ve ipucu (dokununca).
 * ≈1/3 olasılıkla bir deniz sözü, yoksa null. gunluk: true ise karar (söz ya da “yok”) gün boyu anahtar adıyla saklanır.
 */
export function fenerTemaliSozu(durum, { anahtar = durum, gunluk = false, onizleme = false, rastgele = Math.random, sinif, enCok } = {}) {
  const s = sinif ?? etkinProfil()?.sinif ?? null;
  return secVeKaydet(`${durum}:${anahtar}`, (son) => temaliSozSec(ifadeler, { durum, sinif: s, son, enCok, rastgele }),
    { gunluk, degerler: {}, onizleme, sinif: s });
}
