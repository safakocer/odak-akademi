// Seviye ve rozetler sayfası (S50, #/ilerleme/seviyeler; İlerleme’deki seviye kartından açılır): şu anki seviye (ikon, XP ve etkin gün çubukları, bir sonraki hedef), 4 denizde 20 seviyelik yol (kazanılan, şu anki, bir sonraki, gelecek; her birinin bir cümlelik açıklaması), 20. seviyeden sonra Kaptan Yıldızları, 21 rozet
// Karşılaştırma yalnız öğrencinin kendi yoluyla; gelecek seviyeler soluk ama adı ve koşulu okunur. Rozet listesi, koşul çubukları ve “nasıl işler” ilerleme-sayfasi.js’ten (tek kaynak)
import { el, spriteIkon } from '../../core/ui.js';
import { etkinProfil } from '../../core/store.js';
import { ilerlemeVerisi, seviyeBilgisi, seviyeTablosu, seviyeTablosuHazir } from '../../engine/motivasyon.js';
import { seviyeIkonu } from '../../engine/seviye-ikonlari.js';
import { seviyeKosullari, rozetBolumu, nasilIsler } from './ilerleme-sayfasi.js';

/** Seviyenin yoldaki durumu: kazanildi | simdi | sonraki | gelecek (saf) */
export function adimDurumu(no, ulasilan) {
  if (no < ulasilan) return 'kazanildi';
  if (no === ulasilan) return 'simdi';
  return no === ulasilan + 1 ? 'sonraki' : 'gelecek';
}

/** Kalan koşul metni: “120 XP ve 2 etkin gün” (biri sıfırsa yalnız öteki; ikisi de sıfırsa boş) (saf) */
export function kosulMetni(xp, gun) {
  const p = [];
  if (xp > 0) p.push(`${xp} XP`);
  if (gun > 0) p.push(`${gun} etkin gün`);
  return p.join(' ve ');
}

function geriBaglanti() {
  return el('a', { sinif: 'btn btn--hayalet btn--kucuk geri-baglanti', href: '#/ilerleme' },
    spriteIkon('ok-sag', 'ikon ikon--kucuk ikon--ters'), 'İlerlemeye dön');
}

function ozetKarti(s) {
  const kaptan = s.kaptan?.yildiz ?? 0;
  return el('section', { sinif: 'kart sv-ozet', 'aria-labelledby': 'sv-ozet-baslik' },
    el('div', { sinif: 'sv-ozet__ust' },
      seviyeIkonu(s.seviye, { denizSira: s.denizSira, deniz: s.deniz, kaptan }),
      el('div', { sinif: 'sv-ozet__metin' },
        el('p', { sinif: 'sv-ozet__no', metin: `${s.seviye}. seviye · ${s.deniz}` }),
        el('h2', { id: 'sv-ozet-baslik', sinif: 'sv-ozet__ad', metin: s.ad }),
        el('p', { sinif: 'sv-ozet__aciklama', metin: s.aciklama }),
        s.kaptan && el('p', { sinif: 'sv-ozet__aciklama', metin: kaptan ? `Kaptan Yıldızı: ${kaptan}` : 'İlk Kaptan Yıldızı yolda.' }))),
    seviyeKosullari(s, 'sv'),
    el('p', { sinif: 'sv-ozet__hedef', metin: s.hedefMetni }));
}

function adimDurumMetni(t, s, durum) {
  if (durum === 'kazanildi') return [spriteIkon('onay', 'ikon ikon--kucuk'), 'Kazanıldı'];
  if (durum === 'simdi') {
    const k = t.no === seviyeTablosu().seviyeler.length && s.kaptan ? ` · Kaptan Yıldızı: ${s.kaptan.yildiz}` : '';
    return [spriteIkon('isik', 'ikon ikon--kucuk'), `Şu an buradasın${k}`];
  }
  if (durum === 'sonraki') {
    const kalan = kosulMetni(s.sonraki?.kalanPuan ?? 0, s.sonraki?.kalanGun ?? 0);
    return [spriteIkon('hedef', 'ikon ikon--kucuk'), kalan ? `Bir sonraki hedef: ${kalan} daha` : 'Bir sonraki hedef: bir sonraki çalışmanda açılır'];
  }
  return [el('span', { sinif: 'ekran-okuyucu', metin: 'Henüz açılmadı. ' }), `Gerekenler: ${kosulMetni(t.puan, t.gun)}`];
}

function adim(t, s) {
  const durum = adimDurumu(t.no, s.seviye);
  const kaptan = t.no === seviyeTablosu().seviyeler.length && durum === 'simdi' ? s.kaptan?.yildiz ?? 0 : 0;
  return el('li', { sinif: 'sv-adim', 'data-durum': durum, 'aria-current': durum === 'simdi' ? 'step' : null },
    seviyeIkonu(t.no, { denizSira: t.denizSira, deniz: t.deniz, kaptan }),
    el('div', { sinif: 'sv-adim__baslik' },
      el('span', { sinif: 'sv-adim__no', metin: `${t.no}. seviye` }),
      el('h4', { sinif: 'sv-adim__ad', metin: t.ad })),
    el('div', { sinif: 'sv-adim__govde' },
      el('p', { sinif: 'sv-adim__aciklama', metin: t.aciklama }),
      el('p', { sinif: 'sv-adim__durum' }, ...adimDurumMetni(t, s, durum))));
}

function denizBolumu(d, s, tablo) {
  const seviyeler = tablo.seviyeler.filter((t) => t.no >= d.seviyeler[0] && t.no <= d.seviyeler[1]);
  const kazanilan = seviyeler.filter((t) => t.no <= s.seviye).length;
  const id = `sv-deniz-${d.sira}`;
  return el('section', { sinif: 'sv-deniz', 'aria-labelledby': id },
    el('div', { sinif: 'sv-deniz__baslik' },
      el('h3', { id, metin: d.ad }),
      el('span', { sinif: 'sv-deniz__sayi', metin: `${d.seviyeler[0]}-${d.seviyeler[1]}. seviye · ${kazanilan} / ${seviyeler.length}` })),
    el('ol', { sinif: 'sv-yol' }, seviyeler.map((t) => adim(t, s))));
}

function yolBolumu(s) {
  const tablo = seviyeTablosu();
  return el('section', { sinif: 'yigin', 'aria-labelledby': 'sv-yol-baslik', style: '--yigin-bosluk: var(--b-3)' },
    el('div', { sinif: 'bolum-baslik' }, el('h2', { id: 'sv-yol-baslik', metin: 'Seviye yolu' })),
    el('p', { sinif: 'soluk', metin: `${tablo.seviyeler.length} seviye, ${tablo.denizler.length} deniz. Her seviye için XP ve etkin gün birlikte gerekir; ulaştığın seviye hiç düşmez.` }),
    el('div', { sinif: 'sv-denizler' }, tablo.denizler.map((d) => denizBolumu(d, s, tablo))));
}

/** #/ilerleme/seviyeler (async: seviye tablosu dosyası okunduktan sonra çizer) */
export async function seviyeYoluCiz(kap) {
  const ust = el('div', { sinif: 'sayfa-ust' },
    el('span', { sinif: 'kart__ikon', 'aria-hidden': 'true', style: '--m-zemin: var(--modul-test); --m-ikon: var(--modul-test-ikon)' }, spriteIkon('harita', 'ikon')),
    el('div', {}, el('h1', { metin: 'Seviye ve rozetler' }), el('p', { sinif: 'soluk', metin: 'Yalnızca kendi yolun: nereden geldin, sırada ne var.' })));
  const p = etkinProfil();
  if (!p) {
    kap.replaceChildren(geriBaglanti(), ust, el('p', { sinif: 'bos-durum', metin: 'Seviyeni görmek için önce bir profil oluştur.' }));
    return;
  }
  await seviyeTablosuHazir.catch(() => {});
  if (etkinProfil()?.id !== p.id) return; // bu arada profil değişti (yeniden çizilir)
  const s = seviyeBilgisi(ilerlemeVerisi(p.id));
  kap.classList.add('sv-sayfa');
  kap.replaceChildren(geriBaglanti(), ust, ozetKarti(s), yolBolumu(s), rozetBolumu(), nasilIsler());
}
