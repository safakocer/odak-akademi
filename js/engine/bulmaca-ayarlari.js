// Bulmaca Köşesi oyunlarının ayar tanımı (S55a; ilk oyun Kelime Avı; S55b: + Hece Yapbozu: hece sayısı, kelime sayısı, artık hece; ilkokulda hecelemesi belirsiz kelime yok (HECE_YAPBOZU_KADEME); S55c: + Mini Çengel: ızgara ölçüsü 5 ya da 7; 2-3. sınıfta yalnız 5 × 5 (MINI_CENGEL_SINIF_OLCU); S55d-d: ipucu payı kuralı IPUCU_SINIRI / ipucuKarari (Mini Çengel ve Resimli Sudoku); S55d: + Resimli Sudoku: ölçü 4 ya da 6 ve boş hücre sayısı; 2-3. sınıfta yalnız 4 × 4 (SUDOKU_SINIF_OLCU), not modu yalnız ortaokulda (SUDOKU_KADEME); S55e: panel sekmesi (Bulmaca); dar ekran kuralı DAR_EKRAN (360 px’te en çok 7 sütun, hücre ≥44 px), sınıfın etkin basamaklarına bakan seviyeKontrol (Kelime Avı’nda ters yön yalnız son basamakta, 4. sınıfta 6 × 6 sudoku yalnız son basamakta)): data/egzersiz-ayarlari/bulmaca.json’daki her alanın açıklaması (etiket, sınırlar, zorluk yönü), yön kademesi kuralı (ilkokulda yalnız → ve ↓, ters yön yalnız son basamakta) ve kod içi varsayılanlar (dosya yoksa ya da bozuksa bunlar kullanılır). Oyunlar ayarını bulmacaAyari() ile okur; panel aynı tanımla çizer ve denetler (S55e)
import { oyunAyariYukle, basamakSeviyeleri } from './egzersiz-ayarlari.js';
import { kademe } from '../core/siniflar.js';

const sec = (...ciftler) => Object.freeze(ciftler.map(([deger, etiket]) => Object.freeze({ deger, etiket })));
const sayi = (ad, etiket, en, enCok, aciklama, ek = {}) => ({ ad, etiket, tur: 'sayi', en, enCok, adim: 1, aciklama, ...ek });

export const BULMACA_BASAMAK_ADLARI = Object.freeze({
  'kelime-avi': Object.freeze(['Kolay', 'Orta', 'Zor', 'Çok zor', 'Usta']),
  'hece-yapbozu': Object.freeze(['2 heceli', '3 heceli', '3 heceli, zor', '4 heceli']), // S55b; S55b-d: adlar bantlarda da doğru kalsın diye yalnız hece sayısı
  'mini-cengel': Object.freeze(['5 × 5', '7 × 7']), // S55c: adı ölçüden
  'resimli-sudoku': Object.freeze(['Kolay', 'Orta', 'Zor', 'Usta']), // S55d: ölçü bantla değişebildiği için ad yalnız zorluk
});

// ---------- S55d-d: İpucu payı (ipucunun kareyi/hücreyi doldurduğu bulmacalar: Mini Çengel, Resimli Sudoku) ----------
/** İpucu cezasızdır; ama ipucunun doldurduğu yer puana girmez. Payı kayit’ı aşan tur kaydedilmez (XP yok), ilerle’yi aşan turda “Sonraki seviye” öne çıkmaz */
export const IPUCU_SINIRI = Object.freeze({ kayit: 0.5, ilerle: 0.25 });
export const IPUCU_KAYITSIZ_METNI = 'Bu turda karelerin çoğunu ipucu doldurdu; tur kaydedilmedi. Bir sonraki turda kendin dene, ipucu her zaman yanında.';
/** ipucu: ipucunun doldurduğu kare/hücre sayısı, toplam: doldurulacak kare/hücre → { pay, kaydet, ilerleyebilir } */
export function ipucuKarari(ipucu, toplam) {
  const pay = toplam > 0 ? Math.max(0, Number(ipucu) || 0) / toplam : 0;
  return { pay, kaydet: pay <= IPUCU_SINIRI.kayit, ilerleyebilir: pay <= IPUCU_SINIRI.ilerle };
}

// ---------- S55e: Dar ekran (hücre ≥44 px) ----------
/** 360 px’lik telefonda oyun alanı ~320 px: hücre 44 px ve aralık 2 px ile en çok 7 sütun (izgara.js sutunSiniri(320) ile aynı; tests.html 44) */
export const DAR_EKRAN = Object.freeze({ genislikPx: 360, alanPx: 320, enCokSutun: 7 });
/** Ölçüsü kendiliğinden daralmayan ızgara (çengel, sudoku) dar ekrana sığıyor mu → hata metni | null. Kelime Avı daralır (sütun azalır, satır artar), ona uygulanmaz */
export function darEkranHatasi(sutun) {
  return Number.isInteger(sutun) && sutun > DAR_EKRAN.enCokSutun
    ? `${sutun} sütun ${DAR_EKRAN.genislikPx} piksellik telefonda sığmaz; her hücre en az 44 piksel kalsın diye en çok ${DAR_EKRAN.enCokSutun} sütun olur.` : null;
}

// ---------- Kelime Avı ----------
/** Yön kümeleri (izgara.js YON_KUMELERI ile aynı adlar): duz → ↓; capraz + ↘ ↗; ters + ← ↑ ↖ ↙ (8 yön) */
export const KELIME_AVI_YONLERI = Object.freeze({ duz: 'Düz (→ ↓)', capraz: 'Çapraz da (→ ↓ ↘ ↗)', ters: 'Ters de (8 yön)' });
/** Kademe kuralı (S55a kararı): ilkokulda yalnız düz; ortaokulda çapraz ve (son basamakta) ters */
export const KELIME_AVI_KADEME = Object.freeze({
  ilkokul: Object.freeze({ yonler: Object.freeze(['duz']) }),
  ortaokul: Object.freeze({ yonler: Object.freeze(['duz', 'capraz', 'ters']) }),
});
/** Izgaranın en küçük ölçüsü (satır × sütun) ve gizli mesaj için kalması gereken en az hücre */
export const KELIME_AVI_SINIR = Object.freeze({ enAzHucre: 25, enAzMesaj: 8, kelimeEnAzHarf: 3 });

const kelimeAviKurali = (sinif) => KELIME_AVI_KADEME[kademe(sinif)] ?? KELIME_AVI_KADEME.ortaokul;
/** Basamağın sınıfa uygunluğu → hata metni | null (sınıf yoksa ortaokul) */
export function kelimeAviKademeHatasi(b, sinif) {
  return kelimeAviKurali(sinif).yonler.includes(b?.yon) ? null : 'ilkokulda kelimeler yalnız soldan sağa (→) ve yukarıdan aşağı (↓) yerleşir; yönü “Düz” seçin.';
}
/** Uygulamada: sınıfa uymayan yönü düze çevirir (bozuk dosyada da kural korunur) */
export function kelimeAviKademeUyarla(b, sinif) {
  return { ...b, yon: kelimeAviKurali(sinif).yonler.includes(b?.yon) ? b.yon : 'duz' };
}

// ---------- S55b: Hece Yapbozu (S55b-d: 2-8. sınıf; varsayılan basamaklar ortaokul düzeyi) ----------
/** Kademe kuralı (S55b kararı): ilkokulda hecelemesi belirsiz (alıntı) kelime seçilmez (hece.js belirsizHeceMi) */
export const HECE_YAPBOZU_KADEME = Object.freeze({
  ilkokul: Object.freeze({ belirsiz: false }),
  ortaokul: Object.freeze({ belirsiz: true }),
});
/** Turdaki kart sınırı: kelime × hece + artık hece (360 px’te kartlar 4-5 satıra sığsın) */
export const HECE_YAPBOZU_SINIR = Object.freeze({ enCokKart: 24 });
/** Sınıfta belirsiz hecelemeli kelime seçilebilir mi */
export const belirsizKelimeIzinli = (sinif) => (HECE_YAPBOZU_KADEME[kademe(sinif)] ?? HECE_YAPBOZU_KADEME.ortaokul).belirsiz;

// ---------- S55c: Mini Çengel ----------
/** Izgara ölçüleri (kare × kare); bulmacalar data/bulmaca/cengel.json’da önceden hazırlanır */
export const MINI_CENGEL_OLCULERI = Object.freeze([5, 7]);
/** Sınıf kuralı (S55c kararı, değişmez ilke): 2-3. sınıfta yalnız 5 × 5; yazılmayan sınıfta bütün ölçüler */
export const MINI_CENGEL_SINIF_OLCU = Object.freeze({ 2: Object.freeze([5]), 3: Object.freeze([5]) });
/** Ölçü bu sınıfa uygun mu (sınıf yoksa bütün ölçüler) */
export const miniCengelOlcuIzinli = (olcu, sinif) => MINI_CENGEL_OLCULERI.includes(olcu) && (MINI_CENGEL_SINIF_OLCU[sinif] ?? MINI_CENGEL_OLCULERI).includes(olcu);
/** Basamağın sınıfa uygunluğu → hata metni | null */
export function miniCengelKademeHatasi(b, sinif) {
  return miniCengelOlcuIzinli(b?.olcu, sinif) ? null : `${sinif}. sınıfta yalnız 5 × 5 çengel olur; ölçüyü 5 yapın.`;
}
/** Uygulamada: sınıfa uymayan ölçüyü sınıfın en küçük ölçüsüne çevirir (bozuk dosyada da kural korunur) */
export function miniCengelKademeUyarla(b, sinif) {
  const izinli = MINI_CENGEL_SINIF_OLCU[sinif] ?? MINI_CENGEL_OLCULERI;
  return { ...b, olcu: izinli.includes(b?.olcu) ? b.olcu : izinli[0] };
}

// ---------- S55d: Resimli Sudoku ----------
/** Izgara ölçüleri ve blok yapısı: 4 × 4 (2 × 2 bloklar), 6 × 6 (2 satır × 3 sütunluk bloklar) */
export const SUDOKU_OLCULERI = Object.freeze([4, 6]);
export const SUDOKU_BLOK = Object.freeze({ 4: Object.freeze({ satir: 2, sutun: 2 }), 6: Object.freeze({ satir: 2, sutun: 3 }) });
/** Boş hücre sınırı (ölçüye göre): üst sınırda da tek çözümlü bulmaca güvenle üretilir */
export const SUDOKU_BOS = Object.freeze({ 4: Object.freeze([4, 11]), 6: Object.freeze([8, 24]) });
/** Sınıf kuralı (S55d kararı, değişmez ilke): 2-3. sınıfta yalnız 4 × 4; yazılmayan sınıfta iki ölçü de */
export const SUDOKU_SINIF_OLCU = Object.freeze({ 2: Object.freeze([4]), 3: Object.freeze([4]) });
/** Kademe kuralı: küçük aday simgelerle not alma yalnız ortaokulda (isteğe bağlı düğme) */
export const SUDOKU_KADEME = Object.freeze({
  ilkokul: Object.freeze({ not: false }),
  ortaokul: Object.freeze({ not: true }),
});
/** S55e (S55d kararı, değişmez ilke): bu sınıfta 6 × 6 yalnız son (en yüksek) basamakta; öbür basamaklar 4 × 4 */
export const SUDOKU_SON_BASAMAK_OLCU = Object.freeze({ 4: 6 });
/** Sınıfın etkin basamak dizisinde son basamak kuralı → [hata] (panel kaydetmez) */
export function sudokuSonBasamakHatalari(seviyeler, sinif) {
  const olcu = SUDOKU_SON_BASAMAK_OLCU[sinif];
  if (!olcu || !Array.isArray(seviyeler)) return [];
  return seviyeler.slice(0, -1).map((b, i) => (b?.olcu === olcu ? `${i + 1}. basamak: ${sinif}. sınıfta ${olcu} × ${olcu} sudoku yalnız son basamakta (${seviyeler.length}. basamak) olur; bu basamağın ölçüsünü 4 yapın.` : null)).filter(Boolean);
}
export const sudokuNotIzinli = (sinif) => (SUDOKU_KADEME[kademe(sinif)] ?? SUDOKU_KADEME.ortaokul).not;
export const sudokuOlcuIzinli = (olcu, sinif) => SUDOKU_OLCULERI.includes(olcu) && (SUDOKU_SINIF_OLCU[sinif] ?? SUDOKU_OLCULERI).includes(olcu);
/** Basamağın kendi kuralı (ölçü, boş hücre aralığı) → [hata] */
export function sudokuBasamakHatalari(b) {
  if (!SUDOKU_OLCULERI.includes(b?.olcu)) return [`ölçü ${SUDOKU_OLCULERI.join(' ya da ')} olmalı (${b?.olcu}).`];
  const [en, enCok] = SUDOKU_BOS[b.olcu];
  return Number.isInteger(b.bos) && b.bos >= en && b.bos <= enCok ? [] : [`${b.olcu} × ${b.olcu} ızgarada boş hücre ${en}-${enCok} olmalı (${b.bos}).`];
}
/** Basamağın sınıfa uygunluğu → hata metni | null */
export function sudokuKademeHatasi(b, sinif) {
  return sudokuOlcuIzinli(b?.olcu, sinif) ? null : `${sinif}. sınıfta yalnız 4 × 4 sudoku olur; ölçüyü 4 yapın.`;
}
/** Uygulamada: sınıfa uymayan ölçüyü 4’e çevirir, boş hücreyi ölçünün aralığına sıkıştırır (bozuk dosyada da kural korunur) */
export function sudokuKademeUyarla(b, sinif) {
  const izinli = SUDOKU_SINIF_OLCU[sinif] ?? SUDOKU_OLCULERI;
  const olcu = izinli.includes(b?.olcu) ? b.olcu : izinli[0];
  const [en, enCok] = SUDOKU_BOS[olcu];
  const bos = Number.isInteger(b?.bos) ? Math.min(enCok, Math.max(en, b.bos)) : en;
  return { ...b, olcu, bos };
}

export const BULMACA_AYARLARI = Object.freeze({
  ad: 'bulmaca',
  etiket: 'Bulmaca Köşesi',
  adres: 'data/egzersiz-ayarlari/bulmaca.json',
  surum: 1,
  aciklama: 'Bulmaca Köşesi oyunlarının ayarları (S55a: Kelime Avı; S55b: Hece Yapbozu; S55c: Mini Çengel; S55d: Resimli Sudoku). Her oyunda basamak (seviye) ayarları. Sınıfa göre farklar data/sinif-bantlari.json’daki bantlarla bu değerlerin üstüne yazılır. Dosya yoksa ya da hatalıysa oyunlar kod içindeki varsayılanlarla çalışır (js/engine/bulmaca-ayarlari.js).',
  egzersizler: Object.freeze({
    // S55a: Kelime Avı. Dar ekranda sütun sınırı (360 px’te 7) aşılırsa satır artar, hücre sayısı yaklaşık korunur; gizli mesaj kalan hücreleri tam doldurur
    'kelime-avi': {
      etiket: 'Kelime Avı',
      basamakAdlari: BULMACA_BASAMAK_ADLARI['kelime-avi'],
      genel: [],
      alanlar: [
        sayi('satir', 'Satır sayısı', 5, 12, 'Izgaranın satır sayısı (geniş ekranda). Gizli mesaj tam sığsın diye üretici bir satır ekleyip çıkarabilir.', { zor: 'artar' }),
        sayi('sutun', 'Sütun sayısı', 5, 12, 'Izgaranın sütun sayısı. Dar ekranda her hücre en az 44 piksel kalacak kadar azalır (360 pikselde en çok 7); o zaman satır artar.', { zor: 'artar' }),
        sayi('kelime', 'Kelime sayısı', 2, 12, 'Aranacak kelime sayısı (sınıfın kelime havuzunda bir kategoriden; en az 3 harfli).', { zor: 'artar' }),
        { ad: 'yon', etiket: 'Yönler', tur: 'secim', secenekler: sec(...Object.entries(KELIME_AVI_YONLERI)), aciklama: 'Kelimelerin yerleşebileceği yönler. İlkokulda yalnız Düz (panel başkasını kaydetmez, uygulama düze çevirir); ters yön yalnız son basamakta.' },
      ],
      kontrol: (b) => {
        const hucre = b.satir * b.sutun;
        const hatalar = [];
        if (hucre < KELIME_AVI_SINIR.enAzHucre) hatalar.push(`ızgara en az ${KELIME_AVI_SINIR.enAzHucre} hücre olmalı (${b.satir} × ${b.sutun} = ${hucre}).`);
        if (hucre - b.kelime * KELIME_AVI_SINIR.kelimeEnAzHarf < KELIME_AVI_SINIR.enAzMesaj) hatalar.push(`${b.kelime} kelime için ızgara küçük; gizli mesaja en az ${KELIME_AVI_SINIR.enAzMesaj} hücre kalmalı.`);
        const uyarilar = b.kelime * 6 > hucre * 0.8 ? ['kelime sayısı ızgaraya göre çok; gizli mesaj kısa kalabilir ya da kelimeler sığmayabilir.'] : [];
        return { hatalar, uyarilar };
      },
      genelKontrol: (ayar) => ({
        hatalar: ayar.basamaklar.slice(0, -1).some((b) => b.yon === 'ters') ? ['ters yön (← ↑ ↖ ↙) yalnız son basamakta kullanılır.'] : [],
      }),
      sinifKontrol: (b, sinif) => ({ hatalar: [kelimeAviKademeHatasi(b, sinif)].filter(Boolean) }),
      // S55e: bantla kesilen ya da değişen basamaklarda da ters yön yalnız sınıfın son (en yüksek) basamağında
      seviyeKontrol: (seviyeler) => ({ hatalar: seviyeler.slice(0, -1).map((b, i) => (b.yon === 'ters' ? `${i + 1}. basamak: ters yön (← ↑ ↖ ↙) yalnız son basamakta (${seviyeler.length}. basamak) kullanılır.` : null)).filter(Boolean) }),
      varsayilan: {
        basamaklar: [
          { satir: 6, sutun: 6, kelime: 4, yon: 'duz' },
          { satir: 7, sutun: 7, kelime: 6, yon: 'duz' },
          { satir: 8, sutun: 8, kelime: 7, yon: 'capraz' },
          { satir: 9, sutun: 9, kelime: 9, yon: 'capraz' },
          { satir: 10, sutun: 10, kelime: 10, yon: 'ters' },
        ],
      },
    },
    // S55b: Hece Yapbozu. Kelimeler sınıfın kelime havuzundan, heceleri hece.js böler; artık hece turdaki kartlarla havuzdaki hiçbir kelimeyi tamamlamaz
    'hece-yapbozu': {
      etiket: 'Hece Yapbozu',
      basamakAdlari: BULMACA_BASAMAK_ADLARI['hece-yapbozu'],
      genel: [],
      alanlar: [
        sayi('hece', 'Hece sayısı', 2, 4, 'Kurulacak kelimelerin hece sayısı (turda hepsi aynı). Sınıfın kelime havuzunda bu hece sayısında yeterli kelime yoksa tur daha az kelimeyle kurulur; 2-4. sınıf havuzunda 4 heceli kelime yok.', { zor: 'artar' }),
        sayi('kelime', 'Kelime sayısı', 3, 6, 'Bir turda kurulan kelime sayısı. Kartlar bu kelimelerin heceleridir.', { zor: 'artar' }),
        sayi('celdirici', 'Artık hece', 0, 2, 'Hiçbir kelimeye ait olmayan çeldirici hece kartı sayısı. Turdaki kartlarla gerçek bir kelime kurulamaz.', { birim: 'kart', zor: 'artar' }),
      ],
      kontrol: (b) => {
        const kart = b.hece * b.kelime + b.celdirici;
        return {
          hatalar: kart > HECE_YAPBOZU_SINIR.enCokKart ? [`turda ${kart} kart olur; en çok ${HECE_YAPBOZU_SINIR.enCokKart} kart (telefonda kartlar sığsın). Kelime ya da hece sayısını azaltın.`] : [],
          uyarilar: [],
        };
      },
      varsayilan: {
        basamaklar: [
          // S55b-d: varsayılan 5-8. sınıf düzeyi (ortaokulda bant yalnız alıştırma); ilkokul daha az kelime ve artık heceyle bantlardan
          { hece: 2, kelime: 5, celdirici: 1 },
          { hece: 3, kelime: 5, celdirici: 1 },
          { hece: 3, kelime: 5, celdirici: 2 },
          { hece: 4, kelime: 5, celdirici: 2 },
        ],
      },
    },
    // S55c: Mini Çengel. Basamak yalnız ızgara ölçüsünü seçer; bulmacalar (tanımlar, cevaplar) data/bulmaca/cengel.json’da, sınıf aralığıyla
    'mini-cengel': {
      etiket: 'Mini Çengel',
      basamakAdlari: BULMACA_BASAMAK_ADLARI['mini-cengel'],
      genel: [],
      alanlar: [
        sayi('olcu', 'Izgara ölçüsü', 5, 7, 'Çengelin kare sayısı: 5 (5 × 5) ya da 7 (7 × 7). Bulmaca, cengel.json’daki bu ölçüde ve sınıfa uygun bulmacalardan seçilir. 2-3. sınıfta yalnız 5.', { birim: 'kare', zor: 'artar' }),
      ],
      kontrol: (b) => ({ hatalar: MINI_CENGEL_OLCULERI.includes(b.olcu) ? [darEkranHatasi(b.olcu)].filter(Boolean) : [`ölçü ${MINI_CENGEL_OLCULERI.join(' ya da ')} olmalı (${b.olcu}).`], uyarilar: [] }),
      sinifKontrol: (b, sinif) => ({ hatalar: [miniCengelKademeHatasi(b, sinif)].filter(Boolean) }),
      varsayilan: {
        basamaklar: [
          { olcu: 5 },
          { olcu: 7 },
        ],
      },
    },
    // S55d: Resimli Sudoku. Bulmaca her turda tohumla üretilir ve tek çözümlüdür (resimli-sudoku-veri.js); basamaklar boş hücre sayısıyla zorlaşır. Varsayılan 5-8. sınıf düzeyi (6 × 6); 2-4. sınıf 4 × 4 bantlardan, 4. sınıfın son basamağı 6 × 6
    'resimli-sudoku': {
      etiket: 'Resimli Sudoku',
      basamakAdlari: BULMACA_BASAMAK_ADLARI['resimli-sudoku'],
      genel: [],
      alanlar: [
        sayi('olcu', 'Izgara ölçüsü', 4, 6, 'Sudokunun ölçüsü: 4 (4 × 4, 2 × 2 bloklar, 4 simge) ya da 6 (6 × 6, 2 × 3 bloklar, 6 simge). 2-3. sınıfta yalnız 4.', { birim: 'hücre', zor: 'artar' }),
        sayi('bos', 'Boş hücre', 4, 24, 'Öğrencinin dolduracağı hücre sayısı (zorluk). 4 × 4’te 4-11, 6 × 6’da 8-24. Bulmaca her zaman tek çözümlüdür.', { birim: 'hücre', zor: 'artar' }),
      ],
      kontrol: (b) => ({ hatalar: [...sudokuBasamakHatalari(b), darEkranHatasi(b.olcu)].filter(Boolean), uyarilar: [] }),
      sinifKontrol: (b, sinif) => ({ hatalar: [sudokuKademeHatasi(b, sinif)].filter(Boolean) }),
      seviyeKontrol: (seviyeler, sinif) => ({ hatalar: sudokuSonBasamakHatalari(seviyeler, sinif) }), // S55e
      varsayilan: {
        basamaklar: [
          { olcu: 6, bos: 12 },
          { olcu: 6, bos: 16 },
          { olcu: 6, bos: 20 },
          { olcu: 6, bos: 24 },
        ],
      },
    },
  }),
});

/** Uygulamada: oyunun ayarı (dosya + varsayılan) → Promise<{ basamaklar [n] }> */
export const bulmacaAyari = (egzersiz) => oyunAyariYukle(BULMACA_AYARLARI, egzersiz);
/** Çerçevenin seviye dizisi: basamak değerleri + ad */
export const bulmacaSeviyeleri = (egzersiz, ayar, adlandir) => basamakSeviyeleri(BULMACA_BASAMAK_ADLARI[egzersiz], ayar.basamaklar, adlandir);
