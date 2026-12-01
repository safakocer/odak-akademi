// Egzersiz ayar dosyalarının ortak katmanı (S36d; S55e: oyunun isteğe bağlı seviyeKontrol’ü sınıfın bütün etkin basamaklarıyla (ör. ters yön ya da 6 × 6 yalnız son basamakta); S40: oyunun isteğe bağlı sinifKontrol’ü sınıf bantları denetiminde; S39b: hiz türü (simge hızı merdiveni {baslangic, en, enCok}, simge/sn); S36e: merdiven türü (flaş süresi aralığı), sınıf bandı olmayan oyun (bantYok); S36f: sinir türü (hafızada düzey sınırı {en, enCok}), oyun başına bir kez çalışan genelKontrol, basamaksız bölüm (okuma ayarları), basamakSeviyeleri): data/egzersiz-ayarlari/<alan>.json için alan meta verisi, değer ve dosya denetimi, kod içi varsayılanla birleştirme, basamak tutarlılığı ve sınıf bantlarının denetimi (saf; yükleme veri-yukle.js ile). Uygulama ve yönetim paneli aynı kuralları kullanır
import { veriYukle } from '../core/veri-yukle.js';
import { SINIFLAR, KADEMELER, YONERGE_SINIRI, egzersizBantlariBirlestir, egzersizBandiDuzelt, seviyeleriUyarla } from '../core/siniflar.js';

/*
 * Alan tanımı (ör. dikkat-ayarlari.js): { ad, etiket, adres ('data/egzersiz-ayarlari/<ad>.json'), surum, egzersizler: { <egzersiz>: Oyun } }
 * Oyun: { etiket, basamakAdlari [n], genel [Alan] (oyun başına), alanlar [Alan] (her basamakta), varsayilan { <genel alan>, basamaklar [n] } (dosya biçimi),
 *         bantDeneme? Alan (sınıf bandında basamağa deneme yazılabilir), bantOzel? [Alan] (sınıf bandındaki oyuna özel tek değerler), bantYok? (S36e: sınıf bandı yazılamaz, ör. göz molası),
 *         kontrol?(basamak, ayar) → { hatalar?: [metin], uyarilar?: [metin] } (uygulama biçimiyle, her basamakta),
 *         genelKontrol?(ayar) → aynı biçim (S36f: oyun başına bir kez; genel değerlerin birbirine ve 1. basamağa göre denetimi),
 *         sinifKontrol?(basamak, sinif) → { hatalar? } (S40: sınıf bantları denetiminde her sınıfın etkin basamağında; ör. Fener Gözü’nde ilkokulda tek harf),
 *         seviyeKontrol?(seviyeler, sinif) → { hatalar?, uyarilar? } (S55e: sınıf bantları denetiminde sınıfın bütün etkin basamaklarıyla bir kez; basamağın sırasına bağlı kural) }
 * S36f: basamakAdlari boş olabilir (basamaksız bölüm, ör. okuma ayarları: yalnız genel değerler; dosyada basamaklar: []).
 * Alan: { ad, etiket, tur, aciklama, birim?, en?, enCok?, adim? (vars. 1), zor? 'artar'|'azalir' (üst basamakta değer bu yöne gidince oyun zorlaşır),
 *         secenekler? [{ deger, etiket }], secenekler2? (ciftler’in ikinci öğesi), enAz? (vars. 1), enCokOge? }
 * Türler: sayi | surekli (sayı ya da null = “sürekli”; uygulamada Infinity) | aralik ([en, enCok]) | secim | liste (seçeneklerden tekrarsız dizi) | ciftler ([[seçenek, seçenek2]], tekrarsız)
 *         | merdiven (S36e: { baslangic, en, enCok }; flaş süresi merdiveni, en ≤ baslangic ≤ enCok; her sayı alanın en/enCok/adim sınırında)
 *         | sinir (S36f: { en, enCok }; hafızada merdivenin düzey sınırı, en ≤ enCok; memory-core ve sınıf bantları bu biçimi okur)
 *         | hiz (S39b: { baslangic, en, enCok }; Say Bakalım’ın simge hızı merdiveni (simge/sn), en ≤ baslangic ≤ enCok; merdivenle aynı kural, etiketler hıza göre)
 * Dosya: { surum, aciklama?, egzersizler: { <egzersiz>: { <genel alan>?, basamaklar? [n × { <alan>? }] } } }; eksik alan ve egzersiz kod içi varsayılandan gelir.
 * Hata varsa uygulama dosyanın tamamını kullanmaz (kod içi varsayılan); uyarı (tutarlılık, tanınmayan alan) kullanıma engel değildir.
 */

const nesneMi = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const sayiMi = (v) => typeof v === 'number' && Number.isFinite(v);
const kopya = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const sayiMetni = (n) => (Number.isFinite(n) ? n.toLocaleString('tr-TR', { maximumFractionDigits: 3 }) : 'sürekli');
const secenekVar = (liste, v) => (liste ?? []).some((s) => s.deger === v);
const secenekEtiketi = (liste, v) => liste?.find((s) => s.deger === v)?.etiket ?? String(v);
export const SURE_NOTU_SINIRI = 160;
const ALISTIRMA_SINIRI = Object.freeze({ deneme: [1, 20], sureSn: [5, 60] }); // siniflar.js alistirmaDuzelt ile aynı
// S36e: flaş süresi merdiveni (flas.js merdivenOlustur girdisi)
export const MERDIVEN_ALANLARI = Object.freeze(['baslangic', 'en', 'enCok']);
export const MERDIVEN_ETIKETI = Object.freeze({ baslangic: 'başlangıç', en: 'en kısa', enCok: 'en uzun' });
// S36f: hafızada düzey sınırı (memory-core merdivenOlustur girdisi)
export const SINIR_ALANLARI = Object.freeze(['en', 'enCok']);
export const SINIR_ETIKETI = Object.freeze({ en: 'en az', enCok: 'en çok' });
// S39b: simge hızı merdiveni (Say Bakalım; alanlar merdivenle aynı, etiketler hıza göre)
export const HIZ_ETIKETI = Object.freeze({ baslangic: 'başlangıç', en: 'en düşük', enCok: 'en yüksek' });
/** Nesne biçimli türlerin alanları ve etiketleri (merdiven, sinir, S39b: hiz); diğer türlerde null */
export const nesneAlanlari = (a) => (a.tur === 'merdiven' ? { adlar: MERDIVEN_ALANLARI, etiket: MERDIVEN_ETIKETI }
  : a.tur === 'hiz' ? { adlar: MERDIVEN_ALANLARI, etiket: HIZ_ETIKETI }
    : a.tur === 'sinir' ? { adlar: SINIR_ALANLARI, etiket: SINIR_ETIKETI } : null);

function sayiHatasi(a, n) {
  if (!sayiMi(n)) return 'sayı olmalı';
  if (a.en != null && n < a.en) return `en az ${sayiMetni(a.en)} olmalı`;
  if (a.enCok != null && n > a.enCok) return `en çok ${sayiMetni(a.enCok)} olmalı`;
  const adim = a.adim ?? 1;
  const k = (n - (a.en ?? 0)) / adim;
  return Math.abs(k - Math.round(k)) > 1e-9 ? `${sayiMetni(adim)} adımlarla olmalı` : null;
}

/** Değerin alana uygunluğu (dosya biçimi) → hata metni ya da null */
export function degerHatasi(a, v) {
  switch (a.tur) {
    case 'sayi': return sayiHatasi(a, v);
    case 'surekli': return v === null ? null : sayiHatasi(a, v);
    case 'aralik':
      if (!Array.isArray(v) || v.length !== 2) return 'iki sayılık aralık olmalı: [en az, en çok]';
      return sayiHatasi(a, v[0]) ?? sayiHatasi(a, v[1]) ?? (v[0] > v[1] ? 'aralığın ilk sayısı ikincisinden büyük olamaz' : null);
    case 'merdiven': {
      if (!nesneMi(v) || Object.keys(v).some((k) => !MERDIVEN_ALANLARI.includes(k)) || MERDIVEN_ALANLARI.some((k) => v[k] === undefined)) return 'başlangıç, en kısa ve en uzun süreyi içermeli: { baslangic, en, enCok }';
      for (const k of MERDIVEN_ALANLARI) { const h = sayiHatasi(a, v[k]); if (h) return `${MERDIVEN_ETIKETI[k]}: ${h}`; }
      if (v.en > v.enCok) return 'en kısa süre en uzun süreden büyük olamaz';
      return v.baslangic < v.en || v.baslangic > v.enCok ? 'başlangıç süresi en kısa ile en uzun süre arasında olmalı' : null;
    }
    case 'hiz': { // S39b
      if (!nesneMi(v) || Object.keys(v).some((k) => !MERDIVEN_ALANLARI.includes(k)) || MERDIVEN_ALANLARI.some((k) => v[k] === undefined)) return 'başlangıç, en düşük ve en yüksek hızı içermeli: { baslangic, en, enCok }';
      for (const k of MERDIVEN_ALANLARI) { const h = sayiHatasi(a, v[k]); if (h) return `${HIZ_ETIKETI[k]}: ${h}`; }
      if (v.en > v.enCok) return 'en düşük hız en yüksek hızdan büyük olamaz';
      return v.baslangic < v.en || v.baslangic > v.enCok ? 'başlangıç hızı en düşük ile en yüksek hız arasında olmalı' : null;
    }
    case 'sinir': {
      if (!nesneMi(v) || Object.keys(v).some((k) => !SINIR_ALANLARI.includes(k)) || SINIR_ALANLARI.some((k) => v[k] === undefined)) return 'en az ve en çok değeri içermeli: { en, enCok }';
      for (const k of SINIR_ALANLARI) { const h = sayiHatasi(a, v[k]); if (h) return `${SINIR_ETIKETI[k]}: ${h}`; }
      return v.en > v.enCok ? 'en az değer en çok değerden büyük olamaz' : null;
    }
    case 'secim': return secenekVar(a.secenekler, v) ? null : `şunlardan biri olmalı: ${a.secenekler.map((s) => s.etiket).join(', ')}`;
    case 'liste':
    case 'ciftler': {
      if (!Array.isArray(v)) return 'liste olmalı';
      const enAz = a.enAz ?? 1;
      if (v.length < enAz) return `en az ${enAz} öğe olmalı`;
      if (a.enCokOge != null && v.length > a.enCokOge) return `en çok ${a.enCokOge} öğe olmalı`;
      if (new Set(v.map((x) => JSON.stringify(x))).size !== v.length) return 'aynı öğe iki kez yazılmış';
      const gecersiz = a.tur === 'liste'
        ? v.find((x) => !secenekVar(a.secenekler, x))
        : v.find((x) => !Array.isArray(x) || x.length !== 2 || !secenekVar(a.secenekler, x[0]) || !secenekVar(a.secenekler2, x[1]));
      return gecersiz !== undefined ? `tanınmayan öğe: ${JSON.stringify(gecersiz)}` : null;
    }
    default: return 'tanınmayan alan türü';
  }
}

/** Değerin kısa Türkçe metni (dosya ya da uygulama biçimi): 1.700 ms, sürekli, 500-900 ms, kare (mavi) … */
export function degerBicimle(a, v) {
  if (v === undefined) return '(yok)';
  const birim = a.birim ? ` ${a.birim}` : '';
  switch (a.tur) {
    case 'sayi':
    case 'surekli': return v === null || v === Infinity ? 'sürekli' : `${sayiMetni(v)}${birim}`;
    case 'aralik': return Array.isArray(v) ? `${sayiMetni(v[0])}-${sayiMetni(v[1])}${birim}` : String(v);
    case 'merdiven':
    case 'hiz': return nesneMi(v) ? `${sayiMetni(v.baslangic)}${birim} (${sayiMetni(v.en)}-${sayiMetni(v.enCok)})` : String(v);
    case 'sinir': return nesneMi(v) ? `${sayiMetni(v.en)}-${sayiMetni(v.enCok)}${birim}` : String(v);
    case 'secim': return secenekEtiketi(a.secenekler, v);
    case 'liste': return Array.isArray(v) ? v.map((x) => secenekEtiketi(a.secenekler, x)).join(', ') : String(v);
    case 'ciftler': return Array.isArray(v) ? v.map((x) => `${secenekEtiketi(a.secenekler, x?.[0])} (${secenekEtiketi(a.secenekler2, x?.[1])})`).join(', ') : String(v);
    default: return String(v);
  }
}

/** Alanın sınır metni: “300-5000 ms, 50 adımla; sürekli de olabilir” (panel açıklaması) */
export function sinirMetni(a) {
  if (a.tur === 'secim') return `Seçenekler: ${a.secenekler.map((s) => s.etiket).join(', ')}.`;
  if (a.tur === 'liste' || a.tur === 'ciftler') return `${a.enAz ?? 1}-${a.enCokOge ?? a.secenekler.length} öğe, tekrarsız.`;
  const adim = (a.adim ?? 1) !== 1 ? `, ${sayiMetni(a.adim)} adımla` : '';
  return `${sayiMetni(a.en)}-${sayiMetni(a.enCok)}${a.birim ? ` ${a.birim}` : ''}${adim}${a.tur === 'surekli' ? '; “sürekli” de olabilir' : ''}${a.tur === 'merdiven' ? '; başlangıç en kısa ile en uzun arasında' : ''}${a.tur === 'hiz' ? '; başlangıç en düşük ile en yüksek arasında' : ''}${a.tur === 'sinir' ? '; en az, en çoktan büyük olamaz' : ''}.`;
}

/** Zorluk yönünün metni (panel) */
export const zorMetni = (a) => (a.zor === 'artar' ? 'Üst basamakta bu değer küçülmemeli (büyüdükçe zorlaşır).'
  : a.zor === 'azalir' ? 'Üst basamakta bu değer büyümemeli (küçüldükçe zorlaşır).' : '');

const uygulamaDegeri = (a, v) => (a.tur === 'surekli' && v === null ? Infinity : kopya(v));

/** Dosyadaki oyun ayarını kod içi varsayılanla tamamlar (dosya biçimi; değer denetlenmez, tanınmayan alanlar korunur) */
export function oyunDosyaHali(oyun, d) {
  const v = oyun.varsayilan;
  const g = nesneMi(d) ? d : {};
  const s = {};
  for (const a of oyun.genel) s[a.ad] = kopya(g[a.ad] !== undefined ? g[a.ad] : v[a.ad]);
  const bs = Array.isArray(g.basamaklar) && g.basamaklar.length === v.basamaklar.length ? g.basamaklar : [];
  s.basamaklar = v.basamaklar.map((vb, i) => {
    const b = nesneMi(bs[i]) ? bs[i] : {};
    const t = Object.fromEntries(oyun.alanlar.map((a) => [a.ad, kopya(b[a.ad] !== undefined ? b[a.ad] : vb[a.ad])]));
    for (const k of Object.keys(b)) if (!(k in t)) t[k] = kopya(b[k]);
    return t;
  });
  for (const k of Object.keys(g)) if (!(k in s)) s[k] = kopya(g[k]);
  return s;
}

// Uygulama biçimi: yalnız tanımlı alanlar; surekli null → Infinity
function uygulamaHali(oyun, d) {
  const t = oyunDosyaHali(oyun, d);
  const s = {};
  for (const a of oyun.genel) s[a.ad] = uygulamaDegeri(a, t[a.ad]);
  s.basamaklar = t.basamaklar.map((b) => Object.fromEntries(oyun.alanlar.map((a) => [a.ad, uygulamaDegeri(a, b[a.ad])])));
  return s;
}

/** Basamaklar arası tutarlılık: üst basamak alttakinden kolay olmasın → [{ sira (0’dan; kolaylaşan basamak), alan, mesaj }] */
export function tutarlilikUyarilari(oyun, basamaklar) {
  const adlar = oyun.basamakAdlari;
  const sonuc = [];
  const sayisal = (a, v) => (a.tur === 'surekli' && v === null ? Infinity : v);
  for (const a of oyun.alanlar) {
    if (!a.zor) continue;
    for (let i = 1; i < basamaklar.length; i++) {
      const once = sayisal(a, basamaklar[i - 1]?.[a.ad]);
      const simdi = sayisal(a, basamaklar[i]?.[a.ad]);
      if (typeof once !== 'number' || typeof simdi !== 'number') continue;
      if (a.zor === 'artar' ? simdi < once : simdi > once) {
        sonuc.push({ sira: i, alan: a.ad, mesaj: `${i + 1}. basamak (${adlar[i] ?? ''}) ${i}. basamaktan (${adlar[i - 1] ?? ''}) kolay: ${a.etiket} ${degerBicimle(a, once)} → ${degerBicimle(a, simdi)}. ${zorMetni(a)}` });
      }
    }
  }
  return sonuc;
}

/** Ayar dosyasını denetler → { hatalar: [{ alan, mesaj }], uyarilar: [{ alan, mesaj }] } */
export function dosyaDenetle(veri, tanim) {
  const hatalar = [];
  const uyarilar = [];
  const H = (alan, mesaj) => hatalar.push({ alan, mesaj });
  const U = (alan, mesaj) => uyarilar.push({ alan, mesaj });
  if (!nesneMi(veri)) { H('dosya', 'Bir JSON nesnesi olmalı.'); return { hatalar, uyarilar }; }
  if (!Number.isInteger(veri.surum) || veri.surum < 1) H('surum', 'Pozitif tam sayı olmalı.');
  else if (veri.surum > tanim.surum) H('surum', `Uygulama bu dosyanın en çok ${tanim.surum}. sürümünü tanıyor.`);
  if (veri.aciklama !== undefined && typeof veri.aciklama !== 'string') H('aciklama', 'Metin olmalı.');
  for (const k of Object.keys(veri)) if (!['surum', 'aciklama', 'egzersizler'].includes(k)) U(k, 'Tanınmayan alan; uygulama kullanmaz.');
  if (veri.egzersizler === undefined) { U('egzersizler', 'Yok; bütün oyunlar kod içi varsayılanla çalışır.'); return { hatalar, uyarilar }; }
  if (!nesneMi(veri.egzersizler)) { H('egzersizler', 'Nesne olmalı.'); return { hatalar, uyarilar }; }
  for (const k of Object.keys(veri.egzersizler)) if (!tanim.egzersizler[k]) U(`egzersizler.${k}`, 'Tanınmayan egzersiz; uygulama kullanmaz.');

  for (const [ad, oyun] of Object.entries(tanim.egzersizler)) {
    const d = veri.egzersizler[ad];
    if (d === undefined) continue;
    const yol = `egzersizler.${ad}`;
    if (!nesneMi(d)) { H(yol, `${oyun.etiket}: nesne olmalı.`); continue; }
    const once = hatalar.length;
    for (const k of Object.keys(d)) if (k !== 'basamaklar' && !oyun.genel.some((a) => a.ad === k)) U(`${yol}.${k}`, `${oyun.etiket}: tanınmayan alan; uygulama kullanmaz.`);
    for (const a of oyun.genel) {
      const h = d[a.ad] !== undefined ? degerHatasi(a, d[a.ad]) : null;
      if (h) H(`${yol}.${a.ad}`, `${oyun.etiket}, ${a.etiket}: ${h}.`);
    }
    const n = oyun.basamakAdlari.length;
    if (d.basamaklar !== undefined) {
      if (!Array.isArray(d.basamaklar) || d.basamaklar.length !== n) H(`${yol}.basamaklar`, `${oyun.etiket}: ${n} basamaklık liste olmalı.`);
      else d.basamaklar.forEach((b, i) => {
        const by = `${yol}.basamaklar[${i}]`;
        const on = `${oyun.etiket}, ${i + 1}. basamak (${oyun.basamakAdlari[i]})`;
        if (!nesneMi(b)) { H(by, `${on}: nesne olmalı.`); return; }
        for (const k of Object.keys(b)) if (!oyun.alanlar.some((a) => a.ad === k)) U(`${by}.${k}`, `${on}: tanınmayan alan; uygulama kullanmaz.`);
        for (const a of oyun.alanlar) {
          const h = b[a.ad] !== undefined ? degerHatasi(a, b[a.ad]) : null;
          if (h) H(`${by}.${a.ad}`, `${on}, ${a.etiket}: ${h}.`);
        }
      });
    }
    if (hatalar.length > once) continue; // çapraz denetim ve tutarlılık yalnız geçerli değerlerle
    const t = uygulamaHali(oyun, d);
    t.basamaklar.forEach((b, i) => {
      const k = oyun.kontrol?.(b, t) ?? {};
      const on = `${oyun.etiket}, ${i + 1}. basamak (${oyun.basamakAdlari[i]}): `;
      (k.hatalar ?? []).forEach((m) => H(`${yol}.basamaklar[${i}]`, on + m));
      (k.uyarilar ?? []).forEach((m) => U(`${yol}.basamaklar[${i}]`, on + m));
    });
    const g = oyun.genelKontrol?.(t) ?? {}; // S36f: oyun başına bir kez
    (g.hatalar ?? []).forEach((m) => H(yol, `${oyun.etiket}: ${m}`));
    (g.uyarilar ?? []).forEach((m) => U(yol, `${oyun.etiket}: ${m}`));
    tutarlilikUyarilari(oyun, t.basamaklar).forEach((u) => U(`${yol}.basamaklar[${u.sira}].${u.alan}`, `${oyun.etiket}: ${u.mesaj}`));
  }
  return { hatalar, uyarilar };
}

/** Bütün oyunların uygulama ayarı: dosya geçerliyse dosya + varsayılan, değilse (ya da veri yoksa) kod içi varsayılan → { <egzersiz>: { <genel>, basamaklar } } */
export function ayarlariHazirla(tanim, veri) {
  const gecerli = nesneMi(veri) && !dosyaDenetle(veri, tanim).hatalar.length;
  return Object.fromEntries(Object.entries(tanim.egzersizler).map(([ad, o]) => [ad, uygulamaHali(o, gecerli ? veri.egzersizler?.[ad] : null)]));
}

const sozler = new Map();
/** Uygulamada: alanın ayar dosyasını bir kez okur (veri-yukle; bozuksa kod içi varsayılan, konsola tek uyarı). Döner: Promise<ayarlariHazirla sonucu> */
export function ayarlariYukle(tanim) {
  if (!sozler.has(tanim.adres)) {
    sozler.set(tanim.adres, veriYukle(tanim.adres, { denetle: (v) => dosyaDenetle(v, tanim).hatalar, varsayilan: null })
      .then(({ veri }) => ayarlariHazirla(tanim, veri)));
  }
  return sozler.get(tanim.adres);
}

/** Tek oyunun ayarı (bağımsız kopya; Infinity korunur) */
export const oyunAyariYukle = async (tanim, egzersiz) => structuredClone((await ayarlariYukle(tanim))[egzersiz]);

/** S36f: Çerçevenin seviye dizisi: basamak değerleri + ad (adlandir(b, i) verilirse ad ondan, yoksa adlar[i]); göz ve hafıza oyunları ortak kullanır */
export function basamakSeviyeleri(adlar, basamaklar, adlandir) {
  return Object.freeze(basamaklar.map((b, i) => Object.freeze({ ad: adlandir?.(b, i) ?? adlar[i], ...b })));
}

// ---------- Sınıf bantları (data/sinif-bantlari.json; S34e şeması, okuyan siniflar.js) ----------
/** Bir oyunun bandını (dosyadaki ham hâli) şemaya göre denetler; siniflar.js’in sessizce attığı alanlar burada hata olur */
export function bantDenetle(b, oyun, yol) {
  const hatalar = [];
  const H = (alan, mesaj) => hatalar.push({ alan, mesaj });
  if (!nesneMi(b)) { H(yol, `${oyun.etiket}: bant nesne olmalı.`); return { hatalar, uyarilar: [] }; }
  const n = oyun.basamakAdlari.length;
  const on = `${oyun.etiket}: `;
  const basamakAlani = (k) => oyun.alanlar.find((a) => a.ad === k) ?? (k === 'deneme' ? oyun.bantDeneme ?? null : null);
  const alanDenetle = (a, v, y, onEk) => {
    if (a.tur === 'surekli' && v === null) { H(y, `${on}${onEk}${a.etiket}: bantta “sürekli” yazılamaz; bir süre yazın ya da bu alanı bantta değiştirmeyin.`); return; }
    const h = degerHatasi(a, v);
    if (h) H(y, `${on}${onEk}${a.etiket}: ${h}.`);
  };
  for (const [k, v] of Object.entries(b)) {
    const y = `${yol}.${k}`;
    if (k === 'enCok' || k === 'baslangic') {
      if (!Number.isInteger(v) || v < 1 || v > n) H(y, `${on}${k === 'enCok' ? 'en yüksek' : 'başlangıç'} basamak 1-${n} arası tam sayı olmalı.`);
    } else if (k === 'basamaklar') {
      if (!Array.isArray(v)) { H(y, `${on}basamaklar liste olmalı.`); continue; }
      if (v.length > n) H(y, `${on}en çok ${n} basamak yazılabilir.`);
      v.slice(0, n).forEach((x, i) => {
        if (x === null) return;
        const by = `${y}[${i}]`;
        const onEk = `${i + 1}. basamak, `;
        if (!nesneMi(x)) { H(by, `${on}${onEk}nesne ya da null olmalı.`); return; }
        for (const [ak, av] of Object.entries(x)) {
          const a = basamakAlani(ak);
          if (!a) H(`${by}.${ak}`, `${on}${onEk}“${ak}” bu oyunda bant alanı değil (yazım yanlışı olabilir).`);
          else alanDenetle(a, av, `${by}.${ak}`, onEk);
        }
      });
    } else if (k === 'yonerge') {
      const { cumle, karakter } = YONERGE_SINIRI;
      if (!Array.isArray(v) || !v.length || v.length > cumle || v.some((m) => typeof m !== 'string' || !m.trim() || m.trim().length > karakter)) {
        H(y, `${on}kısa yönerge 1-${cumle} cümle, her biri en çok ${karakter} karakter olmalı.`);
      }
    } else if (k === 'sureNotu') {
      if (typeof v !== 'string' || !v.trim() || v.length > SURE_NOTU_SINIRI) H(y, `${on}süre notu boş olmayan, en çok ${SURE_NOTU_SINIRI} karakterlik metin olmalı.`);
    } else if (k === 'alistirma') {
      if (v === true) continue;
      if (!nesneMi(v)) { H(y, `${on}alıştırma true ya da nesne olmalı.`); continue; }
      for (const [ak, av] of Object.entries(v)) {
        if (ALISTIRMA_SINIRI[ak]) {
          const [en, enCok] = ALISTIRMA_SINIRI[ak];
          if (!Number.isInteger(av) || av < en || av > enCok) H(`${y}.${ak}`, `${on}alıştırma ${ak === 'deneme' ? 'deneme sayısı' : 'süresi (sn)'} ${en}-${enCok} arası tam sayı olmalı.`);
        } else if (ak === 'ayar') {
          if (!nesneMi(av)) { H(`${y}.ayar`, `${on}alıştırma ayarı nesne olmalı.`); continue; }
          for (const [bk, bv] of Object.entries(av)) {
            const a = oyun.alanlar.find((x) => x.ad === bk);
            if (!a) H(`${y}.ayar.${bk}`, `${on}alıştırma ayarında “${bk}” bu oyunun basamak alanı değil.`);
            else alanDenetle(a, bv, `${y}.ayar.${bk}`, 'alıştırma, ');
          }
        } else H(`${y}.${ak}`, `${on}tanınmayan alıştırma alanı “${ak}”.`);
      }
    } else if (k === 'aciklama') {
      if (typeof v !== 'string') H(y, `${on}açıklama metin olmalı.`);
    } else {
      const a = oyun.bantOzel?.find((x) => x.ad === k);
      if (!a) H(y, `${on}“${k}” bu oyunda bant alanı değil (yazım yanlışı olabilir).`);
      else alanDenetle(a, v, y, '');
    }
  }
  if (Number.isInteger(b.enCok) && Number.isInteger(b.baslangic) && b.baslangic > b.enCok) H(`${yol}.baslangic`, `${on}başlangıç basamağı en yüksek basamaktan büyük olamaz.`);
  return { hatalar, uyarilar: [] };
}

/** Bir sınıfta oyunun etkin basamakları: oyun ayarı + (kademe + sınıf) bandı → { bant (düzeltilmiş) | null, seviyeler } (uygulamadaki gibi) */
export function etkinBasamaklar(ayar, hamBant) {
  const bant = hamBant ? egzersizBandiDuzelt(hamBant) : null;
  return { bant, seviyeler: seviyeleriUyarla(ayar.basamaklar, bant) };
}

/**
 * Sınıf bantları dosyasındaki bu alanın oyunlarına ait bantları denetler; taban: ayarlariHazirla sonucu (vars. kod içi varsayılan).
 * Her sınıfta etkin basamaklar da denetlenir: oyunun kendi kuralı (hata) ve bandın yol açtığı yeni tutarlılık sorunları (uyarı).
 */
export function bantlariDenetle(veri, tanim, taban = ayarlariHazirla(tanim, null)) {
  const hatalar = [];
  const uyarilar = [];
  const ekle = (s) => { hatalar.push(...s.hatalar); uyarilar.push(...s.uyarilar); };
  if (!nesneMi(veri)) return { hatalar: [{ alan: 'dosya', mesaj: 'Bir JSON nesnesi olmalı.' }], uyarilar };
  const kapsamlar = [];
  if (veri.kademeler !== undefined) {
    if (!nesneMi(veri.kademeler)) hatalar.push({ alan: 'kademeler', mesaj: 'Nesne olmalı.' });
    else for (const k of Object.keys(veri.kademeler)) {
      if (!KADEMELER[k]) uyarilar.push({ alan: `kademeler.${k}`, mesaj: 'Tanınmayan kademe; uygulama kullanmaz.' });
      else kapsamlar.push([`kademeler.${k}.egzersiz`, veri.kademeler[k]?.egzersiz]);
    }
  }
  if (!nesneMi(veri.siniflar)) hatalar.push({ alan: 'siniflar', mesaj: 'Nesne olmalı.' });
  else for (const s of Object.keys(veri.siniflar)) {
    if (!SINIFLAR.includes(Number(s))) uyarilar.push({ alan: `siniflar.${s}`, mesaj: 'Tanınmayan sınıf; uygulama kullanmaz.' });
    else kapsamlar.push([`siniflar.${s}.egzersiz`, veri.siniflar[s]?.egzersiz]);
  }
  for (const [yol, harita] of kapsamlar) {
    if (harita === undefined) continue;
    if (!nesneMi(harita)) { hatalar.push({ alan: yol, mesaj: 'Nesne olmalı.' }); continue; }
    for (const [ad, oyun] of Object.entries(tanim.egzersizler)) {
      if (harita[ad] === undefined) continue;
      if (oyun.bantYok) hatalar.push({ alan: `${yol}.${ad}`, mesaj: `${oyun.etiket}: bu oyunun sınıf bandı yoktur (ayarı her sınıfta aynı); bandı silin.` });
      else ekle(bantDenetle(harita[ad], oyun, `${yol}.${ad}`));
    }
  }
  if (hatalar.length) return { hatalar, uyarilar };

  for (const s of SINIFLAR) {
    const ham = egzersizBantlariBirlestir(veri, s);
    for (const [ad, oyun] of Object.entries(tanim.egzersizler)) {
      if (!ham?.[ad] || !taban[ad] || oyun.bantYok) continue;
      const yol = `siniflar.${s}.egzersiz.${ad}`;
      const { bant, seviyeler } = etkinBasamaklar(taban[ad], ham[ad]);
      const onceden = new Set(tutarlilikUyarilari(oyun, taban[ad].basamaklar).map((u) => `${u.sira}:${u.alan}`));
      tutarlilikUyarilari(oyun, seviyeler).filter((u) => !onceden.has(`${u.sira}:${u.alan}`))
        .forEach((u) => uyarilar.push({ alan: yol, mesaj: `${s}. sınıf, ${oyun.etiket}: ${u.mesaj}` }));
      seviyeler.forEach((b, i) => [...(oyun.kontrol?.(b, taban[ad])?.hatalar ?? []), ...(oyun.sinifKontrol?.(b, s)?.hatalar ?? [])] // S40: + sınıfa göre kural
        .forEach((m) => hatalar.push({ alan: yol, mesaj: `${s}. sınıf, ${oyun.etiket}, ${i + 1}. basamak: ${m}` })));
      const sk = oyun.seviyeKontrol?.(seviyeler, s) ?? {}; // S55e: basamak sırasına bağlı kural
      (sk.hatalar ?? []).forEach((m) => hatalar.push({ alan: yol, mesaj: `${s}. sınıf, ${oyun.etiket}, ${m}` }));
      (sk.uyarilar ?? []).forEach((m) => uyarilar.push({ alan: yol, mesaj: `${s}. sınıf, ${oyun.etiket}, ${m}` }));
      if (bant?.baslangic > seviyeler.length) uyarilar.push({ alan: yol, mesaj: `${s}. sınıf, ${oyun.etiket}: başlangıç basamağı (${bant.baslangic}) en yüksek basamaktan (${seviyeler.length}) büyük; ${seviyeler.length}. basamaktan başlanır.` });
    }
  }
  return { hatalar, uyarilar };
}
