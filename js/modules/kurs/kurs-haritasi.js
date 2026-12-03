// S59: Akıllı Kurs ada haritası (yalnız çocuk görünümü; profesyonel görünüm eski gün listesini kullanır).
// Her kurs günü bir ada. Avatar bugünün adasında durur; gün bitince bitmiş adada kalır, sıradaki ada sisli “Yarın açılır” olur.
// Ertesi gün girişte avatar kayıkla yeni adaya geçer ve sis kalkar (yolculuk). Bugünün adasına dokunmak dersleri açar.
// Kayıt: kursHarita:<profilId> = { kurs: kursKimligi(plan), sonGun } (en son gösterilen ada; profil silinince profile.js siler).

import { el, spriteIkon, modalAc, modalKapat, modalBagla } from '../../core/ui.js';
import { duyur, hareketAzaltilmisMi } from '../../core/a11y.js';
import { oku, yaz } from '../../core/storage.js';
import { avatarBul } from '../../core/profile.js';
import { yuvarla as r1 } from '../../engine/algi.js';
import {
  ADA_TURLERI, HARITA, adaSirasi, adaKonumu, haritaYuksekligi, iskeleNoktasi, rotaYolu, gunDurumlari,
  ibreAcisi, etiketMetni, adaOkunurAdi, yonelme, LIMAN_VARIS_SOZU, kutlamaSozleri,
} from './ada-veri.js';
import { ciz, adaCiz, denizSusu, avatarIsareti, tamamBayragi, bugunHalkasi, sisBulutu } from './ada-cizimleri.js';

const YOLCULUK_MS = 3000;
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Haritanın kayıtlı durumu: { kurs, sonGun } | null */
export const haritaKaydi = (pid) => oku(`kursHarita:${pid}`, null);
export const haritaKaydiniYaz = (pid, kayit) => yaz(`kursHarita:${pid}`, kayit);

function pusula() {
  const uc = (a) => ciz('path', { d: 'M0 -24 L4 -4 L0 0 Z', transform: `rotate(${a})`, f: 'pusula-1', s: 'pusula-kenar', sw: 0.8 });
  const harf = (x, y, h) => ciz('text', { x, y }, h);
  const ibre = ciz('g', { sinif: 'ada-ibre' },
    ciz('path', { d: 'M0 -30 L5.5 0 L-5.5 0Z', f: 'mercan', s: 'mercan-koyu', sw: 0.8 }),
    ciz('path', { d: 'M0 30 L5.5 0 L-5.5 0Z', f: 'beyaz', s: 'gri', sw: 0.8 }),
    ciz('circle', { r: 4.2, f: 'gunes', s: 'teal', sw: 1.6 }));
  const kutu = el('div', { sinif: 'ada-pusula', 'aria-hidden': 'true' }, ciz('svg', { sinif: 'ada-harita-svg', viewBox: '-50 -50 100 100', focusable: 'false' },
    ciz('circle', { r: 47, f: 'teal' }), ciz('circle', { r: 42, f: 'pusula-3', s: 'pusula-kenar', sw: 2 }),
    ciz('circle', { r: 35, fill: 'none', s: 'pusula-kenar', sw: 1.2, da: '1.5 3.5' }),
    [45, 135, 225, 315].map(uc),
    ciz('g', { f: 'teal', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, harf(0, -34, 'K'), harf(0, 34, 'G'), harf(34, 0, 'D'), harf(-34, 0, 'B')),
    ibre));
  return { kutu, ibre };
}

function etiket(x, y, durum, metin) {
  const bugun = durum === 'bugun';
  // Yazı 16 birim: harita telefonda ~0,82 ölçeğe iner, yazı yine --fs-xs (13 px) dolayında kalır
  const gen = Math.min(HARITA.genislik - 16, Math.max(90, Math.max(metin.ust.length, metin.alt.length) * 8.6 + 24));
  const yuk = metin.alt ? 46 : 28;
  const ey = y + 50;
  const ex = Math.min(HARITA.genislik - gen / 2 - 8, Math.max(gen / 2 + 8, x));
  return ciz('g', { sinif: 'ada-etiket', 'aria-hidden': 'true' },
    ciz('rect', { x: r1(ex - gen / 2), y: ey, width: r1(gen), height: yuk, rx: 12, f: bugun ? 'beyaz' : 'etiket', s: bugun ? 'gunes' : null, sw: bugun ? 3 : null }),
    ciz('text', { x: ex, y: ey + 20, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, f: bugun ? 'teal' : 'beyaz' }, metin.ust),
    metin.alt ? ciz('text', { x: ex, y: ey + 38, 'text-anchor': 'middle', 'font-size': 16, f: bugun ? 'etiket-hedef' : durum === 'tamam' ? 'etiket-tamam' : 'etiket-soluk' }, metin.alt) : null);
}

/** Fener’in konuşma balonu (limanda). Metin .ada-balon-metin içindedir; kutlama sözleri değiştirir. */
function balon(liman, [ust, alt]) {
  const fx = liman.x + 35; const fy = liman.y - 115;
  const yari = 150; const bx = Math.min(HARITA.genislik - yari - 8, Math.max(yari + 8, fx)); const by = fy - 100;
  return ciz('g', { sinif: 'canli balon-gir ada-balon', 'aria-hidden': 'true' },
    ciz('rect', { x: bx - yari, y: by, width: yari * 2, height: 70, rx: 16, f: 'beyaz', s: 'gunes', sw: 3 }),
    ciz('path', { d: `M${fx - 9} ${by + 69} L${fx} ${by + 88} L${fx + 9} ${by + 69}Z`, f: 'beyaz', s: 'gunes', sw: 3, lj: 'round' }),
    ciz('path', { d: `M${fx - 7.5} ${by + 67} H${fx + 7.5}`, s: 'beyaz', sw: 4 }),
    ciz('g', { sinif: 'ada-balon-metin' },
      ciz('text', { x: bx, y: by + 29, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, f: 'teal' }, ust),
      ciz('text', { x: bx, y: by + 53, 'text-anchor': 'middle', 'font-size': 16, f: 'cizgi' }, alt)));
}

/**
 * Harita bölümü. dersPaneli(gun): bugünün adasına dokununca açılan pencerenin içeriği (Node[]).
 * sonucPaneli(gun): tamamlanmış adanın penceresine eklenecek içerik (isteğe bağlı).
 * oncekiGun verilirse avatar o adanın iskelesinden başlar ve hedef ada sisli çizilir; ardından .adaHarita.yolculuk(oncekiGun) çağrılır.
 * Döner: <section class="ada-harita-bolumu">; .adaHarita = { svg, kap, yolculuk(nereden), bugunuGoster(davranis), balonYaz(ust, alt), avatarGun, toplam }
 */
export function haritaBolumu({ plan, bugunTamam, profil, dersPaneli, sonucPaneli = null, oncekiGun = null }) {
  const toplam = plan.gunler.length;
  const W = HARITA.genislik;
  const H = haritaYuksekligi(toplam);
  const sira = adaSirasi(plan.gunler);
  const konumlar = plan.gunler.map((g) => adaKonumu(g.gun, toplam));
  const { avatarGun, gunler } = gunDurumlari(plan, bugunTamam);
  const hareketYok = hareketAzaltilmisMi();
  const turAdi = (gun) => ADA_TURLERI[sira[gun - 1]].ad;
  const planGunu = (gun) => plan.gunler[gun - 1];

  // Deniz, rotalar, adalar, sis, etiketler, avatar
  const rotalar = [];
  for (let g = 2; g <= toplam; g++) rotalar.push(ciz('path', { sinif: 'ada-rota', d: rotaYolu(g, toplam), 'data-gun': g, 'data-gecildi': g <= avatarGun && g !== (oncekiGun ? avatarGun : -1) ? '' : null }));
  const adaOgeleri = [];
  const sisler = [];
  const etiketler = [];
  for (const d of gunler) {
    const { x, y } = konumlar[d.gun - 1];
    const pg = planGunu(d.gun);
    const sisli = d.sisli || (oncekiGun != null && d.gun === avatarGun && d.gun !== toplam);
    const olcek = d.gun === toplam ? HARITA.limanOlcek : HARITA.olcek;
    const ada = ciz('g', {
      sinif: 'ada', role: 'button', tabindex: 0, 'data-gun': d.gun, 'data-durum': d.durum, transform: `translate(${x} ${y})`,
      'aria-label': adaOkunurAdi({ gun: d.gun, durum: d.durum, sisli: d.sisli, turAdi: turAdi(d.gun), sonuc: pg.sonuc }),
      'aria-current': d.durum === 'bugun' ? 'step' : null,
    },
    ciz('ellipse', { sinif: 'ada-odak', cx: 0, cy: 10, rx: 112, ry: 56 }),
    d.durum === 'bugun' ? bugunHalkasi() : null,
    ciz('g', { transform: `scale(${olcek})` }, adaCiz(sira[d.gun - 1], d.gun)),
    d.durum === 'tamam' ? tamamBayragi(x > W / 2 ? 50 : -50) : null);
    adaOgeleri.push(ada);
    if (sisli) sisler.push(sisBulutu(x, y, d.gun));
    etiketler.push(etiket(x, y, d.durum, etiketMetni({ gun: d.gun, durum: d.durum, tur: pg.tur, son: d.gun === toplam, sonuc: pg.sonuc, hedefWpm: pg.hedefWpm ?? plan.durum.hedefWpm })));
  }
  const avatar = avatarIsareti(avatarBul(profil?.avatar).emoji);
  const baslangic = iskeleNoktasi(oncekiGun ?? avatarGun, toplam);
  avatar.setAttribute('transform', `translate(${baslangic.x} ${baslangic.y})`);
  const limanda = avatarGun === toplam && oncekiGun == null;
  const harita = ciz('svg', {
    sinif: 'ada-harita-svg', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `${toplam} günlük ada haritası`,
  },
  ciz('defs', {},
    ciz('linearGradient', { id: 'ada-deniz', x1: 0, y1: 0, x2: 0, y2: 1 }, ciz('stop', { sinif: 'ada-deniz-ust', offset: 0 }), ciz('stop', { sinif: 'ada-deniz-alt', offset: 1 })),
    ciz('filter', { id: 'ada-bulanik', x: '-30%', y: '-30%', width: '160%', height: '160%' }, ciz('feGaussianBlur', { stdDeviation: 7 }))),
  ciz('rect', { width: W, height: H, fill: 'url(#ada-deniz)' }),
  denizSusu(W, H, konumlar),
  ciz('g', { 'aria-hidden': 'true' }, rotalar),
  ciz('g', { sinif: 'adalar' }, adaOgeleri),
  ciz('g', { 'aria-hidden': 'true' }, sisler),
  etiketler,
  avatar,
  limanda ? balon(konumlar[toplam - 1], plan.durum.bitti ? kutlamaSozleri(toplam)[0] : LIMAN_VARIS_SOZU) : null);

  const kaydir = el('div', { sinif: 'ada-harita' }, harita);
  const bugune = el('button', { type: 'button', sinif: 'ada-harita__bugune', hidden: true }, '⚓ Bugünün adası');
  const gorselDuyuru = el('div', { sinif: 'ada-duyuru', 'aria-hidden': 'true' });
  const { kutu: pusulaKutusu, ibre } = pusula();
  const kap = el('div', { sinif: 'ada-harita-kap' }, kaydir, bugune, gorselDuyuru, pusulaKutusu);
  const bolum = el('section', { sinif: 'ada-harita-bolumu', 'aria-labelledby': 'kurs-ada-baslik', 'data-hareket': hareketYok ? 'yok' : null },
    el('h2', { id: 'kurs-ada-baslik', sinif: 'ekran-okuyucu', metin: 'Ada haritası' }), kap);

  // ---------- Kaydırma, pusula ve “Bugünün adası” ----------
  const durumAvatar = { gun: oncekiGun ?? avatarGun };
  let oynuyor = false;
  let bekleyenSecim = null; // yolculuk sürerken dokunulan ada: varınca açılır
  let ibreAci = 0;
  let ibreHedef = null;
  const olcek = () => (kaydir.clientWidth || W) / W;
  function ibreGuncelle() {
    if (!bolum.isConnected) return;
    const g = ibreHedef ?? (plan.durum.bitti ? toplam : Math.min(toplam, durumAvatar.gun + 1));
    const k = konumlar[g - 1]; const s = olcek();
    const fr = kaydir.getBoundingClientRect(); const pk = pusulaKutusu.getBoundingClientRect();
    const merkez = { x: pk.left + pk.width / 2 - fr.left, y: pk.top + pk.height / 2 - fr.top };
    ibreAci = ibreAcisi(merkez, { x: k.x * s, y: k.y * s - kaydir.scrollTop }, ibreAci);
    ibre.style.transform = `rotate(${r1(ibreAci)}deg)`;
  }
  function bugunuGoster(davranis = 'auto') {
    const { y } = konumlar[durumAvatar.gun - 1];
    const pay = durumAvatar.gun === toplam ? 0.5 : 0.55;
    kaydir.scrollTo({ top: y * olcek() - kaydir.clientHeight * pay, behavior: hareketYok ? 'auto' : davranis });
  }
  kaydir.addEventListener('scroll', () => {
    ibreGuncelle();
    const py = konumlar[durumAvatar.gun - 1].y * olcek() - kaydir.scrollTop;
    bugune.hidden = oynuyor || (py >= 0 && py <= kaydir.clientHeight);
  }, { passive: true });
  bugune.addEventListener('click', () => bugunuGoster('smooth'));

  // Görünmeyen adaların canlı parçaları durur
  if (typeof IntersectionObserver === 'function') {
    const gozcu = new IntersectionObserver((kayitlar) => {
      for (const k of kayitlar) k.target.classList.toggle('ada--durgun', !k.isIntersecting);
    }, { root: kaydir, rootMargin: '120px 0px' });
    adaOgeleri.forEach((a) => gozcu.observe(a));
  }

  // ---------- Kısa görsel duyuru (ekran okuyucuya a11y duyur ile) ----------
  let duyuruZ;
  function goster(mesaj) {
    duyur(mesaj);
    gorselDuyuru.textContent = mesaj;
    gorselDuyuru.classList.add('gor');
    clearTimeout(duyuruZ);
    duyuruZ = setTimeout(() => gorselDuyuru.classList.remove('gor'), 2800);
  }

  // ---------- Ada seçimi ----------
  function pencere(baslikMetni, icerik) {
    const kapat = el('button', { type: 'button', sinif: 'btn btn--hayalet btn--ikon', 'data-kapat': '', 'aria-label': 'Kapat' }, spriteIkon('kapat', 'ikon'));
    const dialog = el('dialog', { sinif: 'modal ada-panel', 'aria-labelledby': 'ada-panel-baslik' },
      el('div', { sinif: 'modal__ic' },
        el('div', { sinif: 'modal__ust' }, el('h2', { id: 'ada-panel-baslik', metin: baslikMetni }), kapat),
        el('div', { sinif: 'modal__govde yigin', style: '--yigin-bosluk: var(--b-3)' }, icerik)));
    modalBagla(null, dialog);
    // Bir ders ya da bağlantı seçilince pencere kapanır (ders çerçevesi açılır)
    dialog.addEventListener('click', (e) => { if (e.target.closest('.modal__govde button, .modal__govde a')) modalKapat(dialog); });
    dialog.addEventListener('close', () => dialog.remove());
    bolum.append(dialog);
    modalAc(dialog);
    kapat.focus();
  }
  function adaSec(gun) {
    if (oynuyor) { bekleyenSecim = gun; goster('Yolculuk sürüyor; varınca açılacak.'); return; }
    const d = gunler[gun - 1];
    const pg = planGunu(gun);
    if (d.durum === 'bugun') { pencere(`Gün ${gun} · ${turAdi(gun)}`, dersPaneli(gun)); return; }
    if (d.durum === 'tamam') {
      const sonuc = pg.sonuc ? `Okuma hızın ${pg.sonuc.wpm} kelime/dk, anlama %${pg.sonuc.anlamaYuzde}.` : 'Bu günü tamamladın.';
      pencere(`Gün ${gun} · ${turAdi(gun)}`, [el('p', { metin: `✓ ${sonuc}` }), ...(sonucPaneli?.(gun) ?? [])]);
      return;
    }
    if (d.durum === 'yarin') { goster(`Gün ${gun} yarın açılır. ${bugunTamam ? 'Bugünün dersleri tamam!' : 'Bugünün adası seni bekliyor.'}`); return; }
    const kalan = gun - (bugunTamam ? avatarGun : durumAvatar.gun);
    goster(gun === toplam ? `${turAdi(gun)} ${kalan} gün sonra açılır; Fener seni orada bekliyor.` : `Bu adaya ${kalan} gün sonra varacaksın.`);
  }
  for (const a of adaOgeleri) {
    const gun = Number(a.getAttribute('data-gun'));
    a.addEventListener('click', () => adaSec(gun));
    a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); adaSec(gun); } });
  }

  // ---------- Balon ----------
  function balonYaz(ust, alt) {
    let b = harita.querySelector('.ada-balon');
    if (!b) { b = balon(konumlar[toplam - 1], [ust, alt]); harita.append(b); return; }
    const m = b.querySelector('.ada-balon-metin');
    const [t1, t2] = m.querySelectorAll('text');
    t1.textContent = ust; t2.textContent = alt;
    m.classList.remove('metin-pop'); void m.getBBox?.(); m.classList.add('metin-pop');
  }

  // ---------- Yolculuk: önceki adanın iskelesinden bugünün adasına ----------
  // Döner: yolculuk sayfa açıkken bittiyse true (kayıt o zaman yazılır), sayfa değiştiyse ya da oynamadıysa false.
  async function yolculuk(nereden) {
    if (oynuyor || nereden == null || nereden >= avatarGun) return false;
    const kesildi = () => { if (bolum.isConnected) return false; oynuyor = false; bekleyenSecim = null; return true; };
    oynuyor = true;
    bugune.hidden = true;
    const hedef = avatarGun;
    const sis = harita.querySelector(`.ada-sis[data-gun="${hedef}"]`);
    const rota = harita.querySelector(`.ada-rota[data-gun="${hedef}"]`);
    const tekne = avatar.querySelector('.ada-tekne');
    const varis = iskeleNoktasi(hedef, toplam);
    const pay = hedef === toplam ? 0.5 : 0.55;
    if (hareketYok || !rota?.getTotalLength) {
      avatar.setAttribute('transform', `translate(${varis.x} ${varis.y})`);
      sis?.remove();
      rota?.setAttribute('data-gecildi', '');
    } else {
      ibreHedef = hedef; ibreGuncelle();
      await bekle(500);
      tekne.setAttribute('opacity', '1');
      await bekle(450);
      rota.setAttribute('data-gecildi', '');
      const L = rota.getTotalLength(); const bas = performance.now();
      await new Promise((bitti) => {
        function adim(t) {
          if (!bolum.isConnected) { bitti(); return; }
          const k = Math.min(1, (t - bas) / YOLCULUK_MS); const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
          const p = rota.getPointAtLength(e * L);
          avatar.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) rotate(${r1(Math.sin(t / 260) * 4)})`);
          kaydir.scrollTop = p.y * olcek() - kaydir.clientHeight * pay;
          ibreGuncelle();
          if (k < 1) requestAnimationFrame(adim); else bitti();
        }
        requestAnimationFrame(adim);
      });
      if (kesildi()) return false;
      if (sis) sis.style.opacity = '0';
      tekne.setAttribute('opacity', '0');
      avatar.setAttribute('transform', `translate(${varis.x} ${varis.y})`);
      await bekle(hedef === toplam ? 500 : 1100);
      if (kesildi()) return false;
      sis?.remove();
      ibreHedef = null;
    }
    durumAvatar.gun = hedef;
    bugunuGoster();
    ibreGuncelle();
    if (hedef === toplam) balonYaz(...(plan.durum.bitti ? kutlamaSozleri(toplam)[0] : LIMAN_VARIS_SOZU));
    else goster(`Gün ${hedef}: ${yonelme(turAdi(hedef))} hoş geldin!`);
    oynuyor = false;
    if (bekleyenSecim != null) { const g = bekleyenSecim; bekleyenSecim = null; adaSec(g); }
    return true;
  }

  // Sayfaya eklenince bugünün adasına kaydır
  requestAnimationFrame(() => { if (bolum.isConnected) { bugunuGoster(); ibreGuncelle(); } });

  bolum.adaHarita = { svg: harita, kap, kaydir, yolculuk, bugunuGoster, balonYaz, adaSec, avatarGun, toplam };
  return bolum;
}
