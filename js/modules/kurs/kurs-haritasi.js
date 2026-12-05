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
  ADA_TURLERI, haritaOlcusu, adaSirasi, adaKonumu, haritaYuksekligi, iskeleNoktasi, rotaYolu, gunDurumlari,
  ibreAcisi, etiketMetni, adaOkunurAdi, yonelme, LIMAN_VARIS_SOZU, kutlamaSozleri,
} from './ada-veri.js';
import { ciz, adaCiz, denizSusu, avatarIsareti, tamamBayragi, bugunHalkasi, sisBulutu } from './ada-cizimleri.js';

const YOLCULUK_MS = 3000;
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Haritanın kayıtlı durumu: { kurs, sonGun } | null */
export const haritaKaydi = (pid) => oku(`kursHarita:${pid}`, null);
export const haritaKaydiniYaz = (pid, kayit) => yaz(`kursHarita:${pid}`, kayit);

/** S59-d3: eski tip pusula: pirinç kasa, parşömen kadran, derece çentikleri, mürekkep rüzgâr gülü, yalnız “K” harfi, ince iğne */
function pusula() {
  // Rüzgâr gülü kolu: bir yarısı koyu, bir yarısı açık (eski haritalardaki gibi)
  const kol = (a, boy, en, koyu, acik) => ciz('g', { transform: `rotate(${a})` },
    ciz('path', { d: `M0 ${-boy} L${en} 0 L0 0Z`, f: koyu, s: 'pusula-murekkep', sw: 0.5 }),
    ciz('path', { d: `M0 ${-boy} L${-en} 0 L0 0Z`, f: acik, s: 'pusula-murekkep', sw: 0.5 }));
  const centikler = Array.from({ length: 36 }, (_, i) => {
    const uzun = i % 9 === 0; const a = i * 10 * Math.PI / 180;
    const r1c = uzun ? 33 : 36; const r2c = 39;
    return ciz('line', { x1: r1(Math.sin(a) * r1c), y1: r1(-Math.cos(a) * r1c), x2: r1(Math.sin(a) * r2c), y2: r1(-Math.cos(a) * r2c), s: 'pusula-murekkep', sw: uzun ? 1.1 : 0.6 });
  });
  const ibre = ciz('g', { sinif: 'ada-ibre' },
    ciz('path', { d: 'M0 -27 L2.6 0 L-2.6 0Z', f: 'pusula-kirmizi', s: 'pusula-murekkep', sw: 0.4 }),
    ciz('path', { d: 'M0 27 L2.6 0 L-2.6 0Z', f: 'pusula-murekkep' }),
    ciz('circle', { r: 3, f: 'pusula-pirinc', s: 'pusula-pirinc-koyu', sw: 0.8 }));
  const kutu = el('div', { sinif: 'ada-pusula', 'aria-hidden': 'true' }, ciz('svg', { sinif: 'ada-harita-svg', viewBox: '-50 -50 100 100', focusable: 'false' },
    ciz('circle', { r: 49, f: 'pusula-pirinc-koyu' }), ciz('circle', { r: 46.5, f: 'pusula-pirinc' }),
    ciz('circle', { r: 42, f: 'pusula-parsomen', s: 'pusula-pirinc-koyu', sw: 1 }),
    ciz('circle', { r: 39, fill: 'none', s: 'pusula-murekkep', sw: 0.6 }), ciz('circle', { r: 31, fill: 'none', s: 'pusula-murekkep', sw: 0.5 }),
    centikler,
    [45, 135, 225, 315].map((a) => kol(a, 17, 4, 'pusula-pirinc', 'pusula-parsomen')),
    [0, 90, 180, 270].map((a) => kol(a, 27, 5.5, 'pusula-murekkep', 'pusula-parsomen')),
    ciz('text', { x: 0, y: -33, f: 'pusula-kirmizi', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, 'K'),
    ibre));
  return { kutu, ibre };
}

function etiket(x, y, durum, metin, W) {
  const bugun = durum === 'bugun';
  // Yazı 16 birim: harita telefonda ~0,82 ölçeğe iner, yazı yine --fs-xs (13 px) dolayında kalır
  const gen = Math.min(W - 16, Math.max(90, Math.max(metin.ust.length, metin.alt.length) * 8.6 + 24));
  const yuk = metin.alt ? 46 : 28;
  const ey = y + 50;
  const ex = Math.min(W - gen / 2 - 8, Math.max(gen / 2 + 8, x));
  return ciz('g', { sinif: 'ada-etiket', 'aria-hidden': 'true' },
    ciz('rect', { x: r1(ex - gen / 2), y: ey, width: r1(gen), height: yuk, rx: 12, f: bugun ? 'beyaz' : 'etiket', s: bugun ? 'gunes' : null, sw: bugun ? 3 : null }),
    ciz('text', { x: ex, y: ey + 20, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, f: bugun ? 'teal' : 'beyaz' }, metin.ust),
    metin.alt ? ciz('text', { x: ex, y: ey + 38, 'text-anchor': 'middle', 'font-size': 16, f: bugun ? 'etiket-hedef' : durum === 'tamam' ? 'etiket-tamam' : 'etiket-soluk' }, metin.alt) : null);
}

/** Fener’in konuşma balonu (limanda). Metin .ada-balon-metin içindedir; kutlama sözleri değiştirir. */
function balon(liman, [ust, alt], W) {
  const fx = liman.x + 35; const fy = liman.y - 115;
  const yari = 150; const bx = Math.min(W - yari - 8, Math.max(yari + 8, fx)); const by = fy - 100;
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
export function haritaBolumu({
  plan, bugunTamam, profil, dersPaneli, sonucPaneli = null, oncekiGun = null, yenidenCiz = null,
  alanGenisligi = document.querySelector('main')?.clientWidth || document.documentElement.clientWidth || window.innerWidth,
}) {
  const toplam = plan.gunler.length;
  // S59-d2: harita genişliği sayfadaki alana göre (420-1000 birim); adalar her ekranda benzer boyda kalır
  const O = haritaOlcusu(alanGenisligi);
  const W = O.genislik;
  const H = haritaYuksekligi(toplam, O);
  const sira = adaSirasi(plan.gunler);
  const konumlar = plan.gunler.map((g) => adaKonumu(g.gun, toplam, O));
  const { avatarGun, gunler } = gunDurumlari(plan, bugunTamam);
  const hareketYok = hareketAzaltilmisMi();
  const turAdi = (gun) => ADA_TURLERI[sira[gun - 1]].ad;
  const planGunu = (gun) => plan.gunler[gun - 1];

  // Deniz, rotalar, adalar, sis, etiketler, avatar
  const rotalar = [];
  for (let g = 2; g <= toplam; g++) rotalar.push(ciz('path', { sinif: 'ada-rota', d: rotaYolu(g, toplam, O), 'data-gun': g, 'data-gecildi': g <= avatarGun && g !== (oncekiGun ? avatarGun : -1) ? '' : null }));
  const adaOgeleri = [];
  const sisler = [];
  const etiketler = [];
  for (const d of gunler) {
    const { x, y } = konumlar[d.gun - 1];
    const pg = planGunu(d.gun);
    const sisli = d.sisli || (oncekiGun != null && d.gun === avatarGun && d.gun !== toplam);
    const olcek = d.gun === toplam ? O.limanOlcek : O.olcek;
    const ada = ciz('g', {
      sinif: 'ada', role: 'button', tabindex: 0, 'data-gun': d.gun, 'data-durum': d.durum, transform: `translate(${x} ${y})`,
      'aria-label': adaOkunurAdi({ gun: d.gun, durum: d.durum, sisli, turAdi: turAdi(d.gun), sonuc: pg.sonuc }),
      'aria-current': d.durum === 'bugun' ? 'step' : null,
    },
    ciz('ellipse', { sinif: 'ada-odak', cx: 0, cy: 10, rx: 112, ry: 56 }),
    d.durum === 'bugun' ? bugunHalkasi() : null,
    ciz('g', { transform: `scale(${olcek})` }, adaCiz(sira[d.gun - 1], d.gun)),
    d.durum === 'tamam' ? tamamBayragi(x > W / 2 ? 50 : -50) : null);
    adaOgeleri.push(ada);
    if (sisli) sisler.push(sisBulutu(x, y, d.gun));
    etiketler.push(etiket(x, y, d.durum, etiketMetni({ gun: d.gun, durum: d.durum, tur: pg.tur, son: d.gun === toplam, sonuc: pg.sonuc, hedefWpm: pg.hedefWpm ?? plan.durum.hedefWpm }), W));
  }
  const avatar = avatarIsareti(avatarBul(profil?.avatar).emoji);
  const baslangic = iskeleNoktasi(oncekiGun ?? avatarGun, toplam, O);
  avatar.setAttribute('transform', `translate(${baslangic.x} ${baslangic.y})`);
  const limanda = avatarGun === toplam && oncekiGun == null;
  const harita = ciz('svg', {
    sinif: 'ada-harita-svg', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `${toplam} günlük ada haritası`,
  },
  ciz('defs', {},
    ciz('linearGradient', { id: 'ada-deniz', x1: 0, y1: 0, x2: 0, y2: 1 }, ciz('stop', { sinif: 'ada-deniz-ust', offset: 0 }), ciz('stop', { sinif: 'ada-deniz-alt', offset: 1 })),
    ciz('radialGradient', { id: 'ada-sis-dolgu' }, ciz('stop', { sinif: 'ada-sis-ic', offset: 0 }), ciz('stop', { sinif: 'ada-sis-ic', offset: 0.55 }), ciz('stop', { sinif: 'ada-sis-dis', offset: 1 }))),
  ciz('rect', { width: W, height: H, fill: 'url(#ada-deniz)' }),
  denizSusu(W, H, konumlar),
  ciz('g', { 'aria-hidden': 'true' }, rotalar),
  ciz('g', { sinif: 'adalar' }, adaOgeleri),
  ciz('g', { 'aria-hidden': 'true' }, sisler),
  etiketler,
  avatar,
  limanda ? balon(konumlar[toplam - 1], plan.durum.bitti ? kutlamaSozleri(toplam)[0] : LIMAN_VARIS_SOZU, W) : null);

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
  let mesgul = false; // limanda kutlama sürüyor (liman-kutlamasi.js): ada penceresi açılmaz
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
  // S59-d: kaydırırken canlı parçalar duraklar (telefonda akıcı kaydırma); iğne karede bir kez güncellenir
  let ibreIstek = 0; let kayZaman = 0;
  kaydir.addEventListener('scroll', () => {
    kaydir.classList.add('ada-kayiyor');
    clearTimeout(kayZaman);
    kayZaman = setTimeout(() => kaydir.classList.remove('ada-kayiyor'), 220);
    if (!ibreIstek) ibreIstek = requestAnimationFrame(() => { ibreIstek = 0; ibreGuncelle(); });
    const py = konumlar[durumAvatar.gun - 1].y * olcek() - kaydir.scrollTop;
    bugune.hidden = oynuyor || (py >= 0 && py <= kaydir.clientHeight);
  }, { passive: true });
  bugune.addEventListener('click', () => bugunuGoster('smooth'));

  // Görünmeyen adaların, sislerin ve deniz bantlarının canlı parçaları durur
  if (typeof IntersectionObserver === 'function') {
    const gozcu = new IntersectionObserver((kayitlar) => {
      if (!bolum.isConnected) { gozcu.disconnect(); return; } // harita yeniden çizilince eski gözcü bırakılır
      for (const k of kayitlar) k.target.classList.toggle('ada--durgun', !k.isIntersecting);
    }, { root: kaydir, rootMargin: '120px 0px' });
    harita.querySelectorAll('.ada, .ada-sis, .ada-bant').forEach((a) => gozcu.observe(a));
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
  function pencere(baslikMetni, icerik, donus = null) {
    const kapat = el('button', { type: 'button', sinif: 'btn btn--hayalet btn--ikon', 'data-kapat': '', 'aria-label': 'Kapat' }, spriteIkon('kapat', 'ikon'));
    const dialog = el('dialog', { sinif: 'modal ada-panel', 'aria-labelledby': 'ada-panel-baslik' },
      el('div', { sinif: 'modal__ic' },
        el('div', { sinif: 'modal__ust' }, el('h2', { id: 'ada-panel-baslik', metin: baslikMetni }), kapat),
        el('div', { sinif: 'modal__govde yigin', style: '--yigin-bosluk: var(--b-3)' }, icerik)));
    modalBagla(null, dialog);
    // Bir ders ya da bağlantı seçilince pencere kapanır (ders çerçevesi açılır)
    dialog.addEventListener('click', (e) => { if (e.target.closest('.modal__govde button, .modal__govde a')) modalKapat(dialog); });
    dialog.addEventListener('close', () => {
      dialog.remove();
      // Ders çerçevesi açılmadıysa odak dokunulan adaya döner
      setTimeout(() => { const a = document.activeElement; if ((!a || a === document.body) && donus?.isConnected) donus.focus(); }, 0);
    });
    bolum.append(dialog);
    modalAc(dialog);
    kapat.focus();
  }
  function adaSec(gun) {
    if (oynuyor) { bekleyenSecim = gun; goster('Yolculuk sürüyor; varınca açılacak.'); return; }
    if (mesgul) { duyur('Kutlama sürüyor; birazdan açılacak.'); return; }
    const d = gunler[gun - 1];
    const pg = planGunu(gun);
    const donus = adaOgeleri[gun - 1];
    if (d.durum === 'bugun') { pencere(`Gün ${gun} · ${turAdi(gun)}`, dersPaneli(gun), donus); return; }
    if (d.durum === 'tamam') {
      const sonuc = pg.sonuc ? `Okuma hızın ${pg.sonuc.wpm} kelime/dk, anlama %${pg.sonuc.anlamaYuzde}.` : 'Bu günü tamamladın.';
      pencere(`Gün ${gun} · ${turAdi(gun)}`, [el('p', { metin: `✓ ${sonuc}` }), ...(sonucPaneli?.(gun) ?? [])], donus);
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
    if (!b) { b = balon(konumlar[toplam - 1], [ust, alt], W); harita.append(b); return; }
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
    const varis = iskeleNoktasi(hedef, toplam, O);
    const pay = hedef === toplam ? 0.5 : 0.55;
    if (hareketYok || hareketAzaltilmisMi() || !rota?.getTotalLength) {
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

  // Alan belirgin değişirse (ör. telefonu yan çevirme, pencereyi büyütme) harita yeni ölçüyle yeniden çizilir
  if (yenidenCiz) {
    let boyutZ = 0;
    const boyut = () => {
      if (!bolum.isConnected) { window.removeEventListener('resize', boyut); return; }
      clearTimeout(boyutZ);
      boyutZ = setTimeout(() => {
        if (!bolum.isConnected || oynuyor || mesgul) return;
        // S59-d4: haritanın kendi sütunu (masaüstü düzeni); telefonda sütun display contents (0) → main
        const alan = bolum.parentElement?.clientWidth || bolum.closest('main')?.clientWidth || document.documentElement.clientWidth;
        if (Math.abs(haritaOlcusu(alan).genislik - W) >= 80) yenidenCiz();
      }, 250);
    };
    window.addEventListener('resize', boyut, { passive: true });
  }

  bolum.adaHarita = { olcu: O, svg: harita, kap, kaydir, yolculuk, bugunuGoster, balonYaz, adaSec, avatarGun, toplam, mesgul: (b) => { mesgul = !!b; } };
  return bolum;
}
