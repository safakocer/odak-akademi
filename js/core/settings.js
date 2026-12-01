// Ayarların kalıcılığı: etkin profilin ayarlarını uygular, değişiklikleri profil.ayarlar'a kaydeder; veri silme işlemleri (S34a: profil ya da sınıfı değişince görünüm de profille birlikte uygulanır; S36a: yönetim paneli yalnız geliştirme ortamında var mı)
import { ayarlariUygula, degisinceHaberVer, molaRehberiAcikMi } from './a11y.js';
import { anahtarlar, sil } from './storage.js';
import { dinle, OLAYLAR, uygulamaDurumu } from './store.js';
import { aktifProfil, profilGuncelle, VARSAYILAN_AYARLAR } from './profile.js';
import { toastGoster } from './ui.js';
import { profilGorunumu } from './hesap.js';

const AYAR_ALANLARI = Object.keys(VARSAYILAN_AYARLAR); // tema, yaziBoyutu, font, ses, hareketAzalt, molaRehberi (S10)
let baslatildi = false;
let uyguluyor = false;

const ayniMi = (a = {}, b = {}) => AYAR_ALANLARI.every((k) => a[k] === b[k]);
const sadece = (a) => Object.fromEntries(AYAR_ALANLARI.map((k) => [k, a[k]]));

/** Profil ayarlarını ekrana uygular (kaydetmeden). S34a: önce görünüm (ilkokul → çocuk), sonra ayarlar; arada hiçbir şey kaydedilmez
 *  (görünüm değişince a11y dinleyicilere haber verir; o an ekrandaki eski profilin ayarları yeni profile yazılmasın diye uyguluyor açık) */
function profilAyarlariniUygula(profil) {
  uyguluyor = true;
  try {
    profilGorunumu(profil, { yenile: !profil }); // profil yoksa ayar uygulanmaz: görünüm kendisi yeniler
    if (profil) ayarlariUygula({ ...VARSAYILAN_AYARLAR, ...profil.ayarlar }); // profil yoksa ayarlar olduğu gibi kalır
  } finally { uyguluyor = false; }
}

// S34a: etkin profilin sınıfı değişti (ör. 5 → 3): görünüm yeniden hesaplanır
function profilGuncellendi({ profil, ayarMi } = {}) {
  if (ayarMi || !profil) return;
  uyguluyor = true;
  try { profilGorunumu(profil); } finally { uyguluyor = false; }
}

/** Ekrandaki ayarları etkin profile kaydeder; değişiklik yoksa yazmaz. */
function kaydet(ayarlar) {
  if (uyguluyor) return;
  const profil = uygulamaDurumu.al().profil;
  if (!profil || ayniMi(profil.ayarlar, ayarlar)) return;
  const { hata } = profilGuncelle(profil.id, { ayarlar: sadece(ayarlar) });
  if (hata) toastGoster('Ayar şimdilik kaydedilemedi; bu oturumda geçerli.', { tur: 'uyari' });
}

/**
 * Uygulama açılışında, profilBaslat()'tan ÖNCE bir kez çağrılır.
 * Kayıtlı profilin ayarlarını hemen uygular (ekran yanıp sönmesin), sonra değişiklikleri izler.
 */
export function ayarlarBaslat() {
  if (baslatildi) return;
  baslatildi = true;
  profilAyarlariniUygula(aktifProfil());
  dinle(OLAYLAR.PROFIL_DEGISTI, profilAyarlariniUygula);
  dinle(OLAYLAR.PROFIL_GUNCELLENDI, profilGuncellendi);
  degisinceHaberVer(kaydet);
}

/** Görünüm ayarlarını varsayılana döndürür (etkin profile de kaydedilir). S10: mola hatırlatıcısı görünüm ayarı değildir, olduğu gibi kalır */
export function ayarlariSifirla() {
  ayarlariUygula({ ...VARSAYILAN_AYARLAR, molaRehberi: molaRehberiAcikMi() });
}

/** Bu cihazdaki tüm Odak Akademi verilerini siler (profiller, sonuçlar). Silinen anahtar sayısını döndürür.
 *  S27: '__' ile başlayan cihaz anahtarları (ör. __hesap: yöneticinin verdiği görünüm) silinmez */
export function tumVeriyiSil() {
  const liste = anahtarlar().filter((k) => k !== 'surum' && !k.startsWith('__'));
  liste.forEach((k) => sil(k));
  return liste.length;
}

// ---------- S36a: Yönetim paneli (yalnız geliştirme) ----------
// Panel yonetim/ klasöründedir ve yayına konmaz. Bağlantı yalnız panel dosyası aynı kaynakta gerçekten varsa gösterilir.
// HEAD isteği service worker’dan geçmez (yalnız GET önbelleklenir); JavaScript türü beklenir, böylece “her adrese index.html” veren barındırmada da yanlış çıkmaz.
export const YONETIM_ADRESI = 'yonetim/index.html';
const YONETIM_ISARETI = new URL('../../yonetim/js/panel.js', import.meta.url);
let yonetimSozu = null;

/** Yönetim paneli bu kaynakta var mı. Döner: Promise<true|false> (bir kez sorulur; çevrimdışı ya da yayında false) */
export function yonetimPaneliVarMi() {
  yonetimSozu ??= fetch(YONETIM_ISARETI, { method: 'HEAD', cache: 'no-store' })
    .then((y) => y.ok && /javascript/i.test(y.headers.get('content-type') ?? ''))
    .catch(() => false);
  return yonetimSozu;
}
