// Mini Çengel (S55c; S55e: kayıttaki bulmaca listeden silindiyse sonuçta “Artık yok”; S55d-d: harflerinin yarısından çoğu ipucuyla açılan kelime puana girmez; açık karelerin yarısından çoğunu ipucu açtıysa tur kaydedilmez (XP yok), dörtte birinden çoğunu açtıysa “Sonraki seviye” öne çıkmaz: bulmaca-ayarlari.js ipucuKarari; ikon cengel; Bulmaca Köşesi’nin üçüncü oyunu): tanımlardan kelime yerleştirilen küçük çengel bulmaca (5 × 5, 7 × 7). Bulmacalar önceden hazırlanmış ve denetlenmiş (data/bulmaca/cengel.json; kesin kural mini-cengel-veri.js), bozuk olan atılır. Ortak ızgara motorunun hücre kipiyle (js/engine/izgara.js): kareye dokun → o karedeki kelime seçilir, tanımı üstte; aynı kareye yeniden dokununca yön değişir. Harf telefon klavyesinden ya da bilgisayar klavyesinden (tr-TR büyük harf; Türkçe ç ğ ı ö ş ü) görünür ve etiketli bir giriş alanıyla yazılır (ekran okuyucuyla da kullanılır). “Kontrol et” henüz doğru olmayan harfleri cezasız işaretler (renk + çizgi); İpucu seçili kelimeden bir harf açar, cezasız, sayısı kayda yazılır. Süre yok ve gösterilmez
import { el } from '../../core/ui.js';
import { duyur } from '../../core/a11y.js';
import { etkinProfil } from '../../core/store.js';
import { modulKayitlari } from '../../core/metrics.js';
import { veriYukle } from '../../core/veri-yukle.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { izgaraKur, hucreEnAzPx, HUCRE } from '../../engine/izgara.js';
import { bulmacaAyari, bulmacaSeviyeleri, miniCengelKademeUyarla, ipucuKarari, IPUCU_KAYITSIZ_METNI } from '../../engine/bulmaca-ayarlari.js';
import {
  CENGEL_ADRESI, cengelDosyasiDenetle, gecerliBulmacalar, uygunBulmacalar, bulmacaSec, girisHarfi, YON_ADI,
  hucreKelimeleri, kelimeSec, sonrakiKare, oncekiKare, komsuKare, cozumDurumu, ipucuKaresi, baslikMetni,
} from './mini-cengel-veri.js';

const EGZ = 'mini-cengel';
const AYAR = await bulmacaAyari(EGZ); // { basamaklar [2] { olcu } }
// Dosyanın genel biçimi denetlenir; bulmacalar tek tek: kurala uymayan atılır, konsola bir kez yazılır (çocuğa hata gösterilmez)
const DOSYA = await veriYukle(CENGEL_ADRESI, { denetle: cengelDosyasiDenetle, varsayilan: null });
const { bulmacalar: BULMACALAR, atilan: ATILAN } = gecerliBulmacalar(DOSYA.veri);
if (ATILAN.length) console.warn(`[mini-cengel] ${ATILAN.length} bulmaca kurala uymadığı için kullanılmıyor:`, ATILAN.map((a) => `${a.id ?? a.sira}: ${a.hatalar.slice(0, 2).join(' ')}`).join(' | '));
const SON_OYNANAN = 6; // yakın zamanda oynanan bu kadar bulmaca önce tekrar etmez
const GIRIS_DOLGU = ' '; // giriş alanında hep duran tek karakter: boş alanda da geri tuşu işlenir

const bulmacaBul = (id) => BULMACALAR.find((b) => b.id === id) ?? null;
const profilSinifi = () => etkinProfil()?.sinif ?? null;
let sonToplam = 0; // sonrakiHedef için son turun kelime sayısı

/** Kayıtlardan son oynanan bulmacalar (en yeni sonda) */
function sonOynananlar() {
  try {
    return modulKayitlari('bulmaca', { egzersiz: EGZ })
      .filter((k) => typeof k?.ekstra?.bulmaca === 'string')
      .sort((a, z) => String(a.tarih).localeCompare(String(z.tarih)))
      .map((k) => k.ekstra.bulmaca).slice(-SON_OYNANAN);
  } catch { return []; }
}

/** Sonuçtaki kelime listesi: numara, yön, cevap ve tanım (kelime anlamını pekiştirir) */
function sonucBolumu(b, dogruKelimeler) {
  return el('section', { sinif: 'cg-sonuc', 'aria-labelledby': 'cg-sonuc-baslik' },
    el('h4', { id: 'cg-sonuc-baslik', metin: 'Bulmacanın kelimeleri' }),
    el('ul', { sinif: 'cg-sonuc__liste' }, b.kelimeler.map((k, i) => el('li', { 'data-dogru': dogruKelimeler.has(i) ? '' : null },
      el('span', { sinif: 'cg-sonuc__isaret', 'aria-hidden': 'true', metin: dogruKelimeler.has(i) ? '✓' : '•' }),
      el('strong', { metin: `${k.no} ${YON_ADI[k.yon].toLocaleLowerCase('tr-TR')}: ${k.cevap}` }),
      ` — ${k.tanim}`,
      el('span', { sinif: 'ekran-okuyucu', metin: dogruKelimeler.has(i) ? ', doğru yazıldı' : ', bir sonraki turda deneyebilirsin' })))));
}

export default {
  modul: 'bulmaca',
  egzersiz: EGZ,
  ad: 'Mini Çengel',
  ikon: 'cengel', // S55d-d: kendi ikonu (Bulmaca Köşesi ve Resimli Sudoku’dan ayrı)
  kisaAciklama: 'Tanımı oku, kelimeyi bul ve karelere harf harf yaz. Kesişen kareler iki kelimede ortaktır.',
  nasil: [
    'Bir kareye dokun: o karedeki kelime seçilir, tanımı üstte görünür. Aynı kareye yeniden dokunursan yön değişir (yatay ↔ dikey). Tanım listesinden de seçebilirsin.',
    'Harfleri klavyeden yaz; bir sonraki kareye kendiliğinden geçilir, geri tuşu siler. Bilgisayarda ok tuşlarıyla karelerde gezebilir, Enter ile yönü değiştirebilirsin.',
    'Takılırsan İpucu seçili kelimeden bir harf açar. “Kontrol et” henüz doğru olmayan harfleri işaretler. Süre yok. Harflerinin çoğunu ipucu açan kelime puana sayılmaz; karelerin çoğunu ipucu açarsa tur kaydedilmez.',
  ],
  seviyeler: bulmacaSeviyeleri(EGZ, AYAR),
  sayacYok: true,
  sureGizli: true,
  puanEtiketi: 'Doğru kelime',
  puanAciklama: 'Bu turda karelere kendin doğru yazdığın kelime sayısı. Harflerinin yarısından çoğunu ipucu açan kelime sayılmaz; süre ve “Kontrol et” sonucu değiştirmez. Yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  sonrakiHedef: (p) => (sonToplam && p < sonToplam ? sonToplam : null),
  alanEtiketi: 'Mini Çengel alanı. Bir kareye dokun ya da ok tuşlarıyla gez; harfleri yaz.',
  ornek: () => ornekListesi([
    { cizim: el('span', { sinif: 'egz-ornek__yazi' }, el('small', { metin: '1 ' }), el('strong', { metin: 'K E D İ' })), metin: 'Tanımı oku, kelimeyi karelere yaz' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: '→ ↓' }), metin: 'Aynı kareye yeniden dokun, yön değişir' },
  ]),
  sureNotuYaz: ({ seviye }) => `${seviye?.olcu ? `${seviye.olcu} × ${seviye.olcu} çengel. ` : ''}Süre yok; istediğin an duraklatabilirsin.`,
  hazirlikDenetle: () => (uygunBulmacalar(BULMACALAR, { sinif: profilSinifi() }).length
    ? null : 'Bu sınıf için çengel bulmacası henüz yüklenemedi. Sayfayı yenileyip yeniden dene.'),

  baslat(ctx) {
    const sinif = profilSinifi();
    const s = miniCengelKademeUyarla(ctx.seviye, sinif); // değişmez ilke: 2-3. sınıfta yalnız 5 × 5
    const b = bulmacaSec(BULMACALAR, { sinif, olcu: s.olcu, son: sonOynananlar(), alistirma: !!ctx.alistirma })
      ?? bulmacaSec(BULMACALAR, { sinif, son: sonOynananlar(), alistirma: !!ctx.alistirma }); // bu ölçüde yoksa sınıfın başka bulmacası
    if (!b) throw new Error('Mini Çengel kurulamadı: sınıfa uygun bulmaca yok.');
    const { alan } = ctx;
    const n = b.olcu;
    const toplam = b.kelimeler.length;
    sonToplam = toplam;
    const harita = hucreKelimeleri(b);
    const harfler = b.cozum.map(() => '');
    const kilitli = new Set(); // ipucuyla açılan kareler (değişmez)
    const hatali = new Set();  // “Kontrol et”in işaretledikleri (harf değişince kalkar)
    let secili = -1;           // kelime sırası
    let aktif = -1;            // hücre
    let yon = 'yatay';
    let isaretci = 0;          // son dokunma zamanı: odak dokunmadan mı geldi
    let doluBildirildi = false;
    let bitti = false;
    let islenen = ''; // giriş alanında bileşimle (telefon klavyesi) işlenmiş harfler
    const kare = b.cozum.filter((c) => c !== null).length; // açık kare (ipucu payının paydası)
    // S55d-d: kelime öğrencinin sayılır: doğru ve harflerinin en çok yarısı ipucuyla açılmış
    const kendiMi = (k) => k.hucreler.every((h) => harfler[h] === b.cozum[h]) && k.hucreler.filter((h) => kilitli.has(h)).length <= Math.floor(k.hucreler.length / 2);
    const kendiListe = () => b.kelimeler.map((k, i) => (kendiMi(k) ? i : -1)).filter((i) => i >= 0);
    Object.assign(ctx.ekstra, { bulmaca: b.id, olcu: n, kelime: toplam, kare, dogruKelime: 0, dogruListe: '', ipucu: 0, kontrol: 0, tamam: false });
    if (ctx.alistirma) Object.assign(ctx.ekstra, { deneme: toplam, dogru: 0 });

    alan.classList.add('bulmaca-alan');
    const baslik = el('h3', { sinif: 'cg-tema', metin: baslikMetni(b) });
    const tanimNo = el('strong', { sinif: 'cg-tanim__no' });
    const tanimMetin = el('span', { sinif: 'cg-tanim__metin', id: 'cg-tanim-metin' });
    const tanimBar = el('p', { sinif: 'cg-tanim', id: 'cg-tanim' }, tanimNo, ' ', tanimMetin);
    const giris = el('input', {
      type: 'text', sinif: 'cg-giris', id: 'cg-giris', inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off',
      spellcheck: 'false', enterkeyhint: 'next', 'aria-describedby': 'cg-tanim-metin',
    });
    const girisKutu = el('label', { sinif: 'cg-giris-kutu', for: 'cg-giris' }, el('span', { metin: 'Harf yaz' }), giris);
    const izgaraKap = el('div', { sinif: 'cg-izgara' });
    const listeler = ['yatay', 'dikey'].map((y) => {
      const ogeler = b.kelimeler.map((k, i) => [k, i]).filter(([k]) => k.yon === y).map(([k, i]) => el('li', {},
        el('button', { type: 'button', sinif: 'cg-ipucu', 'data-i': String(i), onclick: () => { kelimeyeGit(i); girisOdakla(); } },
          el('span', { sinif: 'cg-ipucu__no', metin: String(k.no) }), el('span', { sinif: 'cg-ipucu__metin', metin: k.tanim }),
          el('span', { sinif: 'cg-ipucu__harf', 'aria-hidden': 'true', metin: ` (${k.hucreler.length})` }),
          el('span', { sinif: 'ekran-okuyucu', metin: `, ${k.hucreler.length} harf` }),
          el('span', { sinif: 'ekran-okuyucu cg-ipucu__durum' }))));
      return el('section', { sinif: 'cg-liste', 'aria-labelledby': `cg-liste-${y}` },
        el('h4', { id: `cg-liste-${y}`, metin: YON_ADI[y] }), el('ol', { sinif: 'cg-liste__ogeler' }, ogeler));
    });
    const ipucuDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil cg-ipucu-dugme', onclick: ipucuVer }, 'İpucu', el('small', { metin: 'Seçili kelimeden bir harf' }));
    const kontrolDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil', metin: 'Kontrol et', onclick: kontrolEt });
    const bitirDugme = el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: 'Turu bitir', onclick: () => ctx.bitir() });
    const mesajKutu = el('div', { sinif: 'cg-mesaj', hidden: true });
    const ust = el('div', { sinif: 'cg-ust' }, tanimBar, girisKutu);
    const yan = el('div', { sinif: 'cg-yan' }, el('div', { sinif: 'cg-eylemler' }, ipucuDugme, kontrolDugme, bitirDugme), mesajKutu, ...listeler);
    alan.append(baslik, el('div', { sinif: 'cg-yerlesim' }, el('div', { sinif: 'cg-sol' }, ust, izgaraKap), yan));

    // Hücre boyu: en az 44 px (yazı büyüyünce büyür), 7 × 7 telefonda sığacak kadar
    const st = getComputedStyle(izgaraKap);
    const ic = izgaraKap.clientWidth - (parseFloat(st.paddingLeft) || 0) - (parseFloat(st.paddingRight) || 0);
    const sigan = Math.floor((ic + HUCRE.aralikPx) / n) - HUCRE.aralikPx;
    const hucrePx = Math.max(HUCRE.enAzPx, Math.min(hucreEnAzPx(parseFloat(st.fontSize)), sigan || HUCRE.enAzPx));

    const harfAdi = (i) => {
      if (b.cozum[i] === null) return 'kapalı kare';
      const p = [];
      if (b.numara[i]) p.push(`${b.numara[i]} numara`);
      p.push(harfler[i] || 'boş');
      if (hatali.has(i)) p.push('henüz doğru değil');
      return p.join(', ');
    };
    const izgara = izgaraKur({
      satir: n, sutun: n, harfler: b.cozum.map(() => ''), kip: 'hucre', hucrePx, harfAdi,
      etiket: `${baslikMetni(b)} çengeli: ${n} satır, ${n} sütun, ${toplam} kelime`,
      hucreSecince, tus: izgaraTusu,
    });
    izgara.kok.classList.add('cg-izgara__kok');
    izgaraKap.append(izgara.kok);
    ctx.temizlenince(() => izgara.kaldir());
    // Kapalı kareler ve numaralar (numara görseli aria-hidden; ekran okuyucu hücre adından okur)
    const kapali = b.cozum.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
    izgara.isaretle(kapali, 'kapali');
    b.numara.forEach((no, i) => { if (no) izgara.hucre(i).append(el('span', { sinif: 'cg-no', 'aria-hidden': 'true', metin: String(no) })); });
    // Dokunma ile klavye odağını ayırmak için (izgara.js’in dinleyicisinden önce, yakalama evresinde)
    izgara.kok.addEventListener('pointerdown', () => { isaretci = performance.now(); }, true);
    izgara.kok.addEventListener('pointercancel', () => { isaretci = 0; }, true);
    izgara.kok.addEventListener('focusin', (e) => {
      const h = e.target?.closest?.('.izg__hucre');
      if (!h || isaretci || bitti) return;
      const i = Number(h.dataset.i);
      if (b.cozum[i] !== null && i !== aktif) hucreyeGit(i);
    });

    // ---------- Seçim ----------
    function secimCiz() {
      izgara.durumTemizle('kelime');
      izgara.durumTemizle('aktif');
      b.cozum.forEach((_, i) => izgara.hucre(i).setAttribute('aria-selected', 'false'));
      const k = b.kelimeler[secili];
      if (!k) return;
      izgara.isaretle(k.hucreler, 'kelime');
      k.hucreler.forEach((i) => izgara.hucre(i).setAttribute('aria-selected', 'true'));
      if (aktif >= 0) izgara.isaretle([aktif], 'aktif');
      tanimNo.textContent = `${k.no} ${YON_ADI[k.yon]}`;
      tanimMetin.textContent = `${k.tanim} (${k.hucreler.length} harf)`;
      const sira = k.hucreler.indexOf(aktif) + 1;
      giris.setAttribute('aria-label', `${k.no} ${YON_ADI[k.yon].toLocaleLowerCase('tr-TR')}, ${k.hucreler.length} harf. ${sira}. kare, ${harfler[aktif] || 'boş'}. Harf yaz`);
      alan.querySelectorAll('.cg-ipucu').forEach((d) => {
        const ayni = Number(d.dataset.i) === secili;
        if (ayni) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }
    function sec(kelime, hucre, { duyurulsun = true } = {}) {
      const degisti = kelime !== secili;
      secili = kelime;
      aktif = hucre;
      yon = b.kelimeler[kelime].yon;
      secimCiz();
      if (duyurulsun && degisti) { const k = b.kelimeler[kelime]; duyur(`${k.no} ${YON_ADI[k.yon].toLocaleLowerCase('tr-TR')}, ${k.hucreler.length} harf: ${k.tanim}`); }
    }
    // Aynı kareye ikinci dokunuş yön değiştirir (karede iki kelime varsa)
    function hucreyeGit(i, { degistir = false } = {}) {
      if (b.cozum[i] === null) return;
      const ikiYon = harita[i].yatay >= 0 && harita[i].dikey >= 0;
      const k = kelimeSec(harita, i, degistir && ikiYon ? (yon === 'yatay' ? 'dikey' : 'yatay') : yon);
      if (k >= 0) sec(k, i);
    }
    // Odak ızgaradaysa yeni kareye taşınır; giriş alanındaysa (telefon klavyesi açık) orada kalır, yalnız görünüm değişir
    function gorunurOdak(i) {
      if (izgara.kok.contains(document.activeElement)) izgara.odakla(i, { kaydir: false });
    }
    function kelimeyeGit(k, { odak = false } = {}) {
      const kel = b.kelimeler[k];
      const bos = kel.hucreler.find((i) => !harfler[i] && !kilitli.has(i)) ?? kel.hucreler.find((i) => !kilitli.has(i)) ?? kel.hucreler[0];
      sec(k, bos);
      if (odak) izgara.odakla(bos, { kaydir: false }); else gorunurOdak(bos);
    }
    function hucreSecince(i) {
      const dokunma = isaretci && performance.now() - isaretci < 2000;
      isaretci = 0;
      if (bitti || b.cozum[i] === null) return;
      hucreyeGit(i, { degistir: i === aktif });
      if (dokunma) girisOdakla(); // telefonda klavye açılır
    }
    function girisOdakla() {
      if (bitti) return;
      giris.value = GIRIS_DOLGU;
      giris.focus({ preventScroll: true });
      try { giris.setSelectionRange(1, 1); } catch { /* bazı tarayıcılar */ }
    }

    // ---------- Yazma ----------
    function yaz(h) {
      if (!ctx.aktifMi() || bitti || secili < 0 || aktif < 0) return;
      const k = b.kelimeler[secili];
      if (kilitli.has(aktif)) aktif = sonrakiKare(k, aktif, kilitli);
      if (kilitli.has(aktif)) return;
      harfler[aktif] = h;
      if (hatali.delete(aktif)) izgara.durumKaldir([aktif], 'hata');
      izgara.harfAyarla(aktif, h);
      const sonraki = sonrakiKare(k, aktif, kilitli);
      if (sonraki !== aktif) { aktif = sonraki; gorunurOdak(aktif); }
      secimCiz();
      duyur(h);
      durumBak(k);
    }
    function sil() {
      if (!ctx.aktifMi() || bitti || secili < 0 || aktif < 0) return;
      const k = b.kelimeler[secili];
      if (harfler[aktif] && !kilitli.has(aktif)) {
        harfler[aktif] = '';
        if (hatali.delete(aktif)) izgara.durumKaldir([aktif], 'hata');
        izgara.harfAyarla(aktif, '');
      } else {
        const onceki = oncekiKare(k, aktif, kilitli);
        if (onceki === aktif) return;
        aktif = onceki;
        harfler[aktif] = '';
        if (hatali.delete(aktif)) izgara.durumKaldir([aktif], 'hata');
        izgara.harfAyarla(aktif, '');
        gorunurOdak(aktif);
      }
      secimCiz();
      duyur('Silindi');
      doluBildirildi = false;
      listeGuncelle();
    }
    function yonTasi(dr, dc) {
      const yeni = komsuKare(b, aktif, dr, dc);
      if (yeni === aktif) return;
      yon = dr ? 'dikey' : 'yatay';
      hucreyeGit(yeni);
    }
    function sonrakiKelime(adim = 1) {
      if (secili < 0) return;
      kelimeyeGit((secili + adim + toplam) % toplam);
    }
    // Izgarada klavye: harf, geri tuşu, Delete (oklar ve Enter izgara.js’te)
    function izgaraTusu(e, i) {
      if (b.cozum[i] === null || e.ctrlKey || e.metaKey || e.altKey) return false;
      if (e.key === 'Backspace') { sil(); return true; }
      if (e.key === 'Delete') {
        if (harfler[aktif] && !kilitli.has(aktif)) { harfler[aktif] = ''; izgara.harfAyarla(aktif, ''); secimCiz(); duyur('Silindi'); listeGuncelle(); }
        return true;
      }
      const h = girisHarfi(e.key);
      if (h) { yaz(h); return true; }
      if (e.key.length === 1 && /\p{L}/u.test(e.key)) { duyur('Bu harf Türkçe alfabede yok.'); return true; }
      return false;
    }
    // Giriş alanı: telefon klavyesi (bileşim dahil) ve bilgisayar klavyesi; değer hep GIRIS_DOLGU’ya döner
    const girisSifirla = () => { giris.value = GIRIS_DOLGU; islenen = ''; try { giris.setSelectionRange(1, 1); } catch { /* yok */ } };
    giris.addEventListener('focus', () => { if (giris.value !== GIRIS_DOLGU) girisSifirla(); if (secili < 0) kelimeyeGit(0); });
    giris.addEventListener('input', (e) => {
      const v = giris.value;
      if (!v.startsWith(GIRIS_DOLGU)) { sil(); girisSifirla(); return; } // dolgu silindi: geri tuşu
      const govde = [...v.slice(GIRIS_DOLGU.length)];
      const once = [...islenen];
      let ortak = 0;
      while (ortak < once.length && ortak < govde.length && once[ortak] === govde[ortak]) ortak += 1;
      for (let k = ortak; k < once.length; k++) sil();
      for (const c of govde.slice(ortak)) { const h = girisHarfi(c); if (h) yaz(h); else if (/\p{L}/u.test(c)) duyur('Bu harf Türkçe alfabede yok.'); }
      islenen = govde.join('');
      if (!e.isComposing) girisSifirla();
    });
    giris.addEventListener('compositionend', () => setTimeout(girisSifirla, 0));
    giris.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      const ok = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (ok) { e.preventDefault(); yonTasi(...ok); return; }
      if (e.key === 'Enter') { e.preventDefault(); sonrakiKelime(e.shiftKey ? -1 : 1); return; }
      if (e.key === 'Backspace' && giris.value === GIRIS_DOLGU && giris.selectionStart === 1) { e.preventDefault(); sil(); }
    });

    // ---------- Durum, kontrol, ipucu ----------
    function listeGuncelle() {
      const d = cozumDurumu(b, harfler);
      const kendi = kendiListe();
      ctx.ekstra.dogruKelime = kendi.length;
      ctx.ekstra.dogruListe = kendi.join(','); // sonuçta ✓ (ipucuyla çoğu açılan kelime işaretsiz)
      if (ctx.alistirma) ctx.ekstra.dogru = kendi.length;
      alan.querySelectorAll('.cg-ipucu').forEach((dg) => {
        const k = b.kelimeler[Number(dg.dataset.i)];
        const dolu = k.hucreler.every((i) => harfler[i]);
        if (dolu) dg.dataset.dolu = ''; else delete dg.dataset.dolu;
        dg.querySelector('.cg-ipucu__durum').textContent = dolu ? ', dolu' : '';
      });
      return d;
    }
    function durumBak(k) {
      const d = listeGuncelle();
      if (d.dogru) { tamamla(); return; }
      if (k && k.hucreler.every((i) => harfler[i])) duyur(`${k.no} ${YON_ADI[k.yon].toLocaleLowerCase('tr-TR')} doldu: ${k.hucreler.map((i) => harfler[i]).join('')}.`);
      if (d.dolu && !doluBildirildi) {
        doluBildirildi = true;
        mesajGoster('Bütün kareler doldu. Bazı harfler henüz doğru değil; “Kontrol et” ile bakabilirsin.');
      }
    }
    function mesajGoster(metin, dugme) {
      mesajKutu.replaceChildren(el('p', { metin }), ...(dugme ? [dugme] : []));
      mesajKutu.hidden = false;
      duyur(metin);
    }
    function kontrolEt() {
      if (!ctx.aktifMi() || bitti) return;
      ctx.ekstra.kontrol += 1;
      const { yanlis } = cozumDurumu(b, harfler);
      izgara.durumTemizle('hata');
      hatali.clear();
      yanlis.forEach((i) => hatali.add(i));
      izgara.isaretle(yanlis, 'hata');
      const yazilan = harfler.filter(Boolean).length;
      mesajGoster(!yazilan ? 'Henüz harf yazmadın. Bir kareye dokunup başlayabilirsin.'
        : yanlis.length ? `${yanlis.length} harf henüz doğru değil; işaretli kareleri değiştirebilirsin.`
          : 'Yazdığın harflerin hepsi doğru. Devam et!');
    }
    function ipucuVer() {
      if (!ctx.aktifMi() || bitti) return;
      if (secili < 0) kelimeyeGit(0);
      const k = b.kelimeler[secili];
      const i = ipucuKaresi(b, k, harfler, kilitli);
      if (i < 0) { duyur('Bu kelimenin harfleri doğru; başka bir kelime seç.'); return; }
      harfler[i] = b.cozum[i];
      kilitli.add(i);
      if (hatali.delete(i)) izgara.durumKaldir([i], 'hata');
      izgara.harfAyarla(i, b.cozum[i]);
      izgara.isaretle([i], 'ipucu');
      ctx.ekstra.ipucu += 1;
      if (aktif === i) aktif = sonrakiKare(k, i, kilitli);
      secimCiz();
      duyur(`İpucu: ${k.no} ${YON_ADI[k.yon].toLocaleLowerCase('tr-TR')} kelimesinin ${k.hucreler.indexOf(i) + 1}. harfi ${b.cozum[i]}.`);
      durumBak(k);
    }
    function tamamla() {
      if (bitti) return;
      bitti = true;
      const kendi = kendiListe();
      Object.assign(ctx.ekstra, { tamam: true, dogruKelime: kendi.length, dogruListe: kendi.join(',') });
      if (ctx.alistirma) ctx.ekstra.dogru = kendi.length;
      izgara.durumTemizle('kelime');
      izgara.durumTemizle('aktif');
      izgara.isaretle(b.cozum.map((c, i) => (c === null ? -1 : i)).filter((i) => i >= 0), 'bulundu');
      izgara.kilitle(true);
      giris.disabled = true;
      ipucuDugme.hidden = true; kontrolDugme.hidden = true; bitirDugme.hidden = true;
      const dugme = el('button', { type: 'button', sinif: 'btn btn--birincil btn--blok', metin: 'Sonucu gör', onclick: () => ctx.bitir() });
      mesajGoster(ipucuKarari(kilitli.size, kare).kaydet ? 'Bütün kelimeleri doğru yerleştirdin!'
        : 'Çengel tamamlandı; harflerin çoğunu ipucu açtı. Bir sonraki turda kendin dene.', dugme);
      ctx.ses('bitti');
      dugme.focus();
    }

    kelimeyeGit(0, { odak: true });
    duyur(`${baslikMetni(b)}: ${toplam} kelime. Bir kareye dokun ya da tanım listesinden seç.`);
  },

  degerlendir({ ekstra = {} }) {
    const toplam = ekstra.kelime ?? 0;
    const dogru = ekstra.dogruKelime ?? 0;
    sonToplam = toplam;
    const ipucu = ekstra.ipucu ?? 0;
    const tamam = toplam > 0 && (ekstra.tamam === true || dogru >= toplam);
    const karar = ipucuKarari(ipucu, ekstra.kare ?? 0); // S55d-d (eski kayıtta kare yok: pay 0)
    const b = bulmacaBul(ekstra.bulmaca);
    return {
      puan: dogru,
      ilerle: tamam && karar.ilerleyebilir,
      kayitsiz: karar.kaydet ? undefined : IPUCU_KAYITSIZ_METNI,
      mesaj: !tamam ? `${toplam} kelimeden ${dogru} tanesini kendin doğru yazdın. Bir sonraki hedef: bütün kareleri doğru doldurmak.`
        : karar.ilerleyebilir ? 'Bütün kelimeleri doğru yerleştirdin.'
          : 'Çengeli ipucularla birlikte tamamladın. Bir sonraki hedef: daha az ipucuyla çözmek.',
      satirlar: [
        ['Kendin yazdığın kelime', `${dogru} / ${toplam}`],
        ['Bulmaca', b ? baslikMetni(b) : ekstra.bulmaca ? 'Artık yok (bulmaca listeden çıkarıldı)' : '-'], // S55e: panelde silinen bulmacanın kaydı kalır
        ['Izgara', ekstra.olcu ? `${ekstra.olcu} × ${ekstra.olcu}` : '-'],
        ['İpucunun açtığı harf', String(ipucu)],
        ['Kontrol et', String(ekstra.kontrol ?? 0)],
      ],
      ek: b ? sonucBolumu(b, new Set(String(ekstra.dogruListe ?? '').split(',').filter(Boolean).map(Number))) : null,
    };
  },
};
