// Hece Yapbozu (S55b; S55b-d: 2-8. sınıf, parmakla da sürükleme; Bulmaca Köşesi’nin ikinci oyunu): dağınık hece kartlarına sırayla dokunarak (parmak, fare ya da kalemle sürükleyerek de) kelime kurulur. Kelimeler sınıfın kelime havuzundan, heceleri js/core/hece.js böler; turda kelimeler aynı hece sayısında. Kurulan hece dizisi bir hedef kelimeye eşitse kelime yerine oturur (kısa ses); değilse ceza yok, kartlar geri döner. Süre yok ve gösterilmez; İpucu bir kelimenin ilk hecesini gösterir, cezasız. Üst basamakta artık hece kartı (hiçbir kelimeyi tamamlamaz). Üretici saf ve tohumlu (hece-yapbozu-veri.js). Ayar data/egzersiz-ayarlari/bulmaca.json, bantlar data/sinif-bantlari.json
import { el } from '../../core/ui.js';
import { duyur, odakla } from '../../core/a11y.js';
import { etkinProfil } from '../../core/store.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { bulmacaAyari, bulmacaSeviyeleri } from '../../engine/bulmaca-ayarlari.js';
import { kelimeHavuzuYukle, sinifKategorileri } from '../../engine/kelime-havuzu.js';
import { yeniTohum } from './kelime-avi-veri.js';
import { heceYapbozuUret, kurulanKelime, temaAdi, heceGoster, heceliYazi } from './hece-yapbozu-veri.js';

const EGZ = 'hece-yapbozu';
const AYAR = await bulmacaAyari(EGZ); // { basamaklar [4] { hece, kelime, celdirici } }
await kelimeHavuzuYukle(); // kelimeler.json’u yalnız kelime-havuzu.js okur
const YANLIS_MS = 650; // yanlış kelimede kartların geri dönmesinden önceki kısa bekleme (izgara.js ile aynı)
const SURUKLE_PX = 8;   // fare ya da kalem bu kadar kayınca sürükleme başlar

let sonToplam = 0;       // sonrakiHedef için son turun kelime sayısı
let sonKurulanlar = [];  // sonuçta gösterilen kurulan kelimeler [{ kelime, heceler }]

/** Heceleri ayrı renk ve aralarında ince çizgiyle gösterir (renk tek başına bilgi taşımaz); ekran okuyucu kelimeyi bütün okur */
function heceliKelime(heceler, ek = '') {
  return el('span', { sinif: 'hy-kelime' },
    el('span', { sinif: 'hy-kelime__gorsel', 'aria-hidden': 'true' }, heceler.map((h, i) => el('span', { sinif: `hy-hece hy-hece--${i % 2 ? 'b' : 'a'}`, metin: heceGoster(h) }))),
    el('span', { sinif: 'ekran-okuyucu', metin: `${heceler.join('')}${ek}` }));
}

/** Sonuçtaki kurulan kelimeler bölümü */
function sonucBolumu(liste) {
  return el('section', { sinif: 'hy-sonuc', 'aria-labelledby': 'hy-sonuc-baslik' },
    el('h4', { id: 'hy-sonuc-baslik', metin: 'Kurduğun kelimeler' }),
    el('ul', { sinif: 'hy-sonuc__liste' }, liste.map((k) => el('li', {}, heceliKelime(k.heceler)))));
}

export default {
  modul: 'bulmaca',
  egzersiz: EGZ,
  ad: 'Hece Yapbozu',
  ikon: 'kartlar',
  kisaAciklama: 'Karışık hece kartlarından kelimeler kur. Doğru kurulan kelime yerine oturur.',
  nasil: [
    'Hece kartlarına kelimedeki sırayla dokun: kartlar “Kurduğun kelime” alanına dizilir. Kartı parmağınla ya da fareyle bu alana sürükleyebilirsin de.',
    'Kelimenin bütün heceleri dizilince denetlenir: doğruysa kelime yerine oturur, değilse kartlar geri döner. Ceza yok; başka bir sıra dene.',
    'Klavyede kartlar arasında ok tuşlarıyla gez, Enter ya da Boşluk ile seç; “Son heceyi geri al” yanlış seçtiğin kartı geri koyar. Süre yok; takılırsan İpucu bir kelimenin ilk hecesini gösterir.',
  ],
  seviyeler: bulmacaSeviyeleri(EGZ, AYAR),
  sayacYok: true,
  sureGizli: true,
  puanEtiketi: 'Kurulan kelime',
  puanAciklama: 'Bu turda kurduğun kelime sayısı. Süre, ipucu ve geri dönen kartlar sonucu değiştirmez; yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  sonrakiHedef: (p) => (sonToplam && p < sonToplam ? sonToplam : null),
  alanEtiketi: 'Hece Yapbozu alanı. Kartlar arasında ok tuşlarıyla gez; Enter ya da Boşluk ile heceyi seç.',
  ornek: () => ornekListesi([
    { cizim: el('span', { sinif: 'egz-ornek__yazi' }, el('strong', { metin: 'ka' }), ' + ', el('strong', { metin: 'lem' })), metin: 'Hece kartlarını sırayla seç' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: '✓ kalem' }), metin: 'Kelime yerine oturur' },
  ]),
  sureNotuYaz: ({ seviye }) => (seviye
    ? `${seviye.kelime} kelime, ${seviye.hece} heceli${seviye.celdirici ? `, ${seviye.celdirici} artık hece` : ''}. Süre yok; istediğin an duraklatabilirsin.`
    : 'Süre yok; istediğin an duraklatabilirsin.'),
  hazirlikDenetle: () => (sinifKategorileri().length ? null : 'Kelime listesi yüklenemedi. Sayfayı yenileyip yeniden dene.'),

  baslat(ctx) {
    const sinif = etkinProfil()?.sinif ?? null;
    const s = ctx.seviye;
    const { alan } = ctx;
    alan.classList.add('bulmaca-alan', 'hy-alan');

    // Havuzda bu hece sayısında yeterli kelime yoksa bir eksik hece sayısıyla kurulur (veri değişirse oyun yine açılsın)
    const tohum = yeniTohum();
    let y = null;
    for (let hece = s.hece; !y && hece >= 2; hece--) {
      y = heceYapbozuUret({ kategoriler: sinifKategorileri(sinif), hece, kelime: s.kelime, celdirici: s.celdirici, sinif, tohum });
    }
    if (!y) throw new Error('Hece Yapbozu kurulamadı: sınıfa uygun kelime yok.');
    const toplam = y.kelimeler.length;
    sonToplam = toplam;
    sonKurulanlar = [];
    const bulunan = new Set();
    const ipucuVerilen = new Set();
    let kurulan = []; // seçilen kart kimlikleri (sırasıyla)
    let kilitli = false;
    Object.assign(ctx.ekstra, {
      tohum, hece: y.hece, kelime: toplam, celdirici: y.celdiriciler.length, tema: y.tema,
      bulunan: 0, ipucu: 0, yanlisDeneme: 0, tamam: false,
    });
    if (ctx.alistirma) Object.assign(ctx.ekstra, { deneme: toplam, dogru: 0 }); // alıştırma özeti “n/m doğru”

    // ---------- Yerleşim ----------
    const baslik = el('h3', { sinif: 'hy-tema', metin: `Tema: ${temaAdi(y.tema)}` });
    const sayacEl = el('p', { sinif: 'hy-sayac', metin: `0 / ${toplam} kelime · ${y.hece} heceli` });
    const hedefler = y.kelimeler.map((k, i) => {
      const kutular = el('span', { sinif: 'hy-hedef__kutular', 'aria-hidden': 'true' }, k.heceler.map(() => el('span', { sinif: 'hy-kutu' })));
      const durum = el('span', { sinif: 'ekran-okuyucu', metin: `, ${k.heceler.length} heceli, henüz kurulmadı` });
      return { li: el('li', { sinif: 'hy-hedef' }, el('span', { sinif: 'hy-hedef__no', metin: `${i + 1}.` }), kutular, durum), kutular, durum };
    });
    const hedefListe = el('ol', { sinif: 'hy-hedefler', 'aria-label': 'Kurulacak kelimeler' }, hedefler.map((h) => h.li));
    const kurmaHeceler = el('div', { sinif: 'hy-kurma__heceler' });
    const geriDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil hy-geri', metin: 'Son heceyi geri al', disabled: true, onclick: geriAl });
    const kurma = el('div', { sinif: 'hy-kurma', role: 'group', 'aria-labelledby': 'hy-kurma-baslik' },
      el('p', { id: 'hy-kurma-baslik', sinif: 'hy-kurma__baslik', metin: 'Kurduğun kelime' }), kurmaHeceler, geriDugme);
    const kartDugmeleri = y.kartlar.map((k) => el('button', {
      type: 'button', sinif: 'hy-kart', 'data-id': String(k.id), tabindex: '-1', onclick: () => kartTikla(k.id),
    }, el('span', { sinif: 'hy-kart__hece', metin: heceGoster(k.hece) }), el('span', { sinif: 'ekran-okuyucu', metin: ' hecesi' })));
    const kartlarKap = el('div', { sinif: 'hy-kartlar', role: 'group', 'aria-label': `Hece kartları (${y.kartlar.length})` }, kartDugmeleri);
    const ipucuDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil hy-ipucu', onclick: ipucuVer }, 'İpucu', el('small', { metin: 'Bir kelimenin ilk hecesi' }));
    const bitirDugme = el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: 'Turu bitir', onclick: () => ctx.bitir() });
    const eylemler = el('div', { sinif: 'hy-eylemler' }, ipucuDugme, bitirDugme);
    const mesajKutu = el('div', { sinif: 'hy-mesaj', hidden: true });
    alan.append(el('div', { sinif: 'hy-yerlesim' },
      baslik, el('div', { sinif: 'hy-ust' }, sayacEl, hedefListe), kurma, kartlarKap, eylemler, mesajKutu));

    // ---------- Kartlar arasında klavye (tek sekme durağı, oklarla gezinme) ----------
    const etkinKartlar = () => kartDugmeleri.filter((b) => !b.disabled && !b.hidden);
    let odakKart = null;
    function sekmeDuragi(hedef = null) {
      const liste = etkinKartlar();
      odakKart = liste.includes(hedef) ? hedef : liste.includes(odakKart) ? odakKart : liste[0] ?? null;
      kartDugmeleri.forEach((b) => { b.tabIndex = b === odakKart ? 0 : -1; });
    }
    kartlarKap.addEventListener('keydown', (e) => {
      const liste = etkinKartlar();
      const i = liste.indexOf(e.target.closest?.('.hy-kart'));
      if (i < 0) return;
      const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: liste.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      const hedef = liste[Math.max(0, Math.min(liste.length - 1, j))];
      sekmeDuragi(hedef);
      hedef.focus();
    });
    kartlarKap.addEventListener('focusin', (e) => { const b = e.target.closest?.('.hy-kart'); if (b) sekmeDuragi(b); });

    // ---------- Sürükleme (S55b-d: parmak, fare ve kalem; kartlarda touch-action: none, sayfa kartların dışından kayar) ----------
    let surukle = null;
    let tiklamaYutulsun = false;
    const kurmaUstundeMi = (x, yy) => { const r = kurma.getBoundingClientRect(); return x >= r.left && x <= r.right && yy >= r.top && yy <= r.bottom; };
    function surukleBitir() {
      if (!surukle) return;
      surukle.b.style.removeProperty('--hy-dx');
      surukle.b.style.removeProperty('--hy-dy');
      delete surukle.b.dataset.surukle;
      delete kurma.dataset.birak;
      surukle = null;
    }
    kartlarKap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || kilitli || !ctx.aktifMi()) return;
      const b = e.target.closest?.('.hy-kart');
      if (!b || b.disabled) return;
      surukle = { b, x: e.clientX, y: e.clientY, id: e.pointerId, hareket: false };
    });
    const hareket = (e) => {
      if (!surukle || e.pointerId !== surukle.id) return;
      const dx = e.clientX - surukle.x;
      const dy = e.clientY - surukle.y;
      if (!surukle.hareket && Math.hypot(dx, dy) < SURUKLE_PX) return;
      surukle.hareket = true;
      surukle.b.dataset.surukle = '';
      surukle.b.style.setProperty('--hy-dx', `${dx}px`);
      surukle.b.style.setProperty('--hy-dy', `${dy}px`);
      if (kurmaUstundeMi(e.clientX, e.clientY)) kurma.dataset.birak = ''; else delete kurma.dataset.birak;
    };
    const birak = (e) => {
      if (!surukle || e.pointerId !== surukle.id) return;
      const { b, hareket: kaydi } = surukle;
      const icinde = kurmaUstundeMi(e.clientX, e.clientY);
      surukleBitir();
      if (!kaydi) return; // kısa basış: tıklama seçer
      tiklamaYutulsun = true; // sürüklemenin ardından gelen tıklama ikinci kez seçmesin
      setTimeout(() => { tiklamaYutulsun = false; }, 0);
      if (icinde) kartSec(Number(b.dataset.id));
    };
    document.addEventListener('pointermove', hareket);
    document.addEventListener('pointerup', birak);
    document.addEventListener('pointercancel', surukleBitir);
    ctx.temizlenince(() => {
      document.removeEventListener('pointermove', hareket);
      document.removeEventListener('pointerup', birak);
      document.removeEventListener('pointercancel', surukleBitir);
    });

    // ---------- Kurma alanı ----------
    const kartHece = (id) => y.kartlar[id].hece;
    function kurmaCiz() {
      const cipler = kurulan.map((id, i) => el('button', {
        type: 'button', sinif: `hy-cip hy-cip--${i % 2 ? 'b' : 'a'}`, onclick: () => cipCikar(i),
        'aria-label': `${heceGoster(kartHece(id))}, ${i + 1}. hece. Geri koymak için seç.`,
      }, heceGoster(kartHece(id))));
      const bosluk = Array.from({ length: Math.max(0, y.hece - kurulan.length) }, () => el('span', { sinif: 'hy-cip hy-cip--bos', 'aria-hidden': 'true' }));
      kurmaHeceler.replaceChildren(...cipler, ...bosluk);
      geriDugme.disabled = !kurulan.length || kilitli;
    }
    function kartSerbest(id, serbest) {
      const b = kartDugmeleri[id];
      b.disabled = !serbest;
      // Kullanılan kartın yeri boş kalır (yerleşim kaymaz); ekran okuyucu boş yeri okumaz
      if (serbest) { delete b.dataset.kullanildi; b.removeAttribute('aria-hidden'); } else { b.dataset.kullanildi = ''; b.setAttribute('aria-hidden', 'true'); }
    }
    function sonrakiOdak(id) {
      // Seçilen kartın yerine sıradaki etkin kart odak alır (yoksa öncekiler)
      const sira = kartDugmeleri.slice(id + 1).concat(kartDugmeleri.slice(0, id).reverse()).find((b) => !b.disabled && !b.hidden) ?? null;
      sekmeDuragi(sira);
      sira?.focus();
    }
    /** Odaktaki öğe kaldırıldıysa ya da kapandıysa odak kartlara döner (klavye kullanıcısı yerini kaybetmesin) */
    function odakKoru() {
      const a = document.activeElement;
      if (!a || a === document.body || a.disabled || a.hidden || !a.isConnected) odakKart?.focus();
    }

    function kartTikla(id) {
      if (tiklamaYutulsun) return;
      kartSec(id);
    }
    function kartSec(id) {
      if (!ctx.aktifMi() || kilitli || kurulan.includes(id) || kurulan.length >= y.hece) return;
      const odaktaydi = document.activeElement === kartDugmeleri[id]; // kart kapanmadan önce
      kurulan.push(id);
      kartSerbest(id, false);
      kurmaCiz();
      if (odaktaydi) sonrakiOdak(id); else sekmeDuragi();
      if (kurulan.length === y.hece) denetle();
      else duyur(`${heceGoster(kartHece(id))}. Kurduğun: ${heceliYazi(kurulan.map(kartHece))}.`);
    }
    /** Kurma alanındaki i. heceyi kartlara geri koyar. odak: 'cip' (aynı yerdeki hece ya da dönen kart) | 'geri' (düğmede kalır, kapandıysa dönen kart) */
    function cipCikar(i, odak = 'cip') {
      if (!ctx.aktifMi() || kilitli) return;
      const [id] = kurulan.splice(i, 1);
      kartSerbest(id, true);
      kurmaCiz();
      sekmeDuragi();
      duyur(`${heceGoster(kartHece(id))} kartlara döndü.`);
      const cipler = kurmaHeceler.querySelectorAll('button');
      const hedef = odak === 'geri' ? (geriDugme.disabled ? kartDugmeleri[id] : geriDugme) : cipler[Math.min(i, cipler.length - 1)] ?? kartDugmeleri[id];
      if (hedef === kartDugmeleri[id]) sekmeDuragi(hedef);
      hedef.focus();
    }
    function geriAl() {
      if (kurulan.length) cipCikar(kurulan.length - 1, 'geri');
    }

    function sayacYaz() {
      sayacEl.textContent = `${bulunan.size} / ${toplam} kelime · ${y.hece} heceli`;
      ctx.ekstra.bulunan = bulunan.size;
      if (ctx.alistirma) ctx.ekstra.dogru = bulunan.size;
    }

    function denetle() {
      const heceler = kurulan.map(kartHece);
      const i = kurulanKelime(y, heceler, bulunan);
      if (i >= 0) {
        const k = y.kelimeler[i];
        bulunan.add(i);
        sonKurulanlar.push(k);
        kurulan.forEach((id) => { kartDugmeleri[id].hidden = true; });
        kurulan = [];
        const h = hedefler[i];
        h.li.dataset.kuruldu = '';
        delete h.li.dataset.ipucu;
        h.kutular.replaceWith(heceliKelime(k.heceler, ', kuruldu'));
        h.durum.remove();
        kurmaCiz();
        sayacYaz();
        sekmeDuragi();
        odakKoru();
        ctx.ses('dogru');
        if (bulunan.size === toplam) tamamla();
        else duyur(`Kurdun: ${k.kelime}. ${bulunan.size} / ${toplam} kelime.`);
        return;
      }
      // Yanlış ya da zaten kurulan kelime: ceza yok, kartlar kısa bir an sonra geri döner
      const zaten = kurulanKelime(y, heceler) >= 0;
      if (!zaten) ctx.ekstra.yanlisDeneme += 1;
      kilitli = true;
      kurma.dataset.yanlis = '';
      kurmaCiz();
      duyur(zaten
        ? `${heceliYazi(heceler)} kelimesini zaten kurdun. Kartlar yerine döndü.`
        : `${heceliYazi(heceler)} bu turdaki kelimelerden biri değil. Kartlar yerine döndü; başka bir sıra dene.`);
      ctx.sonra(() => {
        delete kurma.dataset.yanlis;
        kurulan.forEach((id) => kartSerbest(id, true));
        const ilk = kurulan[0];
        kurulan = [];
        kilitli = false;
        kurmaCiz();
        sekmeDuragi(kartDugmeleri[ilk]);
        odakKoru();
      }, YANLIS_MS);
    }

    function ipucuVer() {
      if (!ctx.aktifMi() || kilitli) return;
      const aday = y.kelimeler.map((_, i) => i).filter((i) => !bulunan.has(i) && !ipucuVerilen.has(i));
      if (!aday.length) { duyur('Kalan kelimelerin ilk hecesi zaten görünüyor.'); return; }
      const i = aday[Math.floor(Math.random() * aday.length)];
      const ilk = y.kelimeler[i].heceler[0];
      ipucuVerilen.add(i);
      ctx.ekstra.ipucu += 1;
      const h = hedefler[i];
      h.li.dataset.ipucu = '';
      h.kutular.firstChild.textContent = heceGoster(ilk);
      h.durum.textContent = `, ${y.kelimeler[i].heceler.length} heceli, ilk hecesi ${heceGoster(ilk)}, henüz kurulmadı`;
      // Bu heceyi taşıyan, kullanılmamış bir kart da işaretlenir
      const kart = y.kartlar.find((k) => k.kelime === i && k.hece === ilk && !kartDugmeleri[k.id].hidden);
      if (kart) kartDugmeleri[kart.id].dataset.ipucu = '';
      duyur(`İpucu: ${i + 1}. kelime “${heceGoster(ilk)}” hecesiyle başlıyor.`);
      if (aday.length === 1) ipucuDugme.disabled = true;
    }

    function tamamla() {
      ctx.ekstra.tamam = true;
      kilitli = true;
      geriDugme.disabled = true;
      ipucuDugme.hidden = true;
      bitirDugme.hidden = true;
      const artik = kartDugmeleri.filter((b) => !b.hidden);
      artik.forEach((b) => { b.disabled = true; b.dataset.artik = ''; });
      const artikMetin = y.celdiriciler.length
        ? ` Kalan ${y.celdiriciler.length > 1 ? 'kartlar artık hecelerdi' : 'kart artık heceydi'}: ${y.celdiriciler.map(heceGoster).join(', ')}.`
        : '';
      const metin = `Bütün kelimeleri kurdun!${artikMetin}`;
      const dugme = el('button', { type: 'button', sinif: 'btn btn--birincil btn--blok', metin: 'Sonucu gör', onclick: () => ctx.bitir() });
      mesajKutu.replaceChildren(el('p', { metin }), dugme);
      mesajKutu.hidden = false;
      ctx.ses('bitti');
      duyur(metin);
      odakla(dugme);
    }

    kurmaCiz();
    sekmeDuragi();
    duyur(`Tema: ${temaAdi(y.tema)}. ${toplam} kelime kur, her biri ${y.hece} heceli. ${y.kartlar.length} hece kartı var.`);
    odakKart?.focus({ preventScroll: true });
  },

  degerlendir({ ekstra = {} }) {
    const toplam = ekstra.kelime ?? 0;
    const bul = ekstra.bulunan ?? 0;
    sonToplam = toplam;
    const tamam = toplam > 0 && bul >= toplam;
    const satirlar = [
      ['Kurulan kelime', `${bul} / ${toplam}`],
      ['Tema', temaAdi(ekstra.tema)],
      ['Hece sayısı', `${ekstra.hece ?? '-'} heceli kelimeler`],
    ];
    if (ekstra.celdirici) satirlar.push(['Artık hece', `${ekstra.celdirici} kart`]);
    satirlar.push(['İpucu', String(ekstra.ipucu ?? 0)]);
    return {
      puan: bul,
      ilerle: tamam,
      mesaj: tamam
        ? 'Bütün kelimeleri kurdun.'
        : `${toplam} kelimeden ${bul} tanesini kurdun. Bir sonraki hedef: hepsini kurmak.`,
      satirlar,
      ek: sonKurulanlar.length ? sonucBolumu(sonKurulanlar) : null,
    };
  },
};
