// Ortak ızgara motoru (S55a; Kelime Avı, sonra Mini Çengel ve Sudoku): harf/rakam ızgarasını el()/textContent ile çizer (innerHTML yok); seçim üç yolla: sürükleme, düğme karşılığı “dokun-dokun” (ilk hücre, son hücre) ve klavye (ok tuşları, Enter/Boşluk ile başla-bitir, Esc iptal). role="grid", hücrelerde aria-label (harf, satır, sütun, durum); seçim ve sonuç duyurulur. Bulunan/ipucu/hatalı hücre yalnız renkle değil çerçeve ve çizgiyle de belli olur (exercise.css .izg*). Hücre ≥44 px; ölçü yardımcıları saf (tests.html 39)
import { el } from '../core/ui.js';
import { duyur, hareketAzaltilmisMi } from '../core/a11y.js';

// ---------- Saf kısım ----------
/** Sekiz yön (satır, sütun adımı). Ad, kelime yerleşiminde ve ayarlarda kullanılır */
export const YONLER = Object.freeze([
  { ad: 'sag', dr: 0, dc: 1, ok: '→', metin: 'soldan sağa' },
  { ad: 'asagi', dr: 1, dc: 0, ok: '↓', metin: 'yukarıdan aşağı' },
  { ad: 'sag-asagi', dr: 1, dc: 1, ok: '↘', metin: 'sağ aşağı çapraz' },
  { ad: 'sag-yukari', dr: -1, dc: 1, ok: '↗', metin: 'sağ yukarı çapraz' },
  { ad: 'sol', dr: 0, dc: -1, ok: '←', metin: 'sağdan sola' },
  { ad: 'yukari', dr: -1, dc: 0, ok: '↑', metin: 'aşağıdan yukarı' },
  { ad: 'sol-yukari', dr: -1, dc: -1, ok: '↖', metin: 'sol yukarı çapraz' },
  { ad: 'sol-asagi', dr: 1, dc: -1, ok: '↙', metin: 'sol aşağı çapraz' },
].map(Object.freeze));
const TUM_YONLER = Object.freeze(YONLER.map((y) => y.ad));
/** Yön kümeleri: duz (→ ↓), capraz (+ ↘ ↗), ters (8 yön) */
export const YON_KUMELERI = Object.freeze({
  duz: Object.freeze(['sag', 'asagi']),
  capraz: Object.freeze(['sag', 'asagi', 'sag-asagi', 'sag-yukari']),
  ters: TUM_YONLER,
});
/** Hücre en az 44 px (dokunma hedefi); aradaki boşluk 2 px; geniş ekranda hücre en çok 60 px */
export const HUCRE = Object.freeze({ enAzPx: 44, aralikPx: 2, enCokPx: 60 });

/** Genişliğe sığan en çok sütun (her hücre en az hucrePx). 360 px’lik telefonda oyun alanı ~320 px → 7 */
export function sutunSiniri(genislikPx, { hucrePx = HUCRE.enAzPx, aralikPx = HUCRE.aralikPx, enAz = 3 } = {}) {
  const g = Number(genislikPx);
  if (!Number.isFinite(g) || g <= 0) return enAz;
  return Math.max(enAz, Math.floor((g + aralikPx) / (hucrePx + aralikPx)));
}
/** Izgaranın ekrandaki ölçüsü: sütun sınırı aşılırsa sütun azalır, satır artar (hücre sayısı yaklaşık korunur) → { satir, sutun } */
export function izgaraOlcusu({ satir, sutun }, enCokSutun = Infinity) {
  if (!(sutun > enCokSutun)) return { satir, sutun };
  const s = Math.max(1, Math.floor(enCokSutun));
  return { satir: Math.ceil((satir * sutun) / s), sutun: s };
}
/** İki hücre arasındaki düz çizginin hücreleri (bas dahil, son dahil) → [hücre] | null (düz değilse ya da yön izinli değilse). bas = son → [bas] */
export function cizgiHucreleri(bas, son, sutun, yonler = TUM_YONLER) {
  const r0 = Math.floor(bas / sutun); const c0 = bas % sutun;
  const r1 = Math.floor(son / sutun); const c1 = son % sutun;
  const dr = Math.sign(r1 - r0); const dc = Math.sign(c1 - c0);
  const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  if (!n) return [bas];
  if ((r1 - r0 !== 0 && c1 - c0 !== 0 && Math.abs(r1 - r0) !== Math.abs(c1 - c0))) return null;
  const y = YONLER.find((x) => x.dr === dr && x.dc === dc);
  if (!y || !yonler.includes(y.ad)) return null;
  return Array.from({ length: n + 1 }, (_, k) => (r0 + dr * k) * sutun + (c0 + dc * k));
}
/** Hücrenin ekran okuyucu adı: “K, 2. satır, 3. sütun, bulundu” */
export function hucreEtiketi(harf, satir, sutun, durumlar = []) {
  return [harf || 'boş', `${satir + 1}. satır`, `${sutun + 1}. sütun`, ...durumlar].join(', ');
}
const DURUM_ADI = Object.freeze({ bas: 'seçimin başı', bulundu: 'bulundu', ipucu: 'ipucu', mesaj: 'gizli mesaj harfi' });
/** Yazı boyutu büyüdükçe hücre büyür: en az 44 px ya da yazının 2,4 katı */
export const hucreEnAzPx = (yaziPx) => Math.max(HUCRE.enAzPx, Math.ceil((Number(yaziPx) || 16) * 2.4));

/** Kabın iç genişliğine ve yazı boyutuna göre sütun sınırı ve hücre boyu (DOM ölçer) → { enCokSutun, hucrePx } */
export function kabOlcusu(kap) {
  const s = getComputedStyle(kap);
  const ic = kap.clientWidth - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0);
  const hucrePx = hucreEnAzPx(parseFloat(s.fontSize));
  return { enCokSutun: sutunSiniri(ic, { hucrePx }), hucrePx };
}

// ---------- Izgara ----------
/**
 * Izgarayı kurar. g: { satir, sutun, harfler [metin] (satır satır), etiket (ızgaranın adı), kip 'cizgi' (düz çizgi seçimi; Kelime Avı) | 'hucre' (tek hücre; çengel, sudoku),
 *   yonler? (çizgide izinli yönler; vars. 8 yön), hucrePx? (en az boy), harfAdi?(i) → ekran okuyucunun okuduğu harf,
 *   secince?(hucreler) → { dogru, mesaj? } (çizgi bitince; dogru değilse kısa sallanma), hucreSecince?(i) (hücre kipinde), tus?(olay, i) → işlendi mi (yazı için) }
 * Döner: { kok, hucre(i), odakla(i), odaktaki(), isaretle(hucreler, durum), durumKaldir(hucreler, durum), durumTemizle(durum), harfAyarla(i, metin), secimIptal(), kilitle(bool), kaldir() }
 * Durumlar: bulundu | ipucu | mesaj (kalıcı işaret), seçim (aria-selected), yanlis (kısa süreli).
 */
export function izgaraKur(g) {
  const { satir, sutun, etiket, kip = 'cizgi', yonler = TUM_YONLER } = g;
  const harfler = [...g.harfler];
  const durum = harfler.map(() => new Set());
  let bas = null;        // dokun-dokun ve klavye seçiminin başı
  let surukle = null;    // { bas, son, yolSon, hareket, id }
  let odak = 0;
  let kilitli = false;
  const zamanlar = new Set();

  const hucreler = harfler.map((h, i) => el('div', {
    role: 'gridcell', sinif: 'izg__hucre', 'data-i': String(i), tabindex: i === 0 ? '0' : '-1', 'aria-selected': 'false',
  }, el('span', { sinif: 'izg__harf', 'aria-hidden': 'true', metin: h ?? '' })));
  const satirlar = Array.from({ length: satir }, (_, r) => el('div', { role: 'row', sinif: 'izg__satir' }, hucreler.slice(r * sutun, (r + 1) * sutun)));
  const kok = el('div', { role: 'grid', sinif: `izg izg--${kip}`, 'aria-label': etiket, 'aria-rowcount': String(satir), 'aria-colcount': String(sutun) }, satirlar);
  kok.style.setProperty('--izg-sutun', String(sutun));
  if (g.hucrePx) kok.style.setProperty('--izg-en-az', `${g.hucrePx}px`);

  const harfAdi = (i) => g.harfAdi?.(i) ?? harfler[i] ?? '';
  function etiketYaz(i) {
    const d = [...durum[i]].filter((x) => DURUM_ADI[x]).map((x) => DURUM_ADI[x]);
    if (bas === i) d.unshift(DURUM_ADI.bas);
    hucreler[i].setAttribute('aria-label', hucreEtiketi(harfAdi(i), Math.floor(i / sutun), i % sutun, d));
  }
  hucreler.forEach((_, i) => etiketYaz(i));
  const konumMetni = (i) => `${harfAdi(i)}, ${Math.floor(i / sutun) + 1}. satır ${(i % sutun) + 1}. sütun`;

  // Seçim önizlemesi (aria-selected + çizgi)
  let secili = [];
  function secimGoster(yol) {
    secili.forEach((i) => { hucreler[i].setAttribute('aria-selected', 'false'); delete hucreler[i].dataset.secim; });
    secili = yol ?? [];
    secili.forEach((i, k) => { hucreler[i].setAttribute('aria-selected', 'true'); hucreler[i].dataset.secim = k === 0 ? 'bas' : k === secili.length - 1 ? 'son' : 'ara'; });
  }
  function basAyarla(i) {
    const eski = bas;
    bas = i;
    if (eski !== null) { delete hucreler[eski].dataset.bas; etiketYaz(eski); }
    if (i !== null) { hucreler[i].dataset.bas = ''; etiketYaz(i); }
  }
  function secimIptal() { basAyarla(null); secimGoster(null); }

  function sallan(yol) {
    const hareketli = !hareketAzaltilmisMi();
    yol.forEach((i) => { hucreler[i].dataset.yanlis = ''; if (hareketli) hucreler[i].classList.add('izg__hucre--sallan'); });
    const z = setTimeout(() => {
      zamanlar.delete(z);
      yol.forEach((i) => { delete hucreler[i].dataset.yanlis; hucreler[i].classList.remove('izg__hucre--sallan'); });
    }, 650);
    zamanlar.add(z);
  }

  function bitir(a, b) {
    const yol = cizgiHucreleri(a, b, sutun, yonler);
    secimIptal();
    if (!yol) { sallan([a, b]); duyur('Harfler düz bir çizgide olmalı: yan yana, alt alta ya da çapraz.'); return; }
    if (yol.length < 2) return;
    const s = g.secince?.(yol) ?? {};
    if (!s.dogru) { sallan(yol); if (s.mesaj) duyur(s.mesaj); }
  }

  function dokun(i) {
    if (kilitli) return;
    if (kip === 'hucre') { g.hucreSecince?.(i); return; }
    if (bas === null) {
      basAyarla(i);
      secimGoster([i]);
      duyur(`Başlangıç: ${konumMetni(i)}. Şimdi son harfi seç.`);
    } else if (bas === i) {
      secimIptal();
      duyur('Seçim kaldırıldı.');
    } else bitir(bas, i);
  }

  function odakla(i, { kaydir = true } = {}) {
    if (i < 0 || i >= hucreler.length) return;
    hucreler[odak].tabIndex = -1;
    odak = i;
    hucreler[i].tabIndex = 0;
    hucreler[i].focus({ preventScroll: !kaydir });
    if (bas !== null && kip === 'cizgi') secimGoster(cizgiHucreleri(bas, i, sutun, yonler) ?? [bas]);
  }

  const hucreBul = (hedef) => {
    const h = hedef?.closest?.('.izg__hucre');
    return h && kok.contains(h) ? Number(h.dataset.i) : null;
  };

  // Sürükleme (fare, kalem, dokunma); dokunup bırakmak dokun-dokun seçimidir
  kok.addEventListener('pointerdown', (e) => {
    if (kilitli || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const i = hucreBul(e.target);
    if (i === null) return;
    e.preventDefault();
    try { kok.setPointerCapture(e.pointerId); } catch { /* bazı tarayıcılar */ }
    surukle = { bas: i, son: i, yolSon: i, hareket: false, id: e.pointerId };
    odakla(i, { kaydir: false });
  });
  kok.addEventListener('pointermove', (e) => {
    if (!surukle || e.pointerId !== surukle.id || kip !== 'cizgi') return;
    const i = hucreBul(document.elementFromPoint(e.clientX, e.clientY));
    if (i === null || i === surukle.son) return;
    surukle.son = i;
    if (i === surukle.bas) return;
    if (!surukle.hareket) { surukle.hareket = true; basAyarla(null); }
    const yol = cizgiHucreleri(surukle.bas, i, sutun, yonler);
    if (yol) { surukle.yolSon = i; secimGoster(yol); }
  });
  const birak = (e) => {
    if (!surukle || e.pointerId !== surukle.id) return;
    const s = surukle;
    surukle = null;
    if (s.hareket && s.yolSon !== s.bas) bitir(s.bas, s.yolSon);
    else if (s.hareket) secimIptal();
    else dokun(s.bas);
  };
  kok.addEventListener('pointerup', birak);
  kok.addEventListener('pointercancel', (e) => { if (surukle?.id === e.pointerId) { surukle = null; secimIptal(); } });
  kok.addEventListener('contextmenu', (e) => e.preventDefault()); // uzun basışta menü açılmasın

  // Klavye: ok tuşları, Home/End (satır başı/sonu), Ctrl+Home/End (ilk/son hücre), Enter/Boşluk seçer, Esc seçimi bırakır
  kok.addEventListener('keydown', (e) => {
    const i = hucreBul(e.target);
    if (i === null) return;
    const r = Math.floor(i / sutun); const c = i % sutun;
    const hedef = {
      ArrowRight: c < sutun - 1 ? i + 1 : i, ArrowLeft: c > 0 ? i - 1 : i,
      ArrowDown: r < satir - 1 ? i + sutun : i, ArrowUp: r > 0 ? i - sutun : i,
      Home: e.ctrlKey ? 0 : r * sutun, End: e.ctrlKey ? hucreler.length - 1 : r * sutun + sutun - 1,
    }[e.key];
    if (hedef !== undefined) { e.preventDefault(); odakla(hedef); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dokun(i); return; }
    if (e.key === 'Escape' && bas !== null) { e.preventDefault(); e.stopPropagation(); secimIptal(); duyur('Seçim kaldırıldı.'); return; }
    if (!kilitli && g.tus?.(e, i)) e.preventDefault();
  });
  kok.addEventListener('focusin', (e) => {
    const i = hucreBul(e.target);
    if (i !== null && i !== odak) { hucreler[odak].tabIndex = -1; odak = i; hucreler[i].tabIndex = 0; }
  });

  return {
    kok,
    hucre: (i) => hucreler[i],
    odakla,
    odaktaki: () => odak,
    isaretle(liste, ad) { for (const i of liste) { durum[i].add(ad); hucreler[i].dataset[ad] = ''; etiketYaz(i); } },
    durumKaldir(liste, ad) { for (const i of liste) { durum[i].delete(ad); delete hucreler[i].dataset[ad]; etiketYaz(i); } },
    durumTemizle(ad) { durum.forEach((d, i) => { if (d.delete(ad)) { delete hucreler[i].dataset[ad]; etiketYaz(i); } }); },
    harfAyarla(i, metin) { harfler[i] = metin; hucreler[i].firstChild.textContent = metin ?? ''; etiketYaz(i); },
    secimIptal,
    kilitle(evet = true) {
      kilitli = !!evet;
      if (kilitli) { surukle = null; secimIptal(); kok.setAttribute('aria-disabled', 'true'); } else kok.removeAttribute('aria-disabled');
    },
    kaldir() { zamanlar.forEach(clearTimeout); zamanlar.clear(); kok.remove(); },
  };
}
