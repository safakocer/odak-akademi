// Ortak veri yükleyici (S36a; S36f-d: dosya her açılışta tarayıcı önbelleğine güvenmeden sunucuya sorulur, panelde kaydedilen değer yenileyince görünür): data/*.json dosyasını getirir ve denetler; dosya yoksa, bozuksa ya da şemaya uymuyorsa kod içi varsayılanla sürer, konsola dosya başına tek uyarı yazar (çocuğa hata gösterilmez). Yönetim panelinin düzenlediği ayar dosyaları bununla okunur
// Kullanım: const { veri, kaynak } = await veriYukle('data/x.json', { denetle: (v) => [hata metinleri], varsayilan: KOD_ICI });
// Görünüme göre değer (S36): bir alanın çocuk görünümü için ayrı değeri aynı nesnede '<alan>@cocuk' adıyla yazılır; okuma gorunumDegeri() ile. Bu dosya başka modül içe aktarmaz.

const KOK = new URL('../../', import.meta.url); // proje kökü
const ADRES_DESENI = /^data\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.json$/;
export const COCUK_EKI = '@cocuk';

const sozler = new Map(); // adres → Promise<sonuç>
const uyarilan = new Set(); // aynı dosya için konsola bir kez yazılır

// Denetleyicinin dönüşünü hata metinleri dizisine çevirir: [metin | {alan?, mesaj}] ya da { hatalar: [...] }
function hataListesi(d) {
  const liste = Array.isArray(d) ? d : Array.isArray(d?.hatalar) ? d.hatalar : [];
  return liste.map((h) => (typeof h === 'string' ? h : [h?.alan, h?.mesaj].filter(Boolean).join(': ') || 'geçersiz alan'));
}

function tekUyari(adres, hatalar) {
  if (uyarilan.has(adres)) return;
  uyarilan.add(adres);
  console.warn(`[veri] ${adres} kullanılamadı; kod içindeki varsayılan değerlerle devam ediliyor.`, hatalar.slice(0, 5).join(' | '));
}

/**
 * Bir veri dosyasını bir kez yükler (aynı adres için aynı Promise döner; yenile: true yeniden getirir).
 * adres: proje köküne göre, yalnız data/ altındaki .json (ör. 'data/egzersiz-ayarlari/dikkat.json').
 * denetle(veri) → hata dizisi ya da { hatalar } (boş = geçerli; denetleyici hata fırlatırsa dosya geçersiz sayılır).
 * Döner: Promise<{ veri, kaynak: 'dosya' | 'varsayilan', hatalar: [metin] }>; hiçbir durumda hata fırlatmaz.
 */
export function veriYukle(adres, { denetle = () => [], varsayilan = null, yenile = false } = {}) {
  if (!yenile && sozler.has(adres)) return sozler.get(adres);
  const soz = (async () => {
    let hatalar;
    if (!ADRES_DESENI.test(String(adres))) {
      hatalar = ['adres data/ altında bir .json dosyası olmalı'];
    } else {
      try {
        // S36f-d: 'no-cache' = tarayıcının HTTP önbelleğindeki eski kopya doğrulanmadan kullanılmaz (çevrimdışında service worker önbelleği yine yanıt verir)
        const yanit = await fetch(new URL(adres, KOK), { cache: 'no-cache' });
        if (!yanit.ok) throw new Error(`dosya açılamadı (HTTP ${yanit.status})`);
        const veri = await yanit.json();
        hatalar = hataListesi(denetle(veri));
        if (!hatalar.length) return { veri, kaynak: 'dosya', hatalar };
      } catch (h) {
        hatalar = [h?.message || String(h)];
      }
    }
    tekUyari(String(adres), hatalar);
    return { veri: varsayilan, kaynak: 'varsayilan', hatalar };
  })();
  sozler.set(adres, soz);
  return soz;
}

/** Yüklenmiş dosyaları unutur (geliştirme ve testler için; uyarı belleği korunur) */
export function veriYukleSifirla(adres) {
  if (adres === undefined) sozler.clear();
  else sozler.delete(adres);
}

/** Görünüme göre değer: cocuk true ise nesnede '<alan>@cocuk' varsa o, yoksa ortak değer (nesne yoksa undefined) */
export function gorunumDegeri(nesne, alan, cocuk = false) {
  if (!nesne || typeof nesne !== 'object') return undefined;
  const ozel = `${alan}${COCUK_EKI}`;
  return cocuk && Object.hasOwn(nesne, ozel) ? nesne[ozel] : nesne[alan];
}
