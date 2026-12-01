// Güvenilir “şimdi” (S49): çevrimiçiyken uygulamanın kendi sunucusuna önbelleksiz HEAD isteği atılır ve yanıtın Date başlığıyla cihaz saati arasındaki fark tutulur; çevrimdışıyken ya da istek olmazsa cihaz saati. İstekte kişisel veri yok (gövde, çerez, yönlendiren adres gönderilmez). Başka modül içe aktarmaz
// HEAD isteği service worker’a takılmaz (sw.js yalnız GET isteklerini önbellekten yanıtlar)

const ADRES = new URL('../../manifest.webmanifest', import.meta.url); // aynı sunucuda, küçük dosya
const TAZE_MS = 30 * 60 * 1000; // bu kadar süre sonra sekmeye dönülünce yeniden sorulur
const EN_COK_GIDIS_DONUS_MS = 10000; // daha uzun süren yanıt kullanılmaz (fark güvenilmez)

let fark = null; // sunucu − cihaz (ms); null: cihaz saati
let sonEsitleme = 0;
let suren = null;

/** Saf: Date başlığı ve isteğin gönderilme/alınma anlarından fark (ms) → sayı | null. Başlık saniyeye yuvarlıdır; ortası (+500 ms) alınır */
export function farkHesapla(dateBasligi, gonderimMs, alimMs) {
  const sunucu = Date.parse(String(dateBasligi ?? ''));
  if (!Number.isFinite(sunucu) || !Number.isFinite(gonderimMs) || !Number.isFinite(alimMs)) return null;
  if (alimMs < gonderimMs || alimMs - gonderimMs > EN_COK_GIDIS_DONUS_MS) return null;
  return Math.round(sunucu + 500 - (gonderimMs + alimMs) / 2);
}

const cevrimiciMi = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);

/** Sunucu saatini sorar (aynı anda tek istek). Döner: Promise<true | false> (fark alındı mı) */
export function sunucuSaatiniEsitle() {
  if (suren) return suren;
  if (!cevrimiciMi() || typeof fetch !== 'function' || location.protocol === 'file:') { fark = null; return Promise.resolve(false); }
  suren = (async () => {
    try {
      const t0 = Date.now();
      const yanit = await fetch(ADRES, { method: 'HEAD', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      const t1 = Date.now();
      const f = yanit.ok ? farkHesapla(yanit.headers.get('date'), t0, t1) : null;
      fark = f;
      sonEsitleme = Date.now();
      return f !== null;
    } catch {
      fark = null;
      return false;
    } finally {
      suren = null;
    }
  })();
  return suren;
}

/** Şimdi (ms): çevrimiçiyken ve fark biliniyorsa sunucu saati, yoksa cihaz saati */
export function simdi() {
  return fark !== null && cevrimiciMi() ? Date.now() + fark : Date.now();
}

/** Geliştirme ve testler için: { kaynak: 'sunucu' | 'cihaz', farkMs } */
export function saatDurumu() {
  const sunucu = fark !== null && cevrimiciMi();
  return { kaynak: sunucu ? 'sunucu' : 'cihaz', farkMs: sunucu ? fark : 0 };
}

let basladi = false;
/** app.js bir kez çağırır: açılışta, bağlantı gelince ve uzun aradan sonra sekmeye dönülünce sorar; bağlantı gidince cihaz saatine döner */
export function saatBaslat() {
  if (basladi || typeof window === 'undefined') return;
  basladi = true;
  sunucuSaatiniEsitle();
  window.addEventListener('online', () => { sunucuSaatiniEsitle(); });
  window.addEventListener('offline', () => { fark = null; });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - sonEsitleme > TAZE_MS) sunucuSaatiniEsitle();
  });
}
