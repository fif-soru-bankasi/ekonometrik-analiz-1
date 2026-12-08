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
  G.tanim = () => Math.random() < 0.35 ? G.tanimad() : onermeSorusu('tanim', E.HAVUZ.tanim, 'Ekonometri, regresyon ve korelasyon', 'Ekonometrinin amacını ve regresyon ile korelasyonun farkını sezebilme.');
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
    const P = [['Enflasyon oranı', 'İşsizlik oranı', -1, 'yüzde', 'yüzde'], ['Reklam harcaması', 'Satış', 1, 'bin ₺', 'bin adet'], ['Ders çalışma süresi', 'Sınav notu', 1, 'saat', 'puan'], ['Faiz oranı', 'Kredi talebi', -1, 'yüzde', 'milyar ₺'], ['Hava sıcaklığı', 'Doğalgaz tüketimi', -1, 'derece', 'yüz metreküp'], ['Gelir', 'Tasarruf', 1, 'bin ₺', 'bin ₺'], ['Günlük sigara sayısı', 'Akciğer kapasitesi', -1, 'adet', 'litre'], ['Şube sayısı', 'Mevduat hacmi', 1, 'on şube', 'milyar ₺'], ['Kredi faizi', 'Konut satışı', -1, 'yüzde', 'on bin adet'], ['Dolar kuru değişimi', 'Aylık enflasyon', 1, 'yüzde', 'yüzde'], ['Hisse başına temettü', 'Hisse fiyatı', 1, '₺', 'on ₺'], ['Fon getirisi', 'Fona para girişi', 1, 'yüzde', 'milyon ₺'], ['Kredi notu', 'Kredi faizi', -1, 'yüz puan', 'yüzde'], ['Fiyat oynaklığı', 'İşlem hacmi', 1, 'yüzde', 'yüz milyon ₺'], ['İşsizlik oranı', 'Enflasyondaki değişme', -1, 'yüzde', 'yüzde puan'], ['Ortalama sıcaklık', 'Elektrik faturası', -1, 'on derece', 'yüz ₺'], ['Kardeş sayısı', 'Eğitim süresi', -1, 'kişi', 'yıl'], ['Mağaza alanı', 'Aylık ciro', 1, 'yüz metrekare', 'yüz bin ₺'], ['Deneyim', 'Aylık ücret', 1, 'yıl', 'on bin ₺'], ['Reel kur endeksi', 'İhracat', -1, 'on puan', 'milyar dolar'], ['Haftalık çalışma süresi', 'Günlük uyku süresi', -1, 'on saat', 'saat'], ['Kart limiti', 'Kart harcaması', 1, 'on bin ₺', 'bin ₺']];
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
    return G.kovkor();
  };

  /* ================= KATSAYI HESAPLAMA ================= */
  G.hesap = function () {
    const c = pick(E.CTX.filter(c => c.xr[1] <= 1000)); const v = veriUret(c, pick([5, 5, 6]), { el: true }); if (!v) return G.hesap();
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
    if (Math.abs(y0) < 1e-9) return G.tahmin(); // sıfır cevap beşinci seçeneği üretemiyor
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
    { y: 'Aylık elektrik faturası', yb: '₺', x: 'Elektrik tüketimi', xb: 'kilovatsaat', gx: 50, gy: 100, xmax: 400, ymax: 1000, b0: [100, 200], k: [1] },
    { y: 'Gram altın fiyatı', yb: 'bin ₺', x: 'Dolar kuru', xb: '₺', gx: 5, gy: 0.5, xmax: 45, ymax: 5, b0: [0, 0.5], k: [1] },
    { y: 'Mevduat hacmi', yb: 'milyar ₺', x: 'Şube sayısı', xb: 'şube', gx: 20, gy: 1, xmax: 200, ymax: 14, b0: [1, 2], k: [1] },
    { y: 'Kaldıraç oranı', yb: 'yüzde', x: 'Toplam varlıklar', xb: 'milyar ₺', gx: 1, gy: 5, xmax: 10, ymax: 90, b0: [20, 25, 30], k: [1, 2] },
    { y: 'Aylık doğalgaz tüketimi', yb: 'milyon metreküp', x: 'Aylık ortalama sıcaklık', xb: 'derece', gx: 5, gy: 100, xmax: 30, ymax: 1300, b0: [900, 1000], k: [-1] },
    { y: 'Aylık kredi kartı harcaması', yb: 'bin ₺', x: 'Kart limiti', xb: 'bin ₺', gx: 10, gy: 2, xmax: 100, ymax: 26, b0: [2, 4], k: [1] },
    { y: 'Hisse senedi fiyatı', yb: '₺', x: 'Hisse başına temettü', xb: '₺', gx: 1, gy: 10, xmax: 10, ymax: 150, b0: [10, 20], k: [1] },
    { y: 'Aylık ciro', yb: 'milyon ₺', x: 'Mağaza alanı', xb: 'metrekare', gx: 100, gy: 0.5, xmax: 700, ymax: 4.5, b0: [0.5, 1], k: [1] },
    { y: 'Bireysel kredi faizi', yb: 'yüzde', x: 'Kredi notu', xb: 'yüz puan', gx: 2, gy: 5, xmax: 20, ymax: 80, b0: [70, 75], k: [-1] }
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
    { y: 'Doğum ağırlığı', x: ['Annenin içtiği sigara sayısı', 'Annenin yaşı', 'Hane geliri'], n: [694, 1388] },
    { y: 'Hisse senedinin aylık getirisi', x: ['Piyasa getirisi', 'Firma büyüklüğü', 'Defter değeri / piyasa değeri oranı'], n: [120, 240, 600] },
    { y: 'Bankanın kredi hacmi', x: ['Mevduat', 'Özkaynak', 'Şube sayısı'], n: [30, 330] },
    { y: 'Aylık enflasyon', x: ['Dolar kurundaki değişme', 'Para arzı büyümesi', 'Petrol fiyatındaki değişme'], n: [120, 192] },
    { y: 'Kaldıraç oranı', x: ['Firma büyüklüğü', 'Kârlılık', 'Maddi duran varlıkların payı'], n: [200, 2200] },
    { y: 'Aylık ihracat', x: ['Reel efektif kur', 'Dış talep endeksi', 'Ticaret anlaşması sayısı'], n: [132, 360] }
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
    ld: [{ y: 'Aylık ücret', x: 'Eğitim süresi', xb: 'yıl', b: [0.04, 0.06, 0.08, 0.11] }, { y: 'Kira', x: 'Dairenin büyüklüğü', xb: 'metrekare', b: [0.005, 0.008, 0.012] }, { y: 'Şirket değeri', x: 'Araştırma ve geliştirme çalışanı sayısı', xb: 'kişi', b: [0.02, 0.03, 0.05] }, { y: 'Konut fiyatı', x: 'Binanın yaşı', xb: 'yıl', b: [-0.01, -0.015, -0.02] }, { y: 'Hisse senedi fiyatı', x: 'Hisse başına kâr', xb: '₺', b: [0.03, 0.05, 0.08] }, { y: 'Konut fiyatı', x: 'Metroya yürüme süresi', xb: 'dakika', b: [-0.01, -0.02] }, { y: 'Fon büyüklüğü', x: 'Fonun yaşı', xb: 'yıl', b: [0.07, 0.1] }, { y: 'Aylık ihracat', x: 'Ticaret anlaşması sayısı', xb: 'anlaşma', b: [0.02, 0.04] }],
    dl: [{ y: 'Sağlık harcaması', yb: '₺', x: 'Kişi başına gelir', b: [1200, 4500, 45000] }, { y: 'Sınav puanı', yb: 'puan', x: 'Ders çalışma süresi', b: [8, 12, 25] }, { y: 'Günlük satış', yb: 'adet', x: 'Reklam harcaması', b: [150, 300, 600] }, { y: 'Haftalık çalışma süresi', yb: 'saat', x: 'Saatlik ücret', b: [4, 6, 9] }, { y: 'Kâr marjı', yb: 'yüzde puan', x: 'Firma büyüklüğü', b: [1.5, 2.5] }, { y: 'Aylık tasarruf', yb: '₺', x: 'Hane geliri', b: [800, 1500, 2500] }, { y: 'Ortalama yaşam süresi', yb: 'yıl', x: 'Kişi başına gelir', b: [300, 450, 600] }],
    ll: [{ y: 'Talep miktarı', x: 'Fiyat', b: [-0.3, -0.8, -1.2, -1.5] }, { y: 'Üretim', x: 'Sermaye', b: [0.35, 0.4, 0.6] }, { y: 'İthalat', x: 'Milli gelir', b: [1.2, 1.6, 1.98] }, { y: 'Benzin talebi', x: 'Benzin fiyatı', b: [-0.2, -0.35] }, { y: 'Konut kredisi talebi', x: 'Kredi faizi', b: [-0.6, -0.9] }, { y: 'Turist sayısı', x: 'Avro kuru', b: [0.4, 0.7] }, { y: 'Para talebi', x: 'Milli gelir', b: [0.8, 1.1] }, { y: 'Elektrik talebi', x: 'Elektrik fiyatı', b: [-0.15, -0.3] }, { y: 'Şirket değeri', x: 'Satışlar', b: [0.7, 0.9] }],
    dd: [{ y: 'Tüketim', yb: 'bin ₺', x: 'Gelir', xb: 'bin ₺', b: [0.6, 0.75, 0.8] }, { y: 'Satış', yb: 'adet', x: 'Reklam harcaması', xb: 'bin ₺', b: [4, 6, 9] }, { y: 'Aylık kira', yb: '₺', x: 'Daire büyüklüğü', xb: 'metrekare', b: [100, 150] }, { y: 'Mevduat hacmi', yb: 'milyon ₺', x: 'Şube sayısı', xb: 'şube', b: [30, 45] }, { y: 'Gram altın fiyatı', yb: '₺', x: 'Dolar kuru', xb: '₺', b: [75, 82] }]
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
      { y: 'ihracat', l: 'reel döviz kuru', d: 'ticaret anlaşması sayısı', du: 'anlaşma', bl: [0.45, 0.8], bd: [0.04, 0.06], a: [3.4, 4.1] },
      { y: 'hisse senedi fiyatı', l: 'hisse başına kâr', d: 'şirketin yaşı', du: 'yıl', bl: [0.6, 0.9], bd: [0.005, 0.012], a: [1.2, 2.1] },
      { y: 'kredi talebi', l: 'kredi faizi', d: 'şube sayısı', du: 'şube', bl: [-0.7, -1.1], bd: [0.003, 0.006], a: [6.5, 7.2] },
      { y: 'elektrik talebi', l: 'elektrik fiyatı', d: 'ortalama sıcaklık', du: 'derece', bl: [-0.2, -0.35], bd: [0.01, 0.02], a: [5.1, 5.8] },
      { y: 'turist sayısı', l: 'avro kuru', d: 'yeni otel sayısı', du: 'otel', bl: [0.4, 0.7], bd: [0.015, 0.03], a: [8.3, 9.1] }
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
      if (Math.abs(fark) < 1e-6) return G.coklu();
      const ozell = arr => c.v.map((v, i) => `${low(v.ad)} ${f(arr[i], 4)} ${v.u}`).join(', ');
      const diag = [{ v: fark + c.b0, m: 'İki kişi arasındaki farkta sabit terim birbirini götürür.', y: 'Farkta sabiti ekleme' }, { v: -fark, m: 'Farkın yönünü ters aldınız.', y: 'Fark hesabında yön hatası' }, { v: sum(c.v.map((v, i) => v.b * Bv[i])), m: 'Bu B’nin tahmininin sabit hariç kısmı; A’nın tahminini çıkarmalısınız.', y: 'Fark ile düzeyi karıştırma' }];
      if (k.length > 1) diag.push({ v: c.v[k[0]].b * (Bv[k[0]] - A[k[0]]), m: 'Yalnız bir değişkendeki farkı hesaba kattınız; iki değişken farklı.', y: 'Değişkenlerden birini atlama' });
      return { konu: 'coklu', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eq}</p>${birim}<p><b>A:</b> ${ozell(A)}.<br><b>B:</b> ${ozell(Bv)}.</p><p>Modele göre B’nin tahmini ${low(c.y)} değeri A’nınkinden ne kadar farklıdır (B − A)?</p>`,
        sayi: [{ e: 'Fark (B − A), ' + c.yb, c: fark, d: c.d, tol: Math.pow(10, -c.d), diag }],
        adim: [{ b: '1. Neyin değiştiğine bakın', h: `Farklı olan: ${k.map(i => low(c.v[i].ad)).join(' ve ')}. Diğerlerinin katkısı birbirini götürür.` },
          { b: '2. Her farkı katsayıyla çarpın', h: k.map(i => `<span class="f">${f(c.v[i].b, 4)} · (${f(Bv[i], 4)} − ${A[i] < 0 ? '(' + f(A[i], 4) + ')' : f(A[i], 4)}) = ${f(c.v[i].b * (Bv[i] - A[i]), 4)}</span>`).join('<br>') },
          { b: '3. Toplayın', h: `<span class="f">ΔŶ = <span class="hl">${f(fark, c.d)} ${c.yb}</span></span>. Sabit terim farkta yer almaz.` }],
        olcer: 'Çoklu regresyonda “diğer değişkenler sabitken” fikrini fark hesabıyla somutlaştırabilme.' };
    }
    const A = c.v.map(val); const y = c.b0 + sum(c.v.map((v, i) => v.b * A[i]));
    if (Math.abs(y) < 1e-6) return G.coklu();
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
      { m: 'Kâr = β₀ + β₁ · Satış geliri + β₂ · Toplam maliyet + β₃ · Brüt kâr + u', ek: 'Brüt kâr ≡ Satış geliri − Toplam maliyet', n: 'Brüt kâr diğer iki açıklayıcının farkıdır.' },
      { m: 'Hisse getirisi = β₀ + β₁ · Piyasa getirisi (yüzde) + β₂ · Piyasa getirisi (binde) + u', ek: 'Binde değer = 10 · yüzde değer', n: 'Aynı büyüklük iki ölçekle yazılmış.' },
      { m: 'Fiyat = β₀ + β₁ · Dolar cinsinden maliyet + β₂ · Lira cinsinden maliyet + u', ek: 'Veriler tek bir günde toplanmış; o günün kuru tüm gözlemler için aynıdır.', n: 'Tek kurla çevrildiği için Lira cinsinden maliyet = kur · Dolar cinsinden maliyet: tam doğrusal bağ.' },
      { m: 'Not = β₀ + β₁ · Doğru sayısı + β₂ · Yanlış sayısı + β₃ · Boş sayısı + u', ek: 'Sınav 40 sorudur; her öğrenci için Doğru + Yanlış + Boş = 40.', n: 'Üç sayının toplamı sabit: sabit terimle birlikte tam doğrusal bağ.' }
    ];
    const tamOlmayan = [
      { t: 'Ücret = β₀ + β₁ · Deneyim + β₂ · Deneyim² + u', n: 'Karesi alınmış değişken doğrusal bir dönüşüm değildir; tam çoklu doğrusallık yok.', y: 'Kare terimi tam çoklu doğrusallık sanma' },
      { t: 'Tüketim = β₀ + β₁ · Gelir + β₂ · ln(Gelir) + u', n: 'Logaritma doğrusal olmayan bir dönüşümdür.', y: 'Doğrusal olmayan dönüşümü tam bağ sanma' },
      { t: 'Ücret = β₀ + β₁ · Eğitim + β₂ · Deneyim + u (eğitim ile deneyim arasındaki korelasyon 0,92)', n: 'Korelasyon çok yüksek ama tam değil; varsayım ihlal edilmez, yalnız varyans büyür.', y: 'Yüksek korelasyonu tam bağ sanma' },
      { t: 'Not ortalaması = β₀ + β₁ · Çalışma süresi + β₂ · Uyku süresi + u', n: 'İki değişken arasında tanım gereği bir bağ yok.', y: 'Kavramsal yakınlığı tam bağ sanma' },
      { t: 'Fiyat = β₀ + β₁ · Metrekare + β₂ · Oda sayısı + u', n: 'Oda sayısı metrekareyle ilişkili olabilir ama tam doğrusal bir fonksiyonu değildir.', y: 'Yüksek korelasyonu tam bağ sanma' },
      { t: 'Ücret = β₀ + β₁ · Yaş + β₂ · Deneyim + u (yaş ile deneyim arasındaki korelasyon 0,97)', n: 'Korelasyon çok yüksek ama 1 değil: herkes çalışmaya aynı yaşta başlamaz.', y: 'Yüksek korelasyonu tam bağ sanma' },
      { t: 'Getiri = β₀ + β₁ · Piyasa getirisi + β₂ · (Piyasa getirisi)² + u', n: 'Kare doğrusal bir dönüşüm değildir.', y: 'Kare terimi tam çoklu doğrusallık sanma' },
      { t: 'Kredi faizi = β₀ + β₁ · Kredi notu + β₂ · Gelir + u', n: 'İki değişken ilişkili olabilir ama biri diğerinin tam doğrusal fonksiyonu değildir.', y: 'Kavramsal yakınlığı tam bağ sanma' },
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
  const IC = [{ y: 'Maaş', x1: 'Eğitim', x2: 'Yetenek', u1: 'yıl', yu: 'bin ₺' }, { y: 'Not ortalaması', x1: 'Ders çalışma süresi', x2: 'Önceki başarı', u1: 'saat', yu: 'puan' }, { y: 'Konut fiyatı', x1: 'Metrekare', x2: 'Semtin gelir düzeyi', u1: 'metrekare', yu: 'bin ₺' }, { y: 'Satış', x1: 'Reklam harcaması', x2: 'Rakip firma fiyatı', u1: 'bin ₺', yu: 'adet' }, { y: 'Uyku süresi', x1: 'Çalışma süresi', x2: 'Stres düzeyi', u1: 'saat', yu: 'dakika' }, { y: 'Doğum ağırlığı', x1: 'Annenin içtiği sigara sayısı', x2: 'Hane geliri', u1: 'adet', yu: 'gram' },
    { y: 'Fona para girişi', x1: 'Fonun geçmiş getirisi', x2: 'Fonun reklam harcaması', u1: 'yüzde puan', yu: 'milyon ₺' }, { y: 'Hisse getirisi', x1: 'Piyasa getirisi', x2: 'Sektör getirisi', u1: 'yüzde puan', yu: 'yüzde puan' }, { y: 'Kredi faizi', x1: 'Kredi notu', x2: 'Müşterinin geliri', u1: 'puan', yu: 'yüzde puan' }, { y: 'Mevduat hacmi', x1: 'Şube sayısı', x2: 'Bankanın büyüklüğü', u1: 'şube', yu: 'milyon ₺' }, { y: 'Konut satışı', x1: 'Kredi faizi', x2: 'Hane geliri', u1: 'yüzde puan', yu: 'adet' }, { y: 'Ücret', x1: 'Yabancı dil puanı', x2: 'Yurt dışı deneyimi', u1: 'puan', yu: '₺' }, { y: 'İhracat', x1: 'Reel kur', x2: 'Dış talep', u1: 'endeks puanı', yu: 'milyar dolar' }, { y: 'Kâr marjı', x1: 'Firma büyüklüğü', x2: 'Pazar payı', u1: 'milyar ₺', yu: 'yüzde puan' }];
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

  /* ================= KALINTI GRAFİKLERİ AİLESİ ================= */
  // Bağlamlar: açıklayıcı değişken aralığı (xr), tahmin edilen değer aralığı (yr), kalıntı ölçeği (s); sol: gözlemler sola yığılır (gelir gibi)
  const KAL_CTX = [
    { x: 'Hane geliri', xb: 'bin ₺', xr: [5, 90], y: 'Aylık gıda harcaması', yb: '₺', yr: [2000, 9000], s: 350, sol: true },
    { x: 'Firma büyüklüğü', xb: 'çalışan', xr: [10, 2000], y: 'Yıllık kâr', yb: 'milyon ₺', yr: [2, 60], s: 4, sol: true },
    { x: 'Deneyim', xb: 'yıl', xr: [0, 40], y: 'Aylık ücret', yb: 'bin ₺', yr: [25, 90], s: 4 },
    { x: 'Kart limiti', xb: 'bin ₺', xr: [5, 150], y: 'Aylık kart harcaması', yb: 'bin ₺', yr: [2, 40], s: 2.5, sol: true },
    { x: 'Piyasa getirisi', xb: 'yüzde', xr: [-12, 12], y: 'Hisse getirisi', yb: 'yüzde puan', yr: [-15, 15], s: 2.5 },
    { x: 'Konut büyüklüğü', xb: 'metrekare', xr: [50, 250], y: 'Aylık kira', yb: '₺', yr: [9000, 40000], s: 2000 },
    { x: 'Reklam harcaması', xb: 'bin ₺', xr: [0, 500], y: 'Aylık satış', yb: 'bin adet', yr: [20, 90], s: 5 },
    { x: 'Kişi başına gelir', xb: 'bin dolar', xr: [1, 80], y: 'Beklenen yaşam süresi', yb: 'yıl', yr: [55, 84], s: 2, sol: true },
    { x: 'Aylık ortalama sıcaklık', xb: '°C', xr: [-5, 35], y: 'Doğalgaz tüketimi', yb: 'milyon metreküp', yr: [150, 1300], s: 70 },
    { x: 'Şirketin yaşı', xb: 'yıl', xr: [1, 60], y: 'Piyasa değeri', yb: 'milyar ₺', yr: [1, 40], s: 3, sol: true },
    { x: 'Haftalık çalışma süresi', xb: 'saat', xr: [0, 30], y: 'Sınav puanı', yb: 'puan', yr: [30, 95], s: 7 },
    { x: 'Mağaza alanı', xb: 'metrekare', xr: [100, 1200], y: 'Aylık ciro', yb: 'milyon ₺', yr: [0.5, 6], s: 0.35 }
  ];
  // Kalıntı türleri: kategori 0 sorun yok, 1 değişen varyans, 2 doğrusal olmayan ilişki, 3 aykırı gözlem
  const KAL_TIP = { iyi: 0, huni: 1, daralan: 1, U: 2, ters: 2, aykiri: 3 };
  const KAL_AD = ['Belirgin bir sorun yok', 'Değişen varyans', 'Doğrusal olmayan ilişki (yanlış fonksiyonel biçim)', 'Aykırı gözlem'];
  const KAL_NEDEN = { iyi: 'Kalıntılar sıfır çevresinde her yerde benzer genişlikte ve kalıpsız.', huni: 'Kalıntıların yayılımı sağa doğru genişliyor (huni).', daralan: 'Kalıntıların yayılımı sağa doğru daralıyor (ters huni).', U: 'Kalıntılar U biçiminde: iki uçta artı, ortada eksi.', ters: 'Kalıntılar ters U biçiminde: iki uçta eksi, ortada artı.', aykiri: 'Bir nokta ötekilerden çok uzakta; geri kalanı düzgün.' };
  const tipSec = kat => pick(Object.keys(KAL_TIP).filter(k => KAL_TIP[k] === kat));
  // Standart birimde kalıntı kalıbı: p ∈ [0, 1] konum
  function kalKalip(tip, n, sol) {
    const ps = [], es = [];
    for (let i = 0; i < n; i++) {
      const u = Math.random(); const p = sol && Math.random() < 0.6 ? u * u : u; const z = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
      let e = z;
      if (tip === 'huni') e = z * (0.12 + 1.6 * p); else if (tip === 'daralan') e = z * (0.12 + 1.6 * (1 - p));
      else if (tip === 'U' || tip === 'ters') e = (tip === 'U' ? 1 : -1) * ((p - 0.5) ** 2 * 12 - 1) + 0.3 * z; else if (tip === 'aykiri') e = z * 0.75;
      ps.push(p); es.push(Math.max(-3.3, Math.min(3.3, e)));
    }
    if (tip === 'aykiri') { const j = rint(0, n - 1); ps[j] = 0.1 + 0.8 * Math.random(); es[j] = pick([1, -1]) * (3 + 0.3 * Math.random()); }
    return { ps, es };
  }
  // Bir kalıntı grafiği: mod 'x' (X'e karşı) ya da 'yh' (tahmin edilen değere karşı)
  function kalSekil(tip, C, o = {}) {
    const n = o.n || rint(24, 60); const K = o.K || kalKalip(tip, n, C.sol); const mod = o.mod || 'x';
    const [a, b] = mod === 'x' ? C.xr : C.yr; const pts = K.ps.map((p, i) => [a + (b - a) * p, K.es[i] * C.s]);
    const gx = E.guzel(a, b, 5); const gs = E.guzel(0, 1.2 * C.s, 1).step; const ym = Math.ceil(3.4 * C.s / gs) * gs;
    return { xmin: gx.min, xmax: gx.max, gx: gx.step, ymin: -ym, ymax: ym, gy: gs, pts, line: { b0: 0, b1: 0 }, lineKind: 'sifir', r: n > 45 ? 3 : 3.8, yukseklik: o.yuk || 200,
      xlab: mod === 'x' ? `${C.x} (${C.xb})` : `Tahmin edilen ${low(C.y)} (${C.yb})`, ylab: `Kalıntı (${C.yb})`, ySayiYok: !!o.sayisiz, aria: 'Kalıntı grafiği' };
  }
  const H4 = ['A', 'B', 'C', 'D'];
  const dortlu = () => `<div class="ikili">${H4.map((h, i) => `<div><b>${h}</b>${sekil(i)}</div>`).join('')}</div>`;
  const KAL_ADIM = [{ b: '1. Ortalamaya bakın', h: 'Kalıntılar sıfır çizgisi çevresinde dengeli mi, yoksa bir eğri mi çiziyor?' }, { b: '2. Genişliğe bakın', h: 'Sol, orta ve sağda dikey yayılım aynı mı?' }, { b: '3. Tek tek noktalara bakın', h: 'Ötekilerden çok uzak tek bir nokta var mı?' }];
  const SONUC = {
    0: 'Varsayımlar sağlanıyor görünüyor; katsayılar ve standart hatalar güvenilir kabul edilebilir.',
    1: 'Katsayılar sapmasız kalır ama standart hatalar, t testleri ve güven aralıkları güvenilmez olur.',
    2: 'Doğrusal model ilişkinin biçimini yakalayamıyor; tahminler bazı bölgelerde sistematik olarak fazla, bazılarında eksik kalır. Logaritma ya da kare terimi denenmelidir.',
    3: 'Tek bir gözlem tahmin edilen doğruyu kendine çekebilir; önce bu gözlemin doğru kaydedilip kaydedilmediği incelenmelidir.'
  };
  const SONUC_YANLIS = [{ t: 'Kalıntıların ortalaması sıfır olmadığı için sabit terim yanlış hesaplanmıştır.', n: 'Sabit terimli bir modelde sıradan en küçük kareler kalıntılarının ortalaması her zaman sıfırdır; grafik bunu değiştirmez.', y: 'Kalıntı ortalamasının hep sıfır olduğunu bilmeme' },
    { t: 'R² düşük olduğu için model tamamen işe yaramaz.', n: 'Kalıntı grafiği R²’yi değil, varsayımların sağlanıp sağlanmadığını gösterir.', y: 'Kalıntı grafiğini R² ile karıştırma' }];

  G.kalinti = function () {
    const v = Math.random();
    // 1) dört grafik, bir durum sor  2) dörtlü eşleştirme
    if (v < 0.4) {
      const tips = shuffle([0, 1, 2, 3]).map(tipSec); const ayni = Math.random() < 0.4; const C0 = pick(KAL_CTX); const Cs = ayni ? tips.map(() => C0) : sample(KAL_CTX, 4); const mod = Math.random() < 0.3 ? 'yh' : 'x';
      const sek = tips.map((t, i) => kalSekil(t, Cs[i], { mod, yuk: 190, sayisiz: true }));
      const giris = ayni ? `<p>${C0.y}, ${low(C0.x)} ile dört ayrı örneklemde basit regresyonla açıklanmış; kalıntılar ${mod === 'x' ? low(C0.x) : 'tahmin edilen değerlere'} karşı çizilmiştir.</p>${dortlu()}` : `<p>Dört ayrı basit regresyonun kalıntıları ${mod === 'x' ? 'açıklayıcı değişkene' : 'tahmin edilen değerlere'} karşı çizilmiştir (her grafiğin altında hangi değişken olduğu yazıyor).</p>${dortlu()}`;
      const neden = i => `${H4[i]}: ${low(KAL_AD[KAL_TIP[tips[i]]])}. ${KAL_NEDEN[tips[i]]}`;
      const adim = [...KAL_ADIM, { b: '4. Sonuç', h: H4.map((_, i) => neden(i)).join('<br>') }];
      if (Math.random() < 0.55) {
        const hedef = rint(0, 3); const di = tips.findIndex(t => KAL_TIP[t] === hedef);
        const soru = Math.random() < 0.25 && hedef !== 0 ? null : ['Hangi grafikte kalıntılar <b>belirgin bir sorun göstermiyor</b>?', 'Hangi grafik <b>değişen varyansa</b> işaret eder?', 'Hangi grafik <b>doğrusal olmayan bir ilişkiye</b> (yanlış fonksiyonel biçime) işaret eder?', 'Hangi grafikte <b>aykırı bir gözlem</b> var?'][hedef];
        if (!soru) { // ters soru: hangisi sorunlu DEĞİL
          const di0 = tips.findIndex(t => KAL_TIP[t] === 0);
          return { konu: 'kalinti', kok: giris + '<p>Hangi grafikte sıradan en küçük kareler varsayımlarıyla ilgili <b>bir sorun görülmez</b>?</p>', sekiller: sek,
            secenek: E.opts({ t: H4[di0], n: neden(di0) }, [...H4.filter((_, i) => i !== di0).map((h, j) => ({ t: h, n: neden(H4.indexOf(h)), y: 'Kalıntı grafiğini yanlış okuma' })), { t: 'Hepsinde bir sorun vardır.', n: neden(di0), y: 'Sorunsuz grafiği tanımama' }]), adim, olcer: 'Kalıntı grafiğinde ortalama, yayılım ve tek nokta kalıplarını birbirinden ayırabilme.' };
        }
        return { konu: 'kalinti', kok: giris + `<p>${soru}</p>`, sekiller: sek,
          secenek: E.opts({ t: H4[di], n: neden(di) }, [...H4.filter((_, i) => i !== di).map(h => ({ t: h, n: neden(H4.indexOf(h)), y: 'Kalıntı grafiğini yanlış okuma' })), { t: 'Hiçbiri; bu durum kalıntı grafiğinden anlaşılamaz.', n: 'Bu durum kalıntı grafiğinden okunur.', y: 'Kalıntı grafiğinin işlevini bilmeme' }]),
          adim, olcer: 'Kalıntı grafiğinde ortalama, yayılım ve tek nokta kalıplarını birbirinden ayırabilme.' };
      }
      const RN4 = ['I', 'II', 'III', 'IV']; const kat = tips.map(t => KAL_TIP[t]);
      const yaz = p => H4.map((h, i) => `${h}–${RN4[p[i]]}`).join(', ');
      const dogru = yaz(kat); const yanlis = new Set();
      while (yanlis.size < 4) { const p = shuffle([0, 1, 2, 3]); const y = yaz(p); if (y !== dogru) yanlis.add(y); }
      return { konu: 'kalinti', kok: giris + `<ol class="stmts">${KAL_AD.map((a, i) => `<li><b class="rn">${RN4[i]}.</b>${a}</li>`).join('')}</ol><p>Grafiklerle durumların doğru eşleştirmesi hangisidir?</p>`, sekiller: sek,
        secenek: E.opts({ t: dogru, n: H4.map((_, i) => neden(i)).join(' ') }, [...yanlis].map(t => ({ t, n: 'En az bir grafik yanlış eşleşmiş. ' + H4.map((_, i) => neden(i)).join(' '), y: 'Kalıntı grafiğini yanlış okuma' }))),
        adim, olcer: 'Kalıntı grafiğinde ortalama, yayılım ve tek nokta kalıplarını birbirinden ayırabilme.' };
    }
    // 3) saçılım ve doğrudan kalıntı grafiğini bul
    if (v < 0.65) {
      const C = pick(KAL_CTX); const tips = shuffle([0, 1, 2, 3]).map(tipSec); const n = rint(28, 50);
      const K = kalKalip(tips[0], n, C.sol); const hy = (C.yr[1] - C.yr[0]) * 0.1;
      const pts = K.ps.map((p, i) => [C.xr[0] + (C.xr[1] - C.xr[0]) * p, C.yr[0] + (C.yr[1] - C.yr[0]) * p + K.es[i] * hy]); const o = E.ols(pts);
      const res = pts.map(([x, y]) => [x, y - o.b0 - o.b1 * x]);
      const C2 = Object.assign({}, C, { s: hy }); const gx = E.guzel(C.xr[0], C.xr[1], 5);
      const ax = eksenSac(pts); const sira = shuffle([0, 1, 2, 3]);
      const resSek = sira.map(j => j === 0 ? Object.assign(kalSekil('iyi', C2, { n, yuk: 170, sayisiz: true }), { pts: res }) : kalSekil(tips[j], C2, { n, yuk: 170, sayisiz: true }));
      const sac = Object.assign({ xmin: gx.min, xmax: gx.max, gx: gx.step, pts, line: { b0: o.b0, b1: o.b1 }, xlab: `${C.x} (${C.xb})`, ylab: `${C.y} (${C.yb})`, r: 3.5, aria: 'Saçılım ve regresyon doğrusu' }, ax);
      const di = sira.indexOf(0);
      return { konu: 'kalinti', kok: `<p>${C.y} ile ${low(C.x)} arasındaki ilişkiye ait gözlemler ve tahmin edilen doğru:</p>${sekil(0)}<p>Bu regresyonun kalıntı grafiği (kalıntı, ${low(C.x)} karşısında) aşağıdakilerden hangisidir?</p><div class="ikili">${H4.map((h, i) => `<div><b>${h}</b>${sekil(i + 1)}</div>`).join('')}</div>`,
        sekiller: [sac, ...resSek],
        secenek: E.opts({ t: H4[di], n: `Saçılımda ${low(KAL_AD[KAL_TIP[tips[0]]])} görülüyor: ${KAL_NEDEN[tips[0]]}` }, [...H4.filter((_, i) => i !== di).map(h => { const j = sira[H4.indexOf(h)]; return { t: h, n: `Bu grafik ${low(KAL_AD[KAL_TIP[tips[j]]])} kalıbı taşıyor; saçılımdaki kalıp bu değil.`, y: 'Saçılımı kalıntı grafiğine çevirememe' }; }), { t: 'Hiçbiri; saçılımdan kalıntılar hakkında bir şey söylenemez.', n: 'Kalıntı, her noktanın doğruya olan dikey uzaklığıdır; saçılımda doğrudan görülür.', y: 'Kalıntıyı saçılımda görememe' }]),
        adim: [{ b: '1. Kalıntı nedir?', h: 'Her noktanın tahmin edilen doğruya dikey uzaklığı: û = Y − Ŷ. Doğrunun üstündeki nokta artı, altındaki eksi kalıntıdır.' }, { b: '2. Saçılımı okuyun', h: KAL_NEDEN[tips[0]] }, { b: '3. Sonuç', h: `Doğru grafik <span class="hl">${H4[di]}</span>.` }],
        olcer: 'Kalıntıyı saçılımdaki dikey uzaklık olarak görüp kalıntı grafiğine çevirebilme.' };
    }
    // 4) tek grafik: sonuç ne?
    const C = pick(KAL_CTX); const kat = rint(0, 3); const tip = tipSec(kat); const mod = Math.random() < 0.3 ? 'yh' : 'x';
    return { konu: 'kalinti', kok: `<p>${C.y}, ${low(C.x)} ile basit regresyonla açıklanmış; kalıntılar ${mod === 'x' ? low(C.x) : 'tahmin edilen değerlere'} karşı çizilmiştir:</p>${sekil(0)}<p>Bu grafiğe göre en doğru değerlendirme hangisidir?</p>`, sekiller: [kalSekil(tip, C, { mod })],
      secenek: E.opts({ t: SONUC[kat], n: KAL_NEDEN[tip] }, [...[0, 1, 2, 3].filter(k => k !== kat).map(k => ({ t: SONUC[k], n: `Grafikte bu durum yok: ${KAL_NEDEN[tip]}`, y: 'Kalıntı grafiğini yanlış okuma' })), ...SONUC_YANLIS]),
      adim: [...KAL_ADIM, { b: '4. Sonuç', h: `${KAL_NEDEN[tip]} <span class="hl">${SONUC[kat]}</span>` }],
      olcer: 'Kalıntı grafiğindeki durumun tahmin sonuçlarına etkisini söyleyebilme.' };
  };
  function eksenSac(pts) { const ys = pts.map(p => p[1]); const ry = Math.max(...ys) - Math.min(...ys); const g = E.guzel(Math.min(...ys) - ry * 0.15, Math.max(...ys) + ry * 0.15, 5); return { ymin: g.min, ymax: g.max, gy: g.step }; }

  /* ================= DEĞİŞEN VARYANS ================= */
  G.dv = function () {
    const v = Math.random(); const C = pick(KAL_CTX); const mod = Math.random() < 0.3 ? 'yh' : 'x';
    const ac = `${C.y}, ${low(C.x)} ile basit regresyonla açıklanmış; kalıntılar ${mod === 'x' ? low(C.x) : 'tahmin edilen değerlere'} karşı çizilmiştir`;
    if (v < 0.45) {
      const tip = pick(['huni', 'huni', 'daralan', 'iyi', 'U', 'ters']); const kat = KAL_TIP[tip];
      const hepsi = ['Değişen varyans: kalıntıların yayılımı sağa doğru genişliyor.', 'Değişen varyans: kalıntıların yayılımı sağa doğru daralıyor.', 'Belirgin bir sorun yok: kalıntılar sıfır çevresinde her yerde benzer genişlikte dağılıyor.', 'İlişki doğrusal değil: kalıntılar sistematik bir eğri çiziyor.', 'Tam çoklu doğrusallık: açıklayıcı değişkenler birbirine bağlı.'];
      const neden = ['Yayılım sağa doğru genişliyor.', 'Yayılım sağa doğru daralıyor.', 'Yayılım her yerde benzer ve kalıp yok.', 'Kalıntılarda eğri biçiminde bir kalıp var.', 'Tam çoklu doğrusallık açıklayıcı değişkenler arasındaki bir sorundur; basit regresyonda tek açıklayıcı vardır ve kalıntı grafiğinden okunmaz.'];
      const di = { huni: 0, daralan: 1, iyi: 2, U: 3, ters: 3 }[tip];
      return { konu: 'dv', kok: `<p>${ac}:</p>${sekil(0)}<p>Grafik en çok hangi durumu düşündürür?</p>`, sekiller: [kalSekil(tip, C, { mod })],
        secenek: E.opts({ t: hepsi[di], n: neden[di] }, hepsi.filter((_, i) => i !== di).map(t => ({ t, n: neden[hepsi.indexOf(t)], y: 'Kalıntı grafiğini yanlış okuma' }))),
        adim: [...KAL_ADIM.slice(0, 2), { b: '3. Sonuç', h: `<span class="hl">${hepsi[di]}</span>` + (kat === 1 ? '<br>Değişen varyans katsayıları sapmalı yapmaz; standart hataları ve testleri güvenilmez kılar.' : '') }],
        olcer: 'Kalıntı grafiğinde ortalama ile yayılımı ayrı ayrı okuyarak varsayım ihlalini teşhis edebilme.' };
    }
    if (v < 0.75) {
      const tip = pick(['huni', 'daralan']);
      return { konu: 'dv', kok: `<p>${ac}:</p>${sekil(0)}<p>Grafikte görülen durum sıradan en küçük kareler sonuçlarını nasıl etkiler?</p>`, sekiller: [kalSekil(tip, C, { mod })],
        secenek: E.opts({ t: 'Katsayı tahminleri sapmasız kalır; ancak standart hatalar, t testleri ve güven aralıkları güvenilmez olur.', n: 'Değişen varyans sapmasızlık için gereken varsayımları bozmaz; varyans formülünü bozar.' }, [
          { t: 'Katsayı tahminleri sapmalı olur; standart hatalar ise etkilenmez.', n: 'Tersi doğru: sapma yok, standart hatalar etkilenir.', y: 'Değişen varyansın sonucunu ters bilme' },
          { t: 'Katsayılar hesaplanamaz; yazılım hata verir.', n: 'Bu tam çoklu doğrusallığın sonucudur.', y: 'Değişen varyansı tam çoklu doğrusallıkla karıştırma' },
          { t: 'R² negatif çıkar.', n: 'Sabitli modelde R² 0 ile 1 arasındadır; değişen varyans bunu değiştirmez.', y: 'R²’nin sınırlarını bilmeme' },
          { t: 'Hiçbir etkisi olmaz; yalnız grafik görünüşü değişir.', n: 'Standart hatalar yanlış hesaplanır; testler yanıltıcı olur.', y: 'Değişen varyansın önemini küçümseme' },
          { t: 'Tahmin edilen doğru kalıntıların geniş olduğu tarafa doğru kayar.', n: 'Yayılımın genişliği doğruyu ortalamada kaydırmaz; katsayılar sapmasız kalır.', y: 'Yayılımı sapmayla karıştırma' }]),
        adim: [{ b: '1. Teşhis', h: KAL_NEDEN[tip] + ' Bu değişen varyanstır: Var(u | X) sabit değil.' }, { b: '2. Neyi bozar?', h: 'Sapmasızlık için E(u | X) = 0 yeterlidir; varyansın sabitliği gerekmez. Ama standart hata formülü sabit varyansa dayanır.' }, { b: '3. Sonuç', h: '<span class="hl">Katsayılar sapmasız, standart hatalar ve testler güvenilmez.</span>' }],
        olcer: 'Değişen varyansın sapmayı değil, çıkarsamayı (standart hata ve testleri) bozduğunu bilme.' };
    }
    // hangi grafik değişen varyans GÖSTERMEZ (dördünden üçü huni/daralan)
    const tips = shuffle(['iyi', pick(['huni', 'daralan']), pick(['huni', 'daralan']), pick(['huni', 'daralan'])]); const di = tips.indexOf('iyi');
    const sek = tips.map(t => kalSekil(t, C, { mod, yuk: 190, sayisiz: true }));
    return { konu: 'dv', kok: `<p>${C.y}, ${low(C.x)} ile dört ayrı örneklemde basit regresyonla açıklanmış; kalıntılar ${mod === 'x' ? low(C.x) : 'tahmin edilen değerlere'} karşı çizilmiştir.</p>${dortlu()}<p>Hangi örneklemde sabit varyans varsayımı <b>sağlanıyor</b> görünür?</p>`, sekiller: sek,
      secenek: E.opts({ t: H4[di], n: `${H4[di]}: ${KAL_NEDEN.iyi}` }, [...H4.filter((_, i) => i !== di).map(h => ({ t: h, n: `${h}: ${KAL_NEDEN[tips[H4.indexOf(h)]]}`, y: 'Değişen varyansı tanımama' })), { t: 'Hiçbirinde; kalıntıların hepsi sıfırdan farklı.', n: 'Kalıntıların sıfırdan farklı olması normaldir; önemli olan yayılımın her yerde benzer olması.', y: 'Kalıntının sıfır olması gerektiğini sanma' }]),
      adim: [{ b: '1. Her grafikte genişliği karşılaştırın', h: tips.map((t, i) => `${H4[i]}: ${KAL_NEDEN[t]}`).join('<br>') }, { b: '2. Sonuç', h: `<span class="hl">${H4[di]}</span>` }],
      olcer: 'Sabit varyansı değişen varyanstan grafikte ayırabilme.' };
  };

  /* ================= DOĞRU / YANLIŞ BLOĞU (karışık) ================= */
  G.dy = function () {
    const havuzlar = ['r2', 'ols', 'tanim', 'varsayim', 'gm', 'veri2', 'tahminci', 'hata'];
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

  /* ================= NİCEL – NİTEL VERİ, DENEYSEL VERİ ================= */
  const NITEL = ['cinsiyet', 'medeni durum', 'meslek', 'doğum yeri', 'firmanın faaliyet gösterdiği sektör', 'şirketin borsada işlem görüp görmediği', 'hane reisinin eğitim düzeyi (ilkokul, lise, üniversite)', 'kredi kartı türü (standart, altın, platin)', 'müşterinin bankayla çalışma kanalı (şube, internet, mobil)', 'kredi başvurusunun sonucu (onay, ret)', 'cinsiyet (kadınsa 1, erkekse 0 diye kodlanmış)', 'şehir ya da kırsal yerleşim'];
  const NICEL = ['kişi başına düşen gelir', 'yaş', 'aylık kira', 'hisse senedi fiyatı', 'çalışan sayısı', 'yıllık ihracat tutarı', 'enflasyon oranı', 'kredi notu (1 ile 1.900 arasında puan)', 'hane büyüklüğü (kişi)', 'mevduat faizi', 'şube sayısı', 'haftalık çalışma süresi'];
  const DENEY = [
    { t: 'Bir banka, yeni mobil uygulamasının etkisini görmek için müşterilerini kura ile iki gruba ayırıp uygulamayı yalnız birine açıyor.', d: 1 },
    { t: 'Bir öğretim üyesi, ödev geri bildiriminin etkisini görmek için öğrencileri kura ile iki gruba ayırıp yalnız birine ayrıntılı geri bildirim veriyor.', d: 1 },
    { t: 'Bir zincir market, aynı ürünü rastgele seçilen şubelerde indirimli, diğerlerinde normal fiyatla satıp satışları karşılaştırıyor.', d: 1 },
    { t: 'Bir tarım kooperatifi, tarlaları kura ile iki gruba ayırıp yalnız birine yeni gübreyi uyguluyor.', d: 1 },
    { t: 'Bir araştırmacı, bankanın kayıtlarından müşterilerin kredi notlarını ve ödedikleri faizleri derliyor.', d: 0 },
    { t: 'Bir araştırmacı, Türkiye İstatistik Kurumu’nun hane anketinden gelir ve tüketim bilgilerini alıyor.', d: 0 },
    { t: 'Bir öğrenci, Borsa İstanbul’daki şirketlerin geçmiş temettü ve fiyat verilerini derliyor.', d: 0 },
    { t: 'Bir araştırmacı, illerin trafik kazası ve araç sayısı verilerini resmî istatistiklerden topluyor.', d: 0 },
    { t: 'Bir analist, fonların geçmiş getirilerini ve sonraki aylarda aldıkları para girişlerini karşılaştırıyor.', d: 0 }
  ];
  G.nitel = function () {
    const v = Math.random();
    if (v < 0.3) {
      const nitelMi = Math.random() < 0.6;
      const dog = pick(nitelMi ? NITEL : NICEL), yan = sample(nitelMi ? NICEL : NITEL, 4);
      return { konu: 'nitel', kok: `<p>Aşağıdaki değişkenlerden hangisi <b>${nitelMi ? 'nitel' : 'nicel'}</b> bir değişkendir?</p>`,
        secenek: E.opts({ t: up(dog), n: nitelMi ? 'Bir nitelik ya da kategori bildirir; sayıyla kodlansa bile kodlar yalnız etikettir.' : 'Sayısal olarak ölçülür; toplama, ortalama alma gibi işlemler anlamlıdır.' }, yan.map(t => ({ t: up(t), n: nitelMi ? 'Bu sayısal olarak ölçülen nicel bir değişkendir.' : 'Bu bir kategori bildiren nitel değişkendir.', y: 'Nicel ile niteli karıştırma' }))),
        adim: [{ b: 'Tek soru sorun', h: 'Bu değişkenin iki gözlemi arasındaki farkı “ne kadar” diye sayıyla anlatabilir miyim? Anlatabiliyorsam nicel, yalnız “farklı kategori” diyebiliyorsam nitel.' }, { b: 'Kodlama tuzağı', h: 'Kadına 1, erkeğe 0 demek değişkeni nicel yapmaz. Ortalaması (örneğin 0,46) yalnız kadınların payını verir.' }, { b: 'Sonuç', h: `<span class="hl">${up(dog)}</span>: ${nitelMi ? 'nitel' : 'nicel'}.` }],
        olcer: 'Nicel ve nitel değişkeni ölçümün anlamından ayırt edebilme; sayıyla kodlamanın niteliği değiştirmediğini bilme.' };
    }
    if (v < 0.5) {
      let s; do { s = [...sample(NITEL, rint(1, 2)), ...sample(NICEL, rint(1, 2))].slice(0, 3); } while (s.length < 3);
      s = shuffle(s).map(t => ({ t: up(t), d: NITEL.includes(t), n: NITEL.includes(t) ? 'Nitel: kategori bildirir.' : 'Nicel: sayısal ölçülür.' }));
      return { konu: 'nitel', kok: `<p>Bir araştırmacının veri setinde şu değişkenler var:</p>${onermeListe(s)}<p>Bunlardan hangileri <b>nitel</b> değişkendir?</p>`,
        secenek: E.onermeOpts(s.map(x => x.d)), adim: s.map((x, i) => ({ b: `${RN[i]}. ${x.d ? 'nitel' : 'nicel'}`, h: x.t + ': ' + x.n })),
        olcer: 'Bir veri setindeki değişkenleri ölçüm düzeyine göre sınıflandırabilme.' };
    }
    if (v < 0.75) {
      const deneyMi = Math.random() < 0.5;
      const dog = pick(DENEY.filter(x => !!x.d === deneyMi)), yan = sample(DENEY.filter(x => !!x.d !== deneyMi), 4);
      return { konu: 'nitel', kok: `<p>Aşağıdaki veri toplama yollarından hangisi <b>${deneyMi ? 'deneysel' : 'deneysel olmayan (gözlemsel)'}</b> veri üretir?</p>`,
        secenek: E.opts({ t: dog.t, n: deneyMi ? 'Araştırmacı müdahaleyi kendisi rastgele atıyor: deneysel veri.' : 'Araştırmacı hiçbir şeyi atamıyor, olanı derliyor: gözlemsel veri.' }, yan.map(x => ({ t: x.t, n: x.d ? 'Burada müdahale rastgele atanıyor; bu deneysel veridir.' : 'Burada veri olduğu gibi derleniyor; bu gözlemsel veridir.', y: 'Deneysel ile gözlemsel veriyi karıştırma' }))),
        adim: [{ b: 'Ayırt edici soru', h: 'Araştırmacı, incelenen etkeni (ilaç, indirim, gübre) birimlere kendisi ve rastgele mi atıyor?' }, { b: 'Neden önemli?', h: 'Rastgele atamada gruplar diğer özelliklerde ortalamada benzer olur; fark, etkenin etkisini gösterir. Gözlemsel veride gruplar başka yönlerden de farklı olabilir; bu yüzden regresyonda “diğer etkenler sabitken” koşulunu modelle sağlamaya çalışırız.' }, { b: 'İktisatta', h: 'Faiz, kur, gelir gibi değişkenler rastgele atanamaz; iktisadi verinin çoğu gözlemseldir.' }],
        olcer: 'Deneysel ve gözlemsel veriyi ayırt edip ceteris paribus sorununu buna bağlayabilme.' };
    }
    return onermeSorusu('nitel', E.HAVUZ.veri2, 'Veri türleri ve ölçüm düzeyi', 'Nicel – nitel, deneysel – gözlemsel ve panel – havuzlanmış ayrımlarını birlikte kullanabilme.');
  };

  /* ================= TANIMDAN KAVRAM ================= */
  const TANIMLAR = [
    { a: 'Eşanlı denklem modeli', t: 'Aralarında karşılıklı neden – sonuç ilişkisi bulunan iki ya da daha çok değişkenin birden çok denklemle birlikte belirlendiği model', es: 'Tek denklemli regresyon modeli' },
    { a: 'Tek denklemli regresyon modeli', t: 'Bir bağımlı değişkenin bir ya da daha çok açıklayıcı değişkenle tek bir denklemde açıklandığı model', es: 'Eşanlı denklem modeli' },
    { a: 'Ekonometri', t: 'İktisat kuramını, matematiği ve istatistiği birleştirerek iktisadi ilişkileri verilerle ölçen ve sınayan bilim dalı', es: 'Matematiksel iktisat' },
    { a: 'Matematiksel iktisat', t: 'İktisat kuramını matematik diliyle ifade eden, ancak ilişkileri verilerle tahmin etmeyen alan', es: 'Ekonometri' },
    { a: 'Regresyon analizi', t: 'Bir değişkenin ortalama değerini başka değişkenlerin değerleriyle açıklayan, bağımlı ve açıklayıcı değişken ayrımı yapan analiz', es: 'Korelasyon analizi' },
    { a: 'Korelasyon analizi', t: 'İki değişken arasındaki doğrusal ilişkinin yönünü ve gücünü, değişkenleri bağımlı ya da bağımsız diye ayırmadan ölçen analiz', es: 'Regresyon analizi' },
    { a: 'Sahte regresyon', t: 'Aralarında gerçek bir bağ olmayan, ancak ikisi de zamanla yükselen iki serinin regresyonunda yüksek uyum elde edilmesi', es: 'Tam çoklu doğrusallık' },
    { a: 'Tam çoklu doğrusallık', t: 'Bir açıklayıcı değişkenin diğer açıklayıcıların tam doğrusal birleşimi olarak yazılabilmesi', es: 'Sahte regresyon' },
    { a: 'Ana kütle regresyon fonksiyonu', t: 'Açıklayıcı değişkenin her değerinde bağımlı değişkenin gerçek ve bilinmeyen koşullu ortalamasını veren fonksiyon', es: 'Örneklem regresyon fonksiyonu' },
    { a: 'Örneklem regresyon fonksiyonu', t: 'Eldeki veriden tahmin edilen ve her örneklemde farklı çıkabilen regresyon doğrusu', es: 'Ana kütle regresyon fonksiyonu' },
    { a: 'Tahminci', t: 'Örneklem verisinden bir ana kütle parametresini hesaplamak için kullanılan kural ya da formül', es: 'Parametre' },
    { a: 'Parametre', t: 'Ana kütleye ait, sabit ama genellikle bilinmeyen büyüklük', es: 'Tahminci' },
    { a: 'Hata terimi', t: 'Bağımlı değişkeni etkileyen ama modelde yer almayan, gözlenemeyen etkenlerin tümü', es: 'Kalıntı' },
    { a: 'Kalıntı', t: 'Gözlenen değer ile tahmin edilen değer arasındaki, tahminden sonra hesaplanabilen fark', es: 'Hata terimi' },
    { a: 'Havuzlanmış yatay kesit', t: 'Birden çok dönemde, her dönem farklı birimlerden toplanan gözlemlerin birleştirilmesi', es: 'Panel veri' },
    { a: 'Panel veri', t: 'Aynı birimlerin birden çok dönemde yeniden gözlenmesiyle oluşan veri', es: 'Havuzlanmış yatay kesit' }
  ];
  G.tanimad = function () {
    const c = pick(TANIMLAR); const es = TANIMLAR.find(x => x.a === c.es);
    const diger = shuffle(TANIMLAR.filter(x => x !== c && x !== es)).slice(0, 3);
    return { konu: 'tanim', kok: `<p class="alinti">${c.t}</p><p>Yukarıda tanımlanan kavram hangisidir?</p>`,
      secenek: E.opts({ t: c.a, n: 'Doğru.' }, [{ t: es.a, n: `Yakın kavram ama farklı: ${low(es.t)}.`, y: 'Birbirine yakın kavramları karıştırma' }, ...diger.map(x => ({ t: x.a, n: `${x.a}: ${low(x.t)}.`, y: 'Kavram tanımlarını karıştırma' }))]),
      adim: [{ b: 'Anahtar sözcükler', h: c.t }, { b: 'En yakın kavramla fark', h: `<b>${c.a}</b> ile <b>${es.a}</b> karıştırılır. ${es.a}: ${low(es.t)}.` }, { b: 'Sonuç', h: `<span class="hl">${c.a}</span>` }],
      olcer: 'Kavramı tanımındaki ayırt edici sözcükten tanıyabilme; yakın kavramdan ayırabilme.' };
  };

  /* ================= TAHMİNCİNİN ÖZELLİKLERİ ================= */
  const dagilim = (mu, sd, xmin, xmax) => { const p = []; for (let i = 0; i <= 80; i++) { const x = xmin + (xmax - xmin) * i / 80; p.push([x, Math.exp(-0.5 * ((x - mu) / sd) ** 2) / sd]); } return p; };
  G.tahmincigorsel = function () {
    const b = pick([0.5, 0.8, 1.2, 2]); const s = b / 4;
    const tip = { sd: { mu: b, sd: s * 0.5, ad: 'Sapmasız, küçük varyanslı' }, sb: { mu: b, sd: s * 1.4, ad: 'Sapmasız, büyük varyanslı' }, ad: { mu: b + s * 2, sd: s * 0.5, ad: 'Sapmalı, küçük varyanslı' }, ab: { mu: b - s * 2, sd: s * 1.4, ad: 'Sapmalı, büyük varyanslı' } };
    const sira = shuffle(Object.keys(tip)); const H = ['A', 'B', 'C', 'D'];
    const xmin = b - s * 6, xmax = b + s * 6, ymax = 1 / (s * 0.5) * 1.1;
    const sek = sira.map(k => ({ xmin, xmax, ymin: 0, ymax, gx: s * 2, ySayiYok: true, pts: [], curve: dagilim(tip[k].mu, tip[k].sd, xmin, xmax), vline: b, xlab: 'β̂₁ (1.000 örneklemden)', yukseklik: 170, aria: 'Tahmincinin örneklem dağılımı' }));
    const sor = pick([['sd', 'sapmasız ve en küçük varyanslı (en etkin)'], ['sb', 'sapmasız ama etkin olmayan'], ['ad', 'sapmalı ama küçük varyanslı'], ['ab', 'hem sapmalı hem büyük varyanslı']]);
    const di = sira.indexOf(sor[0]);
    const neden = k => `${H[sira.indexOf(k)]}: ${tip[k].ad.toLocaleLowerCase('tr-TR')} (dağılımın merkezi ${tip[k].mu === b ? 'gerçek değerin üzerinde' : 'gerçek değerden kaymış'}, genişliği ${tip[k].sd < s ? 'dar' : 'geniş'}).`;
    return { konu: 'tahminci', kok: `<p>Gerçek eğim β₁ = ${f(b)} (dikey çizgi). Dört farklı tahminci 1.000 ayrı örneklemde hesaplanmış ve tahminlerin dağılımları çizilmiştir.</p><div class="ikili">${sira.map((k, i) => `<div><b>${H[i]}</b>${sekil(i)}</div>`).join('')}</div><p>Hangi tahminci <b>${sor[1]}</b> bir tahmincidir?</p>`, sekiller: sek,
      secenek: E.opts({ t: H[di], n: neden(sor[0]) }, [...sira.filter(k => k !== sor[0]).map(k => ({ t: H[sira.indexOf(k)], n: neden(k), y: 'Sapma ile varyansı karıştırma' })), { t: 'Hiçbiri; tek bir örneklem olmadan karar verilemez.', n: 'Özellikler tek örneklemle değil, tekrarlı örneklemlerdeki dağılımla tanımlanır; grafik tam bunu gösteriyor.', y: 'Sapmasızlığı tek örneklemle düşünme' }]),
      adim: [{ b: '1. Sapma: merkeze bakın', h: 'Dağılımın tepesi gerçek değerin (dikey çizginin) üzerindeyse tahminci sapmasızdır: E(β̂₁) = β₁.' }, { b: '2. Varyans: genişliğe bakın', h: 'Dar dağılım, tahminlerin gerçek değer çevresinde az dağıldığını gösterir.' }, { b: '3. Sonuç', h: `<span class="hl">${neden(sor[0])}</span><br>Gauss – Markov teoremi: varsayımlar sağlanınca sıradan en küçük kareler, doğrusal ve sapmasız tahminciler içinde en dar dağılıma sahip olandır.` }],
      olcer: 'Sapmasızlığı ve etkinliği tahmincinin örneklem dağılımından okuyabilme.' };
  };
  G.varyans = function () {
    const tip = Math.random();
    if (tip < 0.5) {
      const s2 = pick([4, 9, 16, 25, 36]); const sa = pick([100, 200, 400, 900]); let sb; do { sb = pick([100, 225, 400, 900, 1600]); } while (sb === sa);
      const va = s2 / sa, vb = s2 / sb; const kesin = va < vb ? 'A' : 'B';
      return { konu: 'tahminci', kok: `<p>Aynı model iki ayrı örneklemle tahmin ediliyor. Hata teriminin varyansı her ikisinde σ² = ${s2}.</p>${tablo(['Örneklem', 'Σ(X − X̄)²'], [['A', f(sa)], ['B', f(sb)]])}<p>Eğim tahmininin varyansı Var(β̂₁) = σ² / Σ(X − X̄)² ise hangi örneklemde eğim daha kesin tahmin edilir ve bu örneklemdeki varyans kaçtır?</p>`,
        secenek: E.opts({ t: `${kesin} örneklemi; Var(β̂₁) = ${f(Math.min(va, vb), 4)}`, n: 'Σ(X − X̄)² büyük olan örneklemde varyans küçüktür.' }, [
          { t: `${kesin === 'A' ? 'B' : 'A'} örneklemi; Var(β̂₁) = ${f(Math.max(va, vb), 4)}`, n: 'Varyansı büyük olan örneklem daha az kesindir.', y: 'Varyans ile kesinliği ters kurma' },
          { t: `${kesin} örneklemi; Var(β̂₁) = ${f(Math.max(sa, sb) / s2, 4)}`, n: 'Formül ters kurulmuş: σ² payda, Σ(X − X̄)² paydada yer alır.', y: 'Varyans formülünü ters kurma' },
          { t: `İkisi aynı kesinliktedir; çünkü σ² aynıdır.`, n: 'σ² aynı olsa da açıklayıcı değişkenin yayılımı farklı.', y: 'Açıklayıcının yayılımını görmezden gelme' },
          { t: `${kesin === 'A' ? 'B' : 'A'} örneklemi; Var(β̂₁) = ${f(Math.min(va, vb), 4)}`, n: 'Varyans doğru ama örneklem yanlış.', y: 'Varyans ile kesinliği ters kurma' }]),
        adim: [{ b: 'A', h: `<span class="f">${s2} / ${f(sa)} = ${f(va, 4)}</span>` }, { b: 'B', h: `<span class="f">${s2} / ${f(sb)} = ${f(vb, 4)}</span>` }, { b: 'Sezgi', h: 'Açıklayıcı değişken ne kadar yayılmışsa doğrunun eğimi o kadar iyi “sabitlenir”. Birbirine yakın X değerleriyle eğimi kestirmek zordur.' }],
        olcer: 'Eğim varyansının hata varyansı ve açıklayıcının yayılımıyla nasıl değiştiğini kurabilme.' };
    }
    // hata varyansı tahmini
    const n = pick([12, 22, 27, 32, 42, 52]); const kkt = (n - 2) * pick([1.5, 2, 2.5, 4, 6.25, 9]);
    const s2 = kkt / (n - 2), s = Math.sqrt(s2);
    return { konu: 'tahminci', kok: `<p>Bir basit regresyon ${n} gözlemle tahmin edilmiş ve kalıntı kareleri toplamı (KKT) ${f(kkt)} bulunmuştur.</p><p>Hata teriminin varyansının tahmini σ̂² = KKT / (n − 2) ise <b>regresyonun standart hatası</b> (σ̂) kaçtır?</p>`,
      sayi: [{ e: 'σ̂', c: s, d: 3, tol: 0.005, diag: [{ v: s2, m: 'Bu σ̂²; standart hata için karekök alınır.', y: 'Varyans ile standart sapmayı karıştırma' }, { v: Math.sqrt(kkt / n), m: 'n − 2’ye bölünür: iki parametre (β₀, β₁) tahmin edildiği için iki serbestlik derecesi kaybolur.', y: 'Serbestlik derecesini unutma' }, { v: Math.sqrt(kkt / (n - 1)), m: 'Basit regresyonda n − 2’ye bölünür.', y: 'Serbestlik derecesini unutma' }] }],
      adim: [{ b: '1. Serbestlik derecesi', h: `İki parametre tahmin edildi: <span class="f">n − 2 = ${n - 2}</span>.` }, { b: '2. Varyans', h: `<span class="f">σ̂² = ${f(kkt)} / ${n - 2} = ${f(s2, 4)}</span>` }, { b: '3. Standart hata', h: `<span class="f">σ̂ = √${f(s2, 4)} = <span class="hl">${f(s, 3)}</span></span>. Gözlemler doğrunun çevresinde ortalama bu kadar sapar (bağımlı değişkenin biriminde).` }],
      olcer: 'Hata varyansının kalıntılardan ve serbestlik derecesiyle tahmin edildiğini bilme.' };
  };
  G.tahminci = function () {
    const v = Math.random();
    if (v < 0.3) return G.tahmincigorsel();
    if (v < 0.55) return G.varyans();
    return onermeSorusu('tahminci', E.HAVUZ.tahminci, 'Tahmincinin özellikleri', 'Sapmasızlık, tutarlılık ve etkinliği birbirinden ayırabilme; en iyi doğrusal sapmasız tahminciyi bilme.');
  };

  /* ================= DEĞİŞKEN EKLEMEK VE DÜZELTİLMİŞ R² ================= */
  G.r2ek = function () {
    const v = Math.random();
    const mc = pick(MCTX);
    if (v < 0.3) {
      const r1 = pick([0.42, 0.48, 0.55, 0.61, 0.67, 0.73]);
      const olmaz = rnd(r1 - pick([0.02, 0.04, 0.07]), 2);
      const olur = [r1, rnd(r1 + 0.01, 2), rnd(r1 + pick([0.05, 0.08]), 2), rnd(r1 + pick([0.15, 0.2]), 2)];
      return { konu: 'r2ek', kok: `<p>${mc.y} için kurulan bir modelde açıklayıcı değişken ${low(mc.x[0])}; R² = ${fd(r1, 2)}. Modele ${low(mc.x[1])} de eklenip yeniden tahmin ediliyor (aynı gözlemler).</p><p>Yeni modelin R² değeri aşağıdakilerden hangisi <b>olamaz</b>?</p>`,
        secenek: E.opts({ t: fd(olmaz, 2), n: 'R² değişken eklenince düşemez: yeni değişkenin katsayısı sıfır seçilse eski model elde edilir, sıradan en küçük kareler bundan kötü bir uyum seçmez.' }, olur.map(r => ({ t: fd(r, 2), n: r === r1 ? 'Yeni değişken hiç katkı yapmazsa R² aynı kalır.' : 'R² artabilir; ne kadar arttığı değişkenin katkısına bağlıdır.', y: 'R²’nin değişken eklenince düşebileceğini sanma' }))),
        adim: [{ b: 'Kural', h: 'Değişken eklemek KKT’yi artıramaz; TKT değişmez. Bu yüzden R² = 1 − KKT / TKT düşmez.' }, { b: 'Neden?', h: 'Sıradan en küçük kareler, yeni katsayıyı sıfır seçerek eski modeli yeniden kurabilirdi. Daha kötüsünü seçmez.' }, { b: 'Sonuç', h: `<span class="hl">${fd(olmaz, 2)}</span> ilk R²’den (${fd(r1, 2)}) küçük olduğu için olamaz. Bu yüzden değişken sayısını cezalandıran düzeltilmiş R² kullanılır.` }],
        olcer: 'R²’nin değişken eklendiğinde düşmediğini mantığıyla bilme.' };
    }
    if (v < 0.65) {
      const n = pick([25, 31, 41, 61, 101]); const k = pick([2, 3, 4]); const r2 = pick([0.36, 0.48, 0.52, 0.64, 0.75, 0.8]);
      const ad = 1 - (1 - r2) * (n - 1) / (n - k - 1);
      return { konu: 'r2ek', kok: `<p>${mc.y} için ${k} açıklayıcı değişkenli bir model ${n} gözlemle tahmin edilmiş ve R² = ${fd(r2, 2)} bulunmuştur.</p><p class="eq">R̄² = 1 − (1 − R²) · (n − 1) / (n − k − 1)</p><p>Düzeltilmiş R² kaçtır?</p>`,
        sayi: [{ e: 'R̄²', c: ad, d: 4, tol: 0.0006, diag: [{ v: 1 - (1 - r2) * (n - 1) / (n - k), m: 'Payda n − k − 1 olmalı: sabit terim de bir parametredir.', y: 'Serbestlik derecesini yanlış sayma' }, { v: r2 * (n - 1) / (n - k - 1), m: 'Düzeltme (1 − R²) üzerine uygulanır.', y: 'Düzeltilmiş R² formülünü yanlış kurma' }, { v: r2, m: 'Bu düzeltilmemiş R².', y: 'Düzeltilmiş R² formülünü yanlış kurma' }] }],
        adim: [{ b: '1. Açıklanamayan pay', h: `<span class="f">1 − R² = ${fd(1 - r2, 2)}</span>` }, { b: '2. Düzeltme çarpanı', h: `<span class="f">(n − 1) / (n − k − 1) = ${n - 1} / ${n - k - 1} = ${f((n - 1) / (n - k - 1), 4)}</span>` }, { b: '3. Sonuç', h: `<span class="f">R̄² = 1 − ${fd(1 - r2, 2)} · ${f((n - 1) / (n - k - 1), 4)} = <span class="hl">${f(ad, 4)}</span></span>. R̄² ≤ R²: değişken sayısının bedeli.` }],
        olcer: 'Düzeltilmiş R²’yi hesaplayıp neden R²’den küçük olduğunu açıklayabilme.' };
    }
    if (v < 0.8) {
      const n = pick([30, 40, 50]); const r1 = pick([0.5, 0.6, 0.7]); const k1 = 2; const k2 = k1 + pick([2, 3]);
      const artis = pick([0.005, 0.01, 0.06, 0.1]); const r2b = rnd(r1 + artis, 3);
      const a1 = 1 - (1 - r1) * (n - 1) / (n - k1 - 1), a2 = 1 - (1 - r2b) * (n - 1) / (n - k2 - 1);
      if (Math.abs(a1 - a2) < 0.003) return G.r2ek();
      const iyi = a2 > a1 ? 'Model 2' : 'Model 1';
      return { konu: 'r2ek', kok: `<p>${mc.y} için aynı ${n} gözlemle iki model tahmin edilmiştir.</p>${tablo(['', 'Açıklayıcı sayısı (k)', 'R²'], [['Model 1', k1, fd(r1, 2)], ['Model 2', k2, fd(r2b, 3)]])}<p>Düzeltilmiş R²’ye göre hangisi tercih edilir?</p>`,
        secenek: E.opts({ t: `${iyi}; düzeltilmiş R² değerleri ${f(a1, 3)} ve ${f(a2, 3)}`, n: a2 > a1 ? 'Eklenen değişkenlerin katkısı serbestlik kaybını karşılıyor.' : 'R² biraz artsa da eklenen değişkenlerin bedeli daha büyük.' }, [
          { t: `${iyi === 'Model 1' ? 'Model 2' : 'Model 1'}; düzeltilmiş R² değerleri ${f(a1, 3)} ve ${f(a2, 3)}`, n: 'Büyük olan düzeltilmiş R² tercih edilir.', y: 'Düzeltilmiş R² ile karşılaştırmayı ters kurma' },
          { t: 'Model 2; çünkü R²’si daha yüksektir.', n: 'R² değişken eklenince kendiliğinden artar; karşılaştırmada yanıltıcıdır.', y: 'Değişken sayısı farklı modelleri R² ile karşılaştırma' },
          { t: 'Karşılaştırılamaz; çünkü açıklayıcı sayıları farklıdır.', n: 'Düzeltilmiş R² tam bu durum için vardır.', y: 'Düzeltilmiş R²’nin amacını bilmeme' },
          { t: `${iyi}; düzeltilmiş R² değerleri ${f(r1, 3)} ve ${f(r2b, 3)}`, n: 'Bunlar düzeltilmemiş değerler.', y: 'Düzeltilmiş R² formülünü yanlış kurma' }]),
        adim: [{ b: 'Model 1', h: `<span class="f">1 − ${fd(1 - r1, 2)} · ${n - 1} / ${n - k1 - 1} = ${f(a1, 4)}</span>` }, { b: 'Model 2', h: `<span class="f">1 − ${f(1 - r2b, 3)} · ${n - 1} / ${n - k2 - 1} = ${f(a2, 4)}</span>` }, { b: 'Sonuç', h: `<span class="hl">${iyi}</span>` }],
        olcer: 'Değişken sayısı farklı modelleri düzeltilmiş R² ile karşılaştırabilme.' };
    }
    return onermeSorusu('r2ek', E.HAVUZ.r2ek, 'Değişken eklemek ve düzeltilmiş R²', 'R² ile düzeltilmiş R²’nin değişken eklemeye tepkisini ayırt edebilme.');
  };

  /* ================= HATA TERİMİNİN İÇERİĞİ ================= */
  const HC = [
    { y: 'Günlük uyku süresi', x: 'Haftalık çalışma süresi', b: 'çalışan', f: [['Evde küçük çocuk bulunması', 'hem uykuyu kısaltır hem de çalışma saatlerini etkiler'], ['Kişinin sağlık durumu', 'hem uyku ihtiyacını hem de çalışabileceği saati etkiler']], u: ['kişinin kahve tüketimi', 'yatak odasının ses düzeyi'] },
    { y: 'Aylık ücret', x: 'Eğitim süresi', b: 'çalışan', f: [['Doğuştan yetenek', 'hem ücreti artırır hem de daha uzun eğitim almayı kolaylaştırır'], ['Ailenin gelir düzeyi', 'hem eğitime erişimi hem de iş bağlantılarını etkiler']], u: ['işe gidiş süresi', 'çalışılan şehrin iklimi'] },
    { y: 'Sınav notu', x: 'Haftalık ders çalışma süresi', b: 'öğrenci', f: [['Öğrencinin motivasyonu', 'hem notu yükseltir hem de daha çok çalışmaya iter'], ['Önceki dönem başarısı', 'hem bu dönemin notunu hem de çalışma alışkanlığını yansıtır']], u: ['sınav günü hava durumu', 'sınav salonunun sıcaklığı'] },
    { y: 'Konut fiyatı', x: 'Şehir merkezine uzaklık', b: 'konut', f: [['Semtin gelir düzeyi', 'hem fiyatı etkiler hem de merkeze uzaklıkla birlikte değişir'], ['Binanın yaşı', 'hem fiyatı düşürür hem de merkezdeki eski yapılaşma nedeniyle uzaklıkla ilişkilidir']], u: ['ilanın yayımlandığı gün', 'satıcının pazarlık becerisi'] },
    { y: 'Doğum ağırlığı', x: 'Annenin günlük içtiği sigara sayısı', b: 'yenidoğan', f: [['Hane geliri', 'hem beslenmeyi ve sağlık hizmetine erişimi etkiler hem de sigara alışkanlığıyla ilişkilidir'], ['Annenin beslenme düzeni', 'hem bebeğin gelişimini etkiler hem de sigara içen annelerde farklı olabilir']], u: ['doğumun gerçekleştiği mevsim', 'bebeğin doğum sırası'] },
    { y: 'Fona aylık net para girişi', x: 'Fonun son 12 aylık getirisi', b: 'fon', f: [['Fonun reklam harcaması', 'hem para girişini artırır hem de iyi getiri dönemlerinde yükseltilir'], ['Kurucu bankanın şube ağı', 'hem satışı kolaylaştırır hem de büyük kurucuların fonlarının getirisiyle ilişkili olabilir']], u: ['fonun adının uzunluğu', 'izahnamenin sayfa sayısı'] },
    { y: 'Bireysel kredi faizi', x: 'Kredi notu', b: 'müşteri', f: [['Müşterinin geliri', 'hem bankanın verdiği faizi etkiler hem de kredi notuyla birlikte değişir'], ['Müşterinin bankayla ilişkisi (maaş müşterisi olması)', 'hem indirimli faiz getirir hem de düzenli ödeme nedeniyle kredi notunu yükseltir']], u: ['başvurunun yapıldığı saat', 'müşterinin kullandığı telefon markası'] },
    { y: 'Mevduat hacmi', x: 'Şube sayısı', b: 'banka', f: [['Bankanın sermaye büyüklüğü', 'hem mevduatı çeker hem de çok şube açmayı mümkün kılar'], ['Bankanın kamu bankası olması', 'hem mevduatçı güvenini artırır hem de geniş şube ağıyla birlikte görülür']], u: ['genel müdürlük binasının kat sayısı', 'bankanın logosunun rengi'] },
    { y: 'Yıllık trafik kazası sayısı', x: 'Kayıtlı araç sayısı', b: 'il', f: [['İl nüfusu', 'hem kazayı artırır hem de araç sayısıyla birlikte yükselir'], ['Yol ağının uzunluğu', 'hem kaza riskini etkiler hem de çok araçlı illerde daha uzundur']], u: ['ilin denizden yüksekliği', 'ildeki müze sayısı'] },
    { y: 'Ortalama yaşam süresi', x: 'Kişi başına sağlık harcaması', b: 'ülke', f: [['Kişi başına gelir', 'hem yaşam koşullarını iyileştirir hem de sağlık harcamasını artırır'], ['Eğitim düzeyi', 'hem sağlıklı yaşamı destekler hem de sağlık harcamasıyla birlikte yükselir']], u: ['ülkenin saat dilimi', 'bayrağındaki renk sayısı'] }
  ];
  G.hata = function () {
    const c = pick(HC); const v = Math.random();
    const mdl = `<p class="eq">${c.y} = β₀ + β₁ · ${low(c.x)} + u</p>`;
    if (v < 0.4) {
      const fx = pick(c.f);
      return { konu: 'hata', kok: `<p>Bir araştırmacı ${c.b} verisiyle şu modeli tahmin ediyor:</p>${mdl}<p>Aşağıdakilerden hangisi bu modelde <b>hata teriminin (u) içinde</b> yer alır?</p>`,
        secenek: E.opts({ t: fx[0], n: `${c.y} değişkenini etkileyen ama modelde açıkça yer almayan bir etken: u’nun içindedir.` }, shuffle([
          { t: up(c.x), n: 'Bu açıklayıcı değişkendir; modelde açıkça yer alır.', y: 'Hata terimi ile açıklayıcı değişkeni karıştırma' },
          { t: up(c.y), n: 'Bu bağımlı değişkendir.', y: 'Hata terimi ile bağımlı değişkeni karıştırma' },
          { t: 'β₁ katsayısı', n: 'β₁ bir parametredir; bir etken değildir.', y: 'Parametre ile hata terimini karıştırma' },
          { t: 'Tahminden sonra hesaplanan kalıntılar (û)', n: 'Kalıntı, hata teriminin tahminidir; hata teriminin içeriği değildir.', y: 'Hata terimi ile kalıntıyı karıştırma' },
          { t: `Tahmin edilen ${low(c.y)} (Ŷ)`, n: 'Ŷ modelin açıklanan kısmıdır.', y: 'Hata terimi ile tahmini karıştırma' }])),
        adim: [{ b: 'Model iki parçadır', h: `Açıklanan kısım: β₀ + β₁ · ${low(c.x)}. Geri kalan her şey: u.` }, { b: 'Hata teriminde neler var?', h: `${c.f.map(x => x[0]).join(', ')}, ${c.u.join(', ')} gibi modelde olmayan bütün etkenler; ölçüm hataları ve davranıştaki rastlantı.` }, { b: 'Sonuç', h: `<span class="hl">${fx[0]}</span>` }],
        olcer: 'Modelde açıkça yer almayan etkenlerin hata teriminde toplandığını görebilme.' };
    }
    if (v < 0.75) {
      const fx = pick(c.f);
      return { konu: 'hata', kok: `<p>Bir araştırmacı ${c.b} verisiyle şu modeli tahmin ediyor:</p>${mdl}<p>Araştırmacı, β̂₁’in <b>sapmalı</b> olabileceğinden endişe ediyor. Aşağıdakilerden hangisi bu endişeyi en iyi gerekçelendirir?</p>`,
        secenek: E.opts({ t: `${fx[0]} hata terimindedir; ${fx[1]}.`, n: 'Bir etken hem bağımlı değişkeni etkiliyor hem de açıklayıcıyla ilişkiliyse E(u | X) = 0 bozulur ve eğim sapmalı olur.' }, shuffle([
          { t: `Örneklemde yalnız ${pick([60, 80, 120])} ${c.b} vardır.`, n: 'Küçük örneklem tahmini daha az kesin yapar ama sapma yaratmaz.', y: 'Örneklem büyüklüğünü sapma sanma' },
          { t: 'Modelin R² değeri 0,25 çıkmıştır.', n: 'Düşük R² sapma kanıtı değildir.', y: 'Düşük R²’yi sapma sanma' },
          { t: `${up(c.x)} başka bir birimle ölçülseydi katsayı değişirdi.`, n: 'Birim değişimi katsayıyı orantılı değiştirir; sapma yaratmaz.', y: 'Birim değişimini sapma sanma' },
          { t: `${up(c.y)} gözlemden gözleme çok farklı değerler almaktadır.`, n: 'Bağımlı değişkenin dağılması sapma nedeni değildir.', y: 'Değişkenliği sapma sanma' },
          { t: `${up(c.u[0])} hata terimindedir ve ${low(c.y)} üzerinde küçük bir etkisi olabilir.`, n: `Bu etkenin ${low(c.x)} ile ilişkili olduğunu düşündüren bir neden yok; ilişkisizse sapma yaratmaz.`, y: 'Her ihmal edilen etkenin sapma yarattığını sanma' }])),
        adim: [{ b: 'Sapmanın iki koşulu', h: `İhmal edilen etken (1) ${low(c.y)} değişkenini etkilemeli ve (2) ${low(c.x)} ile ilişkili olmalı.` }, { b: 'Bu soruda', h: `${fx[0]}: ${fx[1]}. İki koşul da sağlanıyor.` }, { b: 'Sonuç', h: `<span class="hl">${fx[0]}</span> modele eklenmezse β̂₁ onun etkisinin bir kısmını üstlenir.` }],
        olcer: 'Hata terimindeki etkenin açıklayıcıyla ilişkisi üzerinden sapmayı gerekçelendirebilme.' };
    }
    return onermeSorusu('hata', E.HAVUZ.hata, 'Hata terimi', 'Hata teriminin içeriğini, kalıntıdan farkını ve sapmayla bağını bilme.');
  };

  /* ================= İKİLİ (KUKLA) AÇIKLAYICI DEĞİŞKEN ================= */
  const KC = [
    { y: 'Aylık ücret', yb: 'bin ₺', d: 'Kadın', d1: 'kadın çalışanlar', d0: 'erkek çalışanlar', kod: 'kadınsa 1, erkekse 0', b0: [28, 32, 35], b1: [-2.5, -3, -4], v: 1 },
    { y: 'Kâr marjı', yb: 'yüzde puan', d: 'Halka açık', d1: 'borsada işlem gören şirketler', d0: 'borsada işlem görmeyen şirketler', kod: 'borsada işlem görüyorsa 1, görmüyorsa 0', b0: [8, 10, 12], b1: [1.5, 2.5, 3], v: 1 },
    { y: 'Hisse senedinin aylık getirisi', yb: 'yüzde puan', d: 'Kriz ayı', d1: 'kriz ayları', d0: 'olağan aylar', kod: 'kriz ayıysa 1, değilse 0', b0: [1.5, 2, 2.5], b1: [-6, -8, -10], v: 1 },
    { y: 'Doğum ağırlığı', yb: 'gram', d: 'Sigara', d1: 'sigara içen annelerin bebekleri', d0: 'sigara içmeyen annelerin bebekleri', kod: 'anne sigara içiyorsa 1, içmiyorsa 0', b0: [3300, 3400, 3500], b1: [-150, -200, -250], v: 0 },
    { y: 'Aylık kira', yb: '₺', d: 'Site', d1: 'site içindeki daireler', d0: 'site dışındaki daireler', kod: 'site içindeyse 1, değilse 0', b0: [15000, 18000, 20000], b1: [3000, 4500, 6000], v: 0 },
    { y: 'Bireysel kredi faizi', yb: 'yüzde puan', d: 'Maaş müşterisi', d1: 'maaşını bu bankadan alan müşteriler', d0: 'diğer müşteriler', kod: 'maaş müşterisiyse 1, değilse 0', b0: [42, 45, 48], b1: [-3, -4, -5], v: 1 },
    { y: 'Konut fiyatı', yb: 'bin ₺', d: 'Deniz manzarası', d1: 'deniz manzaralı konutlar', d0: 'manzarasız konutlar', kod: 'deniz manzarası varsa 1, yoksa 0', b0: [4000, 4500, 5000], b1: [800, 1200, 1500], v: 0 },
    { y: 'Aylık satış', yb: 'bin adet', d: 'Bayram ayı', d1: 'bayram ayları', d0: 'diğer aylar', kod: 'bayram ayıysa 1, değilse 0', b0: [40, 50, 60], b1: [12, 15, 20], v: 0 },
    { y: 'Fonun yıllık getirisi', yb: 'yüzde puan', d: 'Endeks fonu', d1: 'endeks fonları', d0: 'aktif yönetilen fonlar', kod: 'endeks fonuysa 1, değilse 0', b0: [30, 35, 40], b1: [1, 1.5, -1.5], v: 1 }
  ];
  G.kukla = function () {
    const c = pick(KC); const b0 = pick(c.b0), b1 = pick(c.b1); const w = Math.random();
    const mik = v => `${f(Math.abs(v), 4)} ${c.yb}`; const yon = b1 < 0 ? 'düşük' : 'yüksek';
    const eq = `<p class="eq">Tahmini ${low(c.y)} = ${f(b0, 4)} ${sg(b1)} ${f(Math.abs(b1), 4)} · ${c.d}</p><p class="birim">${c.d}: ${c.kod}. ${up(c.y)}: ${c.yb}.</p>`;
    if (w < 0.4) {
      const dog = `${up(c.d1)}, ${c.d0} ile karşılaştırıldığında ortalama ${mik(b1)} daha ${yon} ${low(c.y)} değerine sahiptir.`;
      return { konu: 'kukla', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p>${eq}<p>Eğim katsayısının (${f(b1, 4)}) doğru yorumu hangisidir?</p>`,
        secenek: E.opts({ t: dog, n: 'Kukla değişkenin katsayısı iki grubun ortalamaları arasındaki farktır; temel grup 0 kodlu gruptur.' }, shuffle([
          { t: `${up(c.d1)} içindeki her gözlemin ${low(c.y)} değeri, ${c.d0} içindeki her gözlemden istisnasız ${mik(b1)} daha ${yon}dür.`, n: 'Katsayı ortalamalar arasındaki farktır; tek tek gözlemler bu farktan sapar.', y: 'Regresyonu ortalama değil kesin ilişki sanma' },
          { t: `${up(c.d0)}, ${c.d1} ile karşılaştırıldığında ortalama ${mik(b1)} daha ${yon} ${low(c.y)} değerine sahiptir.`, n: 'Gruplar ters çevrilmiş: 1 kodlu grup temel gruba göre yorumlanır.', y: 'Temel grubu ters alma' },
          { t: `${up(c.d1)} için ortalama ${low(c.y)} ${mik(b1)} kadardır.`, n: `Bu, 1 kodlu grubun ortalaması değil, farktır. Ortalama ${f(b0 + b1, 4)} ${c.yb}.`, y: 'Fark ile düzeyi karıştırma' },
          { t: `${up(c.d1)}, ${c.d0} ile karşılaştırıldığında ortalama yüzde ${f(Math.abs(b1), 4)} daha ${yon} ${low(c.y)} değerine sahiptir.`, n: 'Model düzey-düzey; fark bağımlı değişkenin biriminde okunur.', y: 'Düzey ile yüzde yorumunu karıştırma' },
          { t: `${up(c.d1)}, ${c.d0} ile karşılaştırıldığında ortalama ${mik(b0 + b1)} daha ${yon} ${low(c.y)} değerine sahiptir.`, n: 'Sabit farka eklenmez; fark yalnız eğimdir.', y: 'Farkta sabiti ekleme' }])),
        adim: [{ b: '1. İki grubu ayrı yazın', h: `<span class="f">${c.d} = 0 → ${f(b0, 4)}</span><br><span class="f">${c.d} = 1 → ${f(b0, 4)} ${sg(b1)} ${f(Math.abs(b1), 4)} = ${f(b0 + b1, 4)}</span>` }, { b: '2. Fark', h: `<span class="f">${f(b0 + b1, 4)} − ${f(b0, 4)} = ${f(b1, 4)}</span>: eğim iki ortalamanın farkıdır.` }, { b: '3. Yorum', h: `<span class="hl">${dog}</span>${c.v ? ' Gözlemsel veride bu fark başka etkenlerden de kaynaklanabilir; nedensel yorum için diğer etkenlerin sabit tutulması gerekir.' : ''}` }],
        olcer: 'İkili açıklayıcının katsayısını iki grup ortalamasının farkı olarak yorumlayabilme.' };
    }
    if (w < 0.65) {
      const sor1 = Math.random() < 0.5;
      const c0 = b0, c1 = b0 + b1;
      return { konu: 'kukla', kok: `<p>Aşağıdaki model tahmin edilmiştir:</p>${eq}<p>Modele göre <b>${sor1 ? c.d1 : c.d0}</b> için ortalama ${low(c.y)} kaçtır?</p>`,
        sayi: [{ e: `Ortalama ${low(c.y)}, ${c.yb}`, c: sor1 ? c1 : c0, d: 2, tol: 0.01, diag: sor1 ? [{ v: b1, m: 'Eğim fark verir; ortalama için sabite eklenir.', y: 'Fark ile düzeyi karıştırma' }, { v: b0, m: `Bu temel grubun (${c.d0}) ortalaması.`, y: 'Temel grubu ters alma' }, { v: b0 - b1, m: 'İşaret hatası.', y: 'İşaret hatası' }] : [{ v: c1, m: `Bu ${c.d1} için; ${c.d0} kuklanın 0 olduğu gruptur.`, y: 'Temel grubu ters alma' }, { v: b1, m: 'Eğim iki grubun farkıdır.', y: 'Fark ile düzeyi karıştırma' }] }],
        adim: [{ b: '1. Kodlamaya bakın', h: `${c.d}: ${c.kod}.` }, { b: '2. Yerine koyun', h: `<span class="f">${c.d} = ${sor1 ? 1 : 0} → ${f(b0, 4)}${sor1 ? ` ${sg(b1)} ${f(Math.abs(b1), 4)}` : ''} = <span class="hl">${f(sor1 ? c1 : c0, 4)}</span></span>` }, { b: 'Sezgi', h: 'Sabit, temel grubun (0) ortalamasıdır; eğim, 1 kodlu grubun bu ortalamadan farkıdır.' }],
        olcer: 'Kukla değişkenli modelden grup ortalamalarını çıkarabilme.' };
    }
    // veriden: grup ortalamaları → katsayılar
    for (let t = 0; t < 200; t++) {
      const n0 = pick([3, 4]), n1 = pick([3, 4]); const adim = Math.abs(b1) >= 100 ? 50 : Math.abs(b1) >= 10 ? 5 : 1;
      const g0 = Array.from({ length: n0 }, () => b0 + rint(-3, 3) * adim * (Math.abs(b0) >= 1000 ? 2 : 1)), g1 = Array.from({ length: n1 }, () => b0 + b1 + rint(-3, 3) * adim * (Math.abs(b0) >= 1000 ? 2 : 1));
      const m0 = mean(g0), m1 = mean(g1); if (Math.abs(m0 * 100 - Math.round(m0 * 100)) > 1e-6 || Math.abs(m1 * 100 - Math.round(m1 * 100)) > 1e-6) continue;
      if (Math.sign(m1 - m0) !== Math.sign(b1)) continue;
      const satir = shuffle([...g0.map(y => [0, y]), ...g1.map(y => [1, y])]);
      const tab = tablo(['Gözlem', c.d, `${up(c.y)} (${c.yb})`], satir.map((r, i) => [i + 1, r[0], f(r[1], 4)]));
      const ikinci = Math.random() < 0.5;
      return { konu: 'kukla', kok: `<p>${up(c.d)} kuklası (${c.kod}) ile ${low(c.y)} arasındaki ilişki için küçük bir örneklem:</p>${tab}<p>Bu veriyle <span class="f">${c.y} = β₀ + β₁ · ${c.d} + u</span> modeli sıradan en küçük kareler yöntemiyle tahmin edilirse ${ikinci ? 'β̂₁' : 'β̂₀'} kaç olur?</p>`,
        sayi: [ikinci ? { e: 'β̂₁', c: m1 - m0, d: 2, tol: 0.01, diag: [{ v: m1, m: 'Bu 1 kodlu grubun ortalaması; eğim farktır.', y: 'Fark ile düzeyi karıştırma' }, { v: m0 - m1, m: 'Fark 1 kodlu gruptan 0 kodlu grubu çıkarır.', y: 'Temel grubu ters alma' }, { v: mean([...g0, ...g1]), m: 'Genel ortalama eğim değildir.', y: 'Fark ile düzeyi karıştırma' }] } : { e: 'β̂₀', c: m0, d: 2, tol: 0.01, diag: [{ v: m1, m: 'Bu 1 kodlu grubun ortalaması; sabit 0 kodlu grubun ortalamasıdır.', y: 'Temel grubu ters alma' }, { v: mean([...g0, ...g1]), m: 'Genel ortalama değil, temel grubun ortalaması.', y: 'Sabiti genel ortalama sanma' }, { v: m1 - m0, m: 'Bu fark, yani eğim.', y: 'Fark ile düzeyi karıştırma' }] }],
        adim: [{ b: '1. Grupları ayırın', h: `${c.d} = 0: ${g0.map(y => f(y, 4)).join(', ')} → ortalama <span class="f">${f(m0, 4)}</span><br>${c.d} = 1: ${g1.map(y => f(y, 4)).join(', ')} → ortalama <span class="f">${f(m1, 4)}</span>` }, { b: '2. Kural', h: 'Kuklalı basit regresyonda sıradan en küçük kareler: β̂₀ = 0 grubunun ortalaması, β̂₁ = iki grup ortalamasının farkı. (Formülle hesaplasanız da aynı sonuç çıkar.)' }, { b: '3. Sonuç', h: ikinci ? `<span class="f">β̂₁ = ${f(m1, 4)} − ${m0 < 0 ? '(' + f(m0, 4) + ')' : f(m0, 4)} = <span class="hl">${f(m1 - m0, 4)}</span></span>` : `<span class="f">β̂₀ = <span class="hl">${f(m0, 4)}</span></span> (0 grubunun ortalaması)` }],
        olcer: 'Kukla açıklayıcılı regresyonun grup ortalamalarını karşılaştırdığını veriyle görebilme.' };
    }
    return G.kukla();
  };

  /* ================= TAM ÇOKLU DOĞRUSALLIĞIN SONUCU ================= */
  G.cokludsonuc = function () {
    const c = pick([
      { m: 'Harcama = β₀ + β₁ · Ücret geliri + β₂ · Kira geliri + β₃ · Toplam gelir + u', ek: 'Toplam gelir ≡ Ücret geliri + Kira geliri' },
      { m: 'Kâr = β₀ + β₁ · Satış geliri + β₂ · Toplam maliyet + β₃ · Brüt kâr + u', ek: 'Brüt kâr ≡ Satış geliri − Toplam maliyet' },
      { m: 'Maaş = β₀ + β₁ · Yaş + β₂ · Doğum yılı + u', ek: 'Veriler tek bir yılda toplanmıştır.' }]);
    return { konu: 'coklud', kok: `<p>Aşağıdaki model sıradan en küçük kareler yöntemiyle tahmin edilmek isteniyor:</p><p class="eq">${c.m}</p><p>${c.ek}</p><p>Bu durumun modelin tahmin edilebilirliği üzerindeki sonucu nedir?</p>`,
      secenek: E.opts({ t: 'Katsayılar tek biçimde hesaplanamaz; değişkenlerin ayrı etkileri birbirinden ayrılamaz. Yazılımlar tam bağlı değişkenlerden birini modelden atar.', n: 'Tam doğrusal bağda normal denklemlerin sonsuz çözümü vardır.' }, [
        { t: 'Katsayılar hesaplanır ama sapmalı olur.', n: 'Sorun sapma değil; katsayılar hiç tek biçimde hesaplanamaz.', y: 'Tam bağı sapma sanma' },
        { t: 'Katsayılar hesaplanır; yalnız standart hataları biraz büyür.', n: 'Bu yüksek ama tam olmayan korelasyonun sonucudur.', y: 'Yüksek korelasyon ile tam bağı karıştırma' },
        { t: 'R² sıfır çıkar.', n: 'R² ile ilgisi yok; model zaten tek biçimde tahmin edilemez.', y: 'Tam bağın sonucunu bilmeme' },
        { t: 'Hata teriminin varyansı değişken hâle gelir.', n: 'Değişen varyans başka bir sorundur.', y: 'Varsayımları karıştırma' }]),
      adim: [{ b: '1. Bağ', h: c.ek }, { b: '2. Sonuç', h: 'Bir değişkeni artırırken diğerlerini sabit tutmak mümkün değil; veri, ayrı etkileri ayırt etmeye yetmez. Katsayıların tek bir çözümü yoktur.' }, { b: '3. Çözüm', h: 'Bağlı değişkenlerden birini modelden çıkarın.' }],
      olcer: 'Tam çoklu doğrusallığın sonucunu (tahmin edilemezlik) yüksek korelasyonun sonucundan ayırabilme.' };
  };

  /* ================= KOVARYANS: ÖLÇEK DEĞİŞİMİ ================= */
  G.kovolcek = function () {
    const kov = pick([12, 24, 36, 48]) * pick([1, -1]); const r = pick([0.42, 0.55, 0.68, 0.81]) * Math.sign(kov);
    const c = pick([['Aylık gelir', 'bin ₺', '₺', 1000], ['Kart limiti', 'bin ₺', '₺', 1000], ['Boy', 'metre', 'santimetre', 100], ['Mevduat', 'milyon ₺', 'bin ₺', 1000], ['Merkeze uzaklık', 'kilometre', 'metre', 1000], ['Çalışma süresi', 'saat', 'dakika', 60], ['Doğum ağırlığı', 'kilogram', 'gram', 1000]]);
    const kk = c[3];
    return { konu: 'kovkor', kok: `<p>${c[0]} (X, ${c[1]}) ile bir Y değişkeni arasında örneklem kovaryansı ${f(kov)}, korelasyon katsayısı ${fd(r, 2)} bulunmuştur.</p><p>X, ${c[1]} yerine <b>${c[2]}</b> cinsinden ölçülürse (1 ${c[1]} = ${f(kk)} ${c[2]}) yeni kovaryans ve korelasyon ne olur?</p>`,
      secenek: E.opts({ t: `Kovaryans ${f(kov * kk)}, korelasyon ${fd(r, 2)}`, n: 'Kovaryans X’in birimine bağlıdır ve aynı çarpanla değişir; korelasyon birimsizdir, değişmez.' }, [
        { t: `Kovaryans ${f(kov)}, korelasyon ${fd(r, 2)}`, n: 'Kovaryans birime bağlıdır; değişir.', y: 'Kovaryansın birime bağlı olduğunu görmeme' },
        { t: `Kovaryans ${f(kov * kk)}, korelasyon ${fd(Math.max(-1, Math.min(1, r * kk)), 2)}`, n: 'Korelasyon birimsizdir ve −1 ile +1 arasındadır; ölçekle değişmez.', y: 'Korelasyonun birimsiz olduğunu görmeme' },
        { t: `Kovaryans ${f(kov / kk, 4)}, korelasyon ${fd(r, 2)}`, n: 'Ölçek yönü ters: değerler büyüyor, kovaryans da büyür.', y: 'Ölçek yönünü ters kurma' },
        { t: `Kovaryans ${f(kov * kk * kk)}, korelasyon ${fd(r, 2)}`, n: 'Yalnız X ölçekleniyor; kovaryans bir kez çarpılır. (Varyans karesiyle değişirdi.)', y: 'Kovaryans ile varyansı karıştırma' }]),
      adim: [{ b: '1. Kovaryans', h: `Her (X − X̄) değeri ${f(kk)} katına çıkar: <span class="f">Kov = ${f(kov)} · ${f(kk)} = ${f(kov * kk)}</span>` }, { b: '2. Korelasyon', h: 'Pay ve payda (X’in standart sapması) aynı çarpanla büyür; oran değişmez.' }, { b: 'Sonuç', h: `<span class="hl">Kovaryans ${f(kov * kk)}, korelasyon ${fd(r, 2)}</span>` }],
      olcer: 'Kovaryansın ölçeğe bağlı, korelasyonun ölçekten bağımsız olduğunu kurabilme.' };
  };

  /* ================= ÇÖZÜMDEKİ HATAYI BUL ================= */
  // Her şablon hata adımına (h: 0–3, −1: hata yok) göre öğrencinin dört adımını üretir; hatadan sonraki adımlar hatalı değerle tutarlı ilerler.
  function hataSorusu(konuKok, basliklar, ogrenci, dogruCozum, nedenler, h) {
    const ad = ogrenci(h);
    const kok = `${konuKok}<p>Bir öğrencinin çözümü aşağıdadır:</p><ol class="cozum-ogr">${ad.map((s, i) => `<li><b>${basliklar[i]}.</b> ${s}</li>`).join('')}</ol><p>Öğrencinin çözümünde <b>ilk hata</b> hangi adımdadır?</p>`;
    const sec = basliklar.map((b, i) => ({ t: `${i + 1}. adım (${low(b)})`, n: i === h ? nedenler[i] : (h >= 0 && i > h ? `Bu adımdaki işlem kendi içinde doğru; yanlış sonuç ${h + 1}. adımdan taşınıyor.` : 'Bu adım doğru.'), y: i < h || h < 0 ? 'Doğru adımı hatalı sanma' : 'İlk hatayı değil, sonradan taşınan sonucu görme' }));
    const yok = { t: 'Hata yok; çözüm baştan sona doğrudur.', n: h < 0 ? 'Doğru: her adım kurala uygun.' : `${h + 1}. adımda hata var: ${nedenler[h]}`, y: 'Hatalı adımı fark etmeme' };
    const tum = [...sec, yok]; const di = h < 0 ? 4 : h;
    return { kok, secenek: E.opts({ t: tum[di].t, n: tum[di].n }, tum.filter((_, i) => i !== di)), adim: [...dogruCozum, { b: 'İlk hata', h: h < 0 ? 'Çözümde hata yok.' : `<span class="hl">${h + 1}. adım</span>: ${nedenler[h]}` }] };
  }
  G.hatabul = function () {
    const h = Math.random() < 0.15 ? -1 : rint(0, 3); const t = Math.random();
    if (t < 0.4) {
      const c = pick(E.CTX.filter(c => c.xr[1] <= 1000)); const v = veriUret(c, 5, { el: true }); if (!v) return G.hatabul();
      const m = v.m, o = v.o, n = 5; if (Math.max(...v.ys.map(Math.abs)) > 9999) return G.hatabul();
      // hatanın görünmez kaldığı uç durumlar: eğim ±1, Σ(Y − Ȳ)² = Σ(X − X̄)², β̂₁X̄ = 0
      if (Math.abs(Math.abs(o.b1) - 1) < 1e-9 || Math.abs(o.tkt - o.sxx) < 1e-9 || Math.abs(o.b1 * o.mx) < 1e-9) return G.hatabul();
      const syy = o.tkt;
      const ogrenci = h => {
        const my = h === 0 ? sum(v.ys) / (n - 1) : o.my; const pay = sum(v.xs.map((x, i) => (x - o.mx) * (v.ys[i] - my)));
        const pyd = h === 1 ? syy : o.sxx; const b1 = h === 2 ? pyd / pay : pay / pyd; const b0 = h === 3 ? my + b1 * o.mx : my - b1 * o.mx;
        return [
          `<span class="f">X̄ = ${f(sum(v.xs), 4)} / ${n} = ${f(o.mx, 4)}; &nbsp; Ȳ = ${f(sum(v.ys), 4)} / ${h === 0 ? n - 1 : n} = ${f(my, 4)}</span>`,
          `<span class="f">Σ(X − X̄)(Y − Ȳ) = ${f(pay, 4)}; &nbsp; ${h === 1 ? 'Σ(Y − Ȳ)²' : 'Σ(X − X̄)²'} = ${f(pyd, 4)}</span>`,
          `<span class="f">β̂₁ = ${h === 2 ? `${f(pyd, 4)} / ${f(pay, 4)}` : `${f(pay, 4)} / ${f(pyd, 4)}`} = ${f(b1, 6)}</span>`,
          `<span class="f">β̂₀ = Ȳ ${h === 3 ? '+' : '−'} β̂₁ · X̄ = ${f(my, 4)} ${h === 3 ? '+' : '−'} (${f(b1, 6)}) · ${f(o.mx, 4)} = ${f(b0, 4)}</span>`];
      };
      const kok = `<p>${up(m.cer.t)} içinden ${n} ${c.birim} seçilmiş ve <span class="f">${m.y} = β₀ + β₁ · ${low(m.x)} + u</span> modeli sıradan en küçük kareler yöntemiyle tahmin edilecektir.</p>${tablo([`${up(m.x)} (X, ${m.ux})`, `${up(m.y)} (Y, ${m.uy})`], v.xs.map((x, i) => [f(x, 4), f(v.ys[i], 4)]))}`;
      const r = hataSorusu(kok, ['Ortalamalar', 'Kareler ve çarpımlar toplamı', 'Eğim', 'Sabit terim'], ogrenci,
        [{ b: '1. Ortalamalar', h: `Ortalama, toplamın gözlem sayısına bölümüdür: <span class="f">Ȳ = ${f(sum(v.ys), 4)} / ${n} = ${f(o.my, 4)}</span>` }, { b: '2. Toplamlar', h: `Paydada X’in kendi sapmaları kullanılır: <span class="f">Σ(X − X̄)² = ${f(o.sxx, 4)}</span>` }, { b: '3. Eğim', h: `<span class="f">β̂₁ = Σ(X − X̄)(Y − Ȳ) / Σ(X − X̄)² = ${f(o.sxy, 4)} / ${f(o.sxx, 4)} = ${f(o.b1, 6)}</span>` }, { b: '4. Sabit', h: `<span class="f">β̂₀ = Ȳ − β̂₁X̄ = ${f(o.b0, 4)}</span>; doğru (X̄, Ȳ) noktasından geçer.` }],
        ['Ortalama alınırken toplam n − 1’e bölünmüş; ortalamada payda n’dir (n − 1, örneklem varyansında kullanılır).', 'Eğimin paydası Σ(X − X̄)² olmalı; öğrenci Y’nin sapmalarının karesini kullanmış.', 'Eğim formülü ters kurulmuş: β̂₁ = Σ(X − X̄)(Y − Ȳ) / Σ(X − X̄)².', 'Sabit terimde işaret hatası: β̂₀ = Ȳ − β̂₁X̄.'], h);
      return { konu: 'hatabul', ...r, olcer: 'Eğim ve sabit formüllerini adım adım denetleyerek ilk hatayı bulabilme.' };
    }
    if (t < 0.7) {
      const c = pick(E.CTX); const m = model(c); const tkt = rint(40, 900) * pick([1, 10]); const r2 = rnd(pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) + rint(-4, 4) / 100, 2); const kkt = rnd(tkt * (1 - r2), 2); const akt = rnd(tkt - kkt, 2); const R2 = akt / tkt; const neg1 = m.b1 < 0;
      const ogrenci = h => {
        const a = h === 0 ? tkt + kkt : akt; const q = h === 1 ? kkt / tkt : a / tkt; const r = h === 3 ? (neg1 ? Math.sqrt(q) : q) : (neg1 ? -1 : 1) * Math.sqrt(q);
        return [`<span class="f">AKT = TKT ${h === 0 ? '+' : '−'} KKT = ${f(tkt, 2)} ${h === 0 ? '+' : '−'} ${f(kkt, 2)} = ${f(a, 2)}</span>`,
          `<span class="f">R² = ${h === 1 ? 'KKT' : 'AKT'} / TKT = ${f(h === 1 ? kkt : a, 2)} / ${f(tkt, 2)} = ${f(q, 4)}</span>`,
          h === 2 ? `Gözlemlerin yaklaşık yüzde ${f(q * 100, 1)} kadarı tahmin doğrusunun tam üzerindedir.` : `${up(m.y)} değerlerindeki değişkenliğin yaklaşık yüzde ${f(q * 100, 1)} kadarı ${low(m.x)} ile açıklanmaktadır.`,
          `<span class="f">r = ${h === 3 && !neg1 ? 'R²' : `${neg1 && h !== 3 ? '−' : '+'}√R²`} = ${f(r, 4)}</span>`];
      };
      const kok = `<p>${up(m.cer.t)} ile <span class="f">${m.y} = β₀ + β₁ · ${low(m.x)} + u</span> modeli tahmin edilmiş; tahmin edilen eğim ${neg1 ? 'negatif' : 'pozitif'} çıkmıştır. TKT = ${f(tkt, 2)} ve KKT = ${f(kkt, 2)} olarak verilmiştir. AKT, R², R²’nin yorumu ve X ile Y arasındaki korelasyon katsayısı isteniyor.</p>`;
      const r = hataSorusu(kok, ['Açıklanan kareler toplamı', 'Belirlilik katsayısı', 'Yorum', 'Korelasyon katsayısı'], ogrenci,
        [{ b: '1. AKT', h: `<span class="f">TKT = AKT + KKT → AKT = ${f(tkt, 2)} − ${f(kkt, 2)} = ${f(akt, 2)}</span>` }, { b: '2. R²', h: `<span class="f">R² = AKT / TKT = ${f(R2, 4)}</span>` }, { b: '3. Yorum', h: `R², bağımlı değişkendeki değişkenliğin açıklanan payıdır; noktaların doğru üzerinde olma oranı değildir.` }, { b: '4. Korelasyon', h: `Basit regresyonda <span class="f">r = ±√R² = ${f((neg1 ? -1 : 1) * Math.sqrt(R2), 4)}</span>; işaret eğimin işaretiyle aynıdır.` }],
        ['TKT = AKT + KKT olduğundan AKT = TKT − KKT’dir; toplamak AKT’yi TKT’den büyük yapar, bu olanaksızdır.', 'R² = AKT / TKT’dir. KKT / TKT açıklanamayan paydır (1 − R²).', 'R² noktaların doğru üzerinde olma oranı değildir; bağımlı değişkendeki değişkenliğin açıklanan payıdır.', neg1 ? 'Eğim negatif olduğundan korelasyon da negatiftir: r = −√R².' : 'Korelasyon R²’nin kendisi değil, karekökü: r = √R².'], h);
      return { konu: 'hatabul', ...r, olcer: 'Kareler toplamı, R² ve korelasyon arasındaki bağları adım adım denetleyebilme.' };
    }
    const L = pick([
      { tur: 'logduzey', y: 'Ücret', x: 'Eğitim süresi', xb: 'yıl', b: [0.05, 0.06, 0.07, 0.08, 0.09, 0.11], b0: 1.4 },
      { tur: 'logduzey', y: 'Konut kredisi hacmi', x: 'Kredi faizi', xb: 'yüzde puan', b: [-0.03, -0.04, -0.05, -0.06], b0: 5.2 },
      { tur: 'logduzey', y: 'Fon büyüklüğü', x: 'Fonun yaşı', xb: 'yıl', b: [0.07, 0.09, 0.12, 0.14], b0: 2.1 },
      { tur: 'duzeylog', y: 'Satış (bin adet)', x: 'Reklam harcaması', yb: 'bin adet', b: [4, 6, 8, 12, 15], b0: 20 },
      { tur: 'duzeylog', y: 'Beklenen yaşam süresi (yıl)', x: 'Kişi başına gelir', yb: 'yıl', b: [4, 5, 6, 7], b0: 42 },
      { tur: 'duzeylog', y: 'Sınav puanı', x: 'Haftalık çalışma süresi', yb: 'puan', b: [8, 10, 12, 16], b0: 25 },
      { tur: 'loglog', y: 'Talep edilen miktar', x: 'Fiyat', b: [-0.4, -0.6, -0.8, -1.2], b0: 6 },
      { tur: 'loglog', y: 'İthalat', x: 'Milli gelir', b: [0.8, 1.2, 1.4, 1.6], b0: 1.5 },
      { tur: 'loglog', y: 'Elektrik tüketimi', x: 'Hane geliri', b: [0.3, 0.5, 0.7], b0: 3 }]);
    const b = pick(L.b); const AD = { logduzey: 'log-düzey', duzeylog: 'düzey-log', loglog: 'log-log' };
    const yan = { logduzey: 'düzey-log', duzeylog: 'log-düzey', loglog: 'log-düzey' };
    const eq = L.tur === 'logduzey' ? `ln(${L.y}) = ${f(L.b0)} ${sg(b)} ${f(Math.abs(b))} · ${L.x}` : L.tur === 'duzeylog' ? `${L.y} = ${f(L.b0)} ${sg(b)} ${f(Math.abs(b))} · ln(${L.x})` : `ln(${L.y}) = ${f(L.b0)} ${sg(b)} ${f(Math.abs(b))} · ln(${L.x})`;
    const k = L.tur === 'logduzey' ? pick([2, 3, 4, 5]) : pick([2, 5, 10]);
    const deg = L.tur === 'logduzey' ? `${k} ${L.xb}` : `yüzde ${k}`;
    const kural = { logduzey: [`${L.x} 1 ${L.xb} artınca ${low(L.y)} yaklaşık yüzde 100 · β₁ değişir.`, `${L.x} 1 ${L.xb} artınca ${low(L.y)} β₁ birim değişir.`], duzeylog: [`${L.x} yüzde 1 artınca ${low(L.y)} yaklaşık β₁ / 100 ${L.yb} değişir.`, `${L.x} yüzde 1 artınca ${low(L.y)} β₁ ${L.yb} değişir.`], loglog: [`${L.x} yüzde 1 artınca ${low(L.y)} yaklaşık yüzde β₁ değişir (esneklik).`, `${L.x} yüzde 1 artınca ${low(L.y)} yüzde 100 · β₁ değişir.`] }[L.tur];
    const v1d = { logduzey: 100 * b, duzeylog: b / 100, loglog: b }[L.tur], v1y = { logduzey: b, duzeylog: b, loglog: 100 * b }[L.tur];
    const bir = (v, kv) => L.tur === 'duzeylog' && !kv ? `${f(Math.abs(v), 4)} ${L.yb}` : `yüzde ${f(Math.abs(v), 4)}`;
    const ogrenci = h => {
      const v1 = h === 1 ? v1y : v1d; const tot = h === 2 ? v1 / k : v1 * k; const yon = h === 3 ? (tot < 0 ? 'artar' : 'azalır') : (tot < 0 ? 'azalır' : 'artar');
      const kv = h === 1 && L.tur === 'duzeylog';
      return [`Bağımlı değişken ${L.tur === 'duzeylog' ? 'düzeyde' : 'logaritmik'}, açıklayıcı ${L.tur === 'logduzey' ? 'düzeyde' : 'logaritmik'}: ${h === 0 ? yan[L.tur] : AD[L.tur]} model.`,
        `${kural[h === 1 ? 1 : 0]} Buradan bir birimlik (ya da yüzde 1’lik) etki: ${L.tur === 'duzeylog' && h !== 1 ? `${f(Math.abs(v1), 4)} ${L.yb}` : `yüzde ${f(Math.abs(v1), 4)}`}.`,
        `${up(deg)} değişim için: <span class="f">${k} × ${f(Math.abs(v1), 4)} = ${f(Math.abs(tot), 4)}</span>`,
        `Sonuç: ${L.x} ${deg} artınca ${low(L.y)} yaklaşık ${L.tur === 'duzeylog' && h !== 1 ? `${f(Math.abs(tot), 4)} ${L.yb}` : `yüzde ${f(Math.abs(tot), 4)}`} ${yon}.`];
    };
    const kok = `<p>Aşağıdaki model tahmin edilmiştir:</p><p class="eq">${eq}</p><p>Soru: ${L.x} ${deg} artarsa ${low(L.y)} yaklaşık ne kadar değişir?</p>`;
    const sonuc = v1d * k;
    const r = hataSorusu(kok, ['Model türü', 'Yorum kuralı', 'Ölçekleme', 'Yön'], ogrenci,
      [{ b: '1. Model türü', h: `Logaritma ${L.tur === 'duzeylog' ? 'yalnız açıklayıcı değişkende' : L.tur === 'logduzey' ? 'yalnız bağımlı değişkende' : 'her iki değişkende'}: <b>${AD[L.tur]}</b> model.` }, { b: '2. Kural', h: kural[0] }, { b: '3. Ölçekleme', h: `<span class="f">${k} × ${f(Math.abs(v1d), 4)} = ${f(Math.abs(sonuc), 4)}</span>` }, { b: '4. Yön', h: `β₁ ${b < 0 ? 'negatif: azalır' : 'pozitif: artar'}. ${L.x} ${deg} artınca ${low(L.y)} yaklaşık ${L.tur === 'duzeylog' ? `${f(Math.abs(sonuc), 4)} ${L.yb}` : `yüzde ${f(Math.abs(sonuc), 4)}`} ${b < 0 ? 'azalır' : 'artar'}.` }],
      [`Model türü yanlış adlandırılmış: logaritma ${L.tur === 'duzeylog' ? 'açıklayıcı değişkende' : L.tur === 'logduzey' ? 'bağımlı değişkende' : 'iki tarafta'}, bu ${AD[L.tur]} modeldir.`, `Yorum kuralı yanlış. Doğrusu: ${kural[0]}`, `Ölçekleme hatası: ${deg} değişim için bir birimlik etki ${k} ile çarpılmalı, bölünmemeli.`, `Yön hatası: β₁ ${b < 0 ? 'negatif, değişken azalır' : 'pozitif, değişken artar'}.`], h);
    return { konu: 'hatabul', ...r, olcer: 'Logaritmik modelde tür, kural, ölçek ve yön adımlarını ayrı ayrı denetleyebilme.' };
  };

  /* ================= HABER BAŞLIĞINI DENETLE ================= */
  const HABER = [
    { b: 'Lüks otomobil sahipleri borsaya daha çok yatırım yapıyor: otomobil almak insanı yatırımcı yapıyor', v: 'Bir ankette lüks otomobil sahiplerinin yüzde 46’sının, diğerlerinin yüzde 12’sinin hisse senedi tuttuğu bulunmuş.', tur: 'ortak', d: 'Servet ve gelir hem lüks otomobil sahipliğini hem hisse yatırımını artırır; ilişki bu ortak nedenden kaynaklanıyor olabilir.' },
    { b: 'Polis sayısı fazla olan ilçelerde suç daha yüksek: polis suçu artırıyor', v: 'Bir ildeki 30 ilçede polis sayısı ile yıllık suç sayısı arasındaki korelasyon 0,74.', tur: 'ters', d: 'Nedensellik büyük olasılıkla ters yönde: suçun yüksek olduğu ilçelere daha çok polis atanır.' },
    { b: 'Başarılı girişimcilerin çoğu üniversiteyi bırakmış: okulu bırakmak başarı getiriyor', v: 'Bir dergi, en zengin 50 girişimcinin 14’ünün üniversiteyi bitirmediğini yazmış.', tur: 'secilim', d: 'Yalnız başarılı olanlara bakılmış; okulu bırakıp başarısız olan binlerce kişi örneklemde yok. Seçilim yanlılığı.' },
    { b: 'Fon yöneticileri piyasayı yeniyor: fonların 10 yıllık getirisi endeksin üzerinde', v: 'Hesaplama, bugün hâlâ işlem gören fonlarla yapılmış; dönem içinde kapanan fonlar veride yok.', tur: 'secilim', d: 'Kötü getirili fonlar kapanıp veriden çıkmış; kalanlar zaten iyi olanlar. Hayatta kalma (seçilim) yanlılığı.' },
    { b: 'Çikolata tüketimi Nobel getiriyor', v: '23 ülkede kişi başına çikolata tüketimi ile milyon kişi başına Nobel ödülü sayısı arasında güçlü bir korelasyon bulunmuş.', tur: 'ortak', d: 'Ülkenin gelir düzeyi hem çikolata tüketimini hem bilim yatırımını artırır; ortak neden.' },
    { b: 'Faiz artırımı enflasyonu yükseltiyor', v: 'Merkez bankasının faizi yüksek tuttuğu aylarda enflasyonun da yüksek olduğu görülmüş.', tur: 'ters', d: 'Merkez bankası enflasyon yükseldiği için faizi artırır; gözlenen ilişki ters yönlü nedensellikten kaynaklanabilir.' },
    { b: 'Sağlık harcaması arttıkça insanlar hastalanıyor', v: 'Bireylerin yıllık sağlık harcaması ile yıl içinde geçirdikleri hastalık sayısı arasında pozitif ilişki bulunmuş.', tur: 'ters', d: 'Hastalanan kişi sağlık harcaması yapar; nedensellik ters yönde işliyor.' },
    { b: 'Yangına ne kadar çok itfaiyeci giderse hasar o kadar büyük oluyor', v: 'Bir yılda 400 yangında olay yerine giden itfaiyeci sayısı ile hasar tutarı arasında güçlü pozitif ilişki bulunmuş.', tur: 'ortak', d: 'Yangının büyüklüğü hem gönderilen itfaiyeci sayısını hem hasarı artırır; ortak neden.' },
    { b: 'Sınav kursu puanı düşürüyor', v: 'Kursa gidenlerin ortalama puanı gitmeyenlerden 6 puan düşük çıkmış. Kursa gidip gitmemeye öğrenciler kendileri karar vermiş.', tur: 'secilim', d: 'Kursa daha çok zayıf öğrenciler gidiyor olabilir; gruplar baştan farklı. Kendi kendine seçilim.' },
    { b: 'Kredi kartı kullananlar daha çok harcıyor: kart harcamayı artırıyor', v: 'Kart kullananların aylık harcaması, kullanmayanlardan yüzde 40 yüksek bulunmuş.', tur: 'ortak', d: 'Gelir hem kart sahibi olma olasılığını hem harcamayı artırır; ortak neden.' },
    { b: 'Cep telefonu sayısı arttıkça konut fiyatları yükseliyor', v: '2000–2024 yıllık verisinde iki seri arasındaki regresyonun R²’si 0,93.', tur: 'trend', d: 'İki seri de zamanla artıyor; yüksek R² ortak trendden geliyor. Zamanın etkisi ayrılmadan ilişki anlamsızdır (sahte regresyon).' },
    { b: 'İnternet kullanımı kamu borcunu artırıyor', v: 'Bir ülkenin 1995–2024 verisinde internet kullanıcı sayısı ile kamu borcu birlikte artmış (korelasyon 0,89).', tur: 'trend', d: 'İki seri de zamanla büyüyor; ortak trend dışında bir bağ gösterilmemiş. Sahte ilişki.' },
    { b: 'Finansal okuryazarlık eğitimi emeklilik birikimini artırıyor', v: 'Bir şirkette 1.000 çalışandan 500’ü kurayla eğitime alınmış, 500’ü alınmamış. Bir yıl sonra eğitim alanların emeklilik katkısı yüzde 15 yüksek.', tur: 'deney', d: 'Gruplar kurayla belirlendiği için ortalamada her yönden benzer; fark büyük olasılıkla eğitimin etkisidir.' },
    { b: 'Komşu karşılaştırmalı fatura elektrik tüketimini azaltıyor', v: 'Hanelerin yarısına kurayla, komşularının tüketimini gösteren fatura gönderilmiş. Bu hanelerin tüketimi öteki yarıya göre yüzde 2 düşmüş.', tur: 'deney', d: 'Kurayla atama yapıldığı için iki grup ortalamada benzer; tüketim farkı büyük olasılıkla mesajın etkisidir.' },
    { b: 'Temettü dağıtmak hisse oynaklığını düşürüyor', v: 'Temettü dağıtan şirketlerin hisse getirisi oynaklığı, dağıtmayanlardan belirgin biçimde düşük.', tur: 'ortak', d: 'Olgun ve istikrarlı şirketler hem temettü dağıtır hem daha az oynaktır; firmanın olgunluğu ortak neden olabilir.' },
    { b: 'Kahve içenler daha uzun yaşıyor', v: 'Bir sağlık anketinde günde iki fincan kahve içenlerin ölüm oranı, hiç içmeyenlerden düşük bulunmuş. Ağır hastalığı olan pek çok kişinin doktor önerisiyle kahveyi bıraktığı biliniyor.', tur: 'ters', d: 'Hastalık kahveyi bıraktırıyor olabilir; içmeyenler arasında hastalar fazla. Nedensellik ters yönde işliyor olabilir.' },
    { b: 'Evde çok kitap olan çocukların notları yüksek: kitap almak notları artırıyor', v: 'Bir ankette evinde 100’den fazla kitap bulunan öğrencilerin not ortalaması ötekilerden 12 puan yüksek bulunmuş.', tur: 'ortak', d: 'Ailenin eğitim düzeyi ve geliri hem evdeki kitap sayısını hem çocuğun başarısını etkiler; ortak neden.' },
    { b: 'Yabancı dil bilen çalışanlar daha çok kazanıyor: dil kursu maaşı artırıyor', v: 'Bir maaş anketinde en az bir yabancı dil bilenlerin ortalama ücreti yüzde 35 yüksek çıkmış.', tur: 'ortak', d: 'Eğitim düzeyi ve ailenin olanakları hem dil öğrenmeyi hem yüksek ücreti getirir; ortak neden.' },
    { b: 'Dondurma satışı arttıkça boğulma vakaları artıyor', v: 'Bir sahil ilinde aylık dondurma satışı ile boğulma vakası sayısı arasında güçlü pozitif ilişki bulunmuş.', tur: 'ortak', d: 'Sıcak hava hem dondurma satışını hem denize girenlerin sayısını artırır; ortak neden.' },
    { b: 'Uyku ilacı kullananlar daha sık hastaneye yatıyor', v: 'Bir sağlık veri tabanında uyku ilacı reçetesi olanların yıllık hastaneye yatış oranı iki kat yüksek bulunmuş.', tur: 'ters', d: 'Sağlık sorunu olanlar uyku ilacı kullanmaya daha yatkın; hastalık ilaç kullanımını getiriyor olabilir.' },
    { b: 'Kripto paraya yatırım yapanlar daha zengin: kripto insanları zengin ediyor', v: 'Bir ankette kripto para tutanların ortalama serveti tutmayanlardan yüksek bulunmuş.', tur: 'ters', d: 'Serveti yüksek olanlar riskli yatırımlara daha kolay girer; servet yatırımı belirliyor olabilir.' },
    { b: 'Halka arz şirketleri yavaşlatıyor', v: 'Halka arz olan şirketlerin satış büyümesi, halka arzdan sonraki üç yılda öncesine göre düşük bulunmuş.', tur: 'secilim', d: 'Şirketler halka arz zamanını kendileri seçer ve genellikle en parlak dönemlerinde arz olur; sonraki yavaşlama bu seçimden kaynaklanabilir.' },
    { b: 'Spor salonu üyeliği kilo verdiriyor', v: 'Spor salonu üyelerinin vücut kitle endeksi üye olmayanlardan düşük bulunmuş. Üyeliğe herkes kendi karar veriyor.', tur: 'secilim', d: 'Sağlığına zaten dikkat edenler üye olmayı seçiyor; gruplar baştan farklı. Kendi kendine seçilim.' },
    { b: 'Mikrokredi yeni işletme kuruluşunu artırıyor', v: '100 köyden kurayla seçilen 50’sinde mikrokredi programı başlatılmış. İki yıl sonra bu köylerde yeni işletme sayısı ötekilerden yüzde 20 fazla.', tur: 'deney', d: 'Köyler kurayla seçildiği için iki grup ortalamada benzer; fark büyük olasılıkla programın etkisidir.' },
    { b: 'Üniversite mezunu sayısı arttıkça obezite artıyor', v: 'Bir ülkenin 1990–2024 verisinde üniversite mezunu sayısı ile obezite oranı birlikte artmış (R² = 0,91).', tur: 'trend', d: 'İki seri de zamanla artıyor; yüksek R² ortak trendden geliyor. Sahte ilişki.' },
    { b: 'Kurayla belirlenen çalışanlara verilen esnek mesai verimliliği artırdı', v: 'Bir çağrı merkezinde 400 çalışandan 200’üne kurayla evden çalışma hakkı verilmiş; bu grubun günlük çağrı sayısı yüzde 9 yüksek çıkmış.', tur: 'deney', d: 'Hak kurayla verildiği için gruplar ortalamada benzer; verimlilik farkı büyük olasılıkla evden çalışmanın etkisidir.' }
  ];
  const HABER_YANLIS = [
    { t: 'Korelasyon güçlü olduğu için nedensellik kanıtlanmıştır.', n: 'Güçlü korelasyon tek başına nedensellik göstermez.', y: 'Korelasyonu nedensellik sanma' },
    { t: 'Gözlem sayısı yeterince büyük olduğu için ilişki nedenseldir.', n: 'Büyük örneklem rastlantıyı azaltır; ortak neden ya da ters yön sorununu çözmez.', y: 'Örneklem büyüklüğünü nedensellik kanıtı sanma' },
    { t: 'İlişki istatistiksel olarak anlamlı olduğundan başka bir açıklama düşünmeye gerek yoktur.', n: 'Anlamlılık ilişkinin rastlantı olmadığını söyler, yönünü ve nedenini söylemez.', y: 'Anlamlılığı nedensellik sanma' },
    { t: 'Veri rastgele seçilmiş bir örneklemden geldiği için ilişki nedenseldir.', n: 'Rastgele örnekleme, sonucun anakütleye genellenmesini sağlar; nedenselliği sağlayan rastgele atamadır.', y: 'Rastgele örneklemeyi rastgele atamayla karıştırma' },
    { t: 'İki değişken arasındaki ilişki doğrusal olduğu için nedenseldir.', n: 'İlişkinin biçimi nedensellik hakkında bilgi vermez.', y: 'Doğrusallığı nedensellik sanma' }
  ];
  const HABER_YANLIS_DENEY = [
    { t: 'Korelasyon nedensellik değildir; bu yüzden bu çalışmadan hiçbir nedensel sonuç çıkarılamaz.', n: 'Kurayla atama yapılan deneyde ortak neden ve ters yön sorunu ortadan kalkar; nedensel yorum yapılabilir.', y: 'Deneysel veriyi gözlemsel veri gibi değerlendirme' },
    { t: 'Eğitim almak isteyenler daha istekli olduğu için fark seçilimden kaynaklanır.', n: 'Katılımcılar kendileri seçmedi, kurayla belirlendi; seçilim yanlılığı yok.', y: 'Kura ile kendi seçimini karıştırma' },
    { t: 'Nedensel yorum için R²’nin 0,9’un üzerinde olması gerekir.', n: 'Nedensellik R²’nin büyüklüğüne değil, tasarıma (kurayla atama) bağlıdır.', y: 'R²’yi nedensellik ölçüsü sanma' },
    { t: 'Sonuç ancak gruplar arasındaki fark yüzde 50’yi aşsaydı nedensel olurdu.', n: 'Etkinin büyüklüğü nedenselliği belirlemez.', y: 'Etki büyüklüğünü nedensellik sanma' }
  ];
  const TUR_AD = { ortak: 'Ortak neden (üçüncü değişken)', ters: 'Ters yönlü nedensellik', secilim: 'Seçilim yanlılığı', trend: 'Ortak trend: sahte ilişki', deney: 'Sorun yok: kurayla atama yapılmış deney' };
  G.haber = function () {
    const s = pick(HABER); const kat = Math.random() < 0.4;
    const cer = pick(['Bir haber sitesinde şu başlık yer alıyor', 'Bir şirket sunumunda şu cümle geçiyor', 'Sosyal medyada çok paylaşılan bir gönderi şöyle diyor', 'Bir öğrenci dönem ödevinde şu sonuca varıyor', 'Bir köşe yazarı şunu yazıyor']);
    const kok = `<p>${cer}:</p><blockquote class="haber">“${s.b}”</blockquote><p><b>Dayandığı veri:</b> ${s.v}</p>`;
    if (kat) {
      const di = TUR_AD[s.tur];
      return { konu: 'haber', kok: kok + '<p>Buradaki nedensel çıkarımla ilgili durum en iyi hangisiyle adlandırılır?</p>',
        secenek: E.opts({ t: di, n: s.d }, Object.keys(TUR_AD).filter(k => k !== s.tur).map(k => ({ t: TUR_AD[k], n: `Bu durumda sorun ${low(di)} türündendir: ${s.d}`, y: 'Nedensel çıkarımdaki sorunu yanlış adlandırma' }))),
        adim: [{ b: '1. Veri nasıl toplanmış?', h: s.tur === 'deney' ? 'Gruplar kurayla belirlenmiş: deneysel veri.' : 'Kimse kurayla bir gruba atanmamış: gözlemsel veri.' }, { b: '2. Sonuç', h: `<span class="hl">${di}</span>. ${s.d}` }],
        olcer: 'Korelasyonun nedensellik sayılamayacağı durumları adlandırabilme.' };
    }
    const yanlis = s.tur === 'deney' ? HABER_YANLIS_DENEY : HABER_YANLIS;
    return { konu: 'haber', kok: kok + '<p>Bu iddiayla ilgili en doğru değerlendirme hangisidir?</p>',
      secenek: E.opts({ t: s.d, n: 'Doğru.' }, shuffle(yanlis)),
      adim: [{ b: '1. Veri nasıl toplanmış?', h: s.tur === 'deney' ? 'Katılımcılar kurayla gruplara ayrılmış. Kura, grupları ortalamada her yönden benzer yapar.' : 'Kimse kurayla bir gruba atanmamış; gözlemsel veri. Korelasyon başka nedenlerden doğabilir.' }, { b: '2. Olası açıklamalar', h: 'Ortak neden, ters yönlü nedensellik, seçilim yanlılığı, ortak trend.' }, { b: '3. Sonuç', h: `<span class="hl">${s.d}</span>` }],
      olcer: 'Gözlemsel veride korelasyonun nedensellik sayılamayacağını gündelik bir örnekte gösterebilme.' };
  };

  /* ================= ARAŞTIRMA SORUSUNU MODELE ÇEVİRME ================= */
  const MK = [
    { x: 'Kredi faizi', xb: 'yüzde puan', y: 'Konut kredisi hacmi', yb: 'milyar ₺', s: -1, xl: false, yl: true, neden: 'Faiz yükselince borçlanma pahalılaşır, kredi talebi düşer.' },
    { x: 'Eğitim süresi', xb: 'yıl', y: 'Ücret', yb: '₺', s: 1, xl: false, yl: true, neden: 'Eğitim verimliliği ve ücreti artırır.' },
    { x: 'Fiyat', xb: '₺', y: 'Talep edilen miktar', yb: 'adet', s: -1, xl: true, yl: true, neden: 'Talep yasası: fiyat artınca talep edilen miktar azalır.' },
    { x: 'Reklam harcaması', xb: 'bin ₺', y: 'Satış', yb: 'adet', s: 1, xl: true, yl: true, neden: 'Reklam ürünü tanıtır, satışı artırır.' },
    { x: 'Hane geliri', xb: 'bin ₺', y: 'Gıda harcaması', yb: '₺', s: 1, xl: true, yl: true, neden: 'Gelir artınca tüketim harcaması da artar.' },
    { x: 'Döviz kuru', xb: '₺', y: 'İhracat', yb: 'milyon dolar', s: 1, xl: true, yl: true, neden: 'Kur artınca yurt içi mallar yurt dışında ucuzlar, ihracat artar.' },
    { x: 'Hava sıcaklığı', xb: '°C', y: 'Doğalgaz tüketimi', yb: 'metreküp', s: -1, xl: false, yl: true, neden: 'Hava ısındıkça ısınma ihtiyacı azalır.' },
    { x: 'Sigara vergisi', xb: 'yüzde puan', y: 'Sigara satışı', yb: 'milyon paket', s: -1, xl: false, yl: true, neden: 'Vergi fiyatı yükseltir, satışı azaltır.' },
    { x: 'Kredi notu', xb: 'puan', y: 'Kredi faizi', yb: 'yüzde puan', s: -1, xl: true, yl: false, neden: 'Notu yüksek borçlunun riski düşüktür, daha düşük faiz öder.' },
    { x: 'Piyasa getirisi', xb: 'yüzde puan', y: 'Hisse getirisi', yb: 'yüzde puan', s: 1, xl: false, yl: false, neden: 'Hisseler piyasayla birlikte hareket eder (pozitif beta).' },
    { x: 'İşsizlik oranı', xb: 'yüzde puan', y: 'Kredi gecikme oranı', yb: 'yüzde puan', s: 1, xl: false, yl: false, neden: 'İşini kaybedenler borcunu ödemekte zorlanır.' },
    { x: 'Konut büyüklüğü', xb: 'metrekare', y: 'Kira', yb: '₺', s: 1, xl: true, yl: true, neden: 'Büyük konutun kirası yüksektir.' },
    { x: 'Çalışan sayısı', xb: 'kişi', y: 'Firma cirosu', yb: 'milyon ₺', s: 1, xl: true, yl: true, neden: 'Daha çok çalışan daha çok üretim demektir.' },
    { x: 'Merkeze uzaklık', xb: 'km', y: 'Konut fiyatı', yb: 'bin ₺', s: -1, xl: true, yl: true, neden: 'Merkezden uzaklaştıkça ulaşım zorlaşır, konuta ödenen fiyat düşer.' },
    { x: 'Benzin fiyatı', xb: '₺', y: 'Aylık sürüş mesafesi', yb: 'km', s: -1, xl: true, yl: true, neden: 'Yakıt pahalanınca insanlar daha az araç kullanır.' },
    { x: 'Aracın yaşı', xb: 'yıl', y: 'İkinci el fiyatı', yb: 'bin ₺', s: -1, xl: false, yl: true, neden: 'Araç eskidikçe değer kaybeder.' },
    { x: 'Hane büyüklüğü', xb: 'kişi', y: 'Aylık gıda harcaması', yb: '₺', s: 1, xl: true, yl: true, neden: 'Kalabalık hane daha çok gıda tüketir.' },
    { x: 'Şirketin borç oranı', xb: 'yüzde puan', y: 'Kredi faizi', yb: 'yüzde puan', s: 1, xl: false, yl: false, neden: 'Borcu yüksek şirket daha risklidir; bankalar daha yüksek faiz ister.' },
    { x: 'Turist sayısı', xb: 'bin kişi', y: 'Otel geliri', yb: 'milyon ₺', s: 1, xl: true, yl: true, neden: 'Daha çok turist daha çok konaklama demektir.' },
    { x: 'Çalışan eğitimine ayrılan süre', xb: 'saat', y: 'İşçi başına üretim', yb: 'adet', s: 1, xl: false, yl: true, neden: 'Eğitim çalışanın becerisini ve verimliliğini artırır.' }
  ];
  const BICIM = {
    dogrusal: { ad: 'doğrusal', eq: (y, x) => `${y} = β₀ + β₁ · ${x} + u`, soru: (c) => `${c.x} 1 ${c.xb} artınca ${low(c.y)} ortalama kaç ${c.yb} değişir?`, kural: 'Her iki taraf düzeyde: β₁, X’teki bir birimlik artışın Y’de yarattığı birim değişimdir.' },
    logduzey: { ad: 'log-düzey', eq: (y, x) => `ln(${y}) = β₀ + β₁ · ${x} + u`, soru: (c) => `${c.x} 1 ${c.xb} artınca ${low(c.y)} ortalama yüzde kaç değişir?`, kural: 'Soru Y’de yüzde değişim, X’te birim değişim istiyor: yalnız Y’nin logaritması alınır. 100 · β₁ yüzde değişimdir.' },
    duzeylog: { ad: 'düzey-log', eq: (y, x) => `${y} = β₀ + β₁ · ln(${x}) + u`, soru: (c) => `${c.x} yüzde 1 artınca ${low(c.y)} ortalama kaç ${c.yb} değişir?`, kural: 'Soru X’te yüzde değişim, Y’de birim değişim istiyor: yalnız X’in logaritması alınır. β₁ / 100 birim değişimdir.' },
    loglog: { ad: 'log-log', eq: (y, x) => `ln(${y}) = β₀ + β₁ · ln(${x}) + u`, soru: (c) => `${c.x} yüzde 1 artınca ${low(c.y)} ortalama yüzde kaç değişir?`, kural: 'Soru iki tarafta da yüzde değişim istiyor: iki değişkenin de logaritması alınır. β₁ esnekliktir.' }
  };
  G.modelkur = function () {
    const c = pick(MK);
    const uygun = Object.keys(BICIM).filter(k => (c.yl || !['logduzey', 'loglog'].includes(k)) && (c.xl || !['duzeylog', 'loglog'].includes(k)));
    const bk = pick(uygun); const B = BICIM[bk]; const isa = s => s > 0 ? 'β₁ > 0 beklenir' : 'β₁ < 0 beklenir';
    if (Math.random() < 0.6) {
      const sec = (k, s, ters) => `${(ters ? BICIM[k].eq(c.x, low(c.y)) : BICIM[k].eq(c.y, low(c.x)))}; ${isa(s)}`;
      const dogru = sec(bk, c.s);
      const yan = [
        { t: sec(bk, -c.s), n: `Biçim doğru ama işaret yanlış. ${c.neden}`, y: 'Beklenen işareti kurama göre belirleyememe' },
        { t: sec(bk, c.s, true), n: `Değişkenlerin rolü ters: soru ${low(c.y)} üzerindeki etkiyi soruyor; ${low(c.y)} bağımlı değişkendir.`, y: 'Bağımlı ve açıklayıcı değişkeni karıştırma' },
        ...shuffle(Object.keys(BICIM).filter(k => k !== bk)).map(k => ({ t: sec(k, c.s), n: `Bu ${BICIM[k].ad} modeldir. ${B.kural}`, y: 'Sorudaki birim ve yüzde ifadesini model biçimine çevirememe' }))];
      return { konu: 'modelkur', kok: `<p>Bir araştırmacı şu soruyu yanıtlamak istiyor:</p><blockquote class="haber">${B.soru(c)}</blockquote><p>Bu soru için hangi model ve beklenen işaret en uygundur?</p>`,
        secenek: E.opts({ t: dogru, n: `${B.kural} ${c.neden}` }, yan),
        adim: [{ b: '1. Bağımlı değişken', h: `Etkisi sorulan değişken: <b>${low(c.y)}</b>. Açıklayıcı: ${low(c.x)}.` }, { b: '2. Biçim', h: B.kural }, { b: '3. Beklenen işaret', h: `${c.neden} Bu yüzden ${isa(c.s)}.` }, { b: '4. Model', h: `<span class="hl">${dogru}</span>` }],
        olcer: 'Sözel bir araştırma sorusunu bağımlı değişken, biçim ve beklenen işaretle bir modele çevirebilme.' };
    }
    const soruTum = Object.keys(BICIM).map(k => ({ k, t: BICIM[k].soru(c) }));
    const tersSoru = `${c.y} 1 ${c.yb} artınca ${low(c.x)} ortalama kaç ${c.xb} değişir?`;
    return { konu: 'modelkur', kok: `<p>Bir araştırmacı aşağıdaki modeli tahmin etmiştir:</p><p class="eq">${B.eq(c.y, low(c.x))}</p><p>Bu modelin β₁ katsayısı doğrudan hangi soruyu yanıtlar?</p>`,
      secenek: E.opts({ t: B.soru(c), n: B.kural }, [...soruTum.filter(s => s.k !== bk).map(s => ({ t: s.t, n: `Bu soru ${BICIM[s.k].ad} modelle yanıtlanır. ${B.kural}`, y: 'Model biçimi ile yüzde ve birim yorumunu eşleştirememe' })), { t: tersSoru, n: `Modelde bağımlı değişken ${low(c.y)}; β₁ ${low(c.x)} değişince ${low(c.y)} üzerindeki etkiyi verir, tersini değil.`, y: 'Bağımlı ve açıklayıcı değişkeni karıştırma' }]),
      adim: [{ b: '1. Hangi tarafta logaritma var?', h: bk === 'dogrusal' ? 'Hiçbir tarafta: iki değişken de düzeyde.' : bk === 'logduzey' ? 'Yalnız bağımlı değişkende.' : bk === 'duzeylog' ? 'Yalnız açıklayıcı değişkende.' : 'İki tarafta da.' }, { b: '2. Kural', h: B.kural }, { b: '3. Soru', h: `<span class="hl">${B.soru(c)}</span>` }],
      olcer: 'Model biçiminden katsayının hangi soruyu yanıtladığını çıkarabilme.' };
  };

  /* ================= GRAFİK KARDEŞLERİ ================= */
  // (a) İki saçılım: eğim ile R² ayrı şeylerdir
  const IKI_CTX = [
    { x: 'Hane geliri', xb: 'bin ₺', xr: [10, 60], y: 'Aylık kira harcaması', yb: 'bin ₺', g: ['İzmir', 'Konya'], b: 0.18, a: 2 },
    { x: 'Reklam harcaması', xb: 'bin ₺', xr: [0, 100], y: 'Aylık satış', yb: 'bin adet', g: ['Gıda şirketi', 'Giyim şirketi'], b: 0.4, a: 10 },
    { x: 'Piyasa getirisi', xb: 'yüzde', xr: [-10, 10], y: 'Hisse getirisi', yb: 'yüzde puan', g: ['Banka hissesi', 'Enerji hissesi'], b: 1, a: 0 },
    { x: 'Çalışma süresi', xb: 'saat', xr: [0, 20], y: 'Sınav puanı', yb: 'puan', g: ['A şubesi', 'B şubesi'], b: 2, a: 40 },
    { x: 'Deneyim', xb: 'yıl', xr: [0, 30], y: 'Aylık ücret', yb: 'bin ₺', g: ['Mühendisler', 'Öğretmenler'], b: 1.2, a: 30 },
    { x: 'Mağaza alanı', xb: 'metrekare', xr: [100, 600], y: 'Aylık ciro', yb: 'bin ₺', g: ['AVM mağazaları', 'Cadde mağazaları'], b: 3, a: 200 }];
  G.grafikiki = function () {
    const c = pick(IKI_CTX); const n = rint(18, 30); const dik = rint(0, 1); const k = pick([1.8, 2.2, 2.6]); const yon = pick(['sacik', 'sacik', 'sik']);
    const uret = (b, sd) => { const p = []; for (let i = 0; i < n; i++) { const x = c.xr[0] + (c.xr[1] - c.xr[0]) * Math.random(); p.push([rnd(x, 2), rnd(c.a + b * x + sd * E.normal(), 2)]); } return p; };
    const sx = (c.xr[1] - c.xr[0]) / Math.sqrt(12); const bs = c.b; const sdDik = yon === 'sacik' ? k * bs * sx * 1.1 : bs * sx * 0.25, sdYat = yon === 'sacik' ? bs * sx * 0.25 : bs * sx * 1.1;
    const P = [null, null]; P[dik] = uret(bs * k, sdDik); P[1 - dik] = uret(bs, sdYat);
    const O = P.map(E.ols); if (!(O[dik].b1 > 1.4 * O[1 - dik].b1 && Math.abs(O[0].r2 - O[1].r2) > 0.25)) return G.grafikiki();
    const tum = [...P[0], ...P[1]]; const ys = tum.map(p => p[1]); const gy = E.guzel(Math.min(...ys), Math.max(...ys), 5); const gx = E.guzel(c.xr[0], c.xr[1], 5);
    const sek = P.map((p, i) => ({ xmin: gx.min, xmax: gx.max, gx: gx.step, ymin: gy.min, ymax: gy.max, gy: gy.step, pts: p, line: { b0: O[i].b0, b1: O[i].b1 }, xlab: `${c.x} (${c.xb})`, ylab: `${c.y} (${c.yb})`, r: 3.5, yukseklik: 220, aria: 'Saçılım ve regresyon doğrusu' }));
    const eg = O[0].b1 > O[1].b1 ? 0 : 1, r2 = O[0].r2 > O[1].r2 ? 0 : 1; const G2 = c.g;
    const cum = (e, r) => `${G2[e]} grubunda eğim daha büyük; R² ${G2[r]} grubunda daha yüksek.`;
    const dogru = cum(eg, r2);
    const yan = [[1 - eg, r2], [eg, 1 - r2], [1 - eg, 1 - r2]].map(([e, r]) => ({ t: cum(e, r), n: `Eğimi doğrunun dikliğinden (${G2[eg]} daha dik), R²’yi noktaların doğruya yakınlığından (${G2[r2]} daha sıkı) okuyun.`, y: 'Eğim ile R²’yi karıştırma' }));
    yan.push({ t: 'Eğimi büyük olan grupta R² de mutlaka daha yüksektir.', n: 'Eğim ilişkinin dikliğini, R² noktaların doğruya yakınlığını ölçer; ikisi farklı şeylerdir.', y: 'Eğim ile R²’yi karıştırma' });
    yan.push({ t: 'Eksenler aynı olduğu için iki grubun eğimi ve R²’si eşittir.', n: 'Eksenlerin aynı olması karşılaştırmayı kolaylaştırır, değerleri eşitlemez.', y: 'Grafiği okumama' });
    return { konu: 'grafik', kok: `<p>İki ayrı grupta ${low(c.y)} ile ${low(c.x)} arasındaki ilişki aynı eksenlerle çizilmiştir.</p><div class="ikili"><div><b>${G2[0]}</b>${sekil(0)}</div><div><b>${G2[1]}</b>${sekil(1)}</div></div><p>Hangisi doğrudur?</p>`, sekiller: sek,
      secenek: E.opts({ t: dogru, n: `Eğimler: ${G2[0]} ${f(O[0].b1, 3)}, ${G2[1]} ${f(O[1].b1, 3)}. R²: ${G2[0]} ${fd(O[0].r2, 2)}, ${G2[1]} ${fd(O[1].r2, 2)}.` }, yan),
      adim: [{ b: '1. Eğim', h: `Doğrunun dikliği: ${G2[eg]} daha dik (${f(O[eg].b1, 3)} ile ${f(O[1 - eg].b1, 3)}).` }, { b: '2. R²', h: `Noktaların doğru çevresinde ne kadar sıkı toplandığı: ${G2[r2]} daha sıkı (R² ${fd(O[r2].r2, 2)} ile ${fd(O[1 - r2].r2, 2)}).` }, { b: '3. Ders', h: 'Eğim “X bir birim artınca Y ne kadar değişir” sorusunu, R² “Y’deki değişkenliğin ne kadarı açıklanıyor” sorusunu yanıtlar. Dik ama dağınık bir ilişki de, yatık ama sıkı bir ilişki de olabilir.' }],
      olcer: 'Eğim ile R²’nin farklı şeyleri ölçtüğünü grafikte görebilme.' };
  };
  // (b) Dört saçılım, korelasyon eşleştirme
  function korVeri(r, n, egri) {
    for (let t = 0; t < 200; t++) {
      const xs = [], ys = []; for (let i = 0; i < n; i++) { const x = E.normal(); xs.push(x); ys.push(egri ? x * x + 0.35 * E.normal() : r * x + Math.sqrt(1 - r * r) * E.normal()); }
      const o = E.ols(xs.map((x, i) => [x, ys[i]])); if (Math.abs(o.r - r) < 0.06) return xs.map((x, i) => [x, ys[i]]);
    }
    return null;
  }
  G.grafikkor = function () {
    const egri = Math.random() < 0.35; const havuz = egri ? [-0.9, -0.5, 0.5, 0.9] : [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
    let rs = sample(havuz, egri ? 3 : 4); if (egri) rs = shuffle([...rs, 0]); const ei = egri ? rs.indexOf(0) : -1; const n = rint(30, 45);
    const P = rs.map((r, i) => korVeri(r, n, i === ei)); if (P.some(p => !p)) return G.grafikkor();
    const sek = P.map(p => { const ax = eksenSac(p); const xs = p.map(q => q[0]); const g = E.guzel(Math.min(...xs), Math.max(...xs), 4); return Object.assign({ xmin: g.min, xmax: g.max, gx: g.step, pts: p, r: 3, yukseklik: 170, ySayiYok: true, xlab: 'X', aria: 'Saçılım' }, ax); });
    const fr = r => r === 0 ? '0' : fd(r, 1);
    if (Math.random() < 0.5) {
      const yaz = p => H4.map((h, i) => `${h}: ${fr(p[i])}`).join('; '); const dogru = yaz(rs); const yanlis = new Set();
      while (yanlis.size < 4) { const p = shuffle(rs.slice()); const y = yaz(p); if (y !== dogru) yanlis.add(y); }
      return { konu: 'grafik', kok: `<p>Dört saçılım ve dört korelasyon katsayısı (r) verilmiştir: ${shuffle(rs.slice()).map(fr).join(', ')}.</p>${dortlu()}<p>Doğru eşleştirme hangisidir?</p>`, sekiller: sek,
        secenek: E.opts({ t: dogru, n: 'İşaret eğilimin yönünden, büyüklük noktaların bir doğru çevresinde ne kadar sıkı toplandığından okunur.' }, [...yanlis].map(t => ({ t, n: 'En az bir saçılım yanlış eşleşmiş.' + (egri ? ` ${H4[ei]} grafiğinde güçlü ama U biçimli bir ilişki var; r yalnız doğrusal ilişkiyi ölçtüğü için sıfıra yakındır.` : ''), y: 'Korelasyonu saçılımdan okuyamama' }))),
        adim: [{ b: '1. İşaret', h: 'Sağa doğru yükselen bulut artı, alçalan eksi korelasyondur.' }, { b: '2. Büyüklük', h: 'Noktalar bir doğruya ne kadar yakınsa |r| o kadar büyüktür. Doğrunun dikliği r’yi belirlemez.' }, ...(egri ? [{ b: '3. Tuzak', h: `${H4[ei]}: noktalar bir eğri üzerinde sıkı toplanmış ama ilişki doğrusal değil; r ≈ 0.` }] : []), { b: 'Sonuç', h: `<span class="hl">${dogru}</span>` }],
        olcer: 'Korelasyon katsayısının işaretini ve büyüklüğünü saçılımdan okuyabilme.' };
    }
    const hedef = egri && Math.random() < 0.5 ? ei : rint(0, 3);
    const soru = hedef === ei ? 'Hangi grafikte iki değişken arasında <b>güçlü bir ilişki olduğu hâlde</b> korelasyon katsayısı sıfıra yakındır?' : `Hangi grafikte korelasyon katsayısı yaklaşık <b>${fr(rs[hedef])}</b> olabilir?`;
    return { konu: 'grafik', kok: `<p>Dört saçılım verilmiştir.</p>${dortlu()}<p>${soru}</p>`, sekiller: sek,
      secenek: E.opts({ t: H4[hedef], n: hedef === ei ? 'Noktalar bir eğri üzerinde sıkı ama r yalnız doğrusal ilişkiyi ölçer.' : 'İşaret ve sıkılık bu değerle uyumlu.' }, [...H4.filter((_, i) => i !== hedef).map(h => ({ t: h, n: `${h} grafiğinde r yaklaşık ${fr(rs[H4.indexOf(h)])}${H4.indexOf(h) === ei ? ' (U biçimli ilişki)' : ''}.`, y: 'Korelasyonu saçılımdan okuyamama' })), { t: 'Grafikten korelasyon okunamaz; hesap gerekir.', n: 'Kesin değer için hesap gerekir ama işaret ve yaklaşık büyüklük saçılımdan okunur.', y: 'Saçılımın bilgisini küçümseme' }]),
      adim: [{ b: '1. İşaret ve sıkılık', h: H4.map((h, i) => `${h}: r ≈ ${fr(rs[i])}${i === ei ? ' (U biçimli)' : ''}`).join('<br>') }, { b: 'Sonuç', h: `<span class="hl">${H4[hedef]}</span>` }],
      olcer: 'Korelasyon katsayısının işaretini ve büyüklüğünü saçılımdan okuyabilme.' };
  };
  // (c) Bir gözlem eklenince doğru ne olur?
  G.grafiknokta = function () {
    const g = pick(GCTX.filter(c => c.k.includes(1))); const v = grafikVeri(Object.assign({}, g, { k: [1] })); if (!v) return G.grafiknokta();
    const o = v.o; const yer = pick(['ortaust', 'ortaalt', 'sagust', 'sagalt', 'solust', 'solalt']);
    const xn = yer.startsWith('orta') ? o.mx : yer.startsWith('sag') ? g.xmax - g.gx * 0.5 : g.gx * 0.5;
    const yl = o.b0 + o.b1 * xn; const yn = yl + (yer.endsWith('ust') ? 1 : -1) * g.gy * pick([2, 2.5, 3]);
    if (yn < 0 || yn > g.ymax) return G.grafiknokta();
    const o2 = E.ols([...v.pts, [xn, yn]]); if (Math.sign(o2.b1) !== Math.sign(o.b1)) return G.grafiknokta();
    const degis = Math.abs(o2.b1 - o.b1) < 1e-9 ? 0 : o2.b1 > o.b1 ? 1 : -1; if (degis !== 0 && Math.abs(o2.b1 - o.b1) < 0.08 * o.b1) return G.grafiknokta();
    const SEC = { s0u: 'Eğim değişmez; doğru yukarı kayar.', s0a: 'Eğim değişmez; doğru aşağı kayar.', s1: 'Eğim artar: doğru yeni noktaya doğru dikleşir.', sm1: 'Eğim azalır: doğru yeni noktaya doğru yatıklaşır.', hic: 'Hiçbir şey değişmez; tek bir gözlem sıradan en küçük kareler doğrusunu etkilemez.' };
    const dk = degis === 0 ? (yn > yl ? 's0u' : 's0a') : degis > 0 ? 's1' : 'sm1';
    const NE = { s0u: 'Nokta X̄ üzerinde: (X − X̄) = 0 olduğundan eğime katkısı yok; yalnız Ȳ’yi yükseltir.', s0a: 'Nokta X̄ üzerinde: eğime katkısı yok; yalnız Ȳ’yi düşürür.', s1: 'Nokta X̄’den uzakta ve doğrunun ' + (xn > o.mx ? 'üstünde, sağda' : 'altında, solda') + ': doğruyu kendine çekip dikleştirir.', sm1: 'Nokta X̄’den uzakta ve doğrunun ' + (xn > o.mx ? 'altında, sağda' : 'üstünde, solda') + ': doğruyu kendine çekip yatıklaştırır.', hic: 'Her gözlem doğruyu etkiler; X̄’den uzak olanlar daha çok etkiler.' };
    const sek = [gsek(g, v, { line: { b0: o.b0, b1: o.b1 }, marks: [{ x: xn, y: yn, cls: 'aykiri', r: 7, t: 'Yeni' }] })];
    return { konu: 'grafik', kok: `<p>Grafikte ${low(g.x)} ile ${low(g.y)} gözlemleri ve tahmin edilen doğru verilmiştir. Veri setine kırmızı ile gösterilen <b>yeni bir gözlem</b> ekleniyor${yer.startsWith('orta') ? ` (yeni gözlemin ${low(g.x)} değeri tam olarak X̄ = ${f(o.mx, 2)})` : ''}.</p>${sekil(0)}${lejant([['nokta', 'Mevcut gözlemler'], ['aykiri', 'Eklenen gözlem'], ['dogru', 'Mevcut doğru']])}<p>Model yeniden tahmin edilince ne olur?</p>`, sekiller: sek,
      secenek: E.opts({ t: SEC[dk], n: NE[dk] }, Object.keys(SEC).filter(k => k !== dk).map(k => ({ t: SEC[k], n: `${NE[dk]} Yeni eğim ${f(o2.b1, 4)}, eski eğim ${f(o.b1, 4)}.`, y: 'Bir gözlemin doğruya etkisini kestirememe' }))),
      adim: [{ b: '1. Eğim formülü', h: '<span class="f">β̂₁ = Σ(X − X̄)(Y − Ȳ) / Σ(X − X̄)²</span>: her gözlemin ağırlığı (X − X̄) uzaklığıyla orantılıdır.' }, { b: '2. Yeni nokta', h: NE[dk] }, { b: '3. Sayılar', h: `Eski: ${E.B1} = ${f(o.b1, 4)}, ${E.B0} = ${f(o.b0, 3)}. Yeni: ${E.B1} = ${f(o2.b1, 4)}, ${E.B0} = ${f(o2.b0, 3)}.` }],
      olcer: 'Bir gözlemin konumuna göre doğruyu nasıl etkilediğini kestirebilme.' };
  };

  /* ================= ÖTELEME: SABİT EKLEMEK ================= */
  G.oteleme = function () {
    const c = pick(E.CTX); const m = model(c, { sabit: true }); const yMi = Math.random() < 0.5; const r2 = pick([0.38, 0.47, 0.56, 0.68, 0.81]);
    const M = Math.abs(m.b0) + Math.abs(m.b1) * (c.xr[1] / m.kx); const cy = Math.pow(10, Math.floor(Math.log10(M || 1)) - 1) * pick([1, 2, 5]); const cx = rnd(c.xr[2] / m.kx * pick([1, 2, 5]), 6);
    const ekle = pick([1, -1]);
    if (Math.abs(Math.abs(m.b1) - 1) < 1e-9 || Math.abs(Math.abs(m.b1 * cx) - cx) < 1e-9) return G.oteleme(); // eğim ±1 iken seçenekler çakışıyor
    const nb0 = yMi ? m.b0 + ekle * cy : m.b0 - ekle * m.b1 * cx;
    const sec = (b1, b0, r) => `${E.B1} = ${k6(b1)}, ${E.B0} = ${k6(b0)}, R² = ${fd(r, 2)}`;
    const ne = yMi ? `her gözlemin ${low(m.y)} değerine ${ekle > 0 ? `${f(cy)} ${m.uy} ekliyor` : `${f(cy)} ${m.uy} çıkarıyor`}` : `her gözlemin ${low(m.x)} değerine ${ekle > 0 ? `${f(cx)} ${m.ux} ekliyor` : `${f(cx)} ${m.ux} çıkarıyor`}`;
    const yan = yMi ? [
      { t: sec(m.b1 + ekle * cy, m.b0, r2), n: 'Y’ye sabit eklemek eğimi değiştirmez; doğru yalnız dikey kayar.', y: 'Ötelemeyi eğime yansıtma' },
      { t: sec(m.b1, m.b0, r2), n: 'Bütün Y değerleri kaydı; doğru da aynı miktarda kayar, sabit değişir.', y: 'Ötelemenin sabiti değiştirdiğini görmeme' },
      { t: sec(m.b1, m.b0 - ekle * cy, r2), n: 'Yön ters: Y’ye eklenen miktar sabite de eklenir.', y: 'Öteleme yönünü ters kurma' },
      { t: sec(m.b1, nb0, rnd(r2 > 0.5 ? r2 - 0.2 : r2 + 0.2, 2)), n: 'Kayma sapmaları değiştirmez; AKT, KKT ve TKT aynı kalır, R² de.', y: 'R²’nin ötelemeyle değiştiğini sanma' }]
      : [
      { t: sec(m.b1, m.b0, r2), n: `X kayınca doğrunun dikey ekseni kestiği nokta değişir: yeni sabit = β̂₀ − β̂₁ · (${ekle > 0 ? '+' : '−'}${f(cx)}).`, y: 'X ötelemesinin sabiti değiştirdiğini görmeme' },
      { t: sec(m.b1, m.b0 + ekle * m.b1 * cx, r2), n: 'Yön ters: X artınca aynı Ŷ için sabit β̂₁ · c kadar azalmalı.', y: 'Öteleme yönünü ters kurma' },
      { t: sec(m.b1, m.b0 + ekle * cx, r2), n: 'Sabit, X’e eklenen sayı kadar değil, β̂₁ · c kadar değişir.', y: 'X ötelemesini doğrudan sabite ekleme' },
      { t: sec(m.b1 * 2, nb0, r2), n: 'Eğim, X’teki bir birimlik değişimin etkisidir; X’in hepsine aynı sayıyı eklemek bunu değiştirmez.', y: 'Ötelemeyi eğime yansıtma' }];
    const yedek = () => ({ t: sec(m.b1 * pick([0.5, 1.5, 3]), nb0, r2), n: 'Eğim ötelemeyle değişmez.', y: 'Ötelemeyi eğime yansıtma' });
    return { konu: 'birim', kok: `<p>${up(m.cer.t)} kullanılarak aşağıdaki model tahmin edilmiş ve R² = ${fd(r2, 2)} bulunmuştur.</p>${modelKutusu(m, m.b0, m.b1)}<p>Araştırmacı ${ne} ve modeli yeniden tahmin ediyor. Yeni sonuçlar hangisidir?</p>`,
      secenek: E.opts({ t: sec(m.b1, nb0, r2), n: yMi ? 'Y’nin tamamı kayınca doğru da aynı miktarda kayar: sabit değişir, eğim ve R² aynı kalır.' : 'X’in tamamı kayınca doğru yatay kayar: sabit β̂₁ · c kadar değişir, eğim ve R² aynı kalır.' }, yan, yedek),
      adim: [{ b: '1. Sapmalar', h: `Her gözleme aynı sayı eklenince ortalama da o kadar değişir; (${yMi ? 'Y − Ȳ' : 'X − X̄'}) sapmaları aynı kalır.` }, { b: '2. Eğim ve R²', h: 'Eğim ve R² yalnız sapmalardan hesaplanır: ikisi de değişmez.' }, { b: '3. Sabit', h: yMi ? `<span class="f">yeni β̂₀ = ${k6(m.b0)} ${ekle > 0 ? '+' : '−'} ${f(cy)} = <span class="hl">${k6(nb0)}</span></span>` : `<span class="f">yeni β̂₀ = Ȳ − β̂₁ · (X̄ ${ekle > 0 ? '+' : '−'} ${f(cx)}) = ${k6(m.b0)} ${ekle > 0 ? '−' : '+'} ${k6(Math.abs(m.b1))} · ${f(cx)} = <span class="hl">${k6(nb0)}</span></span>` }],
      olcer: 'Bir değişkene sabit eklemenin yalnız sabit terimi değiştirdiğini görebilme.' };
  };

  /* ================= kayıt ================= */
  const KONU = {
    veri: 'Veri türleri', kavram: 'Temel kavramlar', tanim: 'Ekonometri, regresyon ve korelasyon', varsayim: 'Basit regresyon varsayımları',
    ols: 'Sıradan en küçük kareler', r2: 'Belirlilik katsayısı (R²)', cikti: 'Model çıktısını okuma', kovkor: 'Kovaryans ve korelasyon',
    hesap: 'Katsayı hesaplama', yorum: 'Katsayı yorumu', tahmin: 'Tahmin ve ters tahmin', birim: 'Ölçü birimi değişimi', grafik: 'Grafikten model okuma',
    kareler: 'Kareler toplamı (AKT, KKT, TKT)', log: 'Logaritmik modeller', coklu: 'Çoklu regresyon', coklud: 'Tam çoklu doğrusallık',
    ihmal: 'İhmal edilen değişken sapması', dv: 'Değişen varyans', gm: 'Gauss – Markov varsayımları', ilgisiz: 'İlgisiz değişken eklenmesi', dy: 'Doğru – yanlış bloğu',
    nitel: 'Nicel – nitel ve deneysel veri', tahminci: 'Tahmincinin özellikleri', r2ek: 'Değişken eklemek ve düzeltilmiş R²', hata: 'Hata terimi', kukla: 'İkili (kukla) açıklayıcı değişken',
    hatabul: 'Çözümdeki hatayı bulma', haber: 'Korelasyon ve nedensellik: haber denetimi', kalinti: 'Kalıntı grafiklerini okuma', modelkur: 'Araştırma sorusunu modele çevirme'
  };
  const GEN = {
    veri: G.veri, kavram: G.kavram, tanim: G.tanim, varsayim: G.varsayim, ols: G.ols, r2: G.r2, cikti: G.cikti, kovkor: () => Math.random() < 0.25 ? G.kovolcek() : G.kovkor(),
    hesap: () => Math.random() < 0.3 ? G.tablooku() : G.hesap(), yorum: G.yorum, tahmin: G.tahmin, birim: () => Math.random() < 0.4 ? G.oteleme() : G.birim(),
    grafik: () => { const v = Math.random(); return v < 0.5 ? G.grafik() : v < 0.68 ? G.grafikiki() : v < 0.84 ? G.grafikkor() : G.grafiknokta(); }, kareler: G.kareler,
    log: G.log, coklu: G.coklu, coklud: () => Math.random() < 0.2 ? G.cokludsonuc() : G.coklud(), ihmal: G.ihmal, dv: G.dv, gm: G.gm, ilgisiz: G.ilgisiz, dy: G.dy,
    nitel: G.nitel, tahminci: G.tahminci, r2ek: G.r2ek, hata: G.hata, kukla: G.kukla,
    hatabul: G.hatabul, haber: G.haber, kalinti: G.kalinti, modelkur: G.modelkur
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
