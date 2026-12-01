// Türkçe heceleme (S41; S38 yapılmadığı için bu oturumda yazıldı; S55b: belirsizHeceMi): kelimeyi Türkçe hece kuralıyla böler, hece sayar, hece renklendirmesi için DOM parçası üretir, hecelemesi belirsiz (alıntı) kelimeyi tanır (başka modül içe aktarmaz)
// Kural: her hecede bir ünlü vardır; iki ünlü arasındaki ünsüzlerden yalnız sonuncusu sonraki heceye geçer (ki-tap, Türk-çe, kont-rol, sa-at).
// Baştaki ünsüzler ilk heceye, sondakiler son heceye kalır. Kesme işareti ve tire hece sınırıdır (işaret önceki hecede kalır: Tür-ki-ye’-nin).
// Rakam içeren ya da ünlüsü olmayan parçası olan kelime (TBMM, 2026) bölünmez. Büyük/küçük harf tr-TR ile (I → ı, İ → i).

const UNLULER = new Set([...'aeıioöuüâêîôû']);
const HARF = /\p{L}/u;
const RAKAM = /\p{N}/u;
const BOSLUK = /(\s+)/u;

/** Varsayılan eşik: en az bu kadar heceli kelimeler renklendirilir */
export const HECE_ESIGI = 3;
/** Ayarda seçilebilen eşikler (Ayarlar: “3 ve daha çok heceli”, “4 ve daha çok heceli”) */
export const HECE_ESIKLERI = Object.freeze([3, 4]);

/** Harf ünlü mü? (tr-TR küçük harfle; şapkalı ünlüler de) */
export const unluMu = (h) => UNLULER.has(String(h ?? '').toLocaleLowerCase('tr-TR'));

/**
 * Kelimeyi hecelere böler. Parçaların birleşimi kelimenin kendisidir (noktalama ve işaretler korunur).
 * Örnek: heceleri('kitaplarımızdan,') → ['ki', 'tap', 'la', 'rı', 'mız', 'dan,']
 * Bölünemeyen (rakamlı, ünlüsüz parçalı) kelime tek parça döner; boş metin → [].
 */
export function heceleri(kelime) {
  const s = String(kelime ?? '');
  const k = [...s];
  if (!k.length) return [];
  if (RAKAM.test(s)) return [s];
  // Harf dizileri (kesme, tire, noktalama dizileri ayırır)
  const diziler = [];
  for (let i = 0; i < k.length; i++) {
    if (!HARF.test(k[i])) continue;
    const bas = i;
    while (i + 1 < k.length && HARF.test(k[i + 1])) i++;
    diziler.push([bas, i]);
  }
  if (!diziler.length) return [s];
  const noktalar = [];
  for (const [d, [bas, son]] of diziler.entries()) {
    const unluler = [];
    for (let i = bas; i <= son; i++) if (unluMu(k[i])) unluler.push(i);
    if (!unluler.length) return [s];
    if (d > 0) noktalar.push(bas);
    for (let j = 1; j < unluler.length; j++) {
      const arada = unluler[j] - unluler[j - 1] - 1;
      noktalar.push(arada === 0 ? unluler[j] : unluler[j] - 1);
    }
  }
  const parcalar = [];
  let onceki = 0;
  for (const n of noktalar) { parcalar.push(k.slice(onceki, n).join('')); onceki = n; }
  parcalar.push(k.slice(onceki).join(''));
  return parcalar;
}

/**
 * S55b: Hecelemesi belirsiz (çoğu alıntı) kelime mi? Kural TDK satır sonu kuralıyla bölünen kelimeler içindir (kont-rol, prog-ram):
 * baştaki ünsüz kümesi (tren, flüt, brokoli) ya da iki ünlü arasında r ile biten 3 ve daha çok ünsüz (kontrol, elektrik).
 * Türkçe kelimelerde 3 ünsüz yan yana gelse de bölünüş açıktır (çift-çi, ilk-ba-har, dört-lü); bunlar belirsiz sayılmaz.
 * Hece Yapbozu ilkokulda bu kelimeleri seçmez.
 */
export function belirsizHeceMi(kelime) {
  const k = [...String(kelime ?? '').toLocaleLowerCase('tr-TR')].filter((h) => HARF.test(h));
  let i = 0;
  while (i < k.length && !unluMu(k[i])) i++;
  if (i >= 2) return true; // baştaki ünsüz kümesi
  let kume = [];
  for (; i < k.length; i++) {
    if (!unluMu(k[i])) { kume.push(k[i]); continue; }
    if (kume.length >= 3 && kume.at(-1) === 'r') return true;
    kume = [];
  }
  return false;
}

/** Hece sayısı (bölünemeyen kelimede 1, boşta 0) */
export const heceSayisi = (kelime) => heceleri(kelime).length;

/** Geçerli eşik: 3 ya da 4; kapalı (0, null, 'kapali') → 0 */
export function heceEsigiDuzelt(e) {
  const n = Number(e);
  return HECE_ESIKLERI.includes(n) ? n : 0;
}

/**
 * Metni renklendirme parçalarına ayırır (saf; tests.html 34). Boşluklar korunur.
 * Döner: [{ metin, heceler: string[] | null }] (heceler yalnız en az esik heceli kelimede; esik 0 iken hepsi null)
 */
export function heceParcalari(metin, esik = HECE_ESIGI) {
  const e = heceEsigiDuzelt(esik);
  return String(metin ?? '').split(BOSLUK).filter((p) => p !== '').map((p) => {
    if (!e || /^\s+$/u.test(p)) return { metin: p, heceler: null };
    const h = heceleri(p);
    return { metin: p, heceler: h.length >= e ? h : null };
  });
}

/**
 * Hece renklendirmeli DOM parçası (DocumentFragment). Uzun kelime:
 * span.hece-kelime > span.hece-kelime__gorsel[aria-hidden] (span.hece.hece--a / hece--b sırayla) + span.ekran-okuyucu (kelimenin bütünü).
 * Ekran okuyucu kelimeyi bölmeden okur. Renk yanında heceler arasında ince ayraç vardır (stil base.css .hece).
 */
export function heceliParca(metin, esik = HECE_ESIGI, belge = globalThis.document) {
  const parca = belge.createDocumentFragment();
  for (const p of heceParcalari(metin, esik)) {
    if (!p.heceler) { parca.append(p.metin); continue; }
    const kelime = belge.createElement('span');
    kelime.className = 'hece-kelime';
    const gorsel = belge.createElement('span');
    gorsel.className = 'hece-kelime__gorsel';
    gorsel.setAttribute('aria-hidden', 'true');
    p.heceler.forEach((h, i) => {
      const s = belge.createElement('span');
      s.className = `hece hece--${i % 2 ? 'b' : 'a'}`;
      s.textContent = h;
      gorsel.append(s);
    });
    const okunan = belge.createElement('span');
    okunan.className = 'ekran-okuyucu';
    okunan.textContent = p.metin;
    kelime.append(gorsel, okunan);
    parca.append(kelime);
  }
  return parca;
}
