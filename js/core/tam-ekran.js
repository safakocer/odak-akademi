// Tam ekran yardımcısı (S54): destek denetimi, aç/kapat ve düğme bağlama; üst çubuktaki düğme (bütün sayfa) ile egzersiz çerçevesi (yalnız egzersiz katmanı) aynı kodu kullanır.
// Tarayıcı desteklemiyorsa (ör. iPhone Safari) düğme gizli kalır. Tam ekrandayken düğme her zaman kapatır (sayfa ya da egzersiz fark etmez).

const kok = document.documentElement;

/** Tarayıcı tam ekranı destekliyor mu? */
export function tamEkranDestegi() {
  return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
}

/** Şu an tam ekranda olan öğe ya da null */
export function tamEkranOgesi() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

/** Tam ekran açık mı? oge verilirse yalnız o öğe tam ekrandaysa true */
export function tamEkrandaMi(oge) {
  const t = tamEkranOgesi();
  return oge ? t === oge : !!t;
}

/** Öğeyi (varsayılan bütün sayfa) tam ekrana alır. Döner: Promise<bool> (izin verilmezse false) */
export async function tamEkranAc(oge = kok) {
  const iste = oge.requestFullscreen || oge.webkitRequestFullscreen;
  if (!iste) return false;
  try { await iste.call(oge); return true; } catch { return false; }
}

/** Tam ekrandan çıkar (açık değilse bir şey yapmaz). Döner: Promise<bool> */
export async function tamEkranKapat() {
  if (!tamEkranOgesi()) return true;
  const cik = document.exitFullscreen || document.webkitExitFullscreen;
  if (!cik) return false;
  try { await cik.call(document); return true; } catch { return false; }
}

/** Tam ekransa kapatır, değilse öğeyi açar */
export function tamEkranDegistir(oge = kok) {
  return tamEkrandaMi() ? tamEkranKapat() : tamEkranAc(oge);
}

/** Tam ekran değişince fn(acikMi) çağrılır; kaydı silen fonksiyon döner */
export function tamEkranDinle(fn) {
  const isle = () => fn(tamEkrandaMi());
  document.addEventListener('fullscreenchange', isle);
  document.addEventListener('webkitfullscreenchange', isle);
  return () => {
    document.removeEventListener('fullscreenchange', isle);
    document.removeEventListener('webkitfullscreenchange', isle);
  };
}

/**
 * Düğmeyi bağlar: destek yoksa gizler, aria-pressed ve başlığı güncel tutar, tıklayınca aç/kapat.
 * oge: tam ekrana alınacak öğe (varsayılan bütün sayfa). Döner: bağı kaldıran fonksiyon
 */
export function tamEkranDugmesiBagla(dugme, { oge = kok } = {}) {
  if (!dugme) return () => {};
  dugme.hidden = !tamEkranDestegi();
  const guncelle = (acik) => {
    dugme.setAttribute('aria-pressed', String(acik));
    dugme.title = acik ? 'Tam ekrandan çık' : 'Tam ekran';
  };
  const tikla = () => { tamEkranDegistir(oge); };
  dugme.addEventListener('click', tikla);
  const dinlemeyiKaldir = tamEkranDinle(guncelle);
  guncelle(tamEkrandaMi());
  return () => { dugme.removeEventListener('click', tikla); dinlemeyiKaldir(); };
}
