// Kelime Avı (S55a; Bulmaca Köşesi’nin ilk oyunu): başlıkta tema (sınıfa uygun kelime kategorisi), görünen kelime listesi, ortak ızgara motorunda (js/engine/izgara.js) sürükleyerek, dokun-dokun ya da klavyeyle seçim. Bütün kelimeler bulununca kalan harfler soldan sağa, yukarıdan aşağı okunduğunda bir atasözü ya da deyim olur; sonuçta mesaj ve sade anlamı. Süre yok ve sayaç gösterilmez (süre yalnız kayıtta); yanlış seçim ceza değil (kısa sallanma; hareketi azaltta yok); İpucu bir kelimenin ilk harfini yakar, cezasız, sayısı kayda yazılır. Üretici saf ve tohumlu (kelime-avi-veri.js). Ayar data/egzersiz-ayarlari/bulmaca.json, bantlar data/sinif-bantlari.json, mesajlar data/bulmaca/atasozleri.json
import { el } from '../../core/ui.js';
import { duyur, odakla } from '../../core/a11y.js';
import { etkinProfil } from '../../core/store.js';
import { veriYukle } from '../../core/veri-yukle.js';
import { ornekListesi } from '../../engine/exercise-frame.js';
import { izgaraKur, kabOlcusu } from '../../engine/izgara.js';
import { bulmacaAyari, bulmacaSeviyeleri, kelimeAviKademeUyarla } from '../../engine/bulmaca-ayarlari.js';
import { kelimeHavuzuYukle, sinifKategorileri } from '../../engine/kelime-havuzu.js';
import {
  ATASOZU_ADRESI, atasozuDosyasiDenetle, uygunIfadeler, kelimeAviUret, yeniTohum, secimKelimesi, harfGoster, temaAdi,
} from './kelime-avi-veri.js';

const EGZ = 'kelime-avi';
const AYAR = await bulmacaAyari(EGZ); // { basamaklar [5] { satir, sutun, kelime, yon } }
// Kelime havuzu (kelimeler.json’u yalnız kelime-havuzu.js okur) ve atasözü dosyası; mesaj dosyası okunamazsa bulmaca dolgu harfleriyle, mesajsız kurulur
const [, ATASOZ] = await Promise.all([kelimeHavuzuYukle(), veriYukle(ATASOZU_ADRESI, { denetle: atasozuDosyasiDenetle, varsayilan: null })]);
const IFADELER = Array.isArray(ATASOZ?.veri?.ifadeler) ? ATASOZ.veri.ifadeler : [];

const goster = (kelime) => [...kelime].map(harfGoster).join('');
let sonToplam = 0; // sonrakiHedef için son turun kelime sayısı

/** Sonuçtaki gizli mesaj bölümü */
function mesajBolumu(m) {
  return el('section', { sinif: 'ka-sonuc-mesaj', 'aria-labelledby': 'ka-sonuc-mesaj-baslik' },
    el('h4', { id: 'ka-sonuc-mesaj-baslik', metin: 'Gizli mesaj' }),
    el('p', { sinif: 'ka-sonuc-mesaj__metin', metin: m.metin }),
    el('p', {}, el('strong', { metin: 'Anlamı: ' }), m.anlam));
}

export default {
  modul: 'bulmaca',
  egzersiz: EGZ,
  ad: 'Kelime Avı',
  ikon: 'arama',
  kisaAciklama: 'Harflerin arasına gizlenen kelimeleri bul. Hepsini bulunca kalan harfler bir atasözü ya da deyim söyler.',
  nasil: [
    'Listedeki kelimeleri ızgarada bul: ilk harfinden son harfine parmağınla ya da fareyle çiz.',
    'Çizmek zor gelirse ilk harfe, sonra son harfe dokun. Klavyede ok tuşlarıyla gez, Enter ya da Boşluk ile ilk ve son harfi seç; Esc seçimi bırakır.',
    'Bütün kelimeleri bulunca kalan harfleri soldan sağa, yukarıdan aşağı oku: gizli mesaj çıkar. Süre yok; takılırsan İpucu bir kelimenin ilk harfini gösterir.',
  ],
  seviyeler: bulmacaSeviyeleri(EGZ, AYAR),
  sayacYok: true,
  sureGizli: true,
  puanEtiketi: 'Bulunan kelime',
  puanAciklama: 'Bu turda bulduğun kelime sayısı. Süre ve ipucu sonucu değiştirmez; yalnız kendi önceki sonuçlarınla karşılaştırılır.',
  sonrakiHedef: (p) => (sonToplam && p < sonToplam ? sonToplam : null),
  alanEtiketi: 'Kelime Avı alanı. Izgarada ok tuşlarıyla gez; Enter ya da Boşluk ile kelimenin ilk ve son harfini seç.',
  ornek: () => ornekListesi([
    { cizim: el('span', { sinif: 'egz-ornek__yazi' }, 'A', el('strong', { metin: 'KEDİ' }), 'M'), metin: 'Kelimeyi harflerin içinde bul' },
    { cizim: el('span', { sinif: 'egz-ornek__yazi', metin: 'K…L' }), metin: 'İlk harfe, sonra son harfe dokun' },
  ]),
  sureNotuYaz: ({ seviye }) => `${seviye?.kelime ?? ''} kelime. Süre yok; istediğin an duraklatabilirsin.`.trim(),
  hazirlikDenetle: () => (sinifKategorileri().length ? null : 'Kelime listesi yüklenemedi. Sayfayı yenileyip yeniden dene.'),

  baslat(ctx) {
    const sinif = etkinProfil()?.sinif ?? null;
    const s = kelimeAviKademeUyarla(ctx.seviye, sinif); // değişmez ilke: ilkokulda yalnız → ve ↓
    const { alan } = ctx;
    alan.classList.add('bulmaca-alan');

    // Yerleşim önce çizilir: ızgaranın sütun sınırı kendi sütununun genişliğinden ölçülür (geniş ekranda liste yanda)
    const izgaraKap = el('div', { sinif: 'ka-izgara' });
    const yanKap = el('div', { sinif: 'ka-yan' });
    const yerlesim = el('div', { sinif: 'ka-yerlesim' }, izgaraKap, yanKap);
    const baslik = el('h3', { sinif: 'ka-tema' });
    alan.append(baslik, yerlesim);
    const { enCokSutun, hucrePx } = kabOlcusu(izgaraKap);

    const tohum = yeniTohum();
    const b = kelimeAviUret({
      kategoriler: sinifKategorileri(sinif), ifadeler: uygunIfadeler(IFADELER, sinif),
      satir: s.satir, sutun: s.sutun, kelime: s.kelime, yon: s.yon, sinif, tohum, enCokSutun,
    });
    if (!b) throw new Error('Kelime Avı kurulamadı: sınıfa uygun kategori yok.');
    const toplam = b.kelimeler.length;
    sonToplam = toplam;
    const bulunan = new Set();
    const ipucuVerilen = new Set();
    Object.assign(ctx.ekstra, {
      tohum, satir: b.satir, sutun: b.sutun, kelime: toplam, yon: s.yon, tema: b.tema, mesaj: b.mesaj?.id ?? null, dolgu: b.dolgu,
      bulunan: 0, ipucu: 0, yanlisSecim: 0, tamam: false,
    });
    if (ctx.alistirma) Object.assign(ctx.ekstra, { deneme: toplam, dogru: 0 }); // alıştırma özeti “n/m doğru”

    baslik.textContent = `Tema: ${temaAdi(b.tema)}`;
    const sayacEl = el('p', { sinif: 'ka-sayac', metin: `0 / ${toplam} kelime` });
    const ogeler = b.kelimeler.map((k) => el('li', { sinif: 'ka-liste__oge' },
      el('span', { sinif: 'ka-liste__isaret', 'aria-hidden': 'true' }), el('span', { sinif: 'ka-liste__kelime', metin: goster(k.kelime) }),
      el('span', { sinif: 'ekran-okuyucu ka-liste__durum', metin: ', aranıyor' })));
    const liste = el('ul', { sinif: 'ka-liste', 'aria-label': 'Aranacak kelimeler' }, ogeler);
    const ipucuDugme = el('button', { type: 'button', sinif: 'btn btn--ikincil ka-ipucu', onclick: ipucuVer }, 'İpucu', el('small', { metin: 'Bir kelimenin ilk harfi' }));
    const bitirDugme = el('button', { type: 'button', sinif: 'btn btn--hayalet', metin: 'Turu bitir', onclick: () => ctx.bitir() });
    const eylemler = el('div', { sinif: 'ka-eylemler' }, ipucuDugme, bitirDugme);
    const mesajKutu = el('div', { sinif: 'ka-mesaj', hidden: true });
    yanKap.append(sayacEl, liste, eylemler, mesajKutu);

    const izgara = izgaraKur({
      satir: b.satir, sutun: b.sutun, harfler: b.harfler.map(harfGoster), hucrePx,
      etiket: `${temaAdi(b.tema)} bulmacası: ${b.satir} satır, ${b.sutun} sütun`,
      secince,
    });
    izgaraKap.append(izgara.kok);
    ctx.temizlenince(() => izgara.kaldir());

    function sayacYaz() {
      sayacEl.textContent = `${bulunan.size} / ${toplam} kelime`;
      ctx.ekstra.bulunan = bulunan.size;
      if (ctx.alistirma) ctx.ekstra.dogru = bulunan.size;
    }

    function secince(yol) {
      if (!ctx.aktifMi()) return { dogru: true };
      const i = secimKelimesi(b, yol, bulunan);
      if (i < 0) {
        if (secimKelimesi(b, yol) >= 0) { duyur('Bu kelimeyi zaten buldun.'); return { dogru: true }; }
        ctx.ekstra.yanlisSecim += 1;
        return { dogru: false, mesaj: `${yol.map((h) => harfGoster(b.harfler[h])).join('')} listede yok. Başka bir yere bak.` };
      }
      const k = b.kelimeler[i];
      bulunan.add(i);
      izgara.isaretle(k.hucreler, 'bulundu');
      ogeler[i].dataset.bulundu = '';
      ogeler[i].querySelector('.ka-liste__isaret').textContent = '✓';
      ogeler[i].querySelector('.ka-liste__durum').textContent = ', bulundu';
      sayacYaz();
      ctx.ses('dogru');
      if (bulunan.size === toplam) tamamla();
      else duyur(`Buldun: ${goster(k.kelime)}. ${bulunan.size} / ${toplam} kelime.`);
      return { dogru: true };
    }

    function ipucuVer() {
      if (!ctx.aktifMi()) return;
      const aday = b.kelimeler.map((k, i) => i).filter((i) => !bulunan.has(i) && !ipucuVerilen.has(i));
      if (!aday.length) { duyur('Kalan kelimelerin ilk harfi zaten yanıyor.'); return; }
      const i = aday[Math.floor(Math.random() * aday.length)];
      const h = b.kelimeler[i].hucreler[0];
      ipucuVerilen.add(i);
      ctx.ekstra.ipucu += 1;
      izgara.isaretle([h], 'ipucu');
      duyur(`İpucu: ${harfGoster(b.harfler[h])} harfiyle başlayan bir kelime var, ${Math.floor(h / b.sutun) + 1}. satır ${(h % b.sutun) + 1}. sütun.`);
      if (aday.length === 1) ipucuDugme.disabled = true;
    }

    function tamamla() {
      ctx.ekstra.tamam = true;
      izgara.kilitle(true);
      ipucuDugme.hidden = true;
      bitirDugme.hidden = true;
      if (b.mesaj) izgara.isaretle(b.mesajHucreleri, 'mesaj');
      const metin = b.mesaj
        ? 'Bütün kelimeleri buldun! Şimdi işaretli kalan harfleri soldan sağa, yukarıdan aşağı oku: gizli mesaj çıkar.'
        : 'Bütün kelimeleri buldun!';
      const dugme = el('button', { type: 'button', sinif: 'btn btn--birincil btn--blok', metin: b.mesaj ? 'Gizli mesajı göster' : 'Sonucu gör', onclick: () => ctx.bitir() });
      mesajKutu.replaceChildren(el('p', { metin }), dugme);
      mesajKutu.hidden = false;
      ctx.ses('bitti');
      duyur(metin);
      odakla(dugme);
    }

    duyur(`Tema: ${temaAdi(b.tema)}. ${toplam} kelime ara.`);
    izgara.odakla(0, { kaydir: false });
  },

  degerlendir({ ekstra = {} }) {
    const toplam = ekstra.kelime ?? 0;
    const bul = ekstra.bulunan ?? 0;
    sonToplam = toplam;
    const tamam = toplam > 0 && bul >= toplam;
    const m = tamam && ekstra.mesaj ? IFADELER.find((x) => x.id === ekstra.mesaj) : null;
    return {
      puan: bul,
      ilerle: tamam,
      mesaj: tamam
        ? (m ? 'Bütün kelimeleri buldun ve gizli mesaja ulaştın.' : 'Bütün kelimeleri buldun.')
        : `${toplam} kelimeden ${bul} tanesini buldun. Bir sonraki hedef: hepsini bulup gizli mesaja ulaşmak.`,
      satirlar: [
        ['Bulunan kelime', `${bul} / ${toplam}`],
        ['Tema', temaAdi(ekstra.tema)],
        ['Izgara', `${ekstra.satir ?? '-'} × ${ekstra.sutun ?? '-'}`],
        ['İpucu', String(ekstra.ipucu ?? 0)],
      ],
      ek: m ? mesajBolumu(m) : null,
    };
  },
};
