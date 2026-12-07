/* Soru üreticileri. Her üretici bir soru nesnesi döndürür:
   { konu, kok (HTML), sekiller?: [çizim seçenekleri], etkilesim?(el),
     secenek?: [{t,d,n,y}] | sayi?: [{e,c,d,tol,diag}] | dy?: [{t,d,n,y}],
     adim: [{b,h}], olcer }
   kok içindeki <div class="fig" data-sekil="i"></div> kutuları arayüz tarafından çizilir. */
(function (E) {
  "use strict";
  const { rint, pick, shuffle, sample, sum, mean, rnd, f, fd, sg, neg, low, up, esc } = E;
  const G = {};
  const RN = E.ROMA;
  const birDogru = p => { let s; do { s = sample(p, 3); } while (!s.some(x => x.d)); return s; };

  /* ---------- yardımcılar ---------- */
  const k6 = v => f(v, 6);
  const tablo = (bas, satirlar, toplam) => `<div class="tblwrap"><table class="t"><tr>${bas.map(h => `<th>${h}</th>`).join('')}</tr>${satirlar.map(r => `<tr>${r.map((c, i) => `<td${i === 0 && typeof c === 'string' && isNaN(E.parseNum(c)) ? ' class="l"' : ''}>${c}</td>`).join('')}</tr>`).join('')}${toplam ? `<tr class="sum">${toplam.map(c => `<td>${c}</td>`).join('')}</tr>` : ''}</table></div>`;
  const onermeListe = s => `<ol class="stmts">${s.map((x, i) => `<li><b class="rn">${RN[i]}.</b>${x.t}</li>`).join('')}</ol>`;
  const lejant = items => `<div class="legend">${items.map(([k, t]) => `<span><i class="sw sw-${k}"></i>${t}</span>`).join('')}</div>`;
  const sekil = i => `<div class="fig" data-sekil="${i}"></div>`;

  // Bir bağlamdan model örnekle (gösterim birimleriyle)
  function model(c, o = {}) {
    let B = E.birimSec(c, o.sabit);
    if (o.el) { // elle hesaba uygun birim: sayılar küçük kalsın
      const ad = [];
      c.x.u.forEach(ux => c.y.u.forEach(uy => {
        const xm = c.xr[1] / ux[1], ym = Math.abs(E.mean(c.b0) + E.mean(c.b1) * c.xr[1]) / uy[1];
        if (xm <= 1000 && ym <= 5000 && xm >= 1) ad.push({ ux: ux[0], kx: ux[1], uy: uy[0], ky: uy[1] });
      }));
      if (ad.length) B = pick(ad);
    }
    const b1b = pick(c.b1), b0b = pick(c.b0);
    return { c, ...B, b1b, b0b, b1: rnd(b1b * B.kx / B.ky, 9), b0: rnd(b0b / B.ky, 9), cer: pick(c.cer), y: c.y.ad, x: c.x.ad, yY: !!c.y.yuzde, yX: !!c.x.yuzde };
  }
  const xDeg = m => E.birDeg(m.ux, m.yX);           // "saat", "yüzde puan"
  const yMik = (m, v, d = 6) => E.miktar(v, m.uy, m.yY, d);
  const xMik = (m, v, d = 6) => E.miktar(v, m.ux, m.yX, d);
  const duz = (v, u, d = 4) => u === 'yüzde' ? `yüzde ${f(v, d)}` : `${f(v, d)} ${u}`;  // düzey (değişme değil)
  const birimNot = m => `<p class="birim">${up(m.y)}: ${m.uy}; ${low(m.x)}: ${m.ux}.</p>`;
  const denklem = (m, b0, b1, harf) => harf ? `Ŷ = ${neg(b0, 6)} ${sg(b1)} ${k6(Math.abs(b1))} · X` : `Tahmini ${low(m.y)} = ${neg(b0, 6)} ${sg(b1)} ${k6(Math.abs(b1))} · ${low(m.x)}`;
  const harfNot = m => `<p class="birim">Y: ${low(m.y)} (${m.uy}); X: ${low(m.x)} (${m.ux}).</p>`;
  const egimCumle = (m, b1) => `${up(m.x)} 1 ${xDeg(m)} arttığında ${low(m.y)} ortalama ${yMik(m, Math.abs(b1))} ${b1 < 0 ? 'azalır' : 'artar'}.`;
  const sabitCumle = (m, b0) => `${m.c.sifir} beklenen ${low(m.y)} değeri ${yMik(m, b0)} olarak tahmin edilir.`;
  const modelKutusu = (m, b0, b1, ek) => {
    const harf = Math.random() < 0.35;
    return `<p class="eq">${denklem(m, b0, b1, harf)}</p>${harf ? harfNot(m) : birimNot(m)}${ek ? `<p class="birim">${ek}</p>` : ''}`;
  };

  function xsUret(xr, n = 5) {
    const vals = []; for (let v = xr[0]; v <= xr[1] + 1e-9; v += xr[2]) vals.push(rnd(v, 6));
    for (let t = 0; t < 400; t++) { const xs = sample(vals, n).sort((a, b) => a - b); const mm = mean(xs); if (Math.abs(mm / xr[2] - Math.round(mm / xr[2])) < 1e-9) return xs; }
    return null;
  }
  function ortogonalHata(xs, es) {
    const mx = mean(xs), d = xs.map(x => x - mx);
    for (let t = 0; t < 8000; t++) {
      const e = xs.map(() => rint(-3, 3));
      if (sum(e) !== 0) continue;
      if (Math.abs(sum(e.map((v, i) => v * d[i]))) > 1e-9) continue;
      if (sum(e.map(v => v * v)) < 4) continue;
      return e.map(v => v * es);
    }
    return null;
  }
  // Basit regresyon verisi: tahmin katsayıları tam olarak modelin katsayıları çıkar
  function veriUret(c, n = 5, mo = {}) {
    for (let t = 0; t < 80; t++) {
      const xb = xsUret(c.xr, n); if (!xb) continue;
      const e = ortogonalHata(xb, c.es); if (!e) continue;
      const m = model(c, mo);
      const yb = xb.map((x, i) => m.b0b + m.b1b * x + e[i]);
      if (c.pos && Math.min(...yb) <= 0) continue;
      const xs = xb.map(x => rnd(x / m.kx, 6)), ys = yb.map(y => rnd(y / m.ky, 6));
      const o = E.ols(xs.map((x, i) => [x, ys[i]]));
      if (o.r2 < 0.3 || o.r2 > 0.995) continue;
      return { m, xs, ys, o, pts: xs.map((x, i) => [x, ys[i]]) };
    }
    return null;
  }

  /* ================= VERİ TÜRLERİ ================= */
  G.veri = function () {
    const U = [{ b: '81 il', d: 'işsizlik oranları' }, { b: 'Borsa İstanbul’da işlem gören 40 şirket', d: 'net kâr marjları' }, { b: '30 Avrupa ülkesi', d: 'enflasyon oranları' }, { b: '25 banka', d: 'mevduat faiz oranları' }, { b: 'Muğla’daki 60 otel', d: 'doluluk oranları' }, { b: '200 üniversite öğrencisi', d: 'aylık harcamaları' }, { b: '45 tarla', d: 'dekar başına verimleri' }];
    const N = ['yıllık enflasyon oranı', 'yıllık büyüme oranı', 'aylık işsizlik oranı', 'yıllık ihracat tutarı', 'aylık konut satış sayısı', 'günlük dolar kuru'];
    const S = ['hane bütçe anketi', 'gelir ve yaşam koşulları anketi', 'tüketici güven anketi'];
    const y1 = rint(2005, 2014), y2 = y1 + rint(6, 11), y0 = rint(2018, 2025);
    const [u1, u2, u3] = sample(U, 3);
    const sen = {
      yatay: { t: `${y0} yılında ${u1.b} için ${u1.d}`, n: 'Tek bir zaman noktasında çok sayıda birim gözleniyor: yalnız birim boyutu var. Bu yatay kesit verisidir.' },
      zaman: { t: `${y1}–${y2} döneminde Türkiye’nin ${pick(N)}`, n: 'Tek bir birim (Türkiye) zaman içinde izleniyor: yalnız zaman boyutu var. Bu zaman serisi verisidir.' },
      panel: { t: `${y1}–${y2} döneminde aynı ${u2.b} için her yıla ait ${u2.d}`, n: 'Aynı birimler her yıl yeniden gözleniyor: hem birim hem zaman boyutu var. Bu panel verisidir.' },
      havuz: { t: `${y1} ve ${y2} yıllarında, her yıl farklı hanelerle yapılan ${pick(S)} sonuçları`, n: 'İki farklı yıl var ama her yıl farklı haneler gözleniyor. Aynı birim izlenmediği için panel değildir; bu havuzlanmış (birleştirilmiş) yatay kesit verisidir.' }
    };
    const ad = { yatay: 'yatay kesit', zaman: 'zaman serisi', panel: 'panel' };
    const isim = { yatay: 'Yatay kesit verisi', zaman: 'Zaman serisi verisi', panel: 'Panel veri', havuz: 'Havuzlanmış (birleştirilmiş) yatay kesit verisi' };
    const tanimT = { yatay: 'Yatay kesit: tek bir zamanda çok sayıda birim gözlenir.', zaman: 'Zaman serisi: tek bir birim zaman içinde izlenir.', panel: 'Panel: aynı birimler birden çok dönemde yeniden gözlenir.', havuz: 'Havuzlanmış yatay kesit: birden çok dönem vardır ama her dönemde farklı birimler gözlenir.' };
    const adimlar = son => [{ b: 'Önce iki soruyu sorun', h: '1) Birden çok birim (il, şirket, ülke, hane) var mı? 2) Birden çok zaman noktası var mı?' },
      { b: 'Karar tablosu', h: tablo(['', 'Tek zaman', 'Çok zaman'], [['Çok birim', 'Yatay kesit', 'Panel (aynı birimler) ya da havuzlanmış yatay kesit (farklı birimler)'], ['Tek birim', 'Tek gözlem', 'Zaman serisi']]) },
      { b: 'Sonuç', h: son }];
    const v = Math.random();
    if (v < 0.35) {
      const hedef = pick(['yatay', 'zaman', 'panel']);
      const yan = ['yatay', 'zaman', 'panel', 'havuz'].filter(k => k !== hedef).map(k => ({ t: up(sen[k].t), n: sen[k].n, y: 'Veri boyutlarını karıştırma' }));
      const ek = hedef === 'yatay' ? { t: `${up(y0 + '')} yılında ${u3.b} için ${u3.d} ile aynı birimlerin ${y0 + 1} yılı değerleri`, n: 'İki yıl boyunca aynı birimler izleniyor: bu panel verisidir.', y: 'Veri boyutlarını karıştırma' } : { t: `${y0} yılında ${u3.b} için ${u3.d}`, n: 'Tek bir yıl, çok sayıda birim: bu yatay kesit verisidir.', y: 'Veri boyutlarını karıştırma' };
      return { konu: 'veri', kok: `<p>Aşağıdakilerden hangisi <b>${ad[hedef]}</b> verisine örnektir?</p>`, secenek: E.opts({ t: up(sen[hedef].t), n: sen[hedef].n }, [...yan, ek]), adim: adimlar(sen[hedef].n), olcer: 'Veri türünü ezberlenmiş örnekten değil, birim ve zaman boyutlarını ayırarak tanıyabilme.' };
    }
    if (v < 0.65) {
      // modelin anlatımından veri türü
      const c = pick(E.CTX); const cer = pick(c.cer); const m = model(c);
      const tur = cer.tur;
      const all = Object.keys(isim).filter(k => k !== tur).map(k => ({ t: isim[k], n: tanimT[k] + ' Sorudaki veri bu yapıda değil.', y: 'Veri boyutlarını karıştırma' }));
      return { konu: 'veri', kok: `<p>Bir araştırmacı ${low(m.x)} ile ${low(m.y)} arasındaki ilişkiyi incelemek için şu veriyi kullanmıştır: <b>${cer.t}</b>.</p><p>Her gözlem bir <b>${c.birim}</b> düzeyindedir. Kullanılan veri türü hangisidir?</p>`,
        secenek: E.opts({ t: isim[tur], n: tanimT[tur] }, [...all, { t: 'Nitel veri', n: 'Değişkenler sayısal ölçülüyor; nitel değil. Ayrıca nitel ya da nicel olmak ölçüm düzeyidir, veri türü değildir.', y: 'Veri türü ile ölçüm düzeyini karıştırma' }]),
        adim: adimlar(tanimT[tur]), olcer: 'Bir model anlatımından gözlem biriminin ve zaman boyutunun ne olduğunu çıkarabilme.' };
    }
    const k = pick(['yatay', 'zaman', 'panel', 'havuz']);
    const all = Object.keys(isim).filter(j => j !== k).map(j => ({ t: isim[j], n: tanimT[j] + ' Sorudaki veri bu yapıda değil.', y: 'Veri boyutlarını karıştırma' }));
    return { konu: 'veri', kok: `<p>Bir araştırmacı şu veri setini derlemiştir:</p><p class="alinti">${up(sen[k].t)}</p><p>Bu veri setinin türü nedir?</p>`,
      secenek: E.opts({ t: isim[k], n: sen[k].n }, [...all, { t: 'Nitel veri', n: 'Değişkenler sayısal ölçülüyor; nitel değil.', y: 'Veri türü ile ölçüm düzeyini karıştırma' }]),
      adim: adimlar(sen[k].n), olcer: 'Birim ve zaman boyutunu ayırt ederek veri türünü belirleyebilme.' };
  };

  /* ================= TEMEL KAVRAMLAR ================= */
  G.kavram = function () {
    const stokO = ['31 Aralık itibarıyla banka mevduatı', 'yıl sonu nüfusu', 'bir şirketin yıl sonundaki borç stoku', 'bir hanenin sahip olduğu toplam servet', 'ay sonundaki işsiz sayısı', 'yıl sonundaki konut stoku', 'Merkez Bankası’nın ay sonu döviz rezervi'];
    const akimO = ['bir yıl içindeki ihracat', 'aylık gelir', 'yıllık yatırım harcaması', 'bir çeyrekte üretilen toplam mal ve hizmet', 'günlük satış miktarı', 'bir ay içindeki tüketim harcaması', 'yıl içinde doğan bebek sayısı'];
    const v = Math.random();
    if (v < 0.3) {
      const hedef = pick(['stok', 'akım']);
      const dog = hedef === 'stok' ? pick(stokO) : pick(akimO);
      const yan = sample(hedef === 'stok' ? akimO : stokO, 4).map(t => ({ t: up(t), n: `Bu bir ${hedef === 'stok' ? 'akım' : 'stok'} değişkendir: ${hedef === 'stok' ? 'bir dönem boyunca' : 'belirli bir anda'} ölçülür.`, y: 'Stok ile akımı karıştırma' }));
      return { konu: 'kavram', kok: `<p>Aşağıdakilerden hangisi <b>${hedef}</b> değişkendir?</p>`,
        secenek: E.opts({ t: up(dog), n: hedef === 'stok' ? 'Belirli bir anda ölçülür: stok.' : 'Bir dönem boyunca ölçülür: akım.' }, yan),
        adim: [{ b: 'Tek soru sorun', h: 'Bu büyüklüğü ölçerken bir <b>tarih</b> mi (31 Aralık itibarıyla) yoksa bir <b>süre</b> mi (bir yıl içinde) söylüyorum?' }, { b: 'Kural', h: 'Tarih → stok (havuzdaki su). Süre → akım (musluktan akan su).' }],
        olcer: 'Stok ve akım ayrımını ölçüm zamanının mantığından çıkarabilme.' };
    }
    if (v < 0.55) {
      // model ögelerini tanıma: tüketim fonksiyonu sorusu
      const c = pick(E.CTX); const m = model(c); const n = m.cer.n; const r2 = pick([0.38, 0.47, 0.56, 0.64, 0.73, 0.81]);
      const ogeler = { b0: [E.B0 + ` = ${k6(m.b0)}`, 'Sabit terim (otonom kısım): açıklayıcı değişken sıfırken beklenen değer'], b1: [E.B1 + ` = ${k6(m.b1)}`, 'Eğim: açıklayıcı değişken 1 birim artınca bağımlı değişkendeki ortalama değişme'], r2: [`R² = ${fd(r2, 2)}`, 'Belirlilik katsayısı: açıklanan değişimin oranı'], n: [`n = ${n}`, 'Örneklemdeki gözlem sayısı'], u: ['û', 'Kalıntı: gözlenen değer ile tahmin arasındaki fark'] };
      const hedef = pick(['b0', 'b1', 'r2', 'n']);
      const soruT = { b0: `${m.c.sifir} beklenen ${low(m.y)} değerini`, b1: `${low(m.x)} 1 ${xDeg(m)} arttığında ${low(m.y)} değerindeki ortalama değişmeyi`, r2: `${low(m.y)} değerlerindeki değişimin ne kadarının ${low(m.x)} ile açıklandığını`, n: 'modelin kaç birimden oluşan veriyle tahmin edildiğini' }[hedef];
      const all = Object.keys(ogeler).filter(k => k !== hedef).map(k => ({ t: ogeler[k][0], n: ogeler[k][1] + '.', y: 'Model ögelerini karıştırma' }));
      return { konu: 'kavram', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${modelKutusu(m, m.b0, m.b1, `n = ${n}, R² = ${fd(r2, 2)}`)}<p>Bu çıktıda ${soruT} gösteren öge hangisidir?</p>`,
        secenek: E.opts({ t: ogeler[hedef][0], n: ogeler[hedef][1] + '.' }, [...all, { t: `R² = ${fd(r2, 2)} ve ${E.B1} birlikte`, n: 'Tek bir öge yeterli.', y: 'Model ögelerini karıştırma' }]),
        adim: Object.keys(ogeler).map(k => ({ b: ogeler[k][0], h: ogeler[k][1] + (k === hedef ? ' <span class="hl">← aranan</span>' : '') })),
        olcer: 'Bir regresyon çıktısındaki her sayının neyi anlattığını bilme.' };
    }
    const D = {
      stok: { ad: 'Stok', t: () => `Belirli bir anda ölçülen büyüklük (örneğin ${pick(stokO)})`, es: 'akim' },
      akim: { ad: 'Akım', t: () => `Belirli bir dönem boyunca ölçülen büyüklük (örneğin ${pick(akimO)})`, es: 'stok' },
      nitel: { ad: 'Nitel', t: () => `Sayısal olarak ölçülemeyen, nitelik bildiren veri (örneğin ${pick(['cinsiyet', 'medeni durum', 'meslek', 'doğum yeri'])})`, es: 'nicel' },
      nicel: { ad: 'Nicel', t: () => `Sayısal olarak ölçülebilen veri (örneğin ${pick(['yaş', 'gelir', 'boy', 'faiz oranı'])})`, es: 'nitel' },
      hata: { ad: 'Hata terimi (u)', t: () => 'Modelde yer almayan ama bağımlı değişkeni etkileyen gözlenemeyen etkenlerin tümü', es: 'kalinti' },
      kalinti: { ad: 'Kalıntı (û)', t: () => 'Gözlenen değer ile tahmin edilen değer arasındaki fark', es: 'hata' },
      bagimsiz: { ad: 'Bağımsız değişken', t: () => 'Bağımlı değişkendeki değişimi açıklamak için modele konan değişken', es: 'bagimli' },
      bagimli: { ad: 'Bağımlı değişken', t: () => 'Modelde davranışı açıklanmak istenen değişken', es: 'bagimsiz' },
      sabit: { ad: 'Sabit parametre (β<sub>0</sub>)', t: () => 'Bütün açıklayıcı değişkenler sıfırken bağımlı değişkenin beklenen değeri', es: 'egim' },
      egim: { ad: 'Eğim parametresi (β<sub>1</sub>)', t: () => 'Açıklayıcı değişken bir birim arttığında bağımlı değişkendeki ortalama değişme', es: 'sabit' }
    };
    let keys;
    do { keys = sample(Object.keys(D), 4); } while (!keys.some(k => keys.includes(D[k].es)));
    const tanim = keys.map(k => D[k].t()); const dogru = keys.map(k => D[k].ad);
    const sade = s => s.replace(/<[^>]+>/g, '');
    const yanlis = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (D[keys[i]].es === keys[j]) { const s = dogru.slice();[s[i], s[j]] = [s[j], s[i]]; yanlis.push({ t: s.join(' – '), n: `${sade(D[keys[i]].ad)} ile ${sade(D[keys[j]].ad)} yer değiştirmiş.`, y: 'Birbirine yakın kavramları karıştırma' }); }
    keys.forEach((k, i) => { const e = D[k].es; if (!keys.includes(e)) { const s = dogru.slice(); s[i] = D[e].ad; yanlis.push({ t: s.join(' – '), n: `${RN[i]}. tanım ${sade(D[e].ad)} değil, ${sade(D[k].ad)} kavramına aittir.`, y: 'Birbirine yakın kavramları karıştırma' }); } });
    const fill = () => { const s = shuffle(dogru); return s.join(' – ') === dogru.join(' – ') ? null : { t: s.join(' – '), n: 'Sıralama tanımlarla eşleşmiyor.', y: 'Birbirine yakın kavramları karıştırma' }; };
    return { konu: 'kavram', kok: `${onermeListe(tanim.map(t => ({ t })))}<p>Yukarıdaki tanımlara karşılık gelen kavramların doğru sırayla verildiği seçenek hangisidir?</p>`,
      secenek: E.opts({ t: dogru.join(' – '), n: 'Doğru.' }, shuffle(yanlis), fill),
      adim: keys.map((k, i) => ({ b: `${RN[i]}. tanım`, h: `${tanim[i]} → <span class="hl">${D[k].ad}</span>` })),
      olcer: 'Birbirine çok yakın kavramları (stok ve akım, hata terimi ve kalıntı, sabit ve eğim) tanımlarından ayırt edebilme.' };
  };

  /* ================= ÖNERME SORULARI (havuzdan) ================= */
  function grupSec(pool, k, kosul) {
    for (let t = 0; t < 400; t++) {
      const s = sample(pool, k); const gs = s.map(x => x.g).filter(Boolean);
      if (new Set(gs).size !== gs.length) continue;
      if (kosul && !kosul(s)) continue;
      return s;
    }
    return null;
  }
  function onermeSorusu(konu, pool, baslik, olcer, bicim) {
    const v = bicim || pick(['uc', 'uc', 'tek', 'dy']);
    if (v === 'uc') {
      const s = grupSec(pool, 3, s => s.some(x => x.d) && (!s.every(x => x.d) || Math.random() < 0.3));
      return { konu, kok: `${onermeListe(s)}<p>${baslik} ile ilgili yukarıdaki ifadelerden hangileri doğrudur?</p>`,
        secenek: E.onermeOpts(s.map(x => !!x.d)), adim: s.map((x, i) => ({ b: `${RN[i]}. ifade: ${x.d ? 'doğru' : 'yanlış'}`, h: x.n })), olcer };
    }
    if (v === 'dy') {
      const den = s => { const k = s.filter(x => x.d).length; return k >= 2 && k <= s.length - 2; };
      const s = grupSec(pool, 5, den) || grupSec(pool, 4, den) || grupSec(pool, 4, s => s.some(x => x.d) && s.some(x => !x.d));
      return { konu, kok: `<p>${baslik} ile ilgili aşağıdaki ifadelerin her birini doğru ya da yanlış olarak işaretleyiniz.</p>`,
        dy: s.map(x => ({ t: x.t, d: !!x.d, n: x.n, y: 'Kavramsal yanılgı' })), adim: s.map((x, i) => ({ b: `${i + 1}. ifade: ${x.d ? 'doğru' : 'yanlış'}`, h: x.n })), olcer };
    }
    const yanlisMi = Math.random() < 0.5;
    const hedef = pool.filter(x => !!x.d !== yanlisMi);
    let c, rest;
    for (let t = 0; t < 300; t++) {
      c = pick(hedef);
      rest = grupSec(pool.filter(x => !!x.d === yanlisMi && (!x.g || x.g !== c.g)), 4);
      if (rest) break;
    }
    if (!rest) return onermeSorusu(konu, pool, baslik, olcer, 'uc');
    return { konu, kok: `<p>${baslik} ile ilgili aşağıdaki ifadelerden hangisi <b>${yanlisMi ? 'yanlıştır' : 'doğrudur'}</b>?</p>`,
      secenek: E.opts({ t: c.t, n: c.n }, rest.map(x => ({ t: x.t, n: (x.d ? 'Bu ifade doğrudur: ' : 'Bu ifade yanlıştır: ') + x.n, y: 'Kavramsal yanılgı' }))),
      adim: [{ b: 'Aranan', h: `Soruda <b>${yanlisMi ? 'yanlış' : 'doğru'}</b> olan ifade isteniyor. Her şıkkı ayrı ayrı sınayın.` }, ...[c, ...rest].map(x => ({ b: (x.d ? 'Doğru: ' : 'Yanlış: ') + x.t, h: x.n }))],
      olcer };
  }
  G.r2 = () => Math.random() < 0.4 ? G.r2sezgi() : onermeSorusu('r2', E.HAVUZ.r2, 'Belirlilik katsayısı (R²)', 'Her ifadeyi ayrı ayrı sınayıp gerekçelendirebilme; tek doğruyu ezbere tanımak yetmez.');
  G.ols = () => onermeSorusu('ols', E.HAVUZ.ols, 'Sıradan en küçük kareler yöntemi', 'Yöntemin neyi en küçük yaptığını ve tahmin doğrusunun özelliklerini ayırt edebilme.');
  G.tanim = () => onermeSorusu('tanim', E.HAVUZ.tanim, 'Ekonometri, regresyon ve korelasyon', 'Ekonometrinin amacını ve regresyon ile korelasyonun farkını sezebilme.');
  G.varsayim = () => onermeSorusu('varsayim', E.HAVUZ.varsayim, 'Basit regresyon modelinin varsayımları', 'Varsayımları ihlalleriyle karıştırmadan tanıyabilme.');
  G.gm = () => Math.random() < 0.35 ? G.sapma() : onermeSorusu('gm', E.HAVUZ.gm, 'Gauss – Markov varsayımları ve ihlalleri', 'Hangi ihlalin sapma, hangisinin yalnız varyans sorunu yarattığını ayırt edebilme.');
  G.ilgisiz = function () {
    const pool = E.HAVUZ.ilgisiz;
    if (Math.random() < 0.4) { const s = birDogru(pool); return { konu: 'ilgisiz', kok: `<p>Bir regresyon modeline bağımlı değişkeni etkilemeyen (ilgisiz) bir açıklayıcı değişken ekleniyor.</p>${onermeListe(s)}<p>Bu eklemenin olası sonuçları hangileridir?</p>`, secenek: E.onermeOpts(s.map(x => !!x.d)), adim: s.map((x, i) => ({ b: `${RN[i]}. ${x.d ? 'olabilir' : 'olmaz'}`, h: x.n })), olcer: 'İlgisiz değişkenin sapma değil verimsizlik yarattığını bilme.' }; }
    const yolAcmaz = Math.random() < 0.6;
    const c = pick(pool.filter(x => !!x.d !== yolAcmaz)); const rest = sample(pool.filter(x => !!x.d === yolAcmaz), 4);
    return { konu: 'ilgisiz', kok: yolAcmaz ? '<p>Bir regresyon modeline ilgisiz (bağımlı değişkeni etkilemeyen) bir açıklayıcı değişken eklemek aşağıdakilerden hangisine <b>yol açmaz</b>?</p>' : '<p>Bir regresyon modeline ilgisiz (bağımlı değişkeni etkilemeyen) bir açıklayıcı değişken eklemenin olası sonucu aşağıdakilerden hangisidir?</p>',
      secenek: E.opts({ t: c.t, n: c.n }, rest.map(x => ({ t: x.t, n: x.n, y: 'İlgisiz değişkenin etkisini karıştırma' }))),
      adim: [c, ...rest].map(x => ({ b: (x.d ? 'Olabilir: ' : 'Olmaz: ') + x.t, h: x.n })), olcer: 'İlgisiz değişkenin sapma değil verimsizlik yarattığını bilme.' };
  };
  G.sapma = function () {
    const s = birDogru(E.SAPMA);
    return { konu: 'gm', kok: `<p>Aşağıdakilerden hangileri sıradan en küçük kareler eğim tahmincisini <b>sapmalı</b> yapabilir?</p>${onermeListe(s)}`,
      secenek: E.onermeOpts(s.map(x => !!x.d)), adim: s.map((x, i) => ({ b: `${RN[i]}. ${x.d ? 'sapma yaratır' : 'sapma yaratmaz'}`, h: x.n })).concat([{ b: 'Ölçüt', h: 'Sapma, hata teriminin açıklayıcı değişkenle ilişkili olmasından doğar. Varyansı büyüten ya da standart hataları bozan durumlar sapma yaratmaz.' }]),
      olcer: 'Sapma ile verimsizliği birbirinden ayırabilme.' };
  };

  /* ================= MODEL ÇIKTISINDAN ÖNERMELER ================= */
  function ciktiHavuzu(m, n, r2) {
    const c = m.c, b1 = m.b1, b0 = m.b0, ab = Math.abs(b1);
    const yon = b1 < 0 ? 'azalır' : 'artar', ters = b1 < 0 ? 'artar' : 'azalır';
    const dx = c.xr[2] / m.kx * pick([2, 3, 4]);
    const fark = b1 * dx; const r = Math.sign(b1) * Math.sqrt(r2);
    const P = (g, d, t, nn) => ({ g, d, t, n: nn });
    const L = [
      P('egim', 1, egimCumle(m, b1), 'Eğim, açıklayıcı değişkendeki bir birimlik artışın bağımlı değişkende yarattığı ortalama değişmedir.'),
      P('egim', 0, `${up(m.y)} 1 ${E.birDeg(m.uy, m.yY)} arttığında ${low(m.x)} ortalama ${xMik(m, ab)} ${yon}.`, 'Roller ters çevrilmiş: eşitliğin solundaki değişken açıklanandır.'),
      P('egim', 0, `${up(m.x)} 1 ${xDeg(m)} arttığında ${low(m.y)} ortalama ${yMik(m, ab)} ${ters}.`, 'Yön ters: eğimin işaretine bakın.'),
      P('fark', 1, `${up(m.x)} değeri ${xMik(m, dx, 4)} daha yüksek olan bir ${c.birim} için tahmini ${low(m.y)} ${yMik(m, Math.abs(fark))} daha ${fark < 0 ? 'düşüktür' : 'yüksektir'}.`, `ΔŶ = β̂₁ · ΔX = ${k6(b1)} · ${f(dx, 4)} = ${k6(fark)}.`),
      P('fark', 0, `${up(m.x)} değeri ${xMik(m, dx, 4)} daha yüksek olan bir ${c.birim} için tahmini ${low(m.y)} ${yMik(m, Math.abs(fark + b0))} daha ${fark + b0 < 0 ? 'düşüktür' : 'yüksektir'}.`, `İki gözlem arasındaki farkta sabit terim birbirini götürür: fark yalnız β̂₁ · ΔX = ${k6(fark)}.`),
      P('r', b1 > 0 ? 1 : 0, `${up(m.x)} ile ${low(m.y)} arasındaki korelasyon katsayısı +${fd(Math.sqrt(r2), 2)} civarındadır.`, b1 > 0 ? `Basit regresyonda |r| = √R² = ${fd(Math.sqrt(r2), 2)}; eğim pozitif olduğundan r da pozitiftir.` : `|r| = √R² = ${fd(Math.sqrt(r2), 2)} doğru, ama eğim negatif olduğundan r de negatiftir: r = ${fd(r, 2)}.`),
      P('r', b1 < 0 ? 1 : 0, `${up(m.x)} ile ${low(m.y)} arasındaki korelasyon katsayısı −${fd(Math.sqrt(r2), 2)} civarındadır.`, b1 < 0 ? `|r| = √R² ve eğim negatif: r = ${fd(r, 2)}.` : `Eğim pozitif olduğundan r de pozitiftir: r = +${fd(Math.sqrt(r2), 2)}.`),
      P('r2', 1, `${up(m.y)} değerlerindeki değişimin yaklaşık yüzde ${E.ek(f(r2 * 100, 0), 'i')} ${low(m.x)} ile açıklanmaktadır.`, 'R², bağımlı değişkendeki toplam değişimin açıklanan oranıdır.'),
      P('r2', 0, `Gözlemlerin yaklaşık yüzde ${E.ek(f(r2 * 100, 0), 'i')} tahmin edilen doğrunun tam üzerinde yer alır.`, 'R² gözlemlerin kaçının doğru üzerinde olduğunu söylemez; değişimin açıklanan oranıdır.'),
      P('r2', 0, `Gözlemlerin yaklaşık yüzde ${E.ek(f(r2 * 100, 0), 'i')} tahmin doğrusunun tam üzerinde yer almaktadır.`, 'R², gözlemlerin doğru üzerinde bulunma oranı değil, bağımlı değişkendeki değişimin açıklanan oranıdır.'),
      P('kkt', 1, `Kalıntı kareleri toplamının toplam kareler toplamına oranı (KKT / TKT) ${E.ek(fd(1 - r2, 2), 'dir')}.`, `KKT / TKT = 1 − R² = ${fd(1 - r2, 2)}.`),
      P('kkt', 0, `Açıklanan kareler toplamının toplam kareler toplamına oranı (AKT / TKT) ${E.ek(fd(1 - r2, 2), 'dir')}.`, `AKT / TKT = R² = ${fd(r2, 2)}; ${fd(1 - r2, 2)} açıklanamayan orandır.`),
      P('hata', 1, `${up(m.y)} değişiminin yaklaşık yüzde ${E.ek(f((1 - r2) * 100, 0), 'i')} modelde yer almayan etkenlerden (hata teriminden) kaynaklanır.`, '1 − R² açıklanamayan orandır; bu kısım hata teriminde toplanan etkenlere aittir.'),
      P('hata', 0, `R² = ${fd(r2, 2)} gibi bir değer, eğim tahmininin sapmalı olduğunu gösterir.`, 'R² uyumu ölçer; sapma, hata teriminin açıklayıcı değişkenle ilişkili olup olmadığına bağlıdır.'),
      P('n', 1, `n = ${n}, modelin tahmininde kullanılan ${c.birim} sayısıdır.`, 'n gözlem sayısıdır.'),
      P('n', 0, `n = ${n}, modeldeki açıklayıcı değişken sayısıdır.`, 'Basit regresyonda tek açıklayıcı değişken vardır; n gözlem sayısıdır.'),
      P('kuram', (Math.sign(b1) === c.bek) ? 1 : 0, `Eğimin işareti iktisadi beklentiyle uyumludur.`, c.kuram + (Math.sign(b1) === c.bek ? ' Tahmin edilen işaret de bu yönde.' : ' Tahmin edilen işaret bu beklentiyle çelişiyor.')),
      P('sabit', 0, `${E.B0} = ${k6(b0)}, ${low(m.x)} 1 ${xDeg(m)} arttığında ${low(m.y)} değerindeki ortalama değişmedir.`, 'Bu eğimin tanımıdır; sabit terim açıklayıcı değişken sıfırken beklenen değerdir.')
    ];
    if (c.sifirOk) L.push(P('sabit', 1, `${E.B0} = ${k6(b0)}, ${low(c.sifir)} beklenen ${low(m.y)} değeridir.`, c.sifirNot));
    else L.push(P('sabit', 1, `${E.B0} tek başına anlamlı bir iktisadi yorum taşımaz; doğrunun yüksekliğini ayarlar.`, c.sifirNot));
    return L;
  }
  G.cikti = function () {
    const c = pick(E.CTX); const m = model(c); const n = m.cer.n; const r2 = pick([0.18, 0.27, 0.36, 0.49, 0.64, 0.72, 0.81]);
    const pool = ciktiHavuzu(m, n, r2);
    const q = onermeSorusu('cikti', pool, 'Bu model', 'Bir regresyon çıktısının bütün parçalarını (eğim, sabit, R², n, işaret) birlikte ve birimleriyle okuyabilme.');
    q.kok = `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${modelKutusu(m, m.b0, m.b1, `n = ${n}, R² = ${fd(r2, 2)}`)}` + q.kok.replace('Bu model ile ilgili', 'Bu model ile ilgili');
    return q;
  };

  /* ================= KOVARYANS VE KORELASYON ================= */
  G.kovkor = function () {
    const P = [['Enflasyon oranı', 'İşsizlik oranı', -1, 'yüzde', 'yüzde'], ['Reklam harcaması', 'Satış', 1, 'bin ₺', 'bin adet'], ['Ders çalışma süresi', 'Sınav notu', 1, 'saat', 'puan'], ['Faiz oranı', 'Kredi talebi', -1, 'yüzde', 'milyar ₺'], ['Hava sıcaklığı', 'Doğalgaz tüketimi', -1, 'derece', 'yüz metreküp'], ['Gelir', 'Tasarruf', 1, 'bin ₺', 'bin ₺'], ['Günlük sigara sayısı', 'Akciğer kapasitesi', -1, 'adet', 'litre']];
    for (let t = 0; t < 500; t++) {
      const p = pick(P); const n = pick([5, 5, 6]);
      const xs = Array.from({ length: n }, () => rint(1, 9)), ys = Array.from({ length: n }, () => rint(1, 12));
      if (sum(xs) % n || sum(ys) % n) continue;
      const mx = mean(xs), my = mean(ys); let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; });
      if (!sxx || !syy) continue; const r = sxy / Math.sqrt(sxx * syy);
      if (Math.sign(r) !== p[2] || Math.abs(r) < 0.45 || Math.abs(r) > 0.97) continue;
      const cov = sxy / (n - 1); const korMu = Math.random() < 0.5;
      const tab = tablo(['Gözlem', ...xs.map((_, i) => i + 1)], [[`${p[0]} (X, ${p[3]})`, ...xs], [`${p[1]} (Y, ${p[4]})`, ...ys]]);
      const dev = tablo(['X − X̄', 'Y − Ȳ', '(X − X̄)(Y − Ȳ)', '(X − X̄)²', '(Y − Ȳ)²'], xs.map((x, i) => [f(x - mx), f(ys[i] - my), f((x - mx) * (ys[i] - my)), f((x - mx) ** 2), f((ys[i] - my) ** 2)]), ['0', '0', f(sxy), f(sxx), f(syy)]);
      const adim = [{ b: 'Ortalamalar', h: `<span class="f">X̄ = ${sum(xs)} / ${n} = ${f(mx)}, Ȳ = ${sum(ys)} / ${n} = ${f(my)}</span>` }, { b: 'Sapmalar ve çarpımlar', h: dev },
        { b: 'Kovaryans', h: `<span class="f">Kov(X, Y) = Σ(X − X̄)(Y − Ȳ) / (n − 1) = ${f(sxy)} / ${n - 1} = <span class="hl">${f(cov, 2)}</span></span><br>Birimi (${p[3]} · ${p[4]}): kovaryansın büyüklüğü birimlere bağlıdır.` }];
      if (korMu) adim.push({ b: 'Korelasyon', h: `<span class="f">r = ${f(sxy)} / √(${f(sxx)} · ${f(syy)}) = <span class="hl">${fd(r, 2)}</span></span><br>Birimsizdir; işaret yönü, büyüklük gücü gösterir.` });
      const c = korMu ? r : cov;
      const diag = korMu ? [{ v: cov, m: 'Bu kovaryans. Korelasyon için standart sapmaların çarpımına bölmek gerekir.', y: 'Kovaryans ile korelasyonu karıştırma' }, { v: r * r, m: 'Bu r²; işaret de kayboldu.', y: 'r ile R²’yi karıştırma' }, { v: -r, m: 'İşaret ters. Çarpımların toplamının işaretine bakın.', y: 'İşaret hatası' }]
        : [{ v: sxy / n, m: 'n’ye bölmüşsünüz. Örneklem kovaryansında n − 1’e bölünür.', y: 'n ile n − 1’i karıştırma' }, { v: sxy, m: 'Bu yalnız çarpımlar toplamı; n − 1’e bölmeyi unuttunuz.', y: 'Bölmeyi unutma' }, { v: -cov, m: 'İşaret ters.', y: 'İşaret hatası' }, { v: r, m: 'Bu korelasyon katsayısı.', y: 'Kovaryans ile korelasyonu karıştırma' }];
      return { konu: 'kovkor', kok: `<p>Aşağıda ${n} gözleme ait ${low(p[0])} ve ${low(p[1])} değerleri verilmiştir.</p>${tab}<p>İki değişken arasındaki <b>${korMu ? 'korelasyon katsayısı' : 'örneklem kovaryansı'}</b> kaçtır?</p>`,
        sayi: [{ e: korMu ? 'Korelasyon katsayısı (r)' : 'Kovaryans', c, d: 2, tol: korMu ? 0.01 : 0.02, diag }], adim,
        olcer: 'Kovaryans ile korelasyonun farkını (ölçek ve sınır) ve n − 1 bölmesinin nedenini bilerek hesaplama.' };
    }
  };

  /* ================= KATSAYI HESAPLAMA ================= */
  G.hesap = function () {
    const c = pick(E.CTX); const v = veriUret(c, pick([5, 5, 6]), { el: true }); if (!v) return G.hesap();
    const m = v.m, o = v.o, n = v.xs.length, yh = v.xs.map(x => o.b0 + o.b1 * x);
    if (Math.max(...v.xs.map(Math.abs)) > 1000 || Math.max(...v.ys.map(Math.abs)) > 9999) return G.hesap();
    const XL = `${up(m.x)} (X, ${m.ux})`, YL = `${up(m.y)} (Y, ${m.uy})`;
    const tam = Math.random() < 0.35;
    const bas = [up(c.birim), XL, YL, ...(tam ? ['X − X̄', 'Y − Ȳ', '(X − X̄)(Y − Ȳ)', '(X − X̄)²', '(Y − Ȳ)²'] : [])];
    const sat = v.xs.map((x, i) => [i + 1, f(x, 4), f(v.ys[i], 4), ...(tam ? [f(x - o.mx, 4), f(v.ys[i] - o.my, 4), f((x - o.mx) * (v.ys[i] - o.my), 4), f((x - o.mx) ** 2, 4), f((v.ys[i] - o.my) ** 2, 4)] : [])]);
    const top = ['Toplam', f(sum(v.xs), 4), f(sum(v.ys), 4), ...(tam ? ['0', '0', f(o.sxy, 4), f(o.sxx, 4), f(o.tkt, 4)] : [])];
    const sxyRaw = sum(v.xs.map((x, i) => x * v.ys[i])), sxxRaw = sum(v.xs.map(x => x * x));
    const sayi = [
      { e: `${E.B1} (eğim)`, c: o.b1, d: 4, tol: Math.max(0.0005, Math.abs(o.b1) * 0.005), diag: [{ v: o.sxx / o.sxy, m: 'Pay ile paydayı ters yazdınız: β̂₁ = Σ(X − X̄)(Y − Ȳ) / Σ(X − X̄)².', y: 'Eğim formülünü ters kurma' }, { v: sxyRaw / sxxRaw, m: 'Ortalamadan sapmaları değil ham değerleri kullandınız.', y: 'Sapma yerine ham değer kullanma' }, { v: o.sxy / o.tkt, m: 'Paydada Σ(Y − Ȳ)² değil Σ(X − X̄)² olmalı.', y: 'Eğim formülünü ters kurma' }] },
      { e: `${E.B0} (sabit)`, c: o.b0, d: 4, tol: Math.max(0.001, Math.abs(o.b0) * 0.005), diag: [{ v: o.my + o.b1 * o.mx, m: 'İşaret hatası: β̂₀ = Ȳ − β̂₁X̄.', y: 'Sabit terimde işaret hatası' }, { v: o.mx - o.b1 * o.my, m: 'X̄ ile Ȳ’nin yeri karışmış.', y: 'Ortalamaları karıştırma' }, { v: o.my, m: 'Bu yalnız Ȳ; β̂₁X̄ çıkarılmalı.', y: 'Sabit terimde eksik adım' }] },
      { e: 'KKT (Σû²)', c: o.kkt, d: 4, tol: Math.max(0.001, o.kkt * 0.005), diag: [{ v: o.akt, m: 'Bu AKT. KKT, kalıntıların karelerinin toplamıdır.', y: 'AKT ile KKT’yi karıştırma' }, { v: o.tkt, m: 'Bu TKT.', y: 'Kareler toplamlarını karıştırma' }, { v: 0, m: 'Kalıntıların toplamı sıfırdır ama kareleri toplamı sıfır değildir.', y: 'Σû ile Σû²’yi karıştırma' }] },
      { e: 'R²', c: o.r2, d: 4, tol: 0.005, diag: [{ v: o.kkt / o.tkt, m: 'KKT / TKT açıklanamayan orandır. R² = 1 − KKT / TKT.', y: 'R²’yi KKT / TKT sanma' }, { v: o.akt / o.kkt, m: 'Payda TKT olmalı.', y: 'R² formülünü yanlış kurma' }, { v: Math.sqrt(o.r2), m: 'Bu korelasyonun mutlak değeri; R² onun karesidir.', y: 'r ile R²’yi karıştırma' }] }
    ];
    const adim = [
      { b: '1. Ortalamalar', h: `<span class="f">X̄ = ${f(sum(v.xs), 4)} / ${n} = ${f(o.mx, 4)}, &nbsp; Ȳ = ${f(sum(v.ys), 4)} / ${n} = ${f(o.my, 4)}</span>` },
      { b: '2. Sapmalar tablosu', h: tablo(['X − X̄', 'Y − Ȳ', '(X − X̄)(Y − Ȳ)', '(X − X̄)²'], v.xs.map((x, i) => [f(x - o.mx, 4), f(v.ys[i] - o.my, 4), f((x - o.mx) * (v.ys[i] - o.my), 4), f((x - o.mx) ** 2, 4)]), ['0', '0', f(o.sxy, 4), f(o.sxx, 4)]) },
      { b: '3. Eğim', h: `<span class="f">β̂₁ = ${f(o.sxy, 4)} / ${f(o.sxx, 4)} = <span class="hl">${f(o.b1, 6)}</span></span><br>${egimCumle(m, o.b1)}` },
      { b: '4. Sabit', h: `<span class="f">β̂₀ = Ȳ − β̂₁X̄ = ${f(o.my, 4)} − (${f(o.b1, 6)}) · ${f(o.mx, 4)} = <span class="hl">${f(o.b0, 4)}</span></span><br>${c.sifirOk ? sabitCumle(m, o.b0) : c.sifirNot}` },
      { b: '5. Tahminler ve kalıntılar', h: `${tablo(['Ŷ', 'û = Y − Ŷ', 'û²', '(Ŷ − Ȳ)²'], v.xs.map((x, i) => [f(yh[i], 4), f(v.ys[i] - yh[i], 4), f((v.ys[i] - yh[i]) ** 2, 4), f((yh[i] - o.my) ** 2, 4)]), ['', '0', f(o.kkt, 4), f(o.akt, 4)])}Kontrol: <span class="f">TKT = AKT + KKT → ${f(o.tkt, 4)} = ${f(o.akt, 4)} + ${f(o.kkt, 4)}</span>` },
      { b: '6. Belirlilik katsayısı', h: `<span class="f">R² = AKT / TKT = ${f(o.akt, 4)} / ${f(o.tkt, 4)} = <span class="hl">${f(o.r2, 4)}</span></span><br>${up(m.y)} değerlerindeki değişimin yüzde ${E.ek(f(o.r2 * 100, 1), 'i')} ${low(m.x)} ile açıklanmaktadır.` }
    ];
    return { konu: 'hesap', kok: `<p>${up(m.cer.t)} içinden ${n} ${c.birim} seçilmiştir. Model: <span class="f">${m.y} = β<sub>0</sub> + β<sub>1</sub> · ${low(m.x)} + u</span></p>${tablo(bas, sat, top)}<p>Sıradan en küçük kareler yöntemiyle aşağıdakileri hesaplayınız.</p>`,
      sayi, adim, olcer: 'Formülü uygulamanın ötesinde her ara sonucun (sapma, çarpım, kalıntı) ne anlama geldiğini izleyebilme.' };
  };

  /* ================= ÖZET TABLODAN TAHMİN ================= */
  G.ozet = function () {
    const c = pick(E.CTX); const m = model(c);
    const step = c.xr[2] / m.kx;
    const sxx = pick([40, 50, 80, 100, 200, 400]) * (step * step); const sxy = m.b1 * sxx;
    const mx = rnd((c.xr[0] + c.xr[1]) / 2 / m.kx, 4); const my = m.b0 + m.b1 * mx; const r2 = pick([0.45, 0.5, 0.6, 0.64, 0.72, 0.8]);
    const n = m.cer.n; const syy = m.b1 * m.b1 * sxx / r2; const med = mx + pick([-1, 1]) * step; const sy = Math.sqrt(syy / (n - 1));
    const x0 = rnd(mx + pick([-2, -1, 1, 2]) * step, 6); const y0 = m.b0 + m.b1 * x0;
    const satir = shuffle([['Gözlem sayısı (n)', f(n, 0)], ['Σ(y − ȳ)²', f(syy, 4)], ['x̄', f(mx, 4)], ['Σ(x − x̄)(y − ȳ)', f(sxy, 4)], ['x’in medyanı', f(med, 4)], ['Σ(x − x̄)²', f(sxx, 4)], ['ȳ', f(my, 4)], ['y’nin standart sapması', f(sy, 4)]]);
    const b0m = my - m.b1 * med;
    return { konu: 'tahmin', kok: `<p>Bir analist ${low(m.x)} (x) ile ${low(m.y)} (y) arasındaki ilişkiyi incelemektedir. Veri: ${low(m.cer.t)}.</p>${birimNot(m)}${tablo(['İstatistik', 'Değer'], satir)}<p>Basit regresyon modeline göre ${low(m.x)} <b>${duz(x0, m.ux)}</b> olduğunda tahmini ${low(m.y)} kaç olur?</p>`,
      sayi: [{ e: 'Tahmini ' + low(m.y), c: y0, d: 2, tol: Math.max(0.01, Math.abs(y0) * 0.002), diag: [{ v: b0m + m.b1 * x0, m: 'Sabit terimi hesaplarken ortalama yerine medyanı kullandınız. β̂₀ = ȳ − β̂₁x̄.', y: 'Gereksiz bilgiyi kullanma (medyan)' }, { v: m.b1 * x0, m: 'Sabit terimi eklemeyi unuttunuz.', y: 'Sabit terimi unutma' }, { v: (my - (sxx / sxy) * mx) + (sxx / sxy) * x0, m: 'Eğimi ters hesapladınız: β̂₁ = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)².', y: 'Eğim formülünü ters kurma' }, { v: my + m.b1 * mx + m.b1 * x0, m: 'β̂₀ hesabında işaret hatası.', y: 'Sabit terimde işaret hatası' }] }],
      adim: [{ b: '1. Gerekli bilgileri seçin', h: 'Tahmin için yalnız x̄, ȳ, Σ(x − x̄)(y − ȳ) ve Σ(x − x̄)² gerekir. Gözlem sayısı, medyan, Σ(y − ȳ)² ve standart sapma bu soru için gereksizdir.' },
        { b: '2. Eğim', h: `<span class="f">β̂₁ = ${f(sxy, 4)} / ${f(sxx, 4)} = <span class="hl">${k6(m.b1)}</span></span>` },
        { b: '3. Sabit', h: `<span class="f">β̂₀ = ȳ − β̂₁x̄ = ${f(my, 4)} − (${k6(m.b1)}) · ${f(mx, 4)} = <span class="hl">${k6(m.b0)}</span></span>` },
        { b: '4. Tahmin', h: `<span class="f">${neg(m.b0, 6)} ${sg(m.b1)} ${k6(Math.abs(m.b1))} · ${f(x0, 4)} = <span class="hl">${f(y0, 2)}</span></span> (${m.uy})` }],
      olcer: 'Bir tablodaki gereksiz bilgiyi ayıklayıp yalnız gerekli istatistiklerle modeli kurabilme.' };
  };

  /* ================= KATSAYI YORUMU ================= */
  G.yorum = function () {
    const v = Math.random();
    if (v < 0.18) return G.sira();
    if (v < 0.33) return G.kuram();
    const c = pick(E.CTX); const m = model(c); const n = m.cer.n; const r2 = pick([0.35, 0.44, 0.52, 0.65, 0.71]);
    const kut = modelKutusu(m, m.b0, m.b1, `n = ${n}, R² = ${fd(r2, 2)}`);
    const ab = Math.abs(m.b1);
    if (v < 0.7) {
      // başka birimde sorulmuş yanlış: aynı sayıyı diğer birimle söylemek
      const digerX = c.x.u.find(u => u[0] !== m.ux);
      const birimYanlis = digerX ? { t: `${up(m.x)} 1 ${E.birDeg(digerX[0], m.yX)} arttığında ${low(m.y)} ortalama ${yMik(m, ab)} ${m.b1 < 0 ? 'azalır' : 'artar'}.`, n: `Katsayı ${m.ux} başına ölçülmüş; ${digerX[0]} başına etki ${yMik(m, ab * digerX[1] / m.kx)} olur.`, y: 'Birimi gözden kaçırma' } : null;
      return { konu: 'yorum', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${kut}<p>${E.B1} katsayısının doğru yorumu hangisidir?</p>`,
        secenek: E.opts({ t: egimCumle(m, m.b1), n: 'Eğim, açıklayıcı değişkendeki bir birimlik artışın bağımlı değişkende yarattığı ortalama değişmedir.' }, [
          { t: `${up(m.y)} 1 ${E.birDeg(m.uy, m.yY)} arttığında ${low(m.x)} ortalama ${xMik(m, ab)} ${m.b1 < 0 ? 'azalır' : 'artar'}.`, n: 'Değişkenlerin rolü ters çevrilmiş. Modelde açıklanan değişken ' + low(m.y) + '.', y: 'Bağımlı ve bağımsız değişkeni ters okuma' },
          birimYanlis,
          { t: egimCumle(m, -m.b1), n: 'Yön ters. Katsayının işaretine bakın.', y: 'İşaret hatası' },
          { t: `${up(m.x)} yüzde 1 arttığında ${low(m.y)} ortalama yüzde ${f(ab, 6)} ${m.b1 < 0 ? 'azalır' : 'artar'}.`, n: 'Bu, log-log modelin yorumudur. Burada iki değişken de düzey olarak yer alıyor.', y: 'Düzey ile yüzde yorumunu karıştırma' },
          { t: `${up(m.x)} 1 ${xDeg(m)} arttığında her bir ${c.birim} için ${low(m.y)} istisnasız ${yMik(m, ab)} ${m.b1 < 0 ? 'azalır' : 'artar'}.`, n: 'Regresyon ortalama ilişkiyi verir; her birim için kesin bir değişme söylemez. Hata terimi bunu gösterir.', y: 'Ortalama ilişkiyi kesin sanma' },
          { t: `${up(m.x)} 1 ${xDeg(m)} arttığında ${low(m.y)} ${yMik(m, m.b0)} olur.`, n: 'Bu, sabit terimi eğim gibi okumaktır.', y: 'Sabit ile eğimi karıştırma' }]),
        adim: [{ b: 'Kim kimi açıklıyor?', h: `Eşitliğin solunda ${low(m.y)} var: açıklanan (bağımlı) değişken odur.` }, { b: 'İşaret', h: `${E.B1} = ${k6(m.b1)}: ${m.b1 < 0 ? 'negatif, ters yönlü ilişki' : 'pozitif, aynı yönlü ilişki'}.` }, { b: 'Birimler', h: `${up(m.x)} ${m.ux}, ${low(m.y)} ${m.uy} cinsinden. Yorum: <span class="hl">${egimCumle(m, m.b1)}</span>` }],
        olcer: 'Katsayıyı değişken adları, birimler ve yönle; X, Y demeden yorumlayabilme.' };
    }
    // sabit terimin yorumu
    const dog = c.sifirOk ? { t: sabitCumle(m, m.b0), n: c.sifirNot } : { t: 'Sabit terim tek başına iktisadi bir anlam taşımaz; ' + low(c.sifirNot.split(';')[0]) + '.', n: c.sifirNot };
    return { konu: 'yorum', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${kut}<p>${E.B0} için hangisi söylenebilir?</p>`,
      secenek: E.opts(dog, [
        { t: `${up(m.x)} 1 ${xDeg(m)} arttığında ${low(m.y)} ortalama ${yMik(m, Math.abs(m.b0))} değişir.`, n: 'Bu eğimin yorumudur.', y: 'Sabit ile eğimi karıştırma' },
        { t: `Örneklemde ${low(m.y)} değerlerinin ortalaması ${yMik(m, m.b0)} kadardır.`, n: 'Sabit terim Ȳ değil; X = 0 iken beklenen değerdir. Ȳ = β̂₀ + β̂₁X̄.', y: 'Sabiti ortalama sanma' },
        c.sifirOk ? { t: 'Sabit terim hiçbir durumda yorumlanmaz.', n: 'Burada ' + low(c.sifirNot), y: 'Sabiti her zaman anlamsız sanma' } : { t: sabitCumle(m, m.b0), n: c.sifirNot, y: 'Veri aralığı dışında yorum yapma' },
        { t: `${up(m.y)} değişiminin yüzde ${E.ek(f(Math.abs(m.b0) % 100, 0), 'i')} sabit terimle açıklanır.`, n: 'Açıklanan oranı R² verir; sabit terim bir oran değildir.', y: 'Sabit ile R²’yi karıştırma' },
        { t: `Sabit terim modeldeki hata teriminin ortalamasıdır.`, n: 'Hata teriminin ortalaması sıfır varsayılır; sabit terim ayrı bir parametredir.', y: 'Sabit ile hata terimini karıştırma' }]),
      adim: [{ b: 'Sabit nedir?', h: `Açıklayıcı değişken sıfırken beklenen ${low(m.y)} değeri: <span class="f">Ŷ(X = 0) = ${E.B0}</span>.` }, { b: 'Sıfır anlamlı mı?', h: c.sifirNot }],
      olcer: 'Sabit terimin ne zaman yorumlanabileceğini veri aralığına ve iktisadi anlama bakarak karar verebilme.' };
  };
  // sıralama değişkeni: küçük sayı = daha iyi
  G.sira = function () {
    const S = [
      { y: 'Mezunların başlangıç ücreti', u: 'bin ₺', x: 'Hukuk fakültesinin sıralaması', b: [-0.08, -0.12, -0.15], b0: [60, 70, 80] },
      { y: 'Bölümün taban puanı', u: 'puan', x: 'Üniversitenin başarı sıralaması', b: [-0.4, -0.6, -0.8], b0: [480, 500] },
      { y: 'Takımın sezon geliri', u: 'milyon ₺', x: 'Takımın ligdeki sırası', b: [-15, -20, -25], b0: [600, 800] },
      { y: 'Otelin gecelik fiyatı', u: '₺', x: 'Otelin konuk puanı sıralaması', b: [-30, -40, -50], b0: [6000, 7000] }
    ];
    const s = pick(S); const b = pick(s.b), b0 = pick(s.b0); const r1 = rint(1, 6), r2 = r1 + pick([10, 15, 20, 25]);
    const fark = b * (r1 - r2);
    const cum = (v, yon) => `Sıralaması ${r1} olan için tahmini ${low(s.y)}, sıralaması ${r2} olana göre ortalama ${f(v, 4)} ${s.u} daha ${yon}.`;
    const iyi = cum(fark, 'yüksektir');
    return { konu: 'yorum', kok: `<p>Aşağıdaki model tahmin edilmiştir (sıralamada 1 en iyidir):</p><p class="eq">Tahmini ${low(s.y)} = ${f(b0, 4)} − ${f(Math.abs(b), 4)} · ${low(s.x)}</p><p class="birim">${up(s.y)}: ${s.u}; ${low(s.x)}: sıra numarası.</p><p>Hangisi doğrudur?</p>`,
      secenek: E.opts({ t: iyi, n: `Sıra numarası küçüldükçe (daha iyi) tahmin artar: ${f(b, 4)} · (${r1} − ${r2}) = ${f(fark, 4)}.` }, [
        { t: cum(fark, 'düşüktür'), n: 'Negatif katsayı “daha iyi sıra, daha düşük değer” demek değildir: daha iyi sıra küçük sayıdır.', y: 'Sıralama değişkeninin kodlama yönünü kaçırma' },
        { t: `Katsayı negatif olduğu için daha iyi sıralama ${low(s.y)} değerini düşürür.`, n: 'Daha iyi sıralama küçük sayıdır; sayı küçülünce tahmin artar.', y: 'Sıralama değişkeninin kodlama yönünü kaçırma' },
        { t: cum(Math.abs(b), 'yüksektir'), n: `Bu yalnız 1 sıralık farkın etkisidir; fark ${r2 - r1} sıradır.`, y: 'Farkı katsayıyla çarpmayı unutma' },
        { t: cum(b0 + fark, 'yüksektir'), n: 'Farkta sabit terim birbirini götürür.', y: 'Farkta sabiti ekleme' }]),
      adim: [{ b: '1. Kodlama yönü', h: 'Sıralamada küçük sayı daha iyi demektir. Negatif katsayı: sıra numarası arttıkça (kötüleştikçe) tahmin düşer.' }, { b: '2. Fark', h: `<span class="f">ΔŶ = ${f(b, 4)} · (${r1} − ${r2}) = <span class="hl">${f(fark, 4)} ${s.u}</span></span>` }],
      olcer: 'Bir değişkenin nasıl kodlandığına bakarak katsayının işaretini doğru yorumlayabilme.' };
  };
  // kuramla işaret uyumu
  G.kuram = function () {
    const c = pick(E.CTX); const m = model(c);
    const uyumlu = Math.random() < 0.6; const b1 = uyumlu ? m.b1 : -m.b1;
    const dog = uyumlu ? `Eğimin işareti beklentiyle uyumludur: ${low(c.kuram)}` : `Eğimin işareti beklentiyle çelişir: ${low(c.kuram)} Bu durumda ihmal edilmiş bir değişken ya da veri sorunu araştırılmalıdır.`;
    return { konu: 'yorum', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${modelKutusu(m, m.b0, b1)}<p>Eğimin işareti iktisadi beklentiyle değerlendirildiğinde hangisi doğrudur?</p>`,
      secenek: E.opts({ t: dog, n: c.kuram }, [
        { t: uyumlu ? `Eğimin işareti beklentiyle çelişir; çünkü ${low(m.y)} ile ${low(m.x)} arasında ${c.bek > 0 ? 'ters' : 'aynı'} yönlü bir ilişki beklenir.` : `Eğimin işareti beklentiyle uyumludur; çünkü ${low(m.y)} ile ${low(m.x)} arasında ${c.bek > 0 ? 'ters' : 'aynı'} yönlü bir ilişki beklenir.`, n: 'Beklenen yön ters kurulmuş. ' + c.kuram, y: 'İktisadi beklentiyi ters kurma' },
        { t: 'İşaretin beklentiyle uyumunu değerlendirmek için R² bilinmelidir.', n: 'İşaret uyumu eğimin işaretinden okunur; R² gerekmez.', y: 'R²’nin yön gösterdiğini sanma' },
        { t: 'Sabit terimin işareti negatifse eğimin işareti yorumlanamaz.', n: 'Sabitin işareti eğimin yorumunu etkilemez.', y: 'Sabit ile eğimi karıştırma' },
        { t: 'Bu tür bir modelde işaretin iktisadi bir anlamı yoktur; yalnız büyüklüğü önemlidir.', n: 'İşaret, ilişkinin yönünü gösterir; kuramla karşılaştırmanın ilk adımıdır.', y: 'İşaretin anlamını göz ardı etme' }]),
      adim: [{ b: '1. Kuram ne diyor?', h: c.kuram }, { b: '2. Tahmin ne diyor?', h: `${E.B1} = ${k6(b1)}: ${b1 < 0 ? 'ters yönlü' : 'aynı yönlü'} ilişki.` }, { b: '3. Karşılaştırma', h: `<span class="hl">${uyumlu ? 'Uyumlu' : 'Çelişkili'}</span>` }],
      olcer: 'Tahmin sonucunu iktisadi kuramla karşılaştırarak değerlendirebilme.' };
  };

  /* ================= TAHMİN VE TERS TAHMİN ================= */
  G.tahmin = function () {
    if (Math.random() < 0.35) return G.ozet();
    const c = pick(E.CTX); const m = model(c);
    const step = c.xr[2] / m.kx;
    const x0 = rnd(c.xr[0] / m.kx + step * rint(1, Math.max(1, Math.floor((c.xr[1] - c.xr[0]) / c.xr[2]) - 1)), 6); const y0 = m.b0 + m.b1 * x0;
    const kut = modelKutusu(m, m.b0, m.b1);
    if (Math.random() < 0.55)
      return { konu: 'tahmin', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${kut}<p>${up(m.x)} değeri <b>${duz(x0, m.ux)}</b> olan bir ${c.birim} için tahmini ${low(m.y)} kaçtır?</p>`,
        sayi: [{ e: `Tahmini ${low(m.y)} (${m.uy})`, c: y0, d: 2, tol: Math.max(0.01, Math.abs(y0) * 0.002), diag: [{ v: m.b1 * x0, m: 'Sabit terimi eklemeyi unuttunuz.', y: 'Sabit terimi unutma' }, { v: m.b0 - m.b1 * x0, m: 'Eğimin işaretine dikkat.', y: 'İşaret hatası' }, { v: m.b0 + m.b1, m: `Eğimi ${f(x0, 4)} ile çarpmadınız.`, y: 'Eğimi çarpmayı unutma' }] }],
        adim: [{ b: 'Değeri yerine koyun', h: `<span class="f">${neg(m.b0, 6)} ${sg(m.b1)} ${k6(Math.abs(m.b1))} · ${f(x0, 4)}</span>` }, { b: 'Hesap', h: `<span class="f">= <span class="hl">${f(y0, 2)}</span></span> (${m.uy})` }, { b: 'Anlamı', h: 'Bu, aynı değere sahip birimler için beklenen (ortalama) değerdir; tek bir birimin kesin değeri değildir.' }],
        olcer: 'Tahmin denklemini birimleriyle doğru kullanabilme.' };
    return { konu: 'tahmin', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiştir.</p>${kut}<p>Modele göre tahmini ${low(m.y)} değeri <b>${duz(y0, m.uy)}</b> olan bir ${c.birim} için ${low(m.x)} kaç olmalıdır?</p>`,
      sayi: [{ e: `${up(m.x)} (${m.ux})`, c: x0, d: 2, tol: Math.max(0.01, Math.abs(x0) * 0.002), diag: [{ v: (y0 + m.b0) / m.b1, m: 'Sabit terimi karşı tarafa geçirirken işaret hatası yaptınız.', y: 'Ters tahminde işaret hatası' }, { v: y0 / m.b1, m: 'Önce sabit terimi çıkarmanız gerekiyor.', y: 'Sabit terimi unutma' }, { v: (y0 - m.b0) * m.b1, m: 'Eğimle çarpmadınız, bölmelisiniz.', y: 'Ters işlem hatası' }] }],
      adim: [{ b: 'Denklemi kurun', h: `<span class="f">${f(y0, 4)} = ${neg(m.b0, 6)} ${sg(m.b1)} ${k6(Math.abs(m.b1))} · X</span>` }, { b: 'Sabiti karşıya geçirin', h: `<span class="f">${f(y0, 4)} − (${k6(m.b0)}) = ${f(y0 - m.b0, 6)}</span>` }, { b: 'Eğime bölün', h: `<span class="f">X = ${f(y0 - m.b0, 6)} / ${k6(m.b1)} = <span class="hl">${f(x0, 2)}</span></span>` }],
      olcer: 'Modeli tersinden kullanarak açıklayıcı değişkenin değerini bulabilme.' };
  };

  /* ================= BİRİM DEĞİŞİMİ ================= */
  G.birim = function () {
    const ad = E.CTX.filter(c => c.x.u.length > 1 || c.y.u.length > 1);
    const c = pick(ad); const m = model(c, { sabit: true });
    const xMi = c.x.u.length > 1 && (c.y.u.length < 2 || Math.random() < 0.5);
    const yeni = xMi ? pick(c.x.u.filter(u => u[0] !== m.ux)) : pick(c.y.u.filter(u => u[0] !== m.uy));
    const r2 = pick([0.41, 0.53, 0.62, 0.74]);
    const nb1 = xMi ? m.b1 * yeni[1] / m.kx : m.b1 * m.ky / yeni[1];
    const nb0 = xMi ? m.b0 : m.b0 * m.ky / yeni[1];
    const yanlisB1 = xMi ? m.b1 * m.kx / yeni[1] : m.b1 * yeni[1] / m.ky;
    const ne = xMi ? `${low(m.x)} ${m.ux} yerine <b>${yeni[0]}</b>` : `${low(m.y)} ${m.uy} yerine <b>${yeni[0]}</b>`;
    const sec = (b1, b0, r) => `${E.B1} = ${k6(b1)}, ${E.B0} = ${k6(b0)}, R² = ${fd(r, 2)}`;
    return { konu: 'birim', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiş ve R² = ${fd(r2, 2)} bulunmuştur.</p>${modelKutusu(m, m.b0, m.b1)}<p>Araştırmacı aynı veriyle, ${ne} cinsinden ölçerek modeli yeniden tahmin ediyor. Yeni sonuçlar hangisidir?</p>`,
      secenek: E.opts({ t: sec(nb1, nb0, r2), n: 'Birim değişimi katsayıları orantılı değiştirir; açıklanan oran (R²) değişmez.' }, [
        { t: sec(yanlisB1, xMi ? nb0 : m.b0 * yeni[1] / m.ky, r2), n: 'Ölçek değişiminin yönü ters kurulmuş.', y: 'Ölçek yönünü ters kurma' },
        { t: sec(m.b1, m.b0, r2), n: 'Ölçek değişince katsayıların sayısal değeri de değişir.', y: 'Birim değişiminin katsayıları etkilemediğini sanma' },
        { t: sec(nb1, nb0, rnd(r2 > 0.5 ? r2 / 2 : r2 * 1.5, 2)), n: 'R² birimsiz bir orandır; ölçek değişiminden etkilenmez.', y: 'R²’nin birimle değiştiğini sanma' },
        { t: sec(nb1, xMi ? m.b0 * yeni[1] / m.kx : m.b0, r2), n: xMi ? 'Açıklayıcı değişkenin birimi değişince sabit terim değişmez (X = 0 aynı noktadır).' : 'Bağımlı değişkenin birimi değişince sabit terim de aynı oranda değişir.', y: 'Sabitin birim değişimine tepkisini karıştırma' }
      ]),
      adim: [
        { b: '1. Hangi değişkenin birimi değişiyor?', h: xMi ? `Açıklayıcı değişken. 1 ${yeni[0]} = ${f(yeni[1] / m.kx, 6)} ${m.ux}.` : `Bağımlı değişken. 1 ${m.uy} = ${f(m.ky / yeni[1], 6)} ${yeni[0]}.` },
        { b: '2. Eğim', h: xMi ? `Eğim “1 ${yeni[0]} başına” etkidir: <span class="f">${k6(m.b1)} · ${f(yeni[1] / m.kx, 6)} = <span class="hl">${k6(nb1)}</span></span>` : `Bütün katsayılar aynı çarpanla çarpılır: <span class="f">${k6(m.b1)} · ${f(m.ky / yeni[1], 6)} = <span class="hl">${k6(nb1)}</span></span>` },
        { b: '3. Sabit', h: xMi ? 'X = 0 noktası değişmez; sabit aynı kalır.' : `<span class="f">${k6(m.b0)} · ${f(m.ky / yeni[1], 6)} = ${k6(nb0)}</span>` },
        { b: '4. R²', h: 'AKT ve TKT aynı oranda değişir (ya da hiç değişmez); oranları aynı kalır.' }],
      olcer: 'Eğimin birime bağlı, R²’nin birimsiz olduğunu anlayabilme.' };
  };

  /* ================= GRAFİKTEN OKUMA ================= */
  const GCTX = [
    { y: 'Haftalık satış', yb: 'adet', x: 'Reklam harcaması', xb: 'bin ₺', gx: 1, gy: 10, xmax: 8, ymax: 120, b0: [20, 30, 40], k: [1, 2] },
    { y: 'Sınav notu', yb: 'puan', x: 'Günlük sosyal medya kullanımı', xb: 'saat', gx: 1, gy: 10, xmax: 7, ymax: 100, b0: [80, 90], k: [-1] },
    { y: 'Sınav notu', yb: 'puan', x: 'Haftalık ders çalışma süresi', xb: 'saat', gx: 2, gy: 10, xmax: 14, ymax: 100, b0: [20, 30, 40], k: [1] },
    { y: 'Günlük dondurma satışı', yb: 'adet', x: 'Hava sıcaklığı', xb: 'derece', gx: 5, gy: 20, xmax: 40, ymax: 200, b0: [0, 20, 40], k: [1] },
    { y: 'Trafik işaretini okuma mesafesi', yb: 'metre', x: 'Sürücü yaşı', xb: 'yıl', gx: 10, gy: 50, xmax: 80, ymax: 600, b0: [500, 550], k: [-1] },
    { y: 'Aylık kira', yb: 'bin ₺', x: 'Daire büyüklüğü', xb: 'metrekare', gx: 20, gy: 5, xmax: 160, ymax: 40, b0: [5, 10], k: [1] },
    { y: 'Günlük süt verimi', yb: 'litre', x: 'Günlük yem miktarı', xb: 'kilogram', gx: 2, gy: 5, xmax: 14, ymax: 45, b0: [5, 10], k: [1] },
    { y: 'Otel doluluk oranı', yb: 'yüzde', x: 'Gecelik oda fiyatı', xb: 'bin ₺', gx: 1, gy: 10, xmax: 8, ymax: 100, b0: [90, 100], k: [-1] },
    { y: 'Aylık elektrik faturası', yb: '₺', x: 'Elektrik tüketimi', xb: 'kilovatsaat', gx: 50, gy: 100, xmax: 400, ymax: 1000, b0: [100, 200], k: [1] }
  ];
  function grafikVeri(g) {
    for (let t = 0; t < 300; t++) {
      const b0 = pick(g.b0), k = pick(g.k); const b1 = k * g.gy / g.gx;
      const nx = g.xmax / g.gx; const xi = sample(Array.from({ length: nx - 1 }, (_, i) => i + 1), 5).sort((a, b) => a - b);
      const xs = xi.map(i => i * g.gx); const mx = mean(xs); if (Math.abs(mx / g.gx - Math.round(mx / g.gx)) > 1e-9) continue;
      const e = ortogonalHata(xs, g.gy); if (!e) continue;
      if (Math.max(...e.map(Math.abs)) > 2 * g.gy) continue;
      const ys = xs.map((x, i) => b0 + b1 * x + e[i]); if (Math.min(...ys) < g.gy * 0.5 || Math.max(...ys) > g.ymax - g.gy) continue;
      if (b0 + b1 * g.xmax < -g.gy || b0 + b1 * g.xmax > g.ymax + g.gy) continue;
      const o = E.ols(xs.map((x, i) => [x, ys[i]]));
      return { b0, b1, xs, ys, e, o, pts: xs.map((x, i) => [x, ys[i]]) };
    }
    return null;
  }
  const gsek = (g, v, ek) => Object.assign({ xmin: 0, xmax: g.xmax, ymin: 0, ymax: g.ymax, gx: g.gx, gy: g.gy, pts: v.pts, xlab: `${g.x} (${g.xb})`, ylab: `${g.y} (${g.yb})` }, ek || {});
  G.grafik = function () {
    if (Math.random() < 0.35) return G.modelsec();
    const g = pick(GCTX); const v = grafikVeri(g); if (!v) return G.grafik();
    const yaz = (b0, b1) => `Tahmini ${low(g.y)} = ${neg(b0)} ${sg(b1)} ${f(Math.abs(b1), 4)} · ${low(g.x)}`;
    const sek = [gsek(g, v, { line: { b0: v.b0, b1: v.b1 } })];
    const fig = sekil(0) + lejant([['dogru', 'Tahmin edilen regresyon doğrusu'], ['nokta', 'Gözlemler']]);
    if (Math.random() < 0.55) {
      return { konu: 'grafik', kok: `<p>Grafikte ${low(g.x)} ile ${low(g.y)} gözlemleri ve tahmin edilen regresyon doğrusu verilmiştir. Izgarayı kullanarak tahmin edilen denklemi belirleyiniz.</p>${fig}`, sekiller: sek,
        secenek: E.opts({ t: yaz(v.b0, v.b1), n: 'Doğru: dikey ekseni kestiği nokta sabit, iki ızgara noktası arasındaki dikey değişme / yatay değişme eğimdir.' }, [
          { t: yaz(v.b0, -v.b1), n: 'Eğimin işareti ters: doğru ' + (v.b1 < 0 ? 'aşağı iniyor' : 'yukarı çıkıyor') + '.', y: 'Eğim işaretini grafikten yanlış okuma' },
          { t: yaz(v.b0, 1 / v.b1), n: 'Eğimi yatay değişme / dikey değişme olarak hesapladınız.', y: 'Eğimi ters hesaplama' },
          { t: yaz(v.ys[0], v.b1), n: 'Sabit, ilk gözlemin değeri değildir; doğrunun dikey ekseni kestiği noktadır.', y: 'Gözlem ile doğruyu karıştırma' },
          { t: yaz(v.b0 + v.b1 * g.gx, v.b1), n: 'Sabit, doğrunun ' + low(g.x) + ' sıfırken aldığı değerdir.', y: 'Sabiti yanlış noktadan okuma' },
          { t: yaz(-v.b0, v.b1), n: 'Sabitin işareti ters.', y: 'İşaret hatası' }], () => ({ t: yaz(v.b0 + pick([-2, -1, 1, 2, 3]) * g.gy, v.b1 * pick([0.5, 2, 1.5])), n: 'Bu doğru grafikteki doğrunun geçtiği ızgara noktalarıyla uyuşmuyor.', y: 'Grafikten yanlış okuma' })),
        adim: [{ b: '1. Sabit', h: `Doğrunun dikey ekseni kestiği nokta (${low(g.x)} = 0): <span class="hl">${E.B0} = ${f(v.b0)}</span>` },
          { b: '2. Doğru üzerinde iki nokta', h: `<span class="f">(0; ${f(v.b0)}) ve (${f(g.gx * 2)}; ${f(v.b0 + v.b1 * g.gx * 2)})</span>. Gözlemleri değil, doğrunun ızgaradan geçtiği noktaları kullanın.` },
          { b: '3. Eğim', h: `<span class="f">${E.B1} = (${f(v.b0 + v.b1 * g.gx * 2)} − ${f(v.b0)}) / (${f(g.gx * 2)} − 0) = <span class="hl">${f(v.b1, 4)}</span></span>` },
          { b: '4. Denklem', h: `<span class="f">${yaz(v.b0, v.b1)}</span>` }],
        olcer: 'Gözlem noktaları ile tahmin doğrusunu ayırt ederek grafikten model okuyabilme.' };
    }
    const xs0 = [2, 3, 4, 5].filter(i => i * g.gx < g.xmax); const yh = v.b0 + v.b1 * (g.gx * pick(xs0)); const xh = (yh - v.b0) / v.b1;
    return { konu: 'grafik', kok: `<p>Grafikte ${low(g.x)} ile ${low(g.y)} gözlemleri ve tahmin edilen regresyon doğrusu verilmiştir.</p>${fig}<p>Modele göre tahmini ${low(g.y)} değeri <b>${f(yh)} ${g.yb}</b> olan bir gözlem için ${low(g.x)} kaç ${g.xb} olur?</p>`, sekiller: sek,
      sayi: [{ e: up(g.x), c: xh, d: 2, tol: 0.01, diag: [{ v: yh / v.b1, m: 'Sabit terimi çıkarmayı unuttunuz.', y: 'Sabit terimi unutma' }, { v: (yh + v.b0) / v.b1, m: 'Sabit terimi karşıya geçirirken işaret hatası.', y: 'Ters tahminde işaret hatası' }] }],
      adim: [{ b: '1. Denklemi grafikten okuyun', h: `<span class="f">${yaz(v.b0, v.b1)}</span>` }, { b: '2. Denklemi çözün', h: `<span class="f">X = (${f(yh)} − ${f(v.b0)}) / ${f(v.b1, 4)} = <span class="hl">${f(xh, 2)}</span></span>` }, { b: '3. Grafikte doğrulayın', h: 'Dikey eksende bu değerden yatay bir çizgi çekin; doğruyu kestiği yerden aşağı inin.' }],
      olcer: 'Grafikten denklem kurup tersinden kullanabilme.' };
  };
  G.modelsec = function () {
    const g = pick(GCTX); const v = grafikVeri(g); if (!v) return G.modelsec();
    const yaz = (b0, b1) => `Tahmini ${low(g.y)} = ${neg(b0)} ${sg(b1)} ${f(Math.abs(b1), 4)} · ${low(g.x)}`;
    const uzak = v.b0 + (v.b0 > g.ymax / 2 ? -1 : 1) * g.gy * 4;
    return { konu: 'grafik', kok: `<p>Grafikte ${low(g.x)} ile ${low(g.y)} arasındaki ilişkiye ait gözlemler verilmiştir.</p>${sekil(0)}<p>Bu gözlemlere ait tahmin edilen model aşağıdakilerden hangisi olabilir?</p>`, sekiller: [gsek(g, v)],
      secenek: E.opts({ t: yaz(v.b0, v.b1), n: 'Gözlemlerin eğilimi ve dikey eksene yaklaştıkları düzey bu denklemle uyumlu.' }, [
        { t: yaz(v.b0, -v.b1), n: 'Eğimin işareti gözlemlerin eğilimiyle çelişiyor.', y: 'Eğim işaretini grafikten yanlış okuma' },
        { t: yaz(-v.b0 || -g.gy * 3, v.b1), n: 'Negatif sabit, gözlemlerin bulunduğu düzeyle uyumsuz.', y: 'Sabitin işaretini grafikten yanlış okuma' },
        { t: yaz(-v.b0 || -g.gy * 3, -v.b1), n: 'Hem sabit hem eğim işareti grafikle çelişiyor.', y: 'İşaret hatası' },
        { t: yaz(uzak, v.b1), n: 'Eğim doğru ama bu sabitle doğru, gözlemlerin çok ' + (uzak > v.b0 ? 'üstünden' : 'altından') + ' geçerdi.', y: 'Sabitin büyüklüğünü grafikle karşılaştırmama' }], () => { const u2 = v.b0 + pick([-6, -5, 5, 6]) * g.gy; return { t: yaz(u2, v.b1 * pick([1, -1])), n: 'Bu sabitle doğru gözlemlerin bulunduğu düzeyden çok uzaktan geçerdi.', y: 'Sabitin büyüklüğünü grafikle karşılaştırmama' }; }),
      adim: [{ b: '1. Eğilim', h: `${up(g.x)} arttıkça gözlemler ${v.b1 < 0 ? 'aşağı iniyor: eğim negatif' : 'yukarı çıkıyor: eğim pozitif'}.` }, { b: '2. Düzey', h: `Gözlemleri sola doğru uzatırsak dikey ekseni yaklaşık ${f(v.b0)} civarında keser.` }, { b: '3. Sağlama', h: `${up(g.x)} = ${f(v.xs[2])} için tahmin ${f(v.b0 + v.b1 * v.xs[2])}; gözlem ${f(v.ys[2])}.` }],
      olcer: 'Sayısal hesap yapmadan grafikteki eğilimden katsayıların işaret ve büyüklüğünü kestirebilme.' };
  };

  /* ================= KARELER TOPLAMI ================= */
  const MCTX = [
    { y: 'Final notu', x: ['Vize notu', 'Uyku süresi', 'Stres puanı'], n: [180, 240, 275] },
    { y: 'Hane tüketim harcaması', x: ['Gelir', 'Hane büyüklüğü', 'Kredi kartı limiti'], n: [150, 200, 320] },
    { y: 'Aylık ücret', x: ['Eğitim süresi', 'Deneyim', 'Haftalık çalışma süresi'], n: [300, 450, 526] },
    { y: 'Konut fiyatı', x: ['Metrekare', 'Oda sayısı', 'Binanın yaşı'], n: [120, 250, 400] },
    { y: 'Doğum ağırlığı', x: ['Annenin içtiği sigara sayısı', 'Annenin yaşı', 'Hane geliri'], n: [694, 1388] }
  ];
  G.kareler = function () {
    const v = Math.random();
    if (v < 0.35) return G.karegorsel();
    if (v < 0.5) {
      const D = { TKT: 'Bağımlı değişkenin gözlenen değerlerinin ortalamasından sapmalarının kareleri toplamıdır; toplam değişimi ölçer.', AKT: 'Tahmin edilen değerlerin bağımlı değişkenin ortalamasından sapmalarının kareleri toplamıdır; modelin açıkladığı değişimi ölçer.', KKT: 'Kalıntıların kareleri toplamıdır; modelin açıklayamadığı değişimi ölçer.' };
      const sira = shuffle(['TKT', 'AKT', 'KKT']); const kolon = shuffle(['AKT', 'KKT', 'TKT']);
      const dog = kolon.map(k => RN[sira.indexOf(k)]).join(' – ');
      const yan = []; for (let t = 0; t < 30; t++) { const p = shuffle(['I', 'II', 'III']).join(' – '); if (p !== dog) yan.push({ t: p, n: 'Sıralama tanımlarla eşleşmiyor.', y: 'Kareler toplamlarını karıştırma' }); }
      yan.push({ t: 'I – I – II', n: 'Her tanım bir kavrama aittir.', y: 'Kareler toplamlarını karıştırma' }, { t: 'III – II – II', n: 'Her tanım bir kavrama aittir.', y: 'Kareler toplamlarını karıştırma' });
      return { konu: 'kareler', kok: `${onermeListe(sira.map(k => ({ t: D[k] })))}<p>Yukarıdaki tanımların sırasıyla <b>${kolon.join(', ')}</b> kavramlarına karşılık geldiği seçenek hangisidir?</p>`,
        secenek: E.opts({ t: dog, n: 'Doğru.' }, yan),
        adim: sira.map((k, i) => ({ b: `${RN[i]}. tanım → ${k}`, h: D[k] })).concat([{ b: 'Akılda tutun', h: '<span class="f">TKT = Σ(Y − Ȳ)², AKT = Σ(Ŷ − Ȳ)², KKT = Σû² = Σ(Y − Ŷ)², TKT = AKT + KKT</span>' }]),
        olcer: 'Üç kareler toplamını formül harflerinden değil, neyi ölçtüklerinden tanıyabilme.' };
    }
    const m = pick(MCTX); const n = pick(m.n); const tkt = pick([1200, 2500, 4800, 6400, 9000, 12500, 15000]); const r2 = pick([0.32, 0.45, 0.6, 0.64, 0.68, 0.75, 0.82]);
    const akt = tkt * r2, kkt = tkt - akt;
    const mod = `<p class="eq">${m.y} = β<sub>0</sub> + β<sub>1</sub> · ${low(m.x[0])} + β<sub>2</sub> · ${low(m.x[1])} + β<sub>3</sub> · ${low(m.x[2])} + u</p>`;
    const w = pick(['akt', 'r2a', 'r2b']);
    if (w === 'akt') return { konu: 'kareler', kok: `<p>Aşağıdaki model n = ${n} gözlemle tahmin edilmiş ve R² = ${fd(r2, 2)} bulunmuştur. TKT = Σ(Y − Ȳ)² = ${E.ek(f(tkt), 'dir')}.</p>${mod}<p>Kalıntı kareleri toplamı (KKT) kaçtır?</p>`,
      sayi: [{ e: 'KKT', c: kkt, d: 2, tol: 0.5, diag: [{ v: akt, m: 'Bu AKT. KKT açıklanamayan kısımdır: KKT = TKT · (1 − R²).', y: 'AKT ile KKT’yi karıştırma' }, { v: tkt / r2, m: 'R²’ye bölmek yanlış.', y: 'R² formülünü yanlış kurma' }, { v: kkt / n, m: 'n’ye bölmeye gerek yok.', y: 'Gereksiz bilgiyi kullanma (n)' }] }],
      adim: [{ b: '1. AKT', h: `<span class="f">AKT = R² · TKT = ${fd(r2, 2)} · ${f(tkt)} = ${f(akt)}</span>` }, { b: '2. KKT', h: `<span class="f">KKT = TKT − AKT = ${f(tkt)} − ${f(akt)} = <span class="hl">${f(kkt)}</span></span>` }, { b: '3. Yorum', h: `${m.y} değişimindeki yüzde ${E.ek(f((1 - r2) * 100, 0), 'lik')} kısım modeldeki değişkenlerle açıklanamaz. Gözlem sayısı (n) bu hesapta gerekmez.` }],
      olcer: 'TKT = AKT + KKT özdeşliğini ve R²’nin bu parçalarla ilişkisini kullanabilme.' };
    const verilen = w === 'r2a' ? `AKT = ${f(akt)} ve KKT = ${f(kkt)}` : `TKT = ${f(tkt)} ve KKT = ${f(kkt)}`;
    return { konu: 'kareler', kok: `<p>Aşağıdaki model n = ${n} gözlemle tahmin edilmiştir. Tahmin sonucunda ${verilen} bulunmuştur.</p>${mod}<p>Modelin belirlilik katsayısı (R²) kaçtır?</p>`,
      sayi: [{ e: 'R²', c: r2, d: 2, tol: 0.005, diag: [{ v: kkt / tkt, m: 'KKT / TKT açıklanamayan orandır.', y: 'R²’yi KKT / TKT sanma' }, { v: akt / kkt, m: 'Payda TKT olmalı (AKT + KKT).', y: 'R² formülünü yanlış kurma' }, { v: kkt / akt, m: 'Payda TKT olmalı.', y: 'R² formülünü yanlış kurma' }] }],
      adim: [w === 'r2a' ? { b: '1. TKT', h: `<span class="f">TKT = AKT + KKT = ${f(akt)} + ${f(kkt)} = ${f(tkt)}</span>` } : { b: '1. AKT', h: `<span class="f">AKT = TKT − KKT = ${f(tkt)} − ${f(kkt)} = ${f(akt)}</span>` },
        { b: '2. R²', h: `<span class="f">R² = AKT / TKT = ${f(akt)} / ${f(tkt)} = <span class="hl">${fd(r2, 2)}</span></span>` },
        { b: '3. Yorum', h: `${m.y} değişimindeki değişimin yüzde ${E.ek(f(r2 * 100, 0), 'i')} ${m.x.map(low).join(', ')} değişkenleri ile açıklanmaktadır.` }],
      olcer: 'Verilen parçalardan eksik kareler toplamını bulup R²’yi yorumlayabilme.' };
  };
  G.karegorsel = function () {
    const g = pick(GCTX.filter(x => x.gy <= 20)); const v = grafikVeri(g); if (!v) return G.karegorsel();
    const yh = v.xs.map(x => v.b0 + v.b1 * x), my = mean(v.ys); const o = v.o;
    const taban = gsek(g, v, { line: { b0: v.b0, b1: v.b1 }, mean: my });
    const tbl = cols => tablo(['Gözlem', 'Y', 'Ŷ', ...cols.map(c => c[0])], v.xs.map((x, i) => [i + 1, f(v.ys[i]), f(yh[i]), ...cols.map(c => f(c[1](i)))]));
    return { konu: 'kareler', kok: `<p>Grafikte beş gözlem, tahmin edilen regresyon doğrusu ve bağımlı değişkenin ortalaması (yatay kesikli çizgi, Ȳ = ${f(my)}) verilmiştir. Gözlemler ve doğru ızgara noktalarından geçmektedir.</p>`,
      etkilesim: el => {
        const s = { tot: false, exp: false, res: false };
        el.innerHTML = `<div class="anahtarlar"><button data-k="tot" aria-pressed="false">Y − Ȳ (toplam)</button><button data-k="exp" aria-pressed="false">Ŷ − Ȳ (açıklanan)</button><button data-k="res" aria-pressed="false">Y − Ŷ (kalıntı)</button></div><div class="fig"></div>${lejant([['top', 'Toplam sapma'], ['acik', 'Açıklanan sapma'], ['kal', 'Kalıntı'], ['ort', 'Ȳ']])}`;
        const fig = el.querySelector('.fig'); E.bagla(fig, Object.assign({}, taban, { segs: s }));
        el.querySelectorAll('.anahtarlar button').forEach(b => b.onclick = () => { s[b.dataset.k] = !s[b.dataset.k]; b.setAttribute('aria-pressed', s[b.dataset.k]); fig.ciz(Object.assign({}, taban, { segs: { ...s } })); });
      },
      kok2: '<p>Düğmelerle sapmaları açıp kapatabilirsiniz. Izgarayı kullanarak aşağıdakileri hesaplayınız.</p>',
      sayi: [
        { e: 'KKT = Σ(Y − Ŷ)²', c: o.kkt, d: 2, tol: 0.5, diag: [{ v: 0, m: 'Kalıntıların toplamı sıfırdır; ama kareleri toplamı sıfır olmaz.', y: 'Σû ile Σû²’yi karıştırma' }, { v: o.akt, m: 'Bu AKT.', y: 'AKT ile KKT’yi karıştırma' }, { v: sum(v.e.map(Math.abs)), m: 'Kalıntıların karesini almadınız.', y: 'Kare almayı unutma' }] },
        { e: 'TKT = Σ(Y − Ȳ)²', c: o.tkt, d: 2, tol: 0.5, diag: [{ v: o.akt, m: 'Bu AKT; TKT gözlemlerin ortalamadan sapmalarıdır.', y: 'Kareler toplamlarını karıştırma' }] },
        { e: 'R²', c: o.r2, d: 4, tol: 0.005, diag: [{ v: o.kkt / o.tkt, m: 'KKT / TKT açıklanamayan orandır.', y: 'R²’yi KKT / TKT sanma' }] }],
      adim: [
        { b: '1. Kalıntılar', h: `Her gözlemin doğruya dikey uzaklığı:${tbl([['û = Y − Ŷ', i => v.ys[i] - yh[i]], ['û²', i => (v.ys[i] - yh[i]) ** 2]])}<span class="f">KKT = <span class="hl">${f(o.kkt)}</span></span>` },
        { b: '2. Toplam sapmalar', h: `${tbl([['Y − Ȳ', i => v.ys[i] - my], ['(Y − Ȳ)²', i => (v.ys[i] - my) ** 2]])}<span class="f">TKT = <span class="hl">${f(o.tkt)}</span></span>` },
        { b: '3. Açıklanan sapmalar', h: `${tbl([['Ŷ − Ȳ', i => yh[i] - my], ['(Ŷ − Ȳ)²', i => (yh[i] - my) ** 2]])}<span class="f">AKT = ${f(o.akt)}</span><br>Kontrol: <span class="f">${f(o.tkt)} = ${f(o.akt)} + ${f(o.kkt)}</span>` },
        { b: '4. R²', h: `<span class="f">R² = AKT / TKT = ${f(o.akt)} / ${f(o.tkt)} = <span class="hl">${f(o.r2, 4)}</span></span>` }],
      olcer: 'Kareler toplamlarını grafikte görülen uzaklıklar olarak düşünebilme.' };
  };
  G.r2sezgi = function () {
    const v = Math.random();
    if (v < 0.5) {
      const akt = pick([60, 80, 120, 150, 240]), kkt = pick([40, 60, 80, 100]); const k = pick([0.5, 2, 3]); const kk = kkt * k * k; const r0 = akt / (akt + kkt), r1 = akt / (akt + kk);
      const yon = k < 1 ? 'yarı yarıya doğruya yaklaştırılıyor' : `doğrudan ${k} kat uzaklaştırılıyor`;
      return { konu: 'r2', kok: `<p>Bir regresyonda AKT = ${akt}, KKT = ${kkt} bulunmuştur. Şimdi her gözlem, tahmin edilen doğru sabit kalacak biçimde dikey yönde ${yon} (bütün kalıntılar ${k < 1 ? 'yarıya iner' : k + ' katına çıkar'}).</p><p>Yeni durumda R² kaç olur?</p>`,
        sayi: [{ e: 'Yeni R²', c: r1, d: 4, tol: 0.005, diag: [{ v: akt / (akt + kkt * k), m: 'Kalıntı ' + k + ' katına çıkınca karesi ' + f(k * k) + ' katına çıkar. KKT kalıntıların karelerinin toplamıdır.', y: 'Kare etkisini atlama' }, { v: r0, m: 'R² değişir: kalıntılar değişti, KKT değişti.', y: 'Uzaklık değişince R²’nin sabit kaldığını sanma' }, { v: r0 / k, m: 'R² kalıntıyla ters orantılı değildir; KKT ve TKT üzerinden hesaplayın.' }] }],
        adim: [{ b: '1. Başlangıç', h: `<span class="f">R² = ${akt} / (${akt} + ${kkt}) = ${f(r0, 4)}</span>` }, { b: '2. Kalıntılar değişince KKT', h: `Her kalıntı ${f(k)} katına çıkarsa karesi ${f(k * k)} katına çıkar: <span class="f">KKT′ = ${kkt} · ${f(k * k, 2)} = ${f(kk)}</span>. Doğru sabit kaldığı için AKT değişmez.` }, { b: '3. Yeni R²', h: `<span class="f">R² = ${akt} / (${akt} + ${f(kk)}) = <span class="hl">${f(r1, 4)}</span></span>. Gözlemler doğruya yaklaştıkça R² 1’e yaklaşır.` }],
        olcer: 'R²’nin gözlemlerin doğruya uzaklığına nasıl tepki verdiğini sayısal olarak kurabilme.' };
    }
    // iki serpilme: hangisinin R²'si büyük?
    const xs = [1, 2, 3, 4, 5, 6, 7, 8];
    const e0 = [2, -3, 1, 3, -2, -1, 3, -3]; // Σe=0
    const d = xs.map(x => x - 4.5); const pr = sum(e0.map((v, i) => v * d[i])) / sum(d.map(v => v * v)); const e = e0.map((v, i) => v - pr * d[i]);
    const b1A = pick([1, 1.5]), kA = pick([0.4, 0.5]), kB = pick([1.2, 1.5]); const b1B = b1A * pick([0.5, 2]);
    const A = xs.map((x, i) => [x, 2 + b1A * x + e[i] * kA]), B = xs.map((x, i) => [x, 2 + b1B * x + e[i] * kB]);
    const oA = E.ols(A), oB = E.ols(B); const ymax = Math.ceil(Math.max(...A.map(p => p[1]), ...B.map(p => p[1])) / 4) * 4 + 4;
    const base = { xmin: 0, xmax: 9, ymin: 0, ymax, gx: 1, gy: 4, xlab: 'X', ylab: 'Y', r: 4.5 };
    const buyuk = oA.r2 > oB.r2 ? 'A' : 'B';
    return { konu: 'r2', kok: `<p>Aşağıda aynı değişkenlere ait iki farklı örneklemin serpilme diyagramı ve sıradan en küçük kareler doğruları verilmiştir.</p><div class="ikili"><div><b>A örneklemi</b>${sekil(0)}</div><div><b>B örneklemi</b>${sekil(1)}</div></div><p>Hangisi doğrudur?</p>`,
      sekiller: [Object.assign({}, base, { pts: A, line: { b0: oA.b0, b1: oA.b1 } }), Object.assign({}, base, { pts: B, line: { b0: oB.b0, b1: oB.b1 } })],
      secenek: E.opts({ t: `${buyuk} örnekleminin R² değeri daha büyüktür; çünkü gözlemler doğruya daha yakındır.`, n: 'R², gözlemlerin doğru çevresinde ne kadar sıkı toplandığına bağlıdır.' }, [
        { t: `${b1A > b1B ? 'A' : 'B'} örnekleminin R² değeri daha büyüktür; çünkü doğrusu daha diktir.`, n: 'Eğimin büyüklüğü R²’yi belirlemez; dik bir doğrunun çevresinde gözlemler çok dağınık olabilir.', y: 'Eğim ile R²’yi karıştırma' },
        { t: 'İki örneklemin R² değeri eşittir; çünkü ikisinde de ilişki pozitiftir.', n: 'Yön aynı olabilir; uyum farklıdır.', y: 'Yön ile uyumu karıştırma' },
        { t: `${buyuk === 'A' ? 'B' : 'A'} örnekleminin R² değeri daha büyüktür; çünkü kalıntıları daha büyüktür.`, n: 'Büyük kalıntılar KKT’yi büyütür, R²’yi küçültür.', y: 'Kalıntı ile R² ilişkisini ters kurma' },
        { t: 'R² karşılaştırılamaz; çünkü sabit terimler bilinmiyor.', n: 'R² karşılaştırması için gözlemlerin doğruya uzaklığına bakmak yeter.', y: 'R² için gereksiz bilgi arama' }]),
      adim: [{ b: '1. Neye bakılır?', h: 'Gözlemlerin doğruya dikey uzaklıklarına (kalıntılara).' }, { b: '2. Sayılar', h: `A: R² = ${f(oA.r2, 3)}, eğim ${f(oA.b1, 2)}. B: R² = ${f(oB.r2, 3)}, eğim ${f(oB.b1, 2)}.` }, { b: '3. Ders', h: 'Eğim ilişkinin dikliğini, R² ise uyumun sıkılığını anlatır. Biri diğerinden okunmaz.' }],
      olcer: 'R²’yi eğimden ayırıp gözlemlerin doğruya yakınlığı olarak görebilme.' };
  };

  /* ================= LOGARİTMİK MODELLER ================= */
  const LCTX = {
    ld: [{ y: 'Aylık ücret', x: 'Eğitim süresi', xb: 'yıl', b: [0.04, 0.06, 0.08, 0.11] }, { y: 'Kira', x: 'Dairenin büyüklüğü', xb: 'metrekare', b: [0.005, 0.008, 0.012] }, { y: 'Şirket değeri', x: 'Araştırma ve geliştirme çalışanı sayısı', xb: 'kişi', b: [0.02, 0.03, 0.05] }, { y: 'Konut fiyatı', x: 'Binanın yaşı', xb: 'yıl', b: [-0.01, -0.015, -0.02] }],
    dl: [{ y: 'Sağlık harcaması', yb: '₺', x: 'Kişi başına gelir', b: [1200, 4500, 45000] }, { y: 'Sınav puanı', yb: 'puan', x: 'Ders çalışma süresi', b: [8, 12, 25] }, { y: 'Günlük satış', yb: 'adet', x: 'Reklam harcaması', b: [150, 300, 600] }, { y: 'Haftalık çalışma süresi', yb: 'saat', x: 'Saatlik ücret', b: [4, 6, 9] }],
    ll: [{ y: 'Talep miktarı', x: 'Fiyat', b: [-0.3, -0.8, -1.2, -1.5] }, { y: 'Üretim', x: 'Sermaye', b: [0.35, 0.4, 0.6] }, { y: 'İthalat', x: 'Milli gelir', b: [1.2, 1.6, 1.98] }, { y: 'Benzin talebi', x: 'Benzin fiyatı', b: [-0.2, -0.35] }],
    dd: [{ y: 'Tüketim', yb: 'bin ₺', x: 'Gelir', xb: 'bin ₺', b: [0.6, 0.75, 0.8] }, { y: 'Satış', yb: 'adet', x: 'Reklam harcaması', xb: 'bin ₺', b: [4, 6, 9] }]
  };
  const LAD = { ld: 'Log-düzey (yarı esnek)', dl: 'Düzey-log', ll: 'Log-log (esneklik)', dd: 'Düzey-düzey (doğrusal)' };
  const LKURAL = { ld: 'Yalnız bağımlı değişken logaritmik: 1 birim artış → bağımlı değişkende yaklaşık yüzde (100 · β) değişme.', dl: 'Yalnız açıklayıcı değişken logaritmik: yüzde 1 artış → bağımlı değişkende (β / 100) birim değişme.', ll: 'İki taraf da logaritmik: yüzde 1 artış → bağımlı değişkende yüzde β değişme. β esnekliktir.', dd: 'Logaritma yok: 1 birim artış → β birim değişme.' };
  const LTABLO = tablo(['Model', 'Açıklayıcı değişken', 'Bağımlı değişkendeki etki'], [['Düzey-düzey', '+1 birim', 'β birim'], ['Log-düzey', '+1 birim', 'yüzde (100 · β)'], ['Düzey-log', '+ yüzde 1', '(β / 100) birim'], ['Log-log', '+ yüzde 1', 'yüzde β']]);
  G.log = function () {
    if (Math.random() < 0.25) return G.logcoklu();
    const tur = pick(['ld', 'dl', 'll', 'dd']); const c = pick(LCTX[tur]); const b = pick(c.b); const a = tur === 'dl' ? pick([-2500, -60, 40, 120]) : tur === 'dd' ? pick([-1500, 20, 50]) : pick([0.81, 2.4, 4.5, 10.242]);
    const ab = Math.abs(b), yon = b < 0 ? 'azalır' : 'artar', ters = b < 0 ? 'artar' : 'azalır';
    const y = low(c.y), x = low(c.x); const lnY = `ln(${y})`, lnX = `ln(${x})`;
    const eqs = { ld: `${lnY} = ${f(a, 4)} ${sg(b)} ${f(ab, 4)} · ${x}`, dl: `${y} = ${f(a, 4)} ${sg(b)} ${f(ab, 4)} · ${lnX}`, ll: `${lnY} = ${f(a, 4)} ${sg(b)} ${f(ab, 4)} · ${lnX}`, dd: `${y} = ${f(a, 4)} ${sg(b)} ${f(ab, 4)} · ${x}` };
    const u = c.xb || 'birim', yb = c.yb || 'birim';
    const dog = { ld: `${up(x)} 1 ${u} arttığında ${y} yaklaşık yüzde ${f(ab * 100, 4)} ${yon}.`, dl: `${up(x)} yüzde 1 arttığında ${y} yaklaşık ${f(ab / 100, 4)} ${yb} ${yon}.`, ll: `${up(x)} yüzde 1 arttığında ${y} yaklaşık yüzde ${f(ab, 4)} ${yon}.`, dd: `${up(x)} 1 ${u} arttığında ${y} ortalama ${f(ab, 4)} ${yb} ${yon}.` }[tur];
    if (Math.random() < 0.6) {
      const yanlis = [
        { t: `${up(x)} 1 ${u} arttığında ${y} yaklaşık yüzde ${f(ab, 4)} ${yon}.`, n: 'Log-düzey modelde katsayı 100 ile çarpılarak yüzdeye çevrilir.', y: 'Log modelde 100 çarpanını unutma' },
        { t: `${up(x)} yüzde 1 arttığında ${y} yaklaşık ${f(ab, 4)} ${yb} ${yon}.`, n: 'Düzey-log modelde katsayı 100’e bölünür.', y: 'Log modelde 100 bölenini unutma' },
        { t: `${up(x)} yüzde 1 arttığında ${y} yaklaşık yüzde ${f(ab * 100, 4)} ${yon}.`, n: 'Log-log modelde katsayı doğrudan yüzde değişmedir; 100 ile çarpılmaz.', y: 'Esnekliği 100 ile çarpma' },
        { t: `${up(x)} 1 ${u} arttığında ${y} ortalama ${f(ab, 4)} ${yb} ${yon}.`, n: 'Bu düzey-düzey modelin yorumudur; modelde logaritma var.', y: 'Logaritmayı görmezden gelme' },
        { t: `${up(x)} yüzde 1 arttığında ${y} yaklaşık yüzde ${f(ab, 4)} ${ters}.`, n: 'Yön ters.', y: 'İşaret hatası' },
        { t: `${up(lnX)} 1 birim arttığında ${lnY} yüzde ${f(ab, 4)} ${yon}.`, n: 'Yorum logaritmalar üzerinden değil, değişkenlerin kendileri üzerinden yapılır.', y: 'Yorumu logaritma üzerinden yapma' }
      ].filter(w => w.t !== dog);
      return { konu: 'log', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eqs[tur]}</p><p>Eğim katsayısının doğru yorumu hangisidir?</p>`,
        secenek: E.opts({ t: dog, n: 'Doğru. ' + LKURAL[tur] }, shuffle(yanlis)),
        adim: [{ b: '1. Logaritma nerede?', h: `Bağımlı değişken: ${tur === 'ld' || tur === 'll' ? 'logaritmik' : 'düzey'}. Açıklayıcı değişken: ${tur === 'dl' || tur === 'll' ? 'logaritmik' : 'düzey'}. Model türü: <b>${LAD[tur]}</b>.` }, { b: '2. Kural', h: LKURAL[tur] }, { b: '3. Yorum', h: `<span class="hl">${dog}</span>` }, { b: 'Dört model bir arada', h: LTABLO }],
        olcer: 'Logaritmanın nerede olduğuna bakarak birim ve yüzde yorumunu doğru kurabilme.' };
    }
    const diger = Object.keys(eqs).filter(k => k !== tur).map(k => ({ t: eqs[k], n: `Bu ${LAD[k].toLocaleLowerCase('tr-TR')} model; ${LKURAL[k]}`, y: 'Model türünü karıştırma' }));
    const isaret = { t: eqs[tur].replace(sg(b) + ' ', (b < 0 ? '+' : '−') + ' '), n: 'Model türü doğru ama yön ters.', y: 'İşaret hatası' };
    return { konu: 'log', kok: `<p>“<b>${dog}</b>” yorumu aşağıdaki tahmin edilmiş modellerden hangisine aittir?</p>`,
      secenek: E.opts({ t: eqs[tur], n: 'Doğru. ' + LKURAL[tur] }, [...diger, isaret]),
      adim: [{ b: '1. Yorumdaki ipuçları', h: `Açıklayıcı değişken ${/yüzde 1 arttığında/.test(dog) ? 'yüzde' : 'birim'} olarak, bağımlı değişken ${/yaklaşık yüzde/.test(dog) ? 'yüzde' : 'birim'} olarak değişiyor.` }, { b: '2. Logaritmayı yerleştirin', h: 'Yüzde ile değişen tarafta logaritma vardır.' }, { b: '3. Sonuç', h: `<span class="f">${eqs[tur]}</span> (${LAD[tur]})` }, { b: 'Dört model bir arada', h: LTABLO }],
      olcer: 'Yorumdan geriye giderek model türünü kurabilme; dört modeli bir sistem olarak görebilme.' };
  };
  G.logcoklu = function () {
    const S = [
      { y: 'konut fiyatı', l: 'havadaki karbondioksit yoğunluğu', d: 'oda sayısı', du: 'oda', bl: [-0.652, -0.718, -0.54], bd: [0.081, 0.11, 0.25], a: [9.2, 11.08] },
      { y: 'ücret', l: 'firma büyüklüğü', d: 'deneyim', du: 'yıl', bl: [0.12, 0.18], bd: [0.02, 0.035], a: [1.8, 2.3] },
      { y: 'ihracat', l: 'reel döviz kuru', d: 'ticaret anlaşması sayısı', du: 'anlaşma', bl: [0.45, 0.8], bd: [0.04, 0.06], a: [3.4, 4.1] }
    ];
    const s = pick(S); const bl = pick(s.bl), bd = pick(s.bd), a = pick(s.a);
    const eq = `ln(${s.y}) = ${f(a, 4)} ${sg(bl)} ${f(Math.abs(bl), 4)} · ln(${s.l}) + ${f(bd, 4)} · ${s.d}`;
    const yon = bl < 0 ? 'azalır' : 'artar';
    const dogL = `${up(s.d)} sabitken ${s.l} yüzde 1 arttığında ${s.y} yaklaşık yüzde ${f(Math.abs(bl), 4)} ${yon}.`;
    const dogD = `${up(s.l)} sabitken ${s.d} 1 ${s.du} arttığında ${s.y} yaklaşık yüzde ${f(bd * 100, 4)} artar.`;
    const lMi = Math.random() < 0.55;
    const yan = lMi ? [
      { t: `ln(${s.d}) sabitken ${s.l} yüzde 1 arttığında ${s.y} yaklaşık yüzde ${f(Math.abs(bl), 4)} ${yon}.`, n: `${up(s.d)} modelde logaritmasız yer alıyor; “sabit tutulan” değişken ${s.d} kendisidir.`, y: 'Modelde olmayan dönüşümü sabit tutma' },
      { t: `${up(s.d)} sabitken ${s.l} yüzde 1 arttığında ${s.y} yaklaşık yüzde ${f(Math.abs(bl) * 100, 4)} ${yon}.`, n: 'Log-log ilişkide katsayı doğrudan esnekliktir; 100 ile çarpılmaz.', y: 'Esnekliği 100 ile çarpma' },
      { t: `${up(s.d)} sabitken ${s.l} 1 birim arttığında ${s.y} yaklaşık ${f(Math.abs(bl), 4)} birim ${yon}.`, n: 'İki taraf da logaritmik: yüzde değişmeler söz konusu.', y: 'Logaritmayı görmezden gelme' },
      { t: `${up(s.d)} da değişirken ${s.l} yüzde 1 arttığında ${s.y} yaklaşık yüzde ${f(Math.abs(bl), 4)} ${yon}.`, n: 'Çoklu regresyonda katsayı, diğer değişkenler sabitken yorumlanır.', y: 'Diğer değişkenler sabitken koşulunu atlama' },
      { t: `${up(s.d)} sabitken ln(${s.l}) yüzde 1 arttığında ln(${s.y}) ${f(Math.abs(bl), 4)} ${yon}.`, n: 'Yorum logaritmalar üzerinden değil, değişkenlerin kendisi üzerinden yapılır.', y: 'Yorumu logaritma üzerinden yapma' }] : [
      { t: `${up(s.l)} sabitken ${s.d} 1 ${s.du} arttığında ${s.y} yaklaşık yüzde ${f(bd, 4)} artar.`, n: 'Log-düzey ilişkide katsayı 100 ile çarpılır.', y: 'Log modelde 100 çarpanını unutma' },
      { t: `ln(${s.l}) sabitken ${s.d} yüzde 1 arttığında ${s.y} yaklaşık yüzde ${f(bd, 4)} artar.`, n: `${up(s.d)} logaritmasız: değişimi “1 ${s.du}” olarak düşünülür.`, y: 'Model türünü karıştırma' },
      { t: `${up(s.l)} sabitken ${s.d} 1 ${s.du} arttığında ${s.y} ${f(bd, 4)} birim artar.`, n: 'Bağımlı değişken logaritmik: yüzde değişme söz konusu.', y: 'Logaritmayı görmezden gelme' },
      { t: `${up(s.l)} da değişirken ${s.d} 1 ${s.du} arttığında ${s.y} yaklaşık yüzde ${f(bd * 100, 4)} artar.`, n: 'Katsayı diğer değişken sabitken yorumlanır.', y: 'Diğer değişkenler sabitken koşulunu atlama' }];
    return { konu: 'log', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eq}</p><p>${lMi ? `ln(${s.l})` : s.d} katsayısının doğru yorumu hangisidir?</p>`,
      secenek: E.opts({ t: lMi ? dogL : dogD, n: 'Doğru. ' + (lMi ? LKURAL.ll : LKURAL.ld) }, yan, () => ({ t: (lMi ? dogD : dogL), n: 'Bu diğer katsayının yorumu.', y: 'Katsayıları karıştırma' })),
      adim: [{ b: '1. Hangi katsayı?', h: lMi ? `ln(${s.l}) katsayısı: iki taraf logaritmik → esneklik.` : `${s.d} katsayısı: bağımlı değişken logaritmik, açıklayıcı düzey → yarı esneklik.` }, { b: '2. Sabit tutulan', h: `Diğer değişken (${lMi ? s.d : s.l}) modelde nasıl yer alıyorsa öyle sabit tutulur.` }, { b: '3. Yorum', h: `<span class="hl">${lMi ? dogL : dogD}</span>` }, { b: 'Dört model bir arada', h: LTABLO }],
      olcer: 'Çoklu ve karma logaritmik modelde her katsayıyı kendi dönüşümüyle ve “diğerleri sabitken” koşuluyla okuyabilme.' };
  };

  /* ================= ÇOKLU REGRESYON ================= */
  G.coklu = function () {
    const c = pick(E.CCTX);
    const eq = `Tahmini ${low(c.y)} = ${f(c.b0, 4)} ${c.v.map(v => `${sg(v.b)} ${f(Math.abs(v.b), 4)} · ${low(v.ad)}`).join(' ')}`;
    const birim = `<p class="birim">${up(c.y)}: ${c.yb}; ${c.v.map(v => `${low(v.ad)}: ${v.u}`).join('; ')}.</p>`;
    const val = v => rnd(v.r[0] + v.r[2] * rint(0, Math.floor((v.r[1] - v.r[0]) / v.r[2])), 4);
    const w = Math.random();
    if (w < 0.25) {
      // ceteris paribus yorumu
      const i = rint(0, c.v.length - 1); const v = c.v[i]; const dig = c.v.filter((_, j) => j !== i).map(x => low(x.ad)).join(' ve ');
      const dog = `${up(dig)} sabitken ${low(v.ad)} 1 ${v.u} arttığında ${low(c.y)} ortalama ${f(Math.abs(v.b), 4)} ${c.yb} ${v.b < 0 ? 'azalır' : 'artar'}.`;
      return { konu: 'coklu', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eq}</p>${birim}<p>${low(v.ad)} katsayısının doğru yorumu hangisidir?</p>`,
        secenek: E.opts({ t: dog, n: 'Çoklu regresyonda her katsayı, diğer açıklayıcı değişkenler sabitken (ceteris paribus) yorumlanır.' }, [
          { t: `${up(v.ad)} 1 ${v.u} arttığında ${low(c.y)} ortalama ${f(Math.abs(v.b), 4)} ${c.yb} ${v.b < 0 ? 'azalır' : 'artar'}; ${dig} de aynı anda değişir.`, n: 'Katsayı diğerleri sabitken yorumlanır.', y: 'Diğer değişkenler sabitken koşulunu atlama' },
          { t: `${up(dig)} sabitken ${low(v.ad)} 1 ${v.u} arttığında ${low(c.y)} ortalama ${f(Math.abs(v.b), 4)} ${c.yb} ${v.b < 0 ? 'artar' : 'azalır'}.`, n: 'Yön ters.', y: 'İşaret hatası' },
          { t: `${up(dig)} sabitken ${low(v.ad)} yüzde 1 arttığında ${low(c.y)} ortalama yüzde ${f(Math.abs(v.b), 4)} ${v.b < 0 ? 'azalır' : 'artar'}.`, n: 'Model düzey-düzey; yüzde yorumu yapılmaz.', y: 'Düzey ile yüzde yorumunu karıştırma' },
          { t: `${up(dig)} sabitken ${low(c.y)} 1 ${c.yb} arttığında ${low(v.ad)} ortalama ${f(Math.abs(v.b), 4)} ${v.u} ${v.b < 0 ? 'azalır' : 'artar'}.`, n: 'Roller ters çevrilmiş.', y: 'Bağımlı ve bağımsız değişkeni ters okuma' }]),
        adim: [{ b: 'Ceteris paribus', h: `Katsayı ${f(v.b, 4)}, ${dig} değişmezken ${low(v.ad)} değişiminin etkisidir.` }, { b: 'Yorum', h: `<span class="hl">${dog}</span>` }],
        olcer: 'Çoklu regresyon katsayısını “diğerleri sabitken” koşuluyla ve birimleriyle yorumlayabilme.' };
    }
    if (w < 0.65) {
      const A = c.v.map(val), Bv = A.slice(); const k = sample(c.v.map((_, i) => i), Math.random() < 0.5 ? 1 : 2);
      k.forEach(i => { let nv; do { nv = val(c.v[i]); } while (nv === A[i]); Bv[i] = nv; });
      const fark = sum(c.v.map((v, i) => v.b * (Bv[i] - A[i])));
      const ozell = arr => c.v.map((v, i) => `${low(v.ad)} ${f(arr[i], 4)} ${v.u}`).join(', ');
      const diag = [{ v: fark + c.b0, m: 'İki kişi arasındaki farkta sabit terim birbirini götürür.', y: 'Farkta sabiti ekleme' }, { v: -fark, m: 'Farkın yönünü ters aldınız.', y: 'Fark hesabında yön hatası' }, { v: sum(c.v.map((v, i) => v.b * Bv[i])), m: 'Bu B’nin tahmininin sabit hariç kısmı; A’nın tahminini çıkarmalısınız.', y: 'Fark ile düzeyi karıştırma' }];
      if (k.length > 1) diag.push({ v: c.v[k[0]].b * (Bv[k[0]] - A[k[0]]), m: 'Yalnız bir değişkendeki farkı hesaba kattınız; iki değişken farklı.', y: 'Değişkenlerden birini atlama' });
      return { konu: 'coklu', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eq}</p>${birim}<p><b>A:</b> ${ozell(A)}.<br><b>B:</b> ${ozell(Bv)}.</p><p>Modele göre B’nin tahmini ${low(c.y)} değeri A’nınkinden ne kadar farklıdır (B − A)?</p>`,
        sayi: [{ e: 'Fark (B − A), ' + c.yb, c: fark, d: c.d, tol: Math.pow(10, -c.d), diag }],
        adim: [{ b: '1. Neyin değiştiğine bakın', h: `Farklı olan: ${k.map(i => low(c.v[i].ad)).join(' ve ')}. Diğerlerinin katkısı birbirini götürür.` },
          { b: '2. Her farkı katsayıyla çarpın', h: k.map(i => `<span class="f">${f(c.v[i].b, 4)} · (${f(Bv[i], 4)} − ${f(A[i], 4)}) = ${f(c.v[i].b * (Bv[i] - A[i]), 4)}</span>`).join('<br>') },
          { b: '3. Toplayın', h: `<span class="f">ΔŶ = <span class="hl">${f(fark, c.d)} ${c.yb}</span></span>. Sabit terim farkta yer almaz.` }],
        olcer: 'Çoklu regresyonda “diğer değişkenler sabitken” fikrini fark hesabıyla somutlaştırabilme.' };
    }
    const A = c.v.map(val); const y = c.b0 + sum(c.v.map((v, i) => v.b * A[i]));
    return { konu: 'coklu', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eq}</p>${birim}<p>${c.v.map((v, i) => `${low(v.ad)} ${f(A[i], 4)} ${v.u}`).join(', ')} olan bir gözlem için tahmini ${low(c.y)} kaçtır?</p>`,
      sayi: [{ e: 'Tahmini ' + low(c.y) + ', ' + c.yb, c: y, d: c.d, tol: Math.pow(10, -c.d), diag: [{ v: y - c.b0, m: 'Sabit terimi eklemeyi unuttunuz.', y: 'Sabit terimi unutma' }, { v: c.b0 + sum(c.v.map((v, i) => Math.abs(v.b) * A[i])), m: 'Negatif katsayıların işaretini dikkate almadınız.', y: 'İşaret hatası' }] }],
      adim: [{ b: '1. Her değişkenin katkısı', h: c.v.map((v, i) => `<span class="f">${f(v.b, 4)} · ${f(A[i], 4)} = ${f(v.b * A[i], 4)}</span>`).join('<br>') }, { b: '2. Sabit ile toplayın', h: `<span class="f">${f(c.b0, 4)} + (${c.v.map((v, i) => f(v.b * A[i], 4)).join(') + (')}) = <span class="hl">${f(y, c.d)} ${c.yb}</span></span>` }],
      olcer: 'Çoklu regresyon denklemini bütün değişkenlerle doğru kullanabilme.' };
  };

  /* ================= TAM ÇOKLU DOĞRUSALLIK ================= */
  G.coklud = function () {
    const tam = [
      { m: 'Enflasyon = β₀ + β₁ · Tasarruf + β₂ · Tüketim + β₃ · Toplam gelir + u', ek: 'Toplam gelir ≡ Tüketim + Tasarruf', n: 'Toplam gelir, diğer iki açıklayıcının tam doğrusal toplamıdır.' },
      { m: 'Maaş = β₀ + β₁ · Yaş + β₂ · Doğum yılı + β₃ · Eğitim + u', ek: 'Veriler tek bir yılda (2025) toplanmıştır.', n: 'Yaş = 2025 − Doğum yılı: tam doğrusal bağ var.' },
      { m: 'Harcama = β₀ + β₁ · Ücret geliri + β₂ · Kira geliri + β₃ · Toplam gelir + u', ek: 'Toplam gelir ≡ Ücret geliri + Kira geliri', n: 'Toplam gelir diğer iki açıklayıcının toplamıdır.' },
      { m: 'Elektrik tüketimi = β₀ + β₁ · Sıcaklık (santigrat) + β₂ · Sıcaklık (fahrenhayt) + u', ek: 'Fahrenhayt = 32 + 1,8 · Santigrat', n: 'Aynı büyüklük iki birimle ölçülmüş: tam doğrusal bağ var.' },
      { m: 'Tasarruf oranı = β₀ + β₁ · Gıda payı + β₂ · Konut payı + β₃ · Diğer harcamalar payı + u', ek: 'Üç pay her hane için toplam yüzde 100’dür.', n: 'Payların toplamı sabit (100): sabit terimle birlikte tam doğrusal bağ oluşur.' },
      { m: 'Kira = β₀ + β₁ · Metrekare + β₂ · Santimetrekare + u', ek: '1 metrekare = 10.000 santimetrekare', n: 'Aynı büyüklük iki birimle ölçülmüş.' },
      { m: 'Ücret = β₀ + β₁ · Kadın + β₂ · Erkek + β₃ · Eğitim + u', ek: 'Kadın ve Erkek kukla değişkenleri her gözlemde toplam 1’dir.', n: 'Kadın + Erkek = 1 = sabit terimin değişkeni: kukla değişken tuzağı.' }
    ];
    const tamOlmayan = [
      { t: 'Ücret = β₀ + β₁ · Deneyim + β₂ · Deneyim² + u', n: 'Karesi alınmış değişken doğrusal bir dönüşüm değildir; tam çoklu doğrusallık yok.', y: 'Kare terimi tam çoklu doğrusallık sanma' },
      { t: 'Tüketim = β₀ + β₁ · Gelir + β₂ · ln(Gelir) + u', n: 'Logaritma doğrusal olmayan bir dönüşümdür.', y: 'Doğrusal olmayan dönüşümü tam bağ sanma' },
      { t: 'Ücret = β₀ + β₁ · Eğitim + β₂ · Deneyim + u (eğitim ile deneyim arasındaki korelasyon 0,92)', n: 'Korelasyon çok yüksek ama tam değil; varsayım ihlal edilmez, yalnız varyans büyür.', y: 'Yüksek korelasyonu tam bağ sanma' },
      { t: 'Not ortalaması = β₀ + β₁ · Çalışma süresi + β₂ · Uyku süresi + u', n: 'İki değişken arasında tanım gereği bir bağ yok.', y: 'Kavramsal yakınlığı tam bağ sanma' },
      { t: 'Fiyat = β₀ + β₁ · Metrekare + β₂ · Oda sayısı + u', n: 'Oda sayısı metrekareyle ilişkili olabilir ama tam doğrusal bir fonksiyonu değildir.', y: 'Yüksek korelasyonu tam bağ sanma' },
      { t: 'Tasarruf = β₀ + β₁ · Gelir + β₂ · Tüketim + u (Tasarruf ≡ Gelir − Tüketim)', n: 'Özdeşlik bağımlı değişkeni içeriyor; açıklayıcılar arasında tam bağ yok. Bu model başka bir nedenle anlamsızdır: sonuç önceden bellidir.', y: 'Bağımlı değişkeni içeren özdeşliği tam çoklu doğrusallık sanma' }
    ];
    const v = Math.random();
    if (v < 0.25) {
      // 168 saat: ceteris paribus anlamsızlığı
      return { konu: 'coklud', kok: '<p>Bir öğrencinin haftası 168 saattir ve bu süre dört etkinliğe bölünmektedir: ders çalışma, uyku, iş ve boş zaman. Araştırmacı şu modeli tahmin etmek istiyor:</p><p class="eq">Not ortalaması = β₀ + β₁ · Ders çalışma + β₂ · Uyku + β₃ · İş + β₄ · Boş zaman + u</p><p>β₁ katsayısını “diğer etkinlikler sabitken ders çalışma süresi 1 saat artarsa” diye yorumlamak neden sorunludur?</p>',
        secenek: E.opts({ t: 'Dört süre toplamda 168 saate eşit olduğundan, diğer üçü sabitken ders çalışma süresi değişemez; dört değişken arasında tam doğrusal bağ vardır.', n: 'Ders çalışma = 168 − Uyku − İş − Boş zaman: tam çoklu doğrusallık. Çözüm: bir etkinlik modelden çıkarılır; o zaman katsayılar çıkarılan etkinliğe göre yorumlanır.' }, [
          { t: 'Uyku süresi ile ders çalışma süresi arasındaki korelasyon yüksek olabileceğinden tahminler sapmalı olur.', n: 'Yüksek korelasyon sapma yaratmaz; buradaki sorun tam doğrusal bağdır.', y: 'Yüksek korelasyonu tam bağ sanma' },
          { t: 'Not ortalaması 0 ile 4 arasında olduğundan doğrusal model kurulamaz.', n: 'Bağımlı değişkenin sınırlı olması bu sorunun kaynağı değil.', y: 'Asıl sorunu kaçırma' },
          { t: 'Model parametrelerde doğrusal olmadığı için.', n: 'Model parametrelerde doğrusaldır.', y: 'Varsayımları karıştırma' },
          { t: 'Hata teriminin varyansı öğrencilere göre değişebileceği için.', n: 'Değişen varyans yorum sorunu yaratmaz; standart hataları etkiler.', y: 'Varsayımları karıştırma' }]),
        adim: [{ b: '1. Özdeşlik', h: '<span class="f">Ders + Uyku + İş + Boş = 168</span>' }, { b: '2. Sonuç', h: 'Üçü sabitse dördüncüsü de sabittir; “1 saat artarsa” düşünce deneyi yapılamaz. Katsayılar tek biçimde hesaplanamaz.' }, { b: '3. Çözüm', h: 'Bir etkinliği (örneğin boş zaman) modelden çıkarın. Bu durumda β₁: “boş zamandan alınıp ders çalışmaya verilen 1 saatin” etkisidir.' }],
        olcer: 'Ceteris paribus yorumunun ne zaman anlamsızlaştığını özdeşlikten görebilme.' };
    }
    const c = pick(tam);
    if (v < 0.6) return { konu: 'coklud', kok: `<p>Aşağıdaki model sıradan en küçük kareler yöntemiyle tahmin edilmek isteniyor:</p><p class="eq">${c.m}</p><p>${c.ek}</p><p>Bu modelde hangi varsayım ihlal edilir?</p>`,
      secenek: E.opts({ t: 'Tam çoklu doğrusallığın olmaması', n: 'Doğru. ' + c.n }, [{ t: 'Sabit varyans', n: 'Sabit varyans hata teriminin yayılımıyla ilgilidir.', y: 'Varsayımları karıştırma' }, { t: 'Koşullu sıfır ortalama', n: 'Bu varsayım hata terimi ile açıklayıcılar arasındaki ilişkiyle ilgilidir.', y: 'Varsayımları karıştırma' }, { t: 'Parametrelerde doğrusallık', n: 'Model parametrelerde doğrusaldır.', y: 'Varsayımları karıştırma' }, { t: 'Rassal örnekleme', n: 'Sorun örneklemde değil, değişkenlerin tanımında.', y: 'Varsayımları karıştırma' }]),
      adim: [{ b: '1. Bağı bulun', h: c.ek }, { b: '2. Neden sorun?', h: c.n + ' Bir değişkenin etkisi diğerlerinden ayrılamaz; katsayılar tek biçimde hesaplanamaz.' }, { b: '3. Çözüm', h: 'Tam bağlı değişkenlerden biri modelden çıkarılır.' }],
      olcer: 'Tam çoklu doğrusallığı özdeşlikten çıkarabilme.' };
    return { konu: 'coklud', kok: '<p>Aşağıdaki modellerden hangisinde <b>tam çoklu doğrusallık</b> vardır?</p>',
      secenek: E.opts({ t: c.m + ' (' + c.ek + ')', n: 'Doğru. ' + c.n }, sample(tamOlmayan, 4)),
      adim: [{ b: 'Tam bağ ne demek?', h: 'Bir açıklayıcı değişken, diğerlerinin (ve sabitin) tam doğrusal birleşimi olarak yazılabiliyorsa tam çoklu doğrusallık vardır.' }, { b: 'Tuzaklar', h: 'Kare ve logaritma doğrusal dönüşüm değildir. Çok yüksek ama 1 olmayan korelasyon da tam bağ değildir.' }, { b: 'Sonuç', h: c.m + '<br>' + c.n }],
      olcer: 'Yüksek korelasyon, doğrusal olmayan dönüşüm ve tam doğrusal bağı ayırt edebilme.' };
  };

  /* ================= İHMAL EDİLEN DEĞİŞKEN ================= */
  const IC = [{ y: 'Maaş', x1: 'Eğitim', x2: 'Yetenek', u1: 'yıl', yu: 'bin ₺' }, { y: 'Not ortalaması', x1: 'Ders çalışma süresi', x2: 'Önceki başarı', u1: 'saat', yu: 'puan' }, { y: 'Konut fiyatı', x1: 'Metrekare', x2: 'Semtin gelir düzeyi', u1: 'metrekare', yu: 'bin ₺' }, { y: 'Satış', x1: 'Reklam harcaması', x2: 'Rakip firma fiyatı', u1: 'bin ₺', yu: 'adet' }, { y: 'Uyku süresi', x1: 'Çalışma süresi', x2: 'Stres düzeyi', u1: 'saat', yu: 'dakika' }, { y: 'Doğum ağırlığı', x1: 'Annenin içtiği sigara sayısı', x2: 'Hane geliri', u1: 'adet', yu: 'gram' }];
  G.ihmal = function () {
    const c = pick(IC);
    if (Math.random() < 0.4) {
      const b1 = pick([0.5, 0.8, 1.2, 2]), b2 = pick([0.3, 0.5, -0.4, 1.5]), d1 = pick([0.2, 0.4, -0.3, 0.6]);
      const bt = b1 + b2 * d1;
      return { konu: 'ihmal', kok: `<p>Gerçek model: <span class="f">${c.y} = β₀ + ${f(b1)} · ${low(c.x1)} ${b2 < 0 ? '−' : '+'} ${f(Math.abs(b2))} · ${low(c.x2)} + u</span></p><p>${up(c.x2)} ile ${low(c.x1)} arasındaki ilişki <span class="f">${c.x2} = δ₀ ${d1 < 0 ? '−' : '+'} ${f(Math.abs(d1))} · ${low(c.x1)} + v</span> biçimindedir.</p><p>Araştırmacı ${low(c.x2)} değişkenini modele katmadan <span class="f">${c.y} = β₀ + β₁ · ${low(c.x1)} + e</span> modelini tahmin ederse, β̃₁ tahmincisinin beklenen değeri kaç olur?</p>`,
        sayi: [{ e: 'E(β̃₁)', c: bt, d: 2, tol: 0.005, diag: [{ v: b1, m: 'Bu gerçek değer; ihmal sapmayı ekler.', y: 'İhmal edilen değişken sapmasını görmeme' }, { v: b1 - b2 * d1, m: 'Sapma eklenir: E(β̃₁) = β₁ + β₂ · δ₁.', y: 'Sapma işaretini ters kurma' }, { v: b2 * d1, m: 'Bu yalnız sapma terimi; gerçek değere eklenmeli.', y: 'Sapma ile tahmini karıştırma' }, { v: b1 + b2, m: 'β₂, δ₁ ile çarpılmalı.', y: 'δ₁’i atlama' }] }],
        adim: [{ b: '1. Formül', h: '<span class="f">E(β̃₁) = β₁ + β₂ · δ₁</span>' }, { b: '2. Yerine koyun', h: `<span class="f">${f(b1)} + (${f(b2)}) · (${f(d1)}) = <span class="hl">${f(bt, 2)}</span></span>` }, { b: '3. Yorum', h: `Sapma ${f(b2 * d1, 2)}: ${b2 * d1 > 0 ? 'β₁ ortalamada büyük tahmin edilir (yukarı yönlü sapma).' : 'β₁ ortalamada küçük tahmin edilir (aşağı yönlü sapma).'}` }],
        olcer: 'İhmal edilen değişken sapmasının büyüklüğünü iki parçadan kurabilme.' };
    }
    const b2 = pick([1, -1]); const kor = pick([1, -1, 1, -1, 0]); const sap = b2 * kor;
    const korT = kor > 0 ? 'pozitiftir' : kor < 0 ? 'negatiftir' : 'sıfırdır (ilişkisizdir)';
    const all = ['Pozitif yönlü sapma: β̂₁ gerçek değerinden ortalamada büyük tahmin edilir.', 'Negatif yönlü sapma: β̂₁ gerçek değerinden ortalamada küçük tahmin edilir.', 'Sapma oluşmaz: ihmal edilen değişken modeldeki değişkenle ilişkisiz.', 'Sapma oluşmaz; çünkü ihmal edilen değişkenin etkisi hata terimine geçer.', 'Sapmanın yönü belirlenemez; yalnız varyans etkilenir.'];
    const why = ['İki işaretin çarpımı pozitif olduğunda sapma pozitiftir.', 'İki işaretin çarpımı negatif olduğunda sapma negatiftir.', 'Korelasyon sıfır ise sapma terimi sıfırdır.', 'Etki hata terimine geçer ama hata terimi artık açıklayıcı değişkenle ilişkili olur; sorun tam da budur.', 'Sapmanın yönü iki işaretten belirlenir.'];
    const di = sap > 0 ? 0 : sap < 0 ? 1 : 2;
    return { konu: 'ihmal', kok: `<p>Gerçek model: <span class="f">${c.y} = β₀ + β₁ · ${low(c.x1)} + β₂ · ${low(c.x2)} + u</span></p><p>Araştırmacı ${low(c.x2)} değişkenini gözlemleyemediği için yalnız <span class="f">${c.y} = β₀ + β₁ · ${low(c.x1)} + v</span> modelini tahmin ediyor.</p><p>${up(c.x2)} değişkeninin ${low(c.y)} üzerindeki etkisi <b>${b2 > 0 ? 'pozitif (β₂ &gt; 0)' : 'negatif (β₂ &lt; 0)'}</b> ve ${low(c.x1)} ile ${low(c.x2)} arasındaki korelasyon <b>${korT}</b>.</p><p>Tahmin edilen β̂₁ için hangisi doğrudur?</p>`,
      secenek: E.opts({ t: all[di], n: why[di] }, all.filter((_, i) => i !== di).map(t => ({ t, n: why[all.indexOf(t)], y: 'İhmal edilen değişken sapmasının yönünü kuramama' }))),
      adim: [{ b: '1. Sapma formülü', h: '<span class="f">E(β̃₁) = β₁ + β₂ · δ̃₁</span>; δ̃₁’in işareti korelasyonun işaretiyle aynıdır.' },
        { b: '2. İşaret tablosu', h: tablo(['', 'Korelasyon &gt; 0', 'Korelasyon &lt; 0'], [['β₂ &gt; 0', 'Pozitif sapma', 'Negatif sapma'], ['β₂ &lt; 0', 'Negatif sapma', 'Pozitif sapma']]) + 'Korelasyon sıfırsa sapma yoktur.' },
        { b: '3. Sezgi', h: kor === 0 ? `${up(c.x2)} ile ${low(c.x1)} birlikte hareket etmediği için ${low(c.x1)} katsayısı ${low(c.x2)} etkisini üstlenmez.` : `${up(c.x1)} arttığında ${low(c.x2)} de ${kor > 0 ? 'artma' : 'azalma'} eğiliminde. Model ${low(c.x2)} etkisini ${low(c.x1)} katsayısına yükler: <span class="hl">${all[di]}</span>` }],
      olcer: 'Sapmanın yönünü ezber tablodan değil, iki işaretin birlikte nasıl çalıştığından çıkarabilme.' };
  };

  /* ================= DEĞİŞEN VARYANS ================= */
  G.dv = function () {
    const tip = pick(['huni', 'huni', 'ters', 'sabit', 'egri']);
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const x = 1 + Math.random() * 9; const z = (Math.random() + Math.random() + Math.random() - 1.5) * 1.6; let e;
      if (tip === 'huni') e = z * (0.15 + 0.32 * x); else if (tip === 'ters') e = z * (0.15 + 0.32 * (10 - x)); else if (tip === 'sabit') e = z * 1.4; else e = 0.32 * (x - 5.5) ** 2 - 2.2 + z * 0.5;
      pts.push([x, Math.max(-5.8, Math.min(5.8, e))]);
    }
    const ctx = pick([['Hane geliri (bin ₺)', 'Gıda harcaması kalıntıları'], ['Firma büyüklüğü (çalışan)', 'Kâr kalıntıları'], ['Yaş (yıl)', 'Ücret kalıntıları'], ['Ülkenin gelir düzeyi', 'Enflasyon kalıntıları']]);
    const hepsi = ['Değişen varyans: kalıntıların yayılımı açıklayıcı değişken arttıkça genişliyor.', 'Değişen varyans: kalıntıların yayılımı açıklayıcı değişken arttıkça daralıyor.', 'Belirgin bir sorun yok: kalıntılar sıfır çevresinde her yerde benzer genişlikte dağılıyor.', 'İlişki doğrusal değil: kalıntılar sistematik bir eğri çiziyor; model kalıbı yanlış kurulmuş olabilir.', 'Tam çoklu doğrusallık: kalıntılar aynı doğru üzerinde toplanıyor.'];
    const neden = ['Yayılım sağa doğru genişliyor.', 'Yayılım sağa doğru daralıyor.', 'Yayılım her yerde benzer ve kalıp yok.', 'Kalıntılarda eğri biçiminde bir kalıp var.', 'Tam çoklu doğrusallık açıklayıcı değişkenler arasındaki bir sorundur; kalıntı grafiğinden okunmaz.'];
    const di = { huni: 0, ters: 1, sabit: 2, egri: 3 }[tip];
    return { konu: 'dv', kok: `<p>Bir basit regresyonun kalıntıları açıklayıcı değişkene karşı çizilmiştir:</p>${sekil(0)}<p>Grafik en çok hangi durumu düşündürür?</p>`,
      sekiller: [{ xmin: 0, xmax: 10, ymin: -6, ymax: 6, gx: 2, gy: 2, pts, line: { b0: 0, b1: 0 }, lineKind: 'sifir', xlab: ctx[0], ylab: 'Kalıntı (û)', r: 4 }],
      secenek: E.opts({ t: hepsi[di], n: neden[di] }, hepsi.filter((_, i) => i !== di).map(t => ({ t, n: neden[hepsi.indexOf(t)], y: 'Kalıntı grafiğini yanlış okuma' }))),
      adim: [{ b: '1. Ortalamaya bakın', h: 'Kalıntılar sıfır çizgisinin çevresinde dengeli mi, yoksa bir eğri mi çiziyor?' }, { b: '2. Genişliğe bakın', h: 'Sol, orta ve sağ bölgede noktaların dikey yayılımı aynı mı?' }, { b: '3. Sonuç', h: `<span class="hl">${hepsi[di]}</span>` + (di < 2 ? '<br>Değişen varyans katsayıları sapmalı yapmaz; standart hataları ve testleri güvenilmez kılar.' : '') }],
      olcer: 'Kalıntı grafiğinde ortalama ile yayılımı ayrı ayrı okuyarak varsayım ihlalini teşhis edebilme.' };
  };

  /* ================= DOĞRU / YANLIŞ BLOĞU (karışık) ================= */
  G.dy = function () {
    const havuzlar = ['r2', 'ols', 'tanim', 'varsayim', 'gm'];
    const sec = []; const gs = new Set();
    for (let t = 0; t < 200 && sec.length < 6; t++) { const h = pick(havuzlar); const x = pick(E.HAVUZ[h]); const key = h + ':' + x.g; if (gs.has(key)) continue; gs.add(key); sec.push(x); }
    const kd = sec.filter(x => x.d).length; if (kd < 2 || kd > 4) return G.dy();
    return { konu: 'dy', kok: '<p>Aşağıdaki ifadelerin her birini doğru ya da yanlış olarak işaretleyiniz. Sınavda her doğru işaret puan kazandırır, her yanlış işaret puan kaybettirir; emin olmadığınız ifadeyi boş bırakabilirsiniz.</p>',
      dy: sec.map(x => ({ t: x.t, d: !!x.d, n: x.n, y: 'Kavramsal yanılgı' })), adim: sec.map((x, i) => ({ b: `${i + 1}. ${x.d ? 'Doğru' : 'Yanlış'}`, h: x.n })),
      olcer: 'Birbirinden bağımsız ifadeleri tek tek, gerekçeli olarak sınayabilme.' };
  };

  /* ================= TABLO OKUMA ================= */
  G.tablooku = function () {
    const c = pick(E.CTX); const n = pick([10, 12, 13, 15]);
    const v = veriUret(c, 5, { el: true }); if (!v) return G.tablooku();
    const m = v.m; const sxx = rnd(v.o.sxx * n / 5, 4), sxy = rnd(v.o.sxy * n / 5, 4), syy = rnd(v.o.tkt * n / 5, 4);
    const mx = v.o.mx, my = v.o.my; const b1 = sxy / sxx, b0 = my - b1 * mx;
    const sut = shuffle([['Σ(X − X̄)', '0'], ['Σ(Y − Ȳ)', '0'], ['Σ(X − X̄)(Y − Ȳ)', f(sxy, 4)], ['Σ(X − X̄)²', f(sxx, 4)], ['Σ(Y − Ȳ)²', f(syy, 4)], ['ΣX', f(mx * n, 4)], ['ΣY', f(my * n, 4)]]);
    return { konu: 'hesap', kok: `<p>${up(m.x)} (X) ile ${low(m.y)} (Y) arasındaki ilişki için ${n} gözlemlik bir hesap tablosunun toplam satırı aşağıdadır.</p>${birimNot(m)}${tablo(sut.map(s => s[0]), [sut.map(s => s[1])])}<p>Bu bilgilerle tahmin edilen modelin eğimi (${E.B1}) ve sabiti (${E.B0}) kaçtır?</p>`,
      sayi: [{ e: E.B1, c: b1, d: 4, tol: Math.max(0.0005, Math.abs(b1) * 0.005), diag: [{ v: sxx / sxy, m: 'Pay ile payda ters.', y: 'Eğim formülünü ters kurma' }, { v: sxy / syy, m: 'Paydada Σ(X − X̄)² olmalı.', y: 'Eğim formülünü ters kurma' }, { v: sxy / n, m: 'n’ye bölmek değil Σ(X − X̄)²’ye bölmek gerekir.', y: 'Eğim formülünü ters kurma' }] },
        { e: E.B0, c: b0, d: 4, tol: Math.max(0.001, Math.abs(b0) * 0.005), diag: [{ v: my * n - b1 * mx * n, m: 'Toplamları değil ortalamaları kullanın: X̄ = ΣX / n.', y: 'Toplam ile ortalamayı karıştırma' }, { v: my + b1 * mx, m: 'β̂₀ = Ȳ − β̂₁X̄.', y: 'Sabit terimde işaret hatası' }] }],
      adim: [{ b: '1. Gözlem sayısı ve ortalamalar', h: `n = ${n}. <span class="f">X̄ = ${f(mx * n, 4)} / ${n} = ${f(mx, 4)}, Ȳ = ${f(my * n, 4)} / ${n} = ${f(my, 4)}</span>` }, { b: '2. Gerekli sütunlar', h: 'Eğim için yalnız Σ(X − X̄)(Y − Ȳ) ve Σ(X − X̄)². Σ(Y − Ȳ)² eğim için gerekmez; R² için gerekir. Sapma toplamları her zaman sıfırdır.' }, { b: '3. Eğim', h: `<span class="f">β̂₁ = ${f(sxy, 4)} / ${f(sxx, 4)} = <span class="hl">${f(b1, 6)}</span></span>` }, { b: '4. Sabit', h: `<span class="f">β̂₀ = ${f(my, 4)} − (${f(b1, 6)}) · ${f(mx, 4)} = <span class="hl">${f(b0, 4)}</span></span>` }],
      olcer: 'Karışık sıralanmış bir hesap tablosundan doğru sütunları seçebilme.' };
  };

  /* ================= kayıt ================= */
  const KONU = {
    veri: 'Veri türleri', kavram: 'Temel kavramlar', tanim: 'Ekonometri, regresyon ve korelasyon', varsayim: 'Basit regresyon varsayımları',
    ols: 'Sıradan en küçük kareler', r2: 'Belirlilik katsayısı (R²)', cikti: 'Model çıktısını okuma', kovkor: 'Kovaryans ve korelasyon',
    hesap: 'Katsayı hesaplama', yorum: 'Katsayı yorumu', tahmin: 'Tahmin ve ters tahmin', birim: 'Ölçü birimi değişimi', grafik: 'Grafikten model okuma',
    kareler: 'Kareler toplamı (AKT, KKT, TKT)', log: 'Logaritmik modeller', coklu: 'Çoklu regresyon', coklud: 'Tam çoklu doğrusallık',
    ihmal: 'İhmal edilen değişken sapması', dv: 'Değişen varyans', gm: 'Gauss – Markov varsayımları', ilgisiz: 'İlgisiz değişken eklenmesi', dy: 'Doğru – yanlış bloğu'
  };
  const GEN = {
    veri: G.veri, kavram: G.kavram, tanim: G.tanim, varsayim: G.varsayim, ols: G.ols, r2: G.r2, cikti: G.cikti, kovkor: G.kovkor,
    hesap: () => Math.random() < 0.3 ? G.tablooku() : G.hesap(), yorum: G.yorum, tahmin: G.tahmin, birim: G.birim, grafik: G.grafik, kareler: G.kareler,
    log: G.log, coklu: G.coklu, coklud: G.coklud, ihmal: G.ihmal, dv: G.dv, gm: G.gm, ilgisiz: G.ilgisiz, dy: G.dy
  };

  // Sayısal ya da doğru-yanlış soruyu çoktan seçmeliye çevir (final biçimi)
  function mcq(q) {
    if (q.secenek) return q;
    if (q.sayi) {
      const p = pick(q.sayi);
      q.secenek = E.numOpts(p.c, p.d, p.diag);
      if (q.sayi.length > 1) q.kok += `<p><b>${p.e}</b> kaçtır?</p>`;
      delete q.sayi; return q;
    }
    if (q.dy) {
      const s = birDogru(q.dy);
      q.kok = q.kok.replace(/<p>Aşağıdaki ifadelerin[^<]*<\/p>/, '<p>Aşağıdaki ifadelerden hangileri doğrudur?</p>') + onermeListe(s);
      if (!/hangileri/.test(q.kok)) q.kok += '<p>Yukarıdaki ifadelerden hangileri doğrudur?</p>';
      q.secenek = E.onermeOpts(s.map(x => x.d)); q.adim = q.adim.slice(0, 3); delete q.dy; return q;
    }
    return q;
  }
  function uret(konu, cs) {
    let q;
    for (let t = 0; t < 6; t++) { try { q = GEN[konu](); if (q) break; } catch (e) { console.error(konu, e); } }
    if (!q) return null;
    if (cs) q = mcq(q);
    q.anaKonu = konu; q.konu = q.konu || konu;
    return q;
  }
  E.SORU = { G, GEN, KONU, uret, mcq };
})(window.E);
