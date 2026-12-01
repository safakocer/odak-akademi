// Resimli Sudoku (S55d; S55d-d: ipucunun doldurduğu hücre puana girmez; hücrelerin yarısından çoğunu ipucu doldurduysa tur kaydedilmez (XP yok), dörtte birinden çoğunu doldurduysa “Sonraki seviye” öne çıkmaz: bulmaca-ayarlari.js ipucuKarari; Bulmaca Köşesi’nin dördüncü oyunu): rakam yerine deniz simgeleriyle sudoku (4 × 4, 2 × 2 bloklar; 6 × 6, 2 × 3 bloklar). Bulmaca her turda tohumla üretilir ve tek çözümlüdür (resimli-sudoku-veri.js). Ortak ızgara motorunun hücre kipiyle (js/engine/izgara.js): hücre seç → altta simge paleti (≥44 px) ya da klavyede 1-4 / 1-6; Sil. Ortaokulda isteğe bağlı “not” modu (küçük aday simgeler). “Kontrol et” kural çakışmalarını cezasız gösterir (noktalı çerçeve + ünlem işareti); hatayı anında gösterme ayarı yok, öğrenci ister. İpucu bir hücreyi doldurur, cezasız. Süre yok ve gösterilmez. Simgeler yalnız renkle ayrılmaz, biçimleri farklı; her birinin metin karşılığı var
import { el } from '../../core/ui.js';
import { duyur } from '../../core/a11y.js';
import { etkinProfil } from '../../core/store.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { izgaraKur, hucreEnAzPx, HUCRE } from '../../engine/izgara.js';
import { svg, denizNesnesiCiz } from '../../engine/algi.js';
import { bulmacaAyari, bulmacaSeviyeleri, sudokuKademeUyarla, sudokuNotIzinli, SUDOKU_BLOK, ipucuKarari, IPUCU_KAYITSIZ_METNI } from '../../engine/bulmaca-ayarlari.js';
import {
  sudokuUret, yeniTohum, simgeBilgisi, simgeAdi, cakismalar, cozumDurumu, ipucuHucresi, notlardanDus, blokNo,
} from './resimli-sudoku-veri.js';

const EGZ = 'resimli-sudoku';
const AYAR = await bulmacaAyari(EGZ); // { basamaklar [4] { olcu, bos } }
const profilSinifi = () => etkinProfil()?.sinif ?? null;
let sonToplam = 0; // sonrakiHedef için son turun boş hücre sayısı

/** Tek simge (kendi <svg>’si, ekran okuyucuya gizli) */
function simgeCiz(deger, sinif = 'sd-simge__svg') {
  const s = simgeBilgisi(deger);
  if (!s) return null;
  return svg('svg', { viewBox: '-4 -4 108 108', class: `algi-simge ${sinif}`, 'aria-hidden': 'true', focusable: 'false' }, denizNesnesiCiz(s.tur));
}

/** Sonuçta çözülmüş ızgara (küçük, salt görünüm) ve ekran okuyucu için satır satır metin */
function sonucBolumu(b, dogruMu) {
  const n = b.olcu;
  const { satir: br, sutun: bc } = SUDOKU_BLOK[n];
  const hucreler = b.cozum.map((v, i) => {
    const r = Math.floor(i / n); const c = i % n;
    return el('span', {
      sinif: 'sd-sonuc__hucre', 'aria-hidden': 'true',
      'data-verilen': b.baslangic[i] ? '' : null, 'data-dogru': !b.baslangic[i] && dogruMu(i) ? '' : null,
      'data-blok-sag': (c + 1) % bc === 0 && c < n - 1 ? '' : null, 'data-blok-alt': (r + 1) % br === 0 && r < n - 1 ? '' : null,
    }, simgeCiz(v));
  });
  const kok = el('div', { sinif: 'sd-sonuc__izgara', 'aria-hidden': 'true' }, hucreler);
  kok.style.setProperty('--sd-n', String(n));
  return el('section', { sinif: 'sd-sonuc', 'aria-labelledby': 'sd-sonuc-baslik' },
    el('h4', { id: 'sd-sonuc-baslik', metin: 'Sudokunun çözümü' }),
    kok,
    el('ol', { sinif: 'ekran-okuyucu' }, Array.from({ length: n }, (_, r) => el('li', { metin: `${r + 1}. satır: ${b.cozum.slice(r * n, (r + 1) * n).map(simgeAdi).join(', ')}` }))),
    el('p', { sinif: 'sd-sonuc__not', metin: 'Gri zeminli hücreler baştan verilenler; köşesinde ✓ olanlar senin doğru yerleştirdiklerin (ipucunun doldurdukları işaretsiz).' }));
}

export default {
  modul: 'bulmaca',
  egzersiz: EGZ,
  ad: 'Resimli Sudoku',
  ikon: 'sudoku', // S55d-d: kendi ikonu (Bulmaca Köşesi ve Mini Çengel’den ayrı)
  kisaAciklama: 'Her satırda, her sütunda ve her kalın çizgili kutuda her simge yalnız bir kez olsun.',
  nasil: [
    'Boş bir hücreye dokun, sonra alttaki simgelerden birini seç. Klavyede ok tuşlarıyla gez, 1-4 (6 × 6’da 1-6) tuşlarıyla simge koy; Sil ya da geri tuşu siler.',
    'Kural: her satırda, her sütunda ve kalın çizgiyle ayrılan her kutuda her simge yalnız bir kez bulunur. Gri zeminli hücreler baştan verilmiştir, değişmez.',
    'İstediğin zaman “Kontrol et” ile aynı satır, sütun ya da kutuda iki kez olan simgeleri görebilirsin; takılırsan İpucu bir hücreyi doldurur. Süre yok. İpucunun doldurduğu hücre puana sayılmaz; çoğunu ipucu doldurursa tur kaydedilmez.',
  ],
  seviyeler: bulmacaSeviyeleri(EGZ, AYAR),
  sayacYok: true,
  sureGizli: true,
  puanEtiketi: 'Doğru hücre',
  puanAciklama: 'Bu turda boş hücrelere kendin doğru yerleştirdiğin simge sayısı. İpucunun doldurduğu hücreler sayılmaz; süre ve “Kontrol et” sonucu değiştirmez. Yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  sonrakiHedef: (p) => (sonToplam && p < sonToplam ? sonToplam : null),
  alanEtiketi: 'Resimli Sudoku alanı. Bir hücre seç, sonra simge paletinden simge koy.',
  ornek: () => ornekListesi([
    { cizim: el('span', { sinif: 'egz-ornek__yazi sd-ornek' }, simgeCiz(1, 'sd-ornek__svg'), simgeCiz(2, 'sd-ornek__svg'), simgeCiz(3, 'sd-ornek__svg')), metin: 'Satırda her simge bir kez' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: '1 2 3 4' }), metin: 'Hücreyi seç, simgeye dokun' },
  ]),
  sureNotuYaz: ({ seviye }) => `${seviye?.olcu ? `${seviye.olcu} × ${seviye.olcu} sudoku, ${seviye.bos} boş hücre. ` : ''}Süre yok; istediğin an duraklatabilirsin.`,

  baslat(ctx) {
    const sinif = profilSinifi();
    const s = sudokuKademeUyarla(ctx.seviye, sinif); // değişmez ilke: 2-3. sınıfta yalnız 4 × 4
    const b = sudokuUret({ olcu: s.olcu, bos: s.bos, tohum: yeniTohum() });
    if (!b) throw new Error('Resimli Sudoku kurulamadı.');
    const { alan } = ctx;
    const n = b.olcu;
    const { satir: br, sutun: bc } = SUDOKU_BLOK[n];
    const notIzinli = sudokuNotIzinli(sinif);
    const izg = [...b.baslangic];             // ekrandaki değerler (0 boş)
    const notlar = izg.map(() => new Set());  // aday simgeler (not modu)
    const kilitli = new Set();                // ipucuyla doldurulan hücreler (değişmez)
    const hatali = new Set();                 // “Kontrol et”in işaretledikleri (bir şey değişince kalkar)
    let aktif = b.baslangic.findIndex((v) => !v);
    let notModu = false;
    let bitti = false;
    let doluBildirildi = false;
    const toplam = b.bos;
    const bosHucreler = b.baslangic.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); // öğrencinin dolduracağı hücreler
    sonToplam = toplam;
    Object.assign(ctx.ekstra, { tohum: b.tohum, olcu: n, istenen: s.bos, bos: toplam, dogruListe: '', dogruHucre: 0, ipucu: 0, kontrol: 0, cakisma: 0, not: 0, tamam: false });
    if (ctx.alistirma) Object.assign(ctx.ekstra, { deneme: toplam, dogru: 0 });

    alan.classList.add('bulmaca-alan');
    const baslik = el('h3', { sinif: 'sd-tema', metin: `${n} × ${n} Resimli Sudoku` });
    const kural = el('p', { sinif: 'sd-kural', metin: 'Her satır, sütun ve kalın çizgili kutuda her simge bir kez.' });
    const izgaraKap = el('div', { sinif: `sd-izgara sd-izgara--${n}` });
    const mesajKutu = el('div', { sinif: 'sd-mesaj', hidden: true });

    // Simge paleti: değer başına düğme (simge + numara; ekran okuyucuya ad), Sil
    const paletDugmeleri = Array.from({ length: n }, (_, k) => {
      const v = k + 1;
      return el('button', {
        type: 'button', sinif: 'sd-palet__dugme', 'data-deger': String(v), 'aria-keyshortcuts': String(v),
        'aria-label': `${simgeAdi(v)} (${v})`, onclick: () => simgeSec(v),
      }, simgeCiz(v, 'sd-palet__svg'), el('span', { sinif: 'sd-palet__no', 'aria-hidden': 'true', metin: String(v) }));
    });
    const silDugme = el('button', { type: 'button', sinif: 'sd-palet__dugme sd-palet__sil', 'aria-keyshortcuts': 'Backspace Delete 0', onclick: () => sil() }, 'Sil');
    const palet = el('div', { sinif: 'sd-palet', role: 'group', 'aria-label': 'Simge paleti' }, ...paletDugmeleri, silDugme);
    palet.style.setProperty('--sd-n', String(n));
    const notDugme = notIzinli ? el('button', {
      type: 'button', sinif: 'btn btn--ikincil sd-not-dugme', 'aria-pressed': 'false', 'aria-keyshortcuts': 'N',
      onclick: () => notModuDegistir(),
    }, 'Not modu', el('small', { metin: 'Küçük aday simgeler' })) : null;
    const ipucuDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil sd-ipucu-dugme', onclick: ipucuVer }, 'İpucu', el('small', { metin: 'Bir hücreyi doldurur' }));
    const kontrolDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil', metin: 'Kontrol et', onclick: kontrolEt });
    const bitirDugme = el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: 'Turu bitir', onclick: () => ctx.bitir() });
    const sayac = el('p', { sinif: 'sd-sayac', 'aria-live': 'off' });
    alan.append(baslik, el('div', { sinif: 'sd-yerlesim' },
      el('div', { sinif: 'sd-sol' }, kural, izgaraKap, palet),
      el('div', { sinif: 'sd-yan' }, sayac, el('div', { sinif: 'sd-eylemler' }, ...(notDugme ? [notDugme] : []), ipucuDugme, kontrolDugme, bitirDugme), mesajKutu)));

    // Hücre boyu: en az 44 px (yazı büyüyünce büyür), 6 × 6 telefonda sığacak kadar
    const st = getComputedStyle(izgaraKap);
    const ic = izgaraKap.clientWidth - (parseFloat(st.paddingLeft) || 0) - (parseFloat(st.paddingRight) || 0);
    const sigan = Math.floor((ic + HUCRE.aralikPx) / n) - HUCRE.aralikPx;
    const hucrePx = Math.max(HUCRE.enAzPx, Math.min(hucreEnAzPx(parseFloat(st.fontSize)), sigan || HUCRE.enAzPx));

    const harfAdi = (i) => {
      const p = [];
      if (izg[i]) p.push(simgeAdi(izg[i])); else p.push('boş');
      if (b.baslangic[i]) p.push('verilen');
      else if (kilitli.has(i)) p.push('ipucu');
      if (!izg[i] && notlar[i].size) p.push(`notlar: ${[...notlar[i]].sort().map(simgeAdi).join(', ')}`);
      if (hatali.has(i)) p.push('aynı satır, sütun ya da kutuda iki kez');
      p.push(`${blokNo(i, n) + 1}. kutu`);
      return p.join(', ');
    };
    const izgara = izgaraKur({
      satir: n, sutun: n, harfler: izg.map(() => ''), kip: 'hucre', hucrePx, harfAdi,
      etiket: `${n} × ${n} Resimli Sudoku: ${n} satır, ${n} sütun, ${toplam} boş hücre`,
      hucreSecince, tus: izgaraTusu,
    });
    izgara.kok.classList.add('sd-izgara__kok');
    izgaraKap.append(izgara.kok);
    ctx.temizlenince(() => izgara.kaldir());

    // Hücre içerikleri: simge (span.sd-simge) ve notlar (span.sd-notlar); blok kenarları ve verilenler işaretlenir
    const simgeKap = izg.map((_, i) => {
      const h = izgara.hucre(i);
      const r = Math.floor(i / n); const c = i % n;
      if ((c + 1) % bc === 0 && c < n - 1) h.dataset.blokSag = '';
      if ((r + 1) % br === 0 && r < n - 1) h.dataset.blokAlt = '';
      if (blokNo(i, n) % 2) h.dataset.blokTek = '';
      const sk = el('span', { sinif: 'sd-simge', 'aria-hidden': 'true' });
      const nk = el('span', { sinif: 'sd-notlar', 'aria-hidden': 'true' });
      nk.style.setProperty('--sd-not-sutun', String(n === 6 ? 3 : 2));
      h.append(sk, nk);
      return { sk, nk };
    });
    izgara.isaretle(b.baslangic.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), 'verilen');

    function hucreCiz(i) {
      const { sk, nk } = simgeKap[i];
      sk.replaceChildren(...(izg[i] ? [simgeCiz(izg[i])] : []));
      nk.replaceChildren(...(!izg[i] && notlar[i].size
        ? Array.from({ length: n }, (_, k) => el('span', { sinif: 'sd-not' }, notlar[i].has(k + 1) ? simgeCiz(k + 1, 'sd-not__svg') : null)) : []));
      izgara.harfAyarla(i, ''); // ekran okuyucu adını yeniler (görünen yazı yok)
    }
    izg.forEach((_, i) => hucreCiz(i));

    // ---------- Seçim ----------
    function aktifCiz() {
      izgara.durumTemizle('aktif');
      izg.forEach((_, i) => izgara.hucre(i).setAttribute('aria-selected', i === aktif ? 'true' : 'false'));
      if (aktif < 0) return;
      izgara.isaretle([aktif], 'aktif');
      const degistirilir = !b.baslangic[aktif] && !kilitli.has(aktif) && !bitti;
      paletDugmeleri.forEach((d) => {
        const v = Number(d.dataset.deger);
        d.disabled = !degistirilir;
        d.setAttribute('aria-pressed', String(notModu ? notlar[aktif].has(v) : izg[aktif] === v));
      });
      silDugme.disabled = !degistirilir || (!izg[aktif] && !notlar[aktif].size);
    }
    function hucreSecince(i) {
      if (bitti) return;
      aktif = i;
      aktifCiz();
    }
    izgara.kok.addEventListener('focusin', (e) => {
      const h = e.target?.closest?.('.izg__hucre');
      if (!h || bitti) return;
      const i = Number(h.dataset.i);
      if (i !== aktif) { aktif = i; aktifCiz(); }
    });

    // ---------- Yerleştirme ----------
    function degistirilebilirMi() {
      if (!ctx.aktifMi() || bitti || aktif < 0) return false;
      if (b.baslangic[aktif]) { duyur('Bu hücre baştan verilmiş, değişmez.'); return false; }
      if (kilitli.has(aktif)) { duyur('Bu hücre ipucuyla dolduruldu, değişmez.'); return false; }
      return true;
    }
    function hataTemizle() {
      if (!hatali.size) return;
      const eski = [...hatali];
      hatali.clear();
      izgara.durumTemizle('hata');
      eski.forEach((i) => izgara.harfAyarla(i, ''));
    }
    function simgeSec(v) {
      if (!degistirilebilirMi()) { odakGeri(); return; }
      if (notModu) {
        if (izg[aktif]) { duyur('Not almak için önce hücredeki simgeyi sil.'); odakGeri(); return; }
        const s = notlar[aktif];
        if (s.has(v)) s.delete(v); else { s.add(v); ctx.ekstra.not += 1; }
        hucreCiz(aktif);
        aktifCiz();
        duyur(`${s.has(v) ? 'Not eklendi' : 'Not silindi'}: ${simgeAdi(v)}`);
        odakGeri();
        return;
      }
      izg[aktif] = v;
      notlar[aktif].clear();
      hataTemizle();
      hucreCiz(aktif);
      notlardanDus(notlar, n, aktif, v).forEach(hucreCiz);
      aktifCiz();
      duyur(simgeAdi(v));
      odakGeri();
      durumBak();
    }
    function sil() {
      if (!degistirilebilirMi()) { odakGeri(); return; }
      if (!izg[aktif] && !notlar[aktif].size) { odakGeri(); return; }
      if (izg[aktif]) izg[aktif] = 0; else notlar[aktif].clear();
      hataTemizle();
      hucreCiz(aktif);
      aktifCiz();
      duyur('Silindi');
      doluBildirildi = false;
      odakGeri();
      durumBak();
    }
    // Palete dokununca odak ızgaraya döner (klavyeyle sürdürülebilsin); dokunmatikte ekran kaymasın
    function odakGeri() { if (aktif >= 0 && !bitti && alan.contains(document.activeElement) && document.activeElement !== izgara.hucre(aktif)) izgara.odakla(aktif, { kaydir: false }); }
    function notModuDegistir() {
      if (!notDugme || bitti) return;
      notModu = !notModu;
      notDugme.setAttribute('aria-pressed', String(notModu));
      notDugme.firstChild.textContent = notModu ? 'Not modu: açık' : 'Not modu';
      if (notModu) palet.dataset.not = ''; else delete palet.dataset.not;
      aktifCiz();
      duyur(notModu ? 'Not modu açık: seçtiğin simgeler hücreye küçük aday olarak yazılır.' : 'Not modu kapalı.');
    }
    // Izgarada klavye: 1-n simge, 0 / geri / Delete sil, N not modu (oklar ve Enter izgara.js’te)
    function izgaraTusu(e, i) {
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      if (i !== aktif) { aktif = i; aktifCiz(); }
      if (/^[1-9]$/.test(e.key)) {
        const v = Number(e.key);
        if (v <= n) simgeSec(v); else duyur(`Bu sudokuda 1-${n} arası simge var.`);
        return true;
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { sil(); return true; }
      if (notDugme && (e.key === 'n' || e.key === 'N')) { notModuDegistir(); return true; }
      return false;
    }

    // ---------- Durum, kontrol, ipucu ----------
    function sayacYaz() { sayac.textContent = `Dolu hücre: ${bosHucreler.filter((i) => izg[i]).length} / ${toplam}`; }
    function durumBak() {
      const d = cozumDurumu(b, izg);
      const kendi = bosHucreler.filter((i) => izg[i] === b.cozum[i] && !kilitli.has(i)); // S55d-d: ipucunun doldurduğu sayılmaz
      ctx.ekstra.dogruHucre = kendi.length;
      ctx.ekstra.dogruListe = kendi.join(','); // sonuçta ✓
      if (ctx.alistirma) ctx.ekstra.dogru = kendi.length;
      sayacYaz();
      if (d.tamam) { tamamla(); return; }
      if (d.dolu && !doluBildirildi) {
        doluBildirildi = true;
        mesajGoster('Bütün hücreler doldu. Bazı simgeler henüz yerinde değil; “Kontrol et” ile bakabilirsin.');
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
      hataTemizle();
      const c = cakismalar(izg, n);
      c.forEach((i) => hatali.add(i));
      izgara.isaretle([...c], 'hata');
      ctx.ekstra.cakisma = [...c].filter((i) => !b.baslangic[i]).length;
      const yazilan = izg.filter((v, i) => v && !b.baslangic[i]).length;
      mesajGoster(!yazilan ? 'Henüz simge koymadın. Boş bir hücre seçip başlayabilirsin.'
        : c.size ? `${c.size} hücrede aynı simge bir satırda, sütunda ya da kutuda iki kez var; işaretli hücrelere bakabilirsin.`
          : 'Şu an çakışma yok. Devam et!');
    }
    function ipucuVer() {
      if (!ctx.aktifMi() || bitti) return;
      const i = ipucuHucresi(b, izg, { secili: aktif, kilitli });
      if (i < 0) { duyur('Bütün hücreler doğru.'); return; }
      izg[i] = b.cozum[i];
      notlar[i].clear();
      kilitli.add(i);
      hataTemizle();
      izgara.isaretle([i], 'ipucu');
      hucreCiz(i);
      notlardanDus(notlar, n, i, b.cozum[i]).forEach(hucreCiz);
      ctx.ekstra.ipucu += 1;
      aktif = i;
      izgara.odakla(i, { kaydir: false });
      aktifCiz();
      duyur(`İpucu: ${Math.floor(i / n) + 1}. satır, ${(i % n) + 1}. sütun: ${simgeAdi(b.cozum[i])}.`);
      durumBak();
    }
    function tamamla() {
      if (bitti) return;
      bitti = true;
      const kendi = bosHucreler.filter((i) => !kilitli.has(i));
      Object.assign(ctx.ekstra, { tamam: true, dogruHucre: kendi.length, dogruListe: kendi.join(',') });
      if (ctx.alistirma) ctx.ekstra.dogru = kendi.length;
      hataTemizle();
      izgara.durumTemizle('aktif');
      izgara.isaretle(izg.map((_, i) => i), 'bulundu');
      izgara.kilitle(true);
      [...paletDugmeleri, silDugme].forEach((d) => { d.disabled = true; });
      [notDugme, ipucuDugme, kontrolDugme, bitirDugme].forEach((d) => { if (d) d.hidden = true; });
      const dugme = el('button', { type: 'button', sinif: 'btn btn--birincil btn--blok', metin: 'Sonucu gör', onclick: () => ctx.bitir() });
      mesajGoster(ipucuKarari(kilitli.size, toplam).kaydet ? 'Sudokuyu çözdün! Her satır, sütun ve kutuda her simge bir kez.'
        : 'Sudoku tamamlandı; hücrelerin çoğunu ipucu doldurdu. Bir sonraki turda kendin dene.', dugme);
      ctx.ses('bitti');
      dugme.focus();
    }

    sayacYaz();
    if (aktif >= 0) { izgara.odakla(aktif, { kaydir: false }); aktifCiz(); }
    duyur(`${n} × ${n} Resimli Sudoku: ${toplam} boş hücre. Bir hücre seç, sonra simge koy.`);
  },

  degerlendir({ ekstra = {} }) {
    const toplam = ekstra.bos ?? 0;
    const dogru = ekstra.dogruHucre ?? 0;
    sonToplam = toplam;
    const ipucu = ekstra.ipucu ?? 0;
    const tamam = toplam > 0 && (ekstra.tamam === true || dogru + ipucu >= toplam);
    const karar = ipucuKarari(ipucu, toplam); // S55d-d
    const b = ekstra.olcu && ekstra.tohum ? sudokuUret({ olcu: ekstra.olcu, bos: ekstra.istenen ?? toplam, tohum: ekstra.tohum }) : null; // aynı tohum ve istek aynı bulmaca
    const dogrular = new Set(String(ekstra.dogruListe ?? '').split(',').filter(Boolean).map(Number));
    const dogruMu = (i) => dogrular.has(i);
    return {
      puan: dogru,
      ilerle: tamam && karar.ilerleyebilir,
      kayitsiz: karar.kaydet ? undefined : IPUCU_KAYITSIZ_METNI,
      mesaj: !tamam ? `${toplam} boş hücreden ${dogru} tanesine kendin doğru simgeyi koydun. Bir sonraki hedef: bütün hücreleri doldurmak.`
        : !ipucu ? 'Sudokuyu ipucusuz çözdün.'
          : karar.ilerleyebilir ? 'Sudokuyu çözdün.'
            : 'Sudokuyu ipucularla birlikte tamamladın. Bir sonraki hedef: daha az ipucuyla çözmek.',
      satirlar: [
        ['Kendin doldurduğun', `${dogru} / ${toplam}`],
        ['İpucunun doldurduğu', String(ipucu)],
        ['Izgara', ekstra.olcu ? `${ekstra.olcu} × ${ekstra.olcu}` : '-'],
        ['Kontrol et', String(ekstra.kontrol ?? 0)],
      ],
      ek: b && b.bos === toplam ? sonucBolumu(b, dogruMu) : null,
    };
  },
};
