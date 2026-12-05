// S59: Kurs bitişi kutlaması (çocuk görünümü, ada haritası): son günün son dersi bitince limanda Fener coşkuyla zıplar,
// havai fişekler (saniyede en çok 2 patlama; ekran parlamaz) ve konfeti, balonda değişen sözler, “Yolculuk tamamlandı!” afişi,
// rozet sesi (sesCal('rozet'), ≤1,5 sn); sonunda rozet ve rapor kartı. Hareketi azalt açıksa yalnız ses, son söz ve kart.
// Renkler tokens.css --ada-* belirteçlerinden okunur.

import { el, spriteIkon, modalAc, modalKapat, modalBagla } from '../../core/ui.js';
import { duyur, hareketAzaltilmisMi } from '../../core/a11y.js';
import { sesCal } from '../../core/sound.js';
import { kutlamaSozleri } from './ada-veri.js';

/** Havai fişek patlama anları (ms). Ardışık iki patlama arası ≥500 ms (flaş sınırı: saniyede en çok 2). */
export const PATLAMA_MS = Object.freeze([150, 650, 1150, 1700, 2250, 2800]);
export const KUTLAMA_MS = 4300;
const SOZ_ARALIGI_MS = 1500;
const RENKLER = ['gunes', 'mercan', 'mavi', 'cim', 'beyaz', 'mor'];
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });

function renkler() {
  const s = getComputedStyle(document.documentElement);
  return RENKLER.map((r) => s.getPropertyValue(`--ada-${r}`).trim() || '#ffffff');
}

/** Konfeti ve havai fişek (canvas). Döner: bitince çözülen Promise */
function kutlamaOynat(tuval, kap) {
  return new Promise((bitti) => {
    const dpr = window.devicePixelRatio || 1; const Wc = kap.clientWidth; const Hc = kap.clientHeight;
    tuval.width = Wc * dpr; tuval.height = Hc * dpr;
    const ctx = tuval.getContext('2d');
    if (!ctx) { bitti(); return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const RENK = renkler();
    const rs = (a, b) => a + Math.random() * (b - a);
    const konfeti = Array.from({ length: 120 }, () => ({ x: rs(0, Wc), y: rs(-Hc * 0.6, -10), vx: rs(-0.4, 0.4), vy: rs(1.4, 2.8), a: rs(0, 6.3), va: rs(-0.15, 0.15), w: rs(5, 9), h: rs(8, 13), c: RENK[Math.floor(rs(0, RENK.length))], s: rs(0, 6.3) }));
    const kivilcim = [];
    let sira = 0; const bas = performance.now();
    function patlat(simdi) {
      const x = rs(Wc * 0.18, Wc * 0.82); const y = rs(Hc * 0.14, Hc * 0.36); const c1 = RENK[Math.floor(rs(0, 4))]; const c2 = RENK[Math.floor(rs(0, RENK.length))];
      for (let i = 0; i < 56; i++) { const aci = (i / 56) * Math.PI * 2 + rs(-0.05, 0.05); const h = rs(2.2, 4.8); kivilcim.push({ x, y, vx: Math.cos(aci) * h, vy: Math.sin(aci) * h, dog: simdi, omur: rs(1000, 1400), c: i % 3 ? c1 : c2 }); }
    }
    function kare(simdi) {
      const t = simdi - bas;
      if (!tuval.isConnected) { bitti(); return; }
      while (sira < PATLAMA_MS.length && t >= PATLAMA_MS[sira]) { patlat(simdi); sira++; }
      ctx.clearRect(0, 0, Wc, Hc);
      for (let i = kivilcim.length - 1; i >= 0; i--) {
        const k = kivilcim[i]; const yas = simdi - k.dog;
        if (yas > k.omur) { kivilcim.splice(i, 1); continue; }
        k.vx *= 0.975; k.vy = k.vy * 0.975 + 0.045; k.x += k.vx; k.y += k.vy;
        ctx.globalAlpha = Math.max(0, 1 - yas / k.omur); ctx.fillStyle = k.c; ctx.beginPath(); ctx.arc(k.x, k.y, 3.2, 0, 7); ctx.fill();
      }
      const solma = t > KUTLAMA_MS - 800 ? Math.max(0, (KUTLAMA_MS - t) / 800) : 1;
      for (const p of konfeti) {
        p.x += p.vx + Math.sin(t / 400 + p.s) * 0.5; p.y += p.vy; p.a += p.va;
        ctx.globalAlpha = solma; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, Math.abs(Math.cos(t / 260 + p.s)) * 0.8 + 0.2);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (t < KUTLAMA_MS) requestAnimationFrame(kare); else { ctx.clearRect(0, 0, Wc, Hc); bitti(); }
    }
    requestAnimationFrame(kare);
  });
}

/** Bitiş kartı: rozet ve eylem bağlantısı (S60-d10: final testi yapılmadıysa “Final testine başla”, bekleniyorsa yalnız not) */
function bitisKarti(bolum, gunSayisi, rozet, yeni, eylem = { href: '#/kurs/rapor', metin: 'Raporu gör' }, not = null) {
  const kapat = el('button', { type: 'button', sinif: 'btn btn--hayalet btn--ikon', 'data-kapat': '', 'aria-label': 'Kapat' }, spriteIkon('kapat', 'ikon'));
  const rapor = eylem ? el('a', { sinif: 'btn btn--gunes btn--buyuk btn--blok', href: eylem.href, metin: eylem.metin }) : null;
  const dialog = el('dialog', { sinif: 'modal liman-kart', 'aria-labelledby': 'liman-kart-baslik' },
    el('div', { sinif: 'modal__ic' },
      el('div', { sinif: 'modal__ust' }, el('h2', { id: 'liman-kart-baslik', metin: 'Yolculuk tamamlandı!' }), kapat),
      el('div', { sinif: 'modal__govde yigin', style: '--yigin-bosluk: var(--b-3)' },
        el('p', { metin: `${gunSayisi} gün, ${gunSayisi} ada. Düzenli çalıştın ve limana vardın.` }),
        el('div', { sinif: 'rozet-kutu' }, spriteIkon(rozet?.ikon ?? 'takvim', 'ikon'),
          el('div', {}, el('strong', { metin: `“${rozet?.ad ?? 'Limana Varış'}” rozeti` }), el('p', { sinif: 'soluk', metin: yeni ? 'Kurs raporunda ve rozetlerinde.' : 'Bu rozet zaten rozetlerinde; yeni yolculuğun kurs raporunda.' }))),
        not ? el('p', { metin: not }) : null,
        rapor)));
  modalBagla(null, dialog);
  rapor?.addEventListener('click', () => modalKapat(dialog));
  dialog.addEventListener('close', () => {
    dialog.remove();
    // Rapora gidilmediyse odak limana döner
    setTimeout(() => { const a = document.activeElement; const liman = bolum.querySelector(`.ada[data-gun="${gunSayisi}"]`); if ((!a || a === document.body) && liman?.isConnected) liman.focus(); }, 0);
  });
  bolum.append(dialog);
  modalAc(dialog);
  (rapor ?? kapat).focus();
}

/**
 * Limanda kurs bitişi kutlaması. bolum: haritaBolumu’nun döndürdüğü öğe (.adaHarita ile). rozet: { ad, ikon } | null.
 * yeni: rozet bu kursta mı kazanıldı (ikinci kursta false; sözler “kazandın” demez). Kutlama sürerken ada penceresi açılmaz (h.mesgul).
 * Döner: kart açıldıysa true, harita sayfadan ayrıldıysa false (kutlama bekletilir).
 */
export async function limanKutlamasi(bolum, { gunSayisi, rozet = null, yeni = true, eylem, not = null }) {
  const h = bolum?.adaHarita;
  if (!h || !bolum.isConnected) return false;
  const rozetAdi = rozet?.ad ?? 'Limana Varış';
  const sozler = kutlamaSozleri(gunSayisi, { rozetAdi, yeni });
  h.mesgul?.(true);
  try {
    return await kutla(bolum, h, sozler, { gunSayisi, rozet, yeni, rozetAdi, eylem, not });
  } finally {
    h.mesgul?.(false);
  }
}

async function kutla(bolum, h, sozler, { gunSayisi, rozet, yeni, rozetAdi, eylem, not }) {
  h.bugunuGoster();
  sesCal('rozet');
  duyur(yeni ? `Yolculuk tamamlandı! ${rozetAdi} rozetini kazandın.` : 'Yolculuk tamamlandı!');
  if (hareketAzaltilmisMi()) {
    h.balonYaz(...sozler[sozler.length - 1]);
  } else {
    const afis = el('div', { sinif: 'liman-afis', 'aria-hidden': 'true' }, '⚓ Yolculuk tamamlandı!');
    const tuval = el('canvas', { sinif: 'liman-tuval', 'aria-hidden': 'true' });
    h.kap.append(tuval, afis);
    h.svg.classList.add('cosku');
    h.balonYaz(...sozler[0]);
    requestAnimationFrame(() => afis.classList.add('gor'));
    const dongu = (async () => {
      for (let i = 1; i < sozler.length; i++) { await bekle(SOZ_ARALIGI_MS); if (bolum.isConnected) h.balonYaz(...sozler[i]); }
    })();
    await kutlamaOynat(tuval, h.kap);
    afis.classList.remove('gor');
    h.svg.classList.remove('cosku');
    await dongu;
    await bekle(300);
    afis.remove(); tuval.remove();
  }
  if (!bolum.isConnected) return false;
  bitisKarti(bolum, gunSayisi, rozet, yeni, eylem, not);
  return true;
}
