// Büyük tuşlu sayı paneli (S39b; S39’da kac-tane.js içindeydi, davranış aynı): 1..enCok büyük tuşlar (tek dokunuş; klavyede 1-9, 10 için 0) ya da tuş takımı (rakamlar, Sil, Tamam; klavyede rakam, Backspace, Enter). Kaç Tane? ve Say Bakalım kullanır. Stil: exercise.css .sayi-paneli*
import { el } from '../core/ui.js';
import { duyur } from '../core/a11y.js';

let panelSayaci = 0;

/**
 * enCok verilirse 1..enCok büyük tuşlar (tek dokunuş; klavyede 1-9, 10 için 0), verilmezse tuş takımı (iki basamak; rakamlar, Sil, Tamam).
 * secince(n) → false dönerse kilitlenmez. Döner: { kok, odakla(), tus(e) → işlendi mi, isaretle(cevap, dogru, gercek) }
 */
export function sayiPaneli({ baslik, enCok, secince }) {
  const id = `sayi-paneli-${++panelSayaci}`;
  let kilitli = false;
  const sec = (n) => {
    if (kilitli || !(n >= 1)) return;
    kilitli = true;
    if (secince(n) === false) kilitli = false;
  };
  const h3 = el('h3', { id, metin: baslik });
  if (enCok) {
    const dugmeler = Array.from({ length: enCok }, (_, i) => el('button', {
      type: 'button', sinif: 'btn btn--ikincil flas-secenek sayi-paneli__tus', 'aria-keyshortcuts': i === 9 ? '0' : String(i + 1), metin: String(i + 1), onclick: () => sec(i + 1),
    }));
    return {
      kok: el('div', { sinif: 'sayi-paneli' }, h3, el('div', { sinif: `sayi-paneli__tuslar${enCok <= 6 ? ' sayi-paneli__tuslar--3' : ''}`, role: 'group', 'aria-labelledby': id }, dugmeler)),
      odakla: () => dugmeler[0]?.focus({ preventScroll: true }),
      tus(e) {
        if (kilitli || e.ctrlKey || e.altKey || e.metaKey || !/^[0-9]$/.test(e.key)) return false;
        const n = e.key === '0' ? 10 : Number(e.key);
        if (n > enCok) return false;
        e.preventDefault();
        sec(n);
        return true;
      },
      isaretle(cevap, dogru, gercek) {
        kilitli = true;
        dugmeler.forEach((d, i) => {
          d.setAttribute('aria-disabled', 'true');
          if (i + 1 === gercek) { d.dataset.sonuc = 'dogru'; d.textContent = `✓ ${i + 1}`; } else if (i + 1 === cevap && !dogru) { d.dataset.sonuc = 'yanlis'; d.textContent = `✗ ${i + 1}`; }
        });
      },
    };
  }
  // Tuş takımı (iki basamak)
  let yazilan = '';
  const ekran = el('output', { sinif: 'sayi-paneli__ekran', 'aria-live': 'polite', 'aria-label': 'Yazdığın sayı', metin: '–' });
  const yaz = () => { ekran.textContent = yazilan || '–'; };
  const ekle = (r) => { if (!kilitli && yazilan.length < 2 && !(yazilan === '' && r === '0')) { yazilan += r; yaz(); } };
  const sil = () => { if (!kilitli) { yazilan = yazilan.slice(0, -1); yaz(); } };
  const onayla = () => { if (yazilan) sec(Number(yazilan)); else if (!kilitli) duyur('Önce sayıyı yaz.'); };
  const tus = (metin, fn, ek = {}) => el('button', { type: 'button', sinif: 'btn btn--ikincil sayi-paneli__tus', metin, onclick: fn, ...ek });
  const rakamlar = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((r) => tus(r, () => ekle(r), { 'aria-keyshortcuts': r }));
  const tumu = [...rakamlar,
    tus('Sil', sil, { 'aria-keyshortcuts': 'Backspace', 'aria-label': 'Son rakamı sil' }),
    tus('0', () => ekle('0'), { 'aria-keyshortcuts': '0' }),
    tus('Tamam', onayla, { sinif: 'btn btn--birincil sayi-paneli__tus', 'aria-keyshortcuts': 'Enter' })];
  return {
    kok: el('div', { sinif: 'sayi-paneli' }, h3, ekran, el('div', { sinif: 'sayi-paneli__tuslar sayi-paneli__tuslar--3', role: 'group', 'aria-labelledby': id }, tumu)),
    odakla: () => rakamlar[0].focus({ preventScroll: true }),
    tus(e) {
      if (kilitli || e.ctrlKey || e.altKey || e.metaKey) return false;
      if (/^[0-9]$/.test(e.key)) ekle(e.key);
      else if (e.key === 'Backspace') sil();
      else if (e.key === 'Enter') onayla(); // Enter her zaman onaylar (rakam düğmesindeyken de; rakam klavyeden ya da Boşluk ile)
      else return false;
      e.preventDefault();
      return true;
    },
    isaretle(cevap, dogru) {
      kilitli = true;
      tumu.forEach((d) => d.setAttribute('aria-disabled', 'true'));
      ekran.dataset.sonuc = dogru ? 'dogru' : 'yanlis';
      ekran.textContent = `${dogru ? '✓' : '✗'} ${cevap}`;
    },
  };
}
