/* Ek laboratuvarlar: veri türü atölyesi, korelasyon tahmini, aykırı gözlem, örneklem dağılımı,
   değişken ekleme, diğerleri sabitken, piyasa modeli, ortak neden ve sahte regresyon, fonksiyonel biçim. */
(function (E) {
  "use strict";
  const { pick, shuffle, sample, sum, mean, rnd, rint, f, fd, low, up, esc } = E;
  const { h, $, lejant, labVeri, eksen, veriAciklama, tahminKutusu, gorevler, olcer, kaydirici } = E.LABARAC;
  const bekle = () => new Promise(r => setTimeout(r, 0));

  /* ---------- ortak hesap ---------- */
  // Çok değişkenli sıradan en küçük kareler: X satırları sabit dahil, normal denklemler Gauss eliminasyonuyla
  function olsK(X, y) {
    const k = X[0].length; const A = Array.from({ length: k }, () => new Array(k + 1).fill(0));
    X.forEach((r, i) => { for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) A[a][b] += r[a] * r[b]; A[a][k] += r[a] * y[i]; } });
    for (let c = 0; c < k; c++) {
      let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; if (Math.abs(A[c][c]) < 1e-12) return null;
      for (let r = 0; r < k; r++) if (r !== c) { const m = A[r][c] / A[c][c]; for (let j = c; j <= k; j++) A[r][j] -= m * A[c][j]; }
    }
    const b = A.map((r, i) => r[k] / r[i]);
    const yh = X.map(r => sum(r.map((v, j) => v * b[j]))); const my = mean(y);
    const kkt = sum(y.map((v, i) => (v - yh[i]) ** 2)), tkt = sum(y.map(v => (v - my) ** 2));
    return { b, yh, kkt, tkt, r2: 1 - kkt / tkt };
  }
  const duzR2 = (r2, n, k) => 1 - (1 - r2) * (n - 1) / (n - k - 1);
  const kor = (xs, ys) => { const mx = mean(xs), my = mean(ys); let a = 0, b = 0, c = 0; xs.forEach((x, i) => { a += (x - mx) * (ys[i] - my); b += (x - mx) ** 2; c += (ys[i] - my) ** 2; }); return a / Math.sqrt(b * c); };
  const tablo = (bas, sat, cls) => `<table class="t">${bas ? `<tr>${bas.map(x => `<th>${x}</th>`).join('')}</tr>` : ''}${sat.map((r, i) => `<tr${cls ? ` class="${cls[i] || ''}"` : ''}>${r.map((c, j) => `<td${j === 0 ? ' class="l"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  // İki boyutlu sürükleme (tek nokta)
  function surukle2(fig, hedef, guncelle) {
    let aktif = false; fig.style.touchAction = 'none';
    fig.addEventListener('pointerdown', ev => {
      const { px, py, P } = E.konum(fig, ev); if (!P) return; const [x, y] = hedef();
      if (Math.hypot(P.X(x) - px, P.Y(y) - py) < 30) { aktif = true; fig.setPointerCapture(ev.pointerId); fig.classList.add('suruklen'); ev.preventDefault(); }
    });
    fig.addEventListener('pointermove', ev => { if (!aktif) return; const { px, py, P } = E.konum(fig, ev); const o = fig._o; guncelle(Math.max(o.xmin, Math.min(o.xmax, P.xinv(px))), Math.max(o.ymin, Math.min(o.ymax, P.yinv(py)))); });
    const bit = () => { aktif = false; fig.classList.remove('suruklen'); };
    fig.addEventListener('pointerup', bit); fig.addEventListener('pointercancel', bit);
  }

  /* ================= 9. VERİ TÜRÜ ATÖLYESİ ================= */
  const VT_NITEL = ['Cinsiyet', 'Medeni durum', 'Firmanın sektörü', 'Kredi kartı türü (standart, altın, platin)', 'Eğitim düzeyi (ilkokul, lise, üniversite)', 'Borsada işlem görüp görmediği', 'Doğum yeri', 'Cinsiyet (kadın 1, erkek 0 diye kodlanmış)', 'Kredi başvurusunun sonucu (onay, ret)'];
  const VT_NICEL = ['Kişi başına düşen gelir', 'Yaş', 'Hisse senedi fiyatı', 'Çalışan sayısı', 'Mevduat faizi', 'Kredi notu (1 ile 1.900 arası puan)', 'Hane büyüklüğü', 'Aylık kira', 'Enflasyon oranı'];
  const VT_STOK = ['31 Aralık itibarıyla banka mevduatı', 'Yıl sonu nüfusu', 'Şirketin yıl sonundaki borç stoku', 'Ay sonundaki işsiz sayısı', 'Merkez Bankası’nın ay sonu döviz rezervi', 'Hanenin sahip olduğu toplam servet', 'Yıl sonundaki konut stoku'];
  const VT_AKIM = ['Bir yıl içindeki ihracat', 'Aylık gelir', 'Yıllık yatırım harcaması', 'Bir ayda verilen yeni kredi', 'Günlük satış miktarı', 'Bir çeyrekteki milli gelir', 'Yıl içinde doğan bebek sayısı'];
  function vtTablo() {
    const tur = pick(['yatay', 'zaman', 'panel', 'havuz']);
    const yil = rint(2019, 2023);
    const D = pick([
      { b: 'Şirket', ad: ['Akdeniz Gıda', 'Ege Tekstil', 'Kuzey Enerji', 'Anadolu Çimento', 'Marmara Lojistik', 'Toros Kimya', 'Yayla Süt', 'Kıyı Turizm'], v: 'Net kâr marjı (yüzde)', g: () => f(rint(20, 180) / 10, 1), tek: 'Ege Tekstil' },
      { b: 'İl', ad: ['Muğla', 'Konya', 'İzmir', 'Erzurum', 'Trabzon', 'Bursa', 'Van', 'Antalya'], v: 'İşsizlik oranı (yüzde)', g: () => f(rint(60, 160) / 10, 1), tek: 'Türkiye' },
      { b: 'Banka', ad: ['Banka A', 'Banka B', 'Banka C', 'Banka D', 'Banka E', 'Banka F', 'Banka G', 'Banka H'], v: 'Mevduat faizi (yüzde)', g: () => f(rint(350, 520) / 10, 1), tek: 'Banka A' }
    ]);
    let sat = [], kim = [], aciklama;
    if (tur === 'yatay') { sample(D.ad, 7).forEach(a => { sat.push([a, yil, D.g()]); kim.push(a); }); aciklama = `Tek bir yıl (${yil}), çok sayıda ${low(D.b)}: <b>yatay kesit</b>.`; }
    if (tur === 'zaman') { const a = D.tek; for (let t = 0; t < 7; t++) { sat.push([a, yil - 3 + t, D.g()]); kim.push(a); } aciklama = `Tek bir birim (${a}) yedi yıl boyunca izleniyor: <b>zaman serisi</b>.`; }
    if (tur === 'panel') { const as = sample(D.ad, 3); for (let t = 0; t < 3; t++) as.forEach(a => { sat.push([a, yil + t, D.g()]); kim.push(a); }); aciklama = `Aynı üç ${low(D.b)} (${as.join(', ')}) her yıl yeniden gözleniyor: <b>panel veri</b>. Boyayınca her rengin her yılda bir kez geçtiğini görürsünüz.`; }
    if (tur === 'havuz') {
      const no = rint(1000, 1900); for (let t = 0; t < 3; t++) for (let j = 0; j < (t === 1 ? 3 : 2); j++) { const id = `Hane ${no + t * 700 + j * 37}`; sat.push([id, yil + t, f(rint(150, 900) * 100)]); kim.push(id); }
      aciklama = 'Üç yıl var ama her yıl farklı haneler gözleniyor; hiçbir hane kimliği ikinci kez geçmiyor: <b>havuzlanmış yatay kesit</b>.';
    }
    const vbas = tur === 'havuz' ? 'Aylık gelir (₺)' : D.v;
    return { tur, sat, kim, bas: [tur === 'havuz' ? 'Hane' : D.b, 'Yıl', vbas], aciklama };
  }
  function labVeriTuru(el) {
    let dogru = 0, deneme = 0, T = vtTablo(), boyali = false, bitti = false;
    const ADI = { yatay: 'Yatay kesit', zaman: 'Zaman serisi', panel: 'Panel', havuz: 'Havuzlanmış yatay kesit' };
    el.innerHTML = `<div class="lab-giris"><h2>Veri türü atölyesi</h2><p>Aşağıdaki tablo bir veri setinden alınmış satırlardır. İki soru sorun: birden çok birim var mı, birden çok dönem var mı? Birden çok dönem varsa: <b>aynı birimler</b> mi tekrar gözleniyor?</p></div>
      <div class="tblwrap" id="vt-tab"></div>
      <div class="dugmeler"><button type="button" id="vt-boya" aria-pressed="false">Birimleri boya</button><button type="button" id="vt-yeni">Yeni tablo</button></div>
      <p><b>Bu veri setinin türü nedir?</b></p><div class="secim-dug" id="vt-sec">${Object.keys(ADI).map(k => `<button type="button" data-k="${k}">${ADI[k]}</button>`).join('')}</div>
      <p class="tahmin-not" id="vt-not" hidden></p><div class="sayac"><div><span>Doğru / deneme</span><b id="vt-say">0 / 0</b></div></div>
      <h3>Nicel mi, nitel mi?</h3><p>Her değişken için seçin. Sayıyla kodlanmış bir değişkenin hâlâ nitel olabileceğini unutmayın.</p><div class="kartlar" id="vt-nn"></div>
      <h3>Stok mu, akım mı?</h3><p>Ölçerken bir <b>tarih</b> mi (31 Aralık itibarıyla), yoksa bir <b>süre</b> mi (bir yıl içinde) söylüyorsunuz?</p><div class="kartlar" id="vt-sa"></div>
      <div class="dugmeler"><button type="button" id="vt-kyeni">Yeni kartlar</button></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Veri türünü değişkenin adı değil, satırların yapısı belirler. Panel ile havuzlanmış yatay kesit arasındaki tek fark, aynı birimlerin yeniden gözlenip gözlenmediğidir. Nicel – nitel ayrımı ise ölçümün anlamıyla ilgilidir: kadına 1, erkeğe 0 demek cinsiyeti nicel yapmaz.</div>`;
    const tab = () => {
      const renk = {}; let r = 0; T.kim.forEach(k => { if (!(k in renk)) renk[k] = r++ % 4; });
      const tekrar = new Set(T.kim.filter((k, i) => T.kim.indexOf(k) !== i));
      $(el, '#vt-tab').innerHTML = tablo(T.bas, T.sat, T.kim.map(k => boyali && (tekrar.has(k) || T.tur === 'yatay' || T.tur === 'havuz') ? 'boya' + renk[k] : ''));
    };
    const sec = () => {
      $(el, '#vt-sec').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('dogru'); b.onclick = () => {
        if (bitti) return; bitti = true; deneme++; const ok = b.dataset.k === T.tur; if (ok) dogru++;
        b.setAttribute('aria-pressed', 'true'); $(el, `#vt-sec [data-k="${T.tur}"]`).classList.add('dogru');
        const n = $(el, '#vt-not'); n.hidden = false; n.innerHTML = (ok ? 'Doğru. ' : 'Olmadı. ') + T.aciklama; $(el, '#vt-say').textContent = `${dogru} / ${deneme}`;
        boyali = true; $(el, '#vt-boya').setAttribute('aria-pressed', 'true'); tab();
      }; });
    };
    const kartlar = (id, liste1, liste2, ad1, ad2, not1, not2) => {
      const k = shuffle([...sample(liste1, 3).map(t => ({ t, d: 0 })), ...sample(liste2, 3).map(t => ({ t, d: 1 }))]);
      $(el, id).innerHTML = k.map((x, i) => `<div class="kart" data-i="${i}"><p>${esc(x.t)}</p><div class="kart-dug"><button type="button" data-d="0">${ad1}</button><button type="button" data-d="1">${ad2}</button></div><p class="kart-not" hidden></p></div>`).join('');
      $(el, id).querySelectorAll('.kart').forEach(kt => { const x = k[+kt.dataset.i]; kt.querySelectorAll('button').forEach(b => b.onclick = () => {
        if (kt.dataset.bitti) return; kt.dataset.bitti = 1; const ok = +b.dataset.d === x.d;
        kt.querySelectorAll('button').forEach(z => { if (+z.dataset.d === x.d) z.classList.add('dogru'); else if (z === b) z.classList.add('yanlis'); });
        const n = kt.querySelector('.kart-not'); n.hidden = false; n.textContent = (ok ? 'Doğru: ' : 'Yanlış: ') + (x.d ? not2 : not1);
      }); });
    };
    const kartYeni = () => { kartlar('#vt-nn', VT_NICEL, VT_NITEL, 'Nicel', 'Nitel', 'sayısal ölçülür, fark ve ortalama anlamlıdır.', 'bir kategori bildirir; kodlar yalnız etikettir.'); kartlar('#vt-sa', VT_STOK, VT_AKIM, 'Stok', 'Akım', 'belirli bir anda ölçülür (havuzdaki su).', 'bir dönem boyunca ölçülür (musluktan akan su).'); };
    $(el, '#vt-boya').onclick = e => { boyali = !boyali; e.target.setAttribute('aria-pressed', boyali); tab(); };
    $(el, '#vt-yeni').onclick = () => { T = vtTablo(); bitti = false; boyali = false; $(el, '#vt-boya').setAttribute('aria-pressed', 'false'); $(el, '#vt-not').hidden = true; tab(); sec(); };
    $(el, '#vt-kyeni').onclick = kartYeni;
    tab(); sec(); kartYeni();
  }

  /* ================= 10. KORELASYON TAHMİN OYUNU ================= */
  const KO_AD = [['Reklam harcaması', 'Satış'], ['Kredi faizi', 'Konut satışı'], ['Çalışma süresi', 'Sınav notu'], ['Piyasa getirisi', 'Hisse getirisi'], ['Fiyat oynaklığı', 'İşlem hacmi'], ['Sosyal medya kullanımı', 'Sınav notu'], ['Gelir', 'Tasarruf'], ['Kredi notu', 'Kredi faizi'], ['Deneyim', 'Ücret'], ['Sıcaklık', 'Doğalgaz tüketimi']];
  function labKorelasyon(el) {
    const TUR = 10; let tur = 0, hatalar = [], V = null, tah = 0, acik = false;
    el.innerHTML = `<div class="lab-giris"><h2>Korelasyon tahmin oyunu</h2><p>Her turda 40 gözlemlik bir saçılım görürsünüz. Kaydırıcıyla korelasyon katsayısını (r) tahmin edin, sonra gönderin. On turun sonunda ortalama yanılgınız hesaplanır. Bazı turlarda ilişki doğrusal değildir; dikkat.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="ko-fig"></div></div><div class="lab-sag">
      ${kaydirici('ko-r', 'Tahmininiz (r)', -1, 1, 0.01, 0)}
      <div class="dugmeler"><button type="button" class="ana" id="ko-gon">Tahmini gönder</button><button type="button" id="ko-son" disabled>Sonraki tur</button></div>
      <div class="sayac"><div><span>Tur</span><b id="ko-tur"></b></div><div><span>Gerçek r</span><b id="ko-ger">?</b></div><div><span>Yanılgı</span><b id="ko-yan">—</b></div><div><span>Ortalama yanılgı</span><b id="ko-ort">—</b></div></div>
      <p class="vurgu" id="ko-not"></p></div></div>
      <div class="ders"><b>Ne görmeliyiz?</b> r yalnız <b>doğrusal</b> ilişkinin yönünü ve gücünü ölçer. Noktaların bir doğru çevresinde ne kadar sıkı toplandığına bakın, doğrunun dikliğine değil: eğimi küçük ama sıkı bir bulut da r = 0,95 verebilir. U biçimli bir ilişkide r sıfıra yakın çıkar ama ilişki güçlüdür. Basit regresyonda R² = r²’dir.</div>`;
    const fig = $(el, '#ko-fig');
    const yeni = () => {
      const ad = pick(KO_AD); const egri = Math.random() < 0.15; const hedef = pick([-0.95, -0.85, -0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7, 0.85, 0.95]); const olcek = pick([0.2, 1, 4]);
      const xs = [], ys = [];
      for (let i = 0; i < 40; i++) { const x = E.normal(); xs.push(x); ys.push(egri ? x * x - 1 + E.normal() * 0.35 : (hedef * x + Math.sqrt(1 - hedef * hedef) * E.normal()) * olcek); }
      const pts = xs.map((x, i) => [rnd(5 + 1.5 * x, 3), rnd(10 + 2 * ys[i], 3)]);
      V = { ad, egri, pts, r: kor(pts.map(p => p[0]), pts.map(p => p[1])), o: E.ols(pts) }; acik = false;
      $(el, '#ko-ger').textContent = '?'; $(el, '#ko-yan').textContent = '—'; $(el, '#ko-not').textContent = ''; $(el, '#ko-gon').disabled = false; $(el, '#ko-son').disabled = true; $(el, '#ko-tur').textContent = `${tur + 1} / ${TUR}`;
      ciz();
    };
    const ciz = () => { const ax = eksen(V.pts, 0.08); fig.ciz(Object.assign({}, ax, { pts: V.pts, line: acik ? { b0: V.o.b0, b1: V.o.b1 } : null, xlab: V.ad[0], ylab: V.ad[1], ySayiYok: true, r: 4.5, aria: 'Korelasyon tahmini için saçılım' })); };
    E.bagla(fig, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, pts: [] });
    $(el, '#ko-r').oninput = e => { tah = +e.target.value; $(el, '#ko-r-o').textContent = fd(tah, 2); };
    $(el, '#ko-gon').onclick = () => {
      acik = true; const y = Math.abs(tah - V.r); hatalar.push(y); tur++;
      $(el, '#ko-ger').textContent = fd(V.r, 2); $(el, '#ko-yan').textContent = f(y, 2); $(el, '#ko-ort').textContent = f(mean(hatalar), 2);
      $(el, '#ko-not').innerHTML = (V.egri ? 'Bu turda ilişki U biçimliydi: noktalar bir eğri üzerinde sıkı ama r sıfıra yakın. r doğrusal olmayan ilişkiyi göremez. ' : '') + `R² = r² = ${fd(V.r * V.r, 2)}.` + (tur >= TUR ? ` <b>Oyun bitti: ortalama yanılgınız ${f(mean(hatalar), 2)}.</b> ${mean(hatalar) < 0.12 ? 'Gözünüz iyi ayarlı.' : 'Doğrunun dikliğine değil, noktaların doğruya ne kadar yakın durduğuna bakmayı deneyin.'}` : '');
      $(el, '#ko-gon').disabled = true; $(el, '#ko-son').disabled = false; if (tur >= TUR) $(el, '#ko-son').textContent = 'Yeni oyun'; ciz();
    };
    $(el, '#ko-son').onclick = () => { if (tur >= TUR) { tur = 0; hatalar = []; $(el, '#ko-ort').textContent = '—'; $(el, '#ko-son').textContent = 'Sonraki tur'; } yeni(); };
    $(el, '#ko-r-o').textContent = '0,00';
    yeni();
  }

  /* ================= 11. AYKIRI VE ETKİLİ GÖZLEM ================= */
  function labAykiri(el) {
    const v = labVeri(12); const o0 = v.o; const ax0 = eksen(v.pts, 0.5); const ry = ax0.ymax - ax0.ymin;
    const gy = E.guzel(ax0.ymin - ry * 0.3, ax0.ymax + ry * 0.3, 6); const ax = Object.assign({}, ax0, { ymin: gy.min, ymax: gy.max, gy: gy.step });
    let p = [rnd(o0.mx, 4), rnd(o0.b0 + o0.b1 * o0.mx, 4)];
    el.innerHTML = `<div class="lab-giris"><h2>Aykırı ve etkili gözlem laboratuvarı</h2>${veriAciklama(v)}<p>Kırmızı nokta, veri setine eklenmiş tek bir gözlemdir. Onu sürükleyin. Koyu doğru kırmızı nokta dahil, kesikli yeşil doğru kırmızı nokta hariç tahmin edilen sıradan en küçük kareler doğrusudur.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="ay-fig"></div>${lejant([['nokta', 'Asıl gözlemler'], ['aykiri', 'Eklenen gözlem'], ['dogru', 'Eklenen gözlem dahil'], ['hayalet', 'Eklenen gözlem hariç']])}</div>
      <div class="lab-sag"><div class="sayac"><div><span>Eğim (dahil)</span><b id="ay-b1"></b></div><div><span>Eğim (hariç)</span><b>${f(o0.b1, 4)}</b></div><div><span>R² (dahil)</span><b id="ay-r2"></b></div><div><span>R² (hariç)</span><b>${fd(o0.r2, 3)}</b></div></div>
      <p class="vurgu" id="ay-not"></p><h3>Görevler</h3><div id="ay-gor"></div></div></div><div id="ay-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Kalıntısı büyük bir gözlem (aykırı) her zaman eğimi çok değiştirmez. X değeri ortalamaya yakınsa doğruyu yalnız yukarı aşağı kaydırır. X değeri ortalamadan uzaksa (kaldıraç) doğruyu kendine doğru döndürür: buna etkili gözlem denir. Sıradan en küçük kareler kareleri en küçük yaptığı için uzaktaki tek bir nokta bile sonucu belirleyebilir. Bu yüzden önce veriye bakılır.</div>`;
    const fig = $(el, '#ay-fig');
    const yaz = (o) => { const deg = Math.abs(o.b1 - o0.b1) / Math.abs(o0.b1); const uzak = Math.abs(p[0] - o0.mx) / Math.sqrt(o0.sxx / o0.n);
      $(el, '#ay-b1').textContent = f(o.b1, 4); $(el, '#ay-r2').textContent = fd(o.r2, 3);
      $(el, '#ay-not').textContent = `Eğim yüzde ${f(deg * 100, 0)} değişti. Eklenen noktanın X değeri ortalamadan ${f(uzak, 1)} standart sapma uzakta; kalıntısı ${f(p[1] - (o.b0 + o.b1 * p[0]), 2)}.`; return { deg, uzak }; };
    const gor = gorevler($(el, '#ay-gor'), [
      { t: 'Noktayı X̄ yakınında tutup çok yukarı ya da aşağı çekin: eğim yüzde 10’dan az değişsin, R² ise belirgin düşsün.', ok: (o, d) => d.uzak < 0.4 && d.deg < 0.1 && o.r2 < o0.r2 - 0.1 },
      { t: 'Noktayı en sağa ya da en sola götürün ve eğimin işaretini değiştirin.', ok: (o) => Math.sign(o.b1) !== Math.sign(o0.b1) },
      { t: 'Noktayı veri aralığının dışına çıkarın ama eğimi neredeyse hiç değiştirmeyin (yüzde 3’ten az).', ok: (o, d) => d.uzak > 2 && d.deg < 0.03 },
      { t: 'R²’yi kırmızı nokta hariç değerin üstüne çıkarın.', ok: (o) => o.r2 > o0.r2 + 0.03 }
    ]);
    const ciz = () => {
      const pts = [...v.pts, p]; const o = E.ols(pts); const d = yaz(o);
      fig.ciz(Object.assign({}, ax, { pts: v.pts, line: { b0: o.b0, b1: o.b1 }, ghost: { b0: o0.b0, b1: o0.b1 }, marks: [{ x: p[0], y: p[1], cls: 'aykiri', r: 8 }], xlab: `${v.X} (${v.ux})`, ylab: `${v.Y} (${v.uy})`, aria: 'Sürüklenebilir aykırı gözlem' }));
      gor.kontrol(o, d);
    };
    E.bagla(fig, Object.assign({}, ax, { pts: [] }));
    surukle2(fig, () => p, (x, y) => { p = [x, y]; ciz(); });
    tahminKutusu($(el, '#ay-tah'), 'Kırmızı noktayı aynı miktarda yukarı çekiyorsunuz. Hangisi eğimi daha çok değiştirir?', ['X̄ yakınında yukarı çekmek', 'En sağda yukarı çekmek', 'İkisi aynı ölçüde değiştirir'], 1,
      'Eğim, noktanın X̄’den uzaklığıyla ağırlıklandırılır: β̂₁ = Σ(X − X̄)(Y − Ȳ) / Σ(X − X̄)². X̄’deki bir noktanın (X − X̄) terimi sıfıra yakındır; eğime katkısı yok gibidir. Deneyin.');
    ciz();
  }

  const sdv = a => { const m = mean(a); return Math.sqrt(sum(a.map(v => (v - m) ** 2)) / Math.max(1, a.length - 1)); };
  const cikis = (el, id, v) => { const o = $(el, `#${id}-o`); if (o) o.textContent = v; };

  /* ================= 12. ÖRNEKLEM DAĞILIMI VE SAPMASIZLIK ================= */
  function labOrneklem(el) {
    const B0 = 3, B1 = 0.6, XM = 35, LO = -0.4, HI = 1.6;
    let n = 20, s = 6, w = 15, bler = [], son = null;
    el.innerHTML = `<div class="lab-giris"><h2>Örneklem dağılımı ve sapmasızlık</h2><p class="veri-bas"><b>Anakütle:</b> bir ildeki bütün haneler. Gerçek ilişki <b>Aylık tüketim = 3 + 0,6 × Aylık gelir</b> (bin ₺) artı bir hata terimidir. Gerçek eğimi (β₁ = 0,6) yalnız biz biliyoruz. Araştırmacı her seferinde rastgele bir örneklem çekip β̂₁’yi tahmin ediyor.</p><p>Örneklem çekin. Tek bir örneklemin eğimi 0,6’dan sapar; çok sayıda örneklemin eğimleri 0,6 çevresinde toplanır. Bir kaydırıcıyı oynattığınızda birikmiş tahminler silinir, çünkü artık başka bir deney yapıyorsunuz.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="or-fig"></div>${lejant([['nokta', 'Son örneklem'], ['hayalet', 'Gerçek ilişki (anakütle)'], ['dogru', 'Son örneklemin doğrusu']])}
      ${kaydirici('or-n', 'Örneklem büyüklüğü (n)', 10, 200, 1, n)}${kaydirici('or-s', 'Hata teriminin standart sapması (σ, bin ₺)', 1, 10, 0.5, s)}${kaydirici('or-w', 'Gelirin yayılımı (ortalamadan ± bin ₺)', 3, 30, 1, w)}
      <div class="dugmeler"><button type="button" class="ana" id="or-1">1 örneklem çek</button><button type="button" id="or-100">100 örneklem çek</button><button type="button" id="or-sil">Tahminleri sil</button></div></div>
      <div class="lab-sag"><div class="sayac"><div><span>Örneklem sayısı</span><b id="or-k">0</b></div><div><span>Son β̂₁</span><b id="or-son">—</b></div><div><span>β̂₁’lerin ortalaması</span><b id="or-ort">—</b></div><div><span>β̂₁’lerin standart sapması</span><b id="or-sd">—</b></div><div><span>Kuramsal standart sapma</span><b id="or-kur"></b></div></div>
      <div class="mini"><p class="mini-bas">β̂₁ tahminlerinin histogramı. Yatay eksen sabittir; dağılımın daralıp genişlediğini karşılaştırabilirsiniz.</p><div id="or-hist"></div><p class="soluk" id="or-dis"></p></div><h3>Görevler</h3><div id="or-gor"></div></div></div><div id="or-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Sapmasızlık, tek bir tahminin doğru çıkması demek değildir. Örneklem tekrar tekrar çekildiğinde tahminlerin ortalamasının gerçek değere eşit olmasıdır: E(β̂₁) = β₁. Tahminlerin ne kadar dağınık olduğu ise üç şeye bağlıdır: Var(β̂₁) = σ² / Σ(X − X̄)². Hata varyansı büyüdükçe dağılım genişler. Örneklem büyüdükçe ve X daha yayıldıkça Σ(X − X̄)² büyür, dağılım daralır. n dört katına çıkınca standart sapma yarıya iner.</div>`;
    const fig = $(el, '#or-fig'); const AX = { xmin: 0, xmax: 70, gx: 10, ymin: -20, ymax: 80, gy: 20 };
    const ornek = () => { const p = []; for (let i = 0; i < n; i++) { const x = XM - w + 2 * w * Math.random(); p.push([x, B0 + B1 * x + s * E.normal()]); } return p; };
    const kurSd = () => s / (w / Math.sqrt(3) * Math.sqrt(n));
    const gor = gorevler($(el, '#or-gor'), [
      { t: 'En az 100 örneklem çekin ve β̂₁’lerin ortalamasının 0,6’ya 0,02’den yakın olduğunu görün.', ok: () => bler.length >= 100 && Math.abs(mean(bler) - B1) < 0.02 },
      { t: 'n’yi 10’a indirip 100 örneklem çekin: tek tek tahminler çok dağınık, ama ortalama yine 0,6 çevresinde (0,05’ten yakın).', ok: () => n <= 12 && bler.length >= 100 && Math.abs(mean(bler) - B1) < 0.05 },
      { t: 'Ayarları değiştirerek β̂₁’lerin standart sapmasını 0,02’nin altına indirin (en az 100 örneklemle).', ok: () => bler.length >= 100 && sdv(bler) < 0.02 },
      { t: 'Gelirin yayılımını en dara çekin (± 3) ve 100 örneklem çekin. Histograma ne oldu?', ok: () => w <= 3 && bler.length >= 100 }
    ]);
    const ciz = () => { const o = son ? E.ols(son) : null; fig.ciz(Object.assign({}, AX, { pts: son || [], ghost: { b0: B0, b1: B1 }, line: o ? { b0: o.b0, b1: o.b1 } : null, xlab: 'Aylık gelir (bin ₺)', ylab: 'Aylık tüketim (bin ₺)', r: n > 80 ? 3 : 4.5, aria: 'Son örneklem, gerçek ilişki ve tahmin edilen doğru' })); };
    const yaz = () => {
      const k = bler.length; $(el, '#or-k').textContent = f(k, 0); $(el, '#or-kur').textContent = fd(kurSd(), 3);
      $(el, '#or-son').textContent = k ? fd(bler[k - 1], 3) : '—'; $(el, '#or-ort').textContent = k ? fd(mean(bler), 3) : '—'; $(el, '#or-sd').textContent = k > 1 ? fd(sdv(bler), 3) : '—';
      $(el, '#or-hist').innerHTML = E.histogram(bler, LO, HI, 25, [{ v: B1, t: 'β₁ = 0,6' }]);
      const dis = bler.filter(b => b < LO || b > HI).length; $(el, '#or-dis').textContent = dis ? `Eksen dışında kalan tahmin: ${dis}` : '';
      gor.kontrol();
    };
    const cek = k => { for (let i = 0; i < k; i++) { son = ornek(); bler.push(E.ols(son).b1); } ciz(); yaz(); };
    const sil = () => { bler = []; son = null; ciz(); yaz(); };
    E.bagla(fig, Object.assign({}, AX, { pts: [] }));
    [['or-n', v => { n = v; return f(v, 0); }], ['or-s', v => { s = v; return fd(v, 1); }], ['or-w', v => { w = v; return '± ' + f(v, 0); }]].forEach(([id, fn]) => {
      cikis(el, id, fn(+$(el, '#' + id).value));
      $(el, '#' + id).oninput = e => { cikis(el, id, fn(+e.target.value)); bler = []; son = null; ciz(); yaz(); };
    });
    $(el, '#or-1').onclick = () => cek(1); $(el, '#or-100').onclick = () => cek(100); $(el, '#or-sil').onclick = sil;
    tahminKutusu($(el, '#or-tah'), 'n’yi 25’ten 100’e (dört katına) çıkarırsanız β̂₁’lerin standart sapması ne olur?', ['Dörtte birine iner', 'Yarıya iner', 'Değişmez, çünkü tahminci zaten sapmasızdır'], 1,
      'Var(β̂₁) = σ² / Σ(X − X̄)². Σ(X − X̄)² aşağı yukarı n ile orantılı büyür; varyans dörtte birine, standart sapma √4 = 2 kat küçülerek yarıya iner. Sapmasızlık dağılımın merkeziyle ilgilidir, genişliğiyle değil. Deneyin.');
    ciz(); yaz();
  }

  /* ================= 13. DEĞİŞKEN EKLE, R²’Yİ İZLE ================= */
  const R2D = [
    { ad: 'Metrekare', k: 'm²', ilgili: true }, { ad: 'Merkeze uzaklık (km)', k: 'Uzaklık', ilgili: true }, { ad: 'Bina yaşı (yıl)', k: 'Bina yaşı', ilgili: true },
    { ad: 'İlan numarasının son hanesi', k: 'İlan no', ilgili: false }, { ad: 'Ev sahibinin doğum ayı', k: 'Doğum ayı', ilgili: false },
    { ad: 'İlanın yayımlandığı gün (1–31)', k: 'Gün', ilgili: false }, { ad: 'Bir zar atışı (1–6)', k: 'Zar', ilgili: false }];
  function labR2Ekle(el) {
    const N = 20; let D, sec, gecmis, son, enIyi;
    el.innerHTML = `<div class="lab-giris"><h2>Değişken ekle, R²’yi izle</h2><p class="veri-bas"><b>Veri seti:</b> bir ilçede kiralık ilana çıkan ${N} daire. <b>Aylık kira</b> (₺) bağımlı değişkendir. İlk üç açıklayıcı değişken kirayı gerçekten etkiler; son dördü kirayla hiçbir ilgisi olmayan sayılardır.</p><p>Kutucukları işaretleyip kaldırın. Her değişiklikte model yeniden tahmin edilir. R² ile düzeltilmiş R²’nin nasıl farklı davrandığını izleyin.</p><p class="soluk">Ön bakış: düzeltilmiş R² derste ileride işlenecek. Bu laboratuvarda yalnız neden gerektiğini görüyorsunuz; sınav sorularında henüz yer almıyor.</p></div>
      <div class="tblwrap" id="r2e-tab"></div><div class="degisken-sec" id="r2e-sec">${R2D.map((d, i) => `<label><input type="checkbox" data-i="${i}">${esc(d.ad)}</label>`).join('')}</div>
      <div class="dugmeler"><button type="button" id="r2e-yeni">Yeni veri</button></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="sayac"><div><span>Değişken sayısı (k)</span><b id="r2e-k"></b></div><div><span>R²</span><b id="r2e-r2"></b></div><div><span>Düzeltilmiş R²</span><b id="r2e-dr2"></b></div></div><div id="r2e-cubuk"></div><p class="vurgu" id="r2e-not"></p></div>
      <div class="lab-sag"><h3>Denediğiniz modeller</h3><div class="tblwrap" id="r2e-gec"></div><h3>Görevler</h3><div id="r2e-gor"></div></div></div><div id="r2e-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Modele değişken eklemek R²’yi asla düşürmez: yeni katsayı sıfır seçilse eski model aynen elde edilir, en küçük kareler bundan kötüsünü seçmez. Kirayla ilgisiz bir sayı bile rastlantı eseri R²’yi biraz artırır. Düzeltilmiş R² = 1 − (1 − R²)(n − 1)/(n − k − 1) her ek değişken için ceza keser; eklenen değişkenin t istatistiği mutlak değerce 1’den küçükse düzeltilmiş R² düşer. Yüksek R² iyi model demek değildir.</div>`;
    const gor = gorevler($(el, '#r2e-gor'), [
      { t: 'İlgisiz bir değişken ekleyin: R² artsın ama düzeltilmiş R² düşsün.', ok: ev => ev && ev.ekle && !R2D[ev.i].ilgili && ev.dR2 >= 0 && ev.dAdj < 0 },
      { t: 'Yedi değişkenin hepsini ekleyin. R² en yüksek değerine ulaştı mı? Düzeltilmiş R² de en yüksek mi?', ok: () => sec.every(Boolean) },
      { t: 'Bütün olası modeller içinde düzeltilmiş R²’si en yüksek olanı bulun.', ok: () => son && Math.abs(son.adj - enIyi.adj) < 1e-9 }
    ]);
    const tahmin = s => { const j = s.map((v, i) => v ? i : -1).filter(i => i >= 0); if (!j.length) return { r2: 0, adj: 0, k: 0 }; const o = olsK(D.map(r => [1, ...j.map(i => r.x[i])]), D.map(r => r.y)); return o ? { r2: o.r2, adj: duzR2(o.r2, N, j.length), k: j.length } : { r2: 0, adj: 0, k: j.length }; };
    const veri = () => {
      for (;;) {
        D = []; for (let i = 0; i < N; i++) { const m2 = rint(55, 160), uz = rnd(1 + 19 * Math.random(), 1), yas = rint(0, 40); D.push({ x: [m2, uz, yas, rint(0, 9), rint(1, 12), rint(1, 31), rint(1, 6)], y: Math.round((2000 + 60 * m2 - 150 * uz - 40 * yas + 1500 * E.normal()) / 50) * 50 }); }
        if (Math.min(...D.map(r => r.y)) >= 1500) break;
      }
      enIyi = { adj: -Infinity }; for (let m = 1; m < 128; m++) { const s = R2D.map((_, i) => !!(m >> i & 1)); const t = tahmin(s); if (t.adj > enIyi.adj) enIyi = { adj: t.adj, s }; }
      sec = R2D.map((_, i) => i === 0); gecmis = []; son = null;
      $(el, '#r2e-tab').innerHTML = tablo(['Kira (₺)', ...R2D.map(d => d.k)], D.slice(0, 6).map(r => [f(r.y, 0), ...r.x.map((v, i) => i === 1 ? fd(v, 1) : f(v, 0))])) + `<p class="soluk">İlk 6 daire gösteriliyor; tahminde ${N} dairenin hepsi kullanılır.</p>`;
      $(el, '#r2e-sec').querySelectorAll('input').forEach((c, i) => { c.checked = sec[i]; });
      guncelle(null);
    };
    const guncelle = ev => {
      const t = tahmin(sec); const ad = sec.map((v, i) => v ? R2D[i].k : null).filter(Boolean).join(', ') || 'Değişken yok';
      if (ev && son) { ev.dR2 = t.r2 - son.r2; ev.dAdj = t.adj - son.adj; }
      son = { ...t, ad }; gecmis = [son, ...gecmis.filter(g => g.ad !== ad)].slice(0, 8);
      $(el, '#r2e-k').textContent = t.k; $(el, '#r2e-r2').textContent = fd(t.r2, 3); $(el, '#r2e-dr2').textContent = fd(t.adj, 3);
      $(el, '#r2e-cubuk').innerHTML = olcer('R²', t.r2, 1, 'acik', 3) + olcer('Düzeltilmiş R²', t.adj, 1, 'top', 3);
      $(el, '#r2e-not').textContent = ev ? `${R2D[ev.i].ad} ${ev.ekle ? 'eklendi' : 'çıkarıldı'}. R² ${ev.dR2 > 1e-12 ? 'arttı' : ev.dR2 < -1e-12 ? 'düştü' : 'değişmedi'} (${ev.dR2 >= 0 ? '+' : '−'}${fd(Math.abs(ev.dR2), 3)}); düzeltilmiş R² ${ev.dAdj > 0 ? 'arttı' : 'düştü'} (${ev.dAdj >= 0 ? '+' : '−'}${fd(Math.abs(ev.dAdj), 3)}).` : '';
      const best = Math.max(...gecmis.map(g => g.adj));
      $(el, '#r2e-gec').innerHTML = `<table class="t model-tablo"><tr><th>Model</th><th>k</th><th>R²</th><th>Düzeltilmiş R²</th></tr>${gecmis.map(g => `<tr><td class="l">${esc(g.ad)}</td><td>${g.k}</td><td>${fd(g.r2, 3)}</td><td${g.adj === best ? ' class="iyi"' : ''}>${fd(g.adj, 3)}</td></tr>`).join('')}</table>`;
      gor.kontrol(ev);
    };
    $(el, '#r2e-sec').querySelectorAll('input').forEach(c => c.onchange = () => { const i = +c.dataset.i; sec[i] = c.checked; guncelle({ i, ekle: c.checked }); });
    $(el, '#r2e-yeni').onclick = veri;
    tahminKutusu($(el, '#r2e-tah'), 'Modele “ilan numarasının son hanesi” eklenirse R² ne olur?', ['Düşer, çünkü değişken kirayla ilgisizdir', 'Aynı kalır ya da biraz artar; asla düşmez', 'Sıfır olur'], 1,
      'Yeni değişkenin katsayısı sıfır seçilse eski modelin kalıntıları aynen kalırdı; en küçük kareler bundan daha büyük bir kalıntı kareleri toplamı seçmez. Bu yüzden R² düşemez. Ceza yalnız düzeltilmiş R²’de vardır.');
    veri();
  }

  /* ================= 14. DİĞERLERİ SABİTKEN (KISMİ ETKİ) ================= */
  function labKismi(el) {
    const N = 90; let D, c = 16, gen = 3, konumlar = new Set();
    el.innerHTML = `<div class="lab-giris"><h2>Diğerleri sabitken: kısmi etki</h2><p class="veri-bas"><b>Veri seti:</b> aynı yaş grubundan ${N} çalışan. <b>Aylık ücret</b> (bin ₺) bağımlı; <b>eğitim süresi</b> (yıl) ve <b>iş deneyimi</b> (yıl) açıklayıcı değişkenlerdir. Okulda uzun kalan işe geç başlar: bu veride eğitim ile deneyim ters yönde ilişkilidir.</p><p>Kaydırıcılarla bir deneyim bandı seçin. Bant içindeki çalışanların deneyimi neredeyse aynıdır; onlar arasında eğitimin ücretle ilişkisine bakmak “deneyim sabitken” bakmaktır.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="ks-fig"></div>${lejant([['nokta', 'Bütün çalışanlar'], ['aykiri', 'Bant içindekiler'], ['hayalet', 'Basit regresyon (hepsi)'], ['dogru', 'Bant içi regresyon'], ['egri', 'Çoklu regresyon (deneyim = bant merkezi)']])}
      ${kaydirici('ks-c', 'Deneyim bandının merkezi (yıl)', 4, 30, 1, c)}${kaydirici('ks-g', 'Bant genişliği (± yıl)', 1, 15, 0.5, gen)}
      <div class="dugmeler"><button type="button" id="ks-yeni">Yeni veri</button></div></div>
      <div class="lab-sag"><div class="sayac"><div><span>Basit eğim (hepsi)</span><b id="ks-bas"></b></div><div><span>Bant içi eğim</span><b id="ks-bnt"></b></div><div><span>Çoklu regresyonda eğitim katsayısı</span><b id="ks-cok"></b></div><div><span>Eğitim ile deneyim korelasyonu</span><b id="ks-r"></b></div></div>
      <p class="vurgu" id="ks-not"></p><h3>Görevler</h3><div id="ks-gor"></div></div></div><div id="ks-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Çoklu regresyonda eğitimin katsayısı “deneyim sabitken” bir yıl fazla eğitimin ücretle ilişkisidir. Veride bunu görmenin yolu, deneyimi neredeyse aynı olan kişileri yan yana koymaktır: dar bant. Dar bantta eğim çoklu regresyon katsayısına yaklaşır. Bütün örneklemdeki basit eğim ise eğitimlilerin daha az deneyimli olmasının etkisini de eğitime yükler ve küçük çıkar. Bu fark ihmal edilen değişken yanlılığıdır.</div>`;
    const fig = $(el, '#ks-fig');
    const veri = () => { D = []; for (let i = 0; i < N; i++) { const e = rint(8, 20); const d = Math.max(0, Math.min(40, Math.round(36 - 1.3 * e + 4 * E.normal()))); D.push({ e, d, u: rnd(4 + 1.2 * e + 0.4 * d + 2.5 * E.normal(), 1), j: e + (Math.random() - 0.5) * 0.5 }); } };
    let AX;
    const gor = gorevler($(el, '#ks-gor'), [
      { t: 'Bandı ± 2 yıla ya da daha dara indirin: bant içi eğim, çoklu regresyon katsayısına basit eğimden daha yakın olsun.', ok: z => gen <= 2 && z.nb >= 5 && Math.abs(z.bb - z.cok) < Math.abs(z.bas - z.cok) },
      { t: 'Dar bandı (± 3 yıl ya da daha dar) üç farklı deneyim düzeyine taşıyın. Eğim kabaca aynı kalıyor mu?', ok: () => konumlar.size >= 3 },
      { t: 'Bandı en genişe açın (± 15): bant içi eğim neye yaklaştı?', ok: () => gen >= 15 }
    ]);
    const ciz = () => {
      const bas = E.ols(D.map(r => [r.e, r.u])); const ok = olsK(D.map(r => [1, r.e, r.d]), D.map(r => r.u)); const cok = ok.b[1];
      const B = D.filter(r => Math.abs(r.d - c) <= gen); const nb = B.length; const ob = nb >= 5 && new Set(B.map(r => r.e)).size > 1 ? E.ols(B.map(r => [r.e, r.u])) : null;
      if (gen <= 3 && nb >= 5) konumlar.add(c);
      fig.ciz(Object.assign({}, AX, { pts: D.map(r => [r.j, r.u]), soluk: true, marks: B.map(r => ({ x: r.j, y: r.u, cls: 'serit', r: 5 })), ghost: { b0: bas.b0, b1: bas.b1 }, line: ob ? { b0: ob.b0, b1: ob.b1 } : null,
        curve: [[AX.xmin, ok.b[0] + ok.b[1] * AX.xmin + ok.b[2] * c], [AX.xmax, ok.b[0] + ok.b[1] * AX.xmax + ok.b[2] * c]], xlab: 'Eğitim süresi (yıl)', ylab: 'Aylık ücret (bin ₺)', aria: 'Eğitim ve ücret; deneyim bandı işaretli' }));
      $(el, '#ks-bas').textContent = fd(bas.b1, 2); $(el, '#ks-bnt').textContent = ob ? `${fd(ob.b1, 2)} (n = ${nb})` : `— (n = ${nb})`; $(el, '#ks-cok').textContent = fd(cok, 2);
      $(el, '#ks-r').textContent = fd(kor(D.map(r => r.e), D.map(r => r.d)), 2);
      $(el, '#ks-not').textContent = ob ? `Deneyimi ${f(Math.max(0, c - gen), 1)} ile ${f(c + gen, 1)} yıl arasındaki ${nb} çalışanda bir yıl fazla eğitim ücreti ${fd(ob.b1, 2)} bin ₺ farklılaştırıyor. Bütün örneklemde bu fark ${fd(bas.b1, 2)} bin ₺.` : 'Bantta eğim hesaplamaya yetecek gözlem yok; bandı genişletin ya da kaydırın.';
      gor.kontrol({ nb, bb: ob ? ob.b1 : NaN, cok, bas: bas.b1 });
    };
    const kur = () => { veri(); const ys = D.map(r => r.u); const gy = E.guzel(Math.min(...ys) - 2, Math.max(...ys) + 2, 6); AX = { xmin: 6, xmax: 22, gx: 2, ymin: gy.min, ymax: gy.max, gy: gy.step }; konumlar = new Set(); ciz(); };
    E.bagla(fig, { xmin: 6, xmax: 22, ymin: 0, ymax: 1, pts: [] });
    cikis(el, 'ks-c', f(c, 0)); cikis(el, 'ks-g', '± ' + fd(gen, 1));
    $(el, '#ks-c').oninput = e => { c = +e.target.value; cikis(el, 'ks-c', f(c, 0)); ciz(); };
    $(el, '#ks-g').oninput = e => { gen = +e.target.value; cikis(el, 'ks-g', '± ' + fd(gen, 1)); ciz(); };
    $(el, '#ks-yeni').onclick = kur;
    tahminKutusu($(el, '#ks-tah'), 'Eğitimi uzun olanlar daha az deneyimli. Deneyim sabit tutulunca eğitimin ücretle ilişkisi, basit regresyondakine göre nasıl çıkar?', ['Daha büyük', 'Daha küçük', 'Aynı'], 0,
      'Basit regresyonda eğitimin katsayısı iki kanalı birlikte taşır: eğitimin kendi katkısı (artı) ve eğitimlinin daha az deneyimli olmasının etkisi (eksi). Deneyim sabitken ikinci kanal kapanır, katsayı büyür. İhmal edilen değişken yanlılığı = (deneyimin ücrete etkisi) × (deneyim ile eğitim arasındaki eğim) ve burada eksidir.');
    kur();
  }

  /* ================= 15. PİYASA MODELİ VE BETA ================= */
  const BETA_P = [{ ad: 'Elektrik dağıtım şirketi', b: 0.6, tur: 'savunmacı' }, { ad: 'Beyaz eşya üreticisi', b: 1.0, tur: 'piyasa gibi' }, { ad: 'Aracı kurum', b: 1.5, tur: 'agresif' }];
  function labBeta(el) {
    let pi = 1, se = 5, m = [], z = [];
    el.innerHTML = `<div class="lab-giris"><h2>Piyasa modeli ve beta</h2><p class="veri-bas"><b>Veri seti:</b> bir hissenin 60 aylık getirisi (yüzde) ve aynı aylarda borsa endeksinin getirisi (yüzde). Piyasa modeli: <b>Hisse getirisi = α + β × Piyasa getirisi + u</b>. u, firmaya özgü haberlerin (özel riskin) etkisidir.</p><p>Bir hisse seçin ve özel riski kaydırıcıyla değiştirin. Aylar aynı kalır; yalnız firmaya özgü şokların büyüklüğü değişir.</p></div>
      <div class="secim-dug" id="bt-sec">${BETA_P.map((p, i) => `<button type="button" data-i="${i}">${p.ad}</button>`).join('')}</div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="bt-fig"></div>${lejant([['nokta', 'Aylar'], ['dogru', 'Tahmin edilen doğru (eğimi β̂)'], ['hayalet', 'β = 1 doğrusu (piyasayla birebir)']])}
      ${kaydirici('bt-se', 'Özel risk: firmaya özgü şokların standart sapması (yüzde)', 1, 12, 0.5, se)}
      <div class="dugmeler"><button type="button" id="bt-yeni">Yeni 60 ay</button></div></div>
      <div class="lab-sag"><div class="sayac"><div><span>Tahmin edilen beta (β̂)</span><b id="bt-b"></b></div><div><span>R²</span><b id="bt-r2"></b></div><div><span>Toplam risk (standart sapma, yüzde)</span><b id="bt-sd"></b></div></div>
      <p class="mini-bas">Toplam varyansın bölünmesi</p><div id="bt-cubuk"></div><p class="vurgu" id="bt-not"></p><h3>Görevler</h3><div id="bt-gor"></div></div></div><div id="bt-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> β hissenin piyasaya duyarlılığıdır: piyasa yüzde 1 değişince hisse ortalamada yüzde β değişir. Toplam varyans = β² × Var(piyasa) + Var(u). İlk terim sistematik risktir ve çeşitlendirmeyle yok edilemez; ikincisi özel risktir ve çok hisseli bir portföyde dağılır. Regresyonun R²’si sistematik riskin toplam içindeki payıdır. Yüksek beta yüksek R² demek değildir: özel riski büyük bir hissenin betası yüksek, R²’si düşük olabilir.</div>`;
    const fig = $(el, '#bt-fig'); const AX = { xmin: -15, xmax: 15, gx: 5, ymin: -45, ymax: 45, gy: 15 };
    const yeniAy = () => { m = []; z = []; for (let i = 0; i < 60; i++) { m.push(rnd(1 + 5 * E.normal(), 2)); z.push(E.normal()); } };
    const gor = gorevler($(el, '#bt-gor'), [
      { t: 'Aracı kurumu seçin ve özel riski en düşüğe indirin: R² 0,8’i geçsin.', ok: z2 => pi === 2 && z2.r2 > 0.8 },
      { t: 'Özel riski 11’in üstüne çıkarın: β̂ gerçek betaya 0,3’ten yakın kalsın ama R² 0,3’ün altına düşsün.', ok: z2 => se >= 11 && Math.abs(z2.b - BETA_P[pi].b) < 0.3 && z2.r2 < 0.3 },
      { t: 'Savunmacı hisseyi seçin: tahmin edilen doğru β = 1 doğrusundan daha yatık mı?', ok: () => pi === 0 }
    ]);
    const ciz = () => {
      const p = BETA_P[pi]; const pts = m.map((x, i) => [x, rnd(0.2 + p.b * x + se * z[i], 2)]); const o = E.ols(pts);
      fig.ciz(Object.assign({}, AX, { pts, line: { b0: o.b0, b1: o.b1 }, ghost: { b0: 0, b1: 1 }, xlab: 'Piyasa getirisi (yüzde)', ylab: `${p.ad}: hisse getirisi (yüzde)`, r: 4.5, aria: 'Piyasa getirisi ve hisse getirisi' }));
      $(el, '#bt-b').textContent = fd(o.b1, 2); $(el, '#bt-r2').textContent = fd(o.r2, 2); $(el, '#bt-sd').textContent = fd(Math.sqrt(o.tkt / (o.n - 1)), 1);
      $(el, '#bt-cubuk').innerHTML = olcer('Sistematik (R²)', o.r2 * 100, 100, 'acik', 0) + olcer('Özel (1 − R²)', (1 - o.r2) * 100, 100, 'kal', 0);
      $(el, '#bt-not').textContent = `Gerçek beta ${fd(p.b, 1)} (${p.tur}). Piyasa yüzde 10 düşerse bu hisse ortalamada yüzde ${fd(10 * o.b1, 1)} düşer. Toplam varyansın yüzde ${f(o.r2 * 100, 0)} kadarı piyasadan geliyor.`;
      $(el, '#bt-sec').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === pi));
      gor.kontrol({ b: o.b1, r2: o.r2 });
    };
    E.bagla(fig, Object.assign({}, AX, { pts: [] }));
    $(el, '#bt-sec').querySelectorAll('button').forEach((b, i) => b.onclick = () => { pi = i; ciz(); });
    cikis(el, 'bt-se', fd(se, 1)); $(el, '#bt-se').oninput = e => { se = +e.target.value; cikis(el, 'bt-se', fd(se, 1)); ciz(); };
    $(el, '#bt-yeni').onclick = () => { yeniAy(); ciz(); };
    tahminKutusu($(el, '#bt-tah'), 'Özel riski (firmaya özgü haberleri) artırırsanız tahmin edilen beta ne olur?', ['Büyür, çünkü hisse daha riskli hâle gelir', 'Ortalamada değişmez; R² düşer ve β̂ daha belirsiz olur', 'Sıfıra iner'], 1,
      'Beta yalnız piyasayla birlikte hareketi ölçer. Firmaya özgü şoklar piyasa getirisiyle ilişkisiz olduğundan eğimi ortalamada değiştirmez, yalnız noktaları doğrudan uzaklaştırır. R² düşer, çünkü toplam riskin daha küçük bir payı piyasadan gelir.');
    yeniAy(); ciz();
  }

  /* ================= 16. ORTAK NEDEN VE SAHTE REGRESYON ================= */
  const SAHTE_AD = [['Bir kahve zincirinin hisse fiyatı', 'Uzak bir ülkedeki yağış endeksi'], ['Bir ilin konut fiyat endeksi', 'Bir kripto paranın fiyatı'], ['Bir futbol kulübünün taraftar endeksi', 'Bir maden şirketinin hisse fiyatı'], ['Bir ilçedeki eczane ciro endeksi', 'Bir müzayede evinin satış endeksi']];
  function labSahte(el) {
    const N = 120; let A, c = 22, gen = 2, bant = false, Bc, cokYapildi = false;
    el.innerHTML = `<div class="lab-giris"><h2>Korelasyon nedensellik değildir</h2><p class="veri-bas"><b>Birinci bölüm, ortak neden:</b> bir sahil kentinde mayıs ile eylül arasındaki ${N} gün. Her gün satılan dondurma ve klima sayısı. İkisi de havanın sıcaklığıyla artar; dondurma klima satmaz, klima da dondurma satmaz.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="sh-fig"></div>${lejant([['nokta', 'Günler'], ['aykiri', 'Sıcaklığı bant içinde olan günler'], ['dogru', 'Regresyon doğrusu']])}
      <div class="dugmeler"><button type="button" id="sh-bant" aria-pressed="false">Sıcaklığı sabit tut</button><button type="button" id="sh-yeni">Yeni günler</button></div>
      ${kaydirici('sh-c', 'Sıcaklık bandının merkezi (°C)', 8, 34, 1, c)}${kaydirici('sh-g', 'Bant genişliği (± °C)', 1, 6, 0.5, gen)}</div>
      <div class="lab-sag"><div class="sayac"><div><span>r (bütün günler)</span><b id="sh-r"></b></div><div><span>r (sıcaklık bandı içinde)</span><b id="sh-rb">—</b></div></div><p class="vurgu" id="sh-not"></p></div></div>
      <p class="veri-bas"><b>İkinci bölüm, sahte regresyon:</b> birbirinden tamamen bağımsız üretilmiş iki seri, 100 dönem. İkisi de her dönem bir önceki değerinden rastgele bir adım atar (rassal yürüyüş), yani bir trendi izliyormuş gibi görünür.</p>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="sh-zam"></div>${lejant([['egri', 'Seri A'], ['egri2', 'Seri B']])}<div class="dugmeler"><button type="button" class="ana" id="sh-cift">Yeni çift</button><button type="button" id="sh-100">100 çift üret</button></div></div>
      <div class="lab-sag"><div class="fig kucuk" id="sh-sac"></div><div class="sayac"><div><span>B’nin A’ya regresyonunda R²</span><b id="sh-r2"></b></div></div><p class="soluk" id="sh-ad"></p></div></div>
      <div id="sh-hist"></div><h3>Görevler</h3><div id="sh-gor"></div><div id="sh-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> İki değişken arasındaki güçlü korelasyon, birinin ötekini etkilediğini göstermez. Birinci bölümde ortak neden sıcaklıktır: sıcaklık sabit tutulunca ilişki kaybolur. Regresyona sıcaklığı eklemek de aynı işi görür. İkinci bölümde hiçbir ortak neden yoktur; yalnız iki seri de zamanla başıboş kayar. Trendli serilerin düzeyleriyle kurulan regresyon sıklıkla yüksek R² verir. Buna sahte regresyon denir; zaman serilerinde düzeylerle kurulan ilişkiye bu yüzden kuşkuyla bakılır.</div>`;
    const fig = $(el, '#sh-fig'), zam = $(el, '#sh-zam'), sac = $(el, '#sh-sac'); let AXA;
    const gor = gorevler($(el, '#sh-gor'), [
      { t: 'Sıcaklığı sabit tutun: bant içindeki korelasyonun mutlak değeri 0,3’ün altına insin.', ok: z2 => z2 && z2.tur === 'a' && bant && z2.nb >= 6 && Math.abs(z2.rb) < 0.3 },
      { t: '“Yeni çift” ile bağımsız iki seri arasında R²’si 0,5’i geçen bir çift bulun.', ok: z2 => z2 && z2.tur === 'b' && z2.r2 > 0.5 },
      { t: '100 çift üretin ve rassal yürüyüşlerle durağan serilerin R² dağılımlarını karşılaştırın.', ok: () => cokYapildi }
    ]);
    const veriA = () => { A = []; for (let i = 0; i < N; i++) { const T = rnd(6 + 30 * Math.random(), 1); A.push({ T, x: Math.max(5, Math.round(40 + 9 * T + 30 * E.normal())), y: Math.max(1, Math.round(-20 + 4 * T + 15 * E.normal())) }); } const e = eksen(A.map(r => [r.x, r.y]), 0.08); e.xmin = Math.max(0, e.xmin); e.ymin = Math.max(0, e.ymin); AXA = e; };
    const cizA = () => {
      const pts = A.map(r => [r.x, r.y]); const o = E.ols(pts); const B = bant ? A.filter(r => Math.abs(r.T - c) <= gen) : []; const nb = B.length;
      const rb = nb >= 3 ? kor(B.map(r => r.x), B.map(r => r.y)) : NaN; const ob = nb >= 3 ? E.ols(B.map(r => [r.x, r.y])) : null;
      fig.ciz(Object.assign({}, AXA, { pts, soluk: bant, marks: B.map(r => ({ x: r.x, y: r.y, cls: 'serit', r: 5 })), line: bant ? (ob ? { b0: ob.b0, b1: ob.b1 } : null) : { b0: o.b0, b1: o.b1 }, xlab: 'Günlük dondurma satışı (adet)', ylab: 'Günlük klima satışı (adet)', aria: 'Dondurma ve klima satışları' }));
      $(el, '#sh-r').textContent = fd(o.r, 2); $(el, '#sh-rb').textContent = bant && isFinite(rb) ? `${fd(rb, 2)} (n = ${nb})` : '—';
      $(el, '#sh-not').textContent = bant ? (isFinite(rb) ? `Sıcaklığı ${f(c - gen, 1)} ile ${f(c + gen, 1)} °C arasındaki ${nb} günde dondurma ile klima satışı arasındaki korelasyon ${fd(rb, 2)}. Bütün günlerde ${fd(o.r, 2)} idi.` : 'Bantta yeterli gün yok; bandı genişletin ya da kaydırın.') : `Bütün günlerde korelasyon ${fd(o.r, 2)}. Klima satışını artırmak için dondurma mı dağıtmalı? “Sıcaklığı sabit tut” düğmesine basın.`;
      gor.kontrol({ tur: 'a', nb, rb });
    };
    const yuru = n => { const a = [100]; for (let i = 1; i < n; i++) a.push(a[i - 1] + 2 * E.normal()); return a; };
    const duragan = n => Array.from({ length: n }, () => 100 + 2 * E.normal());
    const r2s = (a, b) => E.ols(a.map((v, i) => [v, b[i]])).r2;
    const cift = () => {
      const a = yuru(100), b = yuru(100); const ad = pick(SAHTE_AD); const tum = [...a, ...b]; const gy = E.guzel(Math.min(...tum) - 1, Math.max(...tum) + 1, 5);
      zam.ciz({ xmin: 0, xmax: 100, gx: 20, ymin: gy.min, ymax: gy.max, gy: gy.step, pts: [], curve: a.map((v, i) => [i + 1, v]), curve2: b.map((v, i) => [i + 1, v]), xlab: 'Dönem', ylab: 'Endeks', aria: 'İki bağımsız serinin zaman grafiği' });
      const pts = a.map((v, i) => [v, b[i]]); const o = E.ols(pts); const ex = eksen(pts, 0.08);
      sac.ciz(Object.assign({}, ex, { pts, r: 3, line: { b0: o.b0, b1: o.b1 }, xlab: 'Seri A', ylab: 'Seri B', aria: 'Seri A ve Seri B saçılımı' }));
      $(el, '#sh-r2').textContent = fd(o.r2, 2); $(el, '#sh-ad').textContent = `Bu seriler “${ad[0]}” (A) ve “${ad[1]}” (B) olsaydı, bir gazete R² = ${fd(o.r2, 2)} bulgusuyla ilginç bir başlık atabilirdi. Oysa ikisi birbirinden bağımsız üretildi.`;
      gor.kontrol({ tur: 'b', r2: o.r2 });
    };
    const yuz = () => {
      const ry = [], rd = []; for (let k = 0; k < 100; k++) { ry.push(r2s(yuru(100), yuru(100))); rd.push(r2s(duragan(100), duragan(100))); }
      const pay = a => f(a.filter(v => v > 0.3).length, 0);
      $(el, '#sh-hist').innerHTML = `<div class="lab-izgara"><div class="mini"><p class="mini-bas">100 rassal yürüyüş çifti: R² dağılımı. R² > 0,3 olan çift: ${pay(ry)}</p>${E.histogram(ry, 0, 1, 20)}</div><div class="mini"><p class="mini-bas">100 durağan (trendsiz) seri çifti: R² dağılımı. R² > 0,3 olan çift: ${pay(rd)}</p>${E.histogram(rd, 0, 1, 20)}</div></div>`;
      cokYapildi = true; gor.kontrol(null);
    };
    E.bagla(fig, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, pts: [] }); E.bagla(zam, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, pts: [] }); E.bagla(sac, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, pts: [] });
    $(el, '#sh-bant').onclick = e => { bant = !bant; e.target.setAttribute('aria-pressed', bant); cizA(); };
    $(el, '#sh-yeni').onclick = () => { veriA(); cizA(); };
    cikis(el, 'sh-c', f(c, 0)); cikis(el, 'sh-g', '± ' + fd(gen, 1));
    $(el, '#sh-c').oninput = e => { c = +e.target.value; cikis(el, 'sh-c', f(c, 0)); if (!bant) { bant = true; $(el, '#sh-bant').setAttribute('aria-pressed', 'true'); } cizA(); };
    $(el, '#sh-g').oninput = e => { gen = +e.target.value; cikis(el, 'sh-g', '± ' + fd(gen, 1)); if (!bant) { bant = true; $(el, '#sh-bant').setAttribute('aria-pressed', 'true'); } cizA(); };
    $(el, '#sh-cift').onclick = cift; $(el, '#sh-100').onclick = yuz;
    tahminKutusu($(el, '#sh-tah'), 'Birbirinden tamamen bağımsız ama ikisi de zamanla başıboş kayan iki seriyi regresyona sokarsanız R² genellikle nasıl çıkar?', ['Sıfıra çok yakın', 'Sıklıkla belirgin biçimde yüksek', 'Her zaman tam 1'], 1,
      'Trendli seriler zamanla bir yöne kayar. İki seri aynı dönemde birlikte yükselirse ya da biri yükselirken öteki düşerse güçlü bir ilişki görünür; gerçekte hiçbir bağ yoktur. Durağan seriler için bu olmaz. 100 çift üretip iki histogramı karşılaştırın.');
    veriA(); cizA(); cift();
  }

  /* ================= 17. FONKSİYONEL BİÇİM ================= */
  const BICIM_V = [
    { X: 'Deneyim (yıl)', Y: 'Aylık ücret (bin ₺)', bir: 'çalışan', xr: [1, 40], g: x => 8 + 0.9 * x - 0.018 * x * x + 1.2 * E.normal(), d: 1, ger: 'karesel', not: 'Ücret deneyimle önce hızlı artar, yaklaşık 25 yıldan sonra düşmeye başlar. Kare terimi bu tepeyi yakalar.' },
    { X: 'Kişi başına gelir (bin dolar)', Y: 'Doğuşta beklenen yaşam süresi (yıl)', bir: 'ülke', xr: [1, 80], g: x => 50 + 6 * Math.log(x) + 1.5 * E.normal(), d: 1, ger: 'duzeylog', not: 'Gelirin her yüzde 1’lik artışı yaşam süresini aynı miktarda uzatır: yoksul ülkede 1.000 dolar çok şey değiştirir, zengin ülkede az.' },
    { X: 'Fonun yaşı (yıl)', Y: 'Fon büyüklüğü (milyon ₺)', bir: 'yatırım fonu', xr: [1, 20], g: x => Math.exp(2 + 0.15 * x + 0.25 * E.normal()), d: 1, ger: 'logduzey', not: 'Fon her yıl aşağı yukarı sabit bir yüzdeyle büyür: bileşik büyüme. Büyüklüğün logaritması yaşla doğrusal artar.' },
    { X: 'Aylık elektrik tüketimi (kWh)', Y: 'Elektrik faturası (₺)', bir: 'hane', xr: [50, 400], g: x => 60 + 2.4 * x + 40 * E.normal(), d: 0, ger: 'dogrusal', not: 'Her kilovatsaat aynı fiyattan faturalanır; ilişki düz bir doğrudur. Daha karmaşık bir biçim gereksizdir.' }
  ];
  const MODEL = [
    { id: 'dogrusal', ad: 'Doğrusal', den: 'Y = b₀ + b₁X', X: x => [1, x], ly: false },
    { id: 'karesel', ad: 'Karesel', den: 'Y = b₀ + b₁X + b₂X²', X: x => [1, x, x * x], ly: false },
    { id: 'duzeylog', ad: 'Düzey-log', den: 'Y = b₀ + b₁ ln X', X: x => [1, Math.log(x)], ly: false },
    { id: 'logduzey', ad: 'Log-düzey', den: 'ln Y = b₀ + b₁X', X: x => [1, x], ly: true },
    { id: 'loglog', ad: 'Log-log', den: 'ln Y = b₀ + b₁ ln X', X: x => [1, Math.log(x)], ly: true }];
  function labBicim(el, onceki) {
    const vi = pick(BICIM_V.map((_, i) => i).filter(i => i !== onceki)); const V = BICIM_V[vi]; const N = 50;
    const D = []; for (let i = 0; i < N; i++) { const x = rnd(V.xr[0] + (V.xr[1] - V.xr[0]) * Math.random(), 1); D.push([x, rnd(V.g(x), V.d + 1)]); }
    D.sort((a, b) => a[0] - b[0]);
    let mi = 0; const denendi = new Map(); let tahminTamam = false;
    el.innerHTML = `<div class="lab-giris"><h2>Fonksiyonel biçim</h2><p class="veri-bas"><b>Veri seti:</b> ${N} ${V.bir}. <b>${esc(V.Y)}</b> bağımlı, <b>${esc(low(V.X))}</b> açıklayıcı değişkendir. Veriyi üreten gerçek biçim gizlidir.</p><p>Bir model seçin. Kesikli eğri modelin tahminidir; alttaki küçük grafik kalıntıları gösterir. Kalıntılarda bir desen (kavis, huni) görüyorsanız biçim yanlıştır. R², karşılaştırılabilsin diye her modelde Y’nin kendi birimiyle hesaplanır.</p></div>
      <div class="secim-dug" id="bc-sec">${MODEL.map((m, i) => `<button type="button" data-i="${i}">${m.ad}: ${m.den}</button>`).join('')}</div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="bc-fig"></div>${lejant([['nokta', 'Gözlemler'], ['egri2', 'Seçilen modelin tahmini']])}<div class="mini"><p class="mini-bas">Kalıntılar (Y − Ŷ) ve X</p><div class="fig kucuk" id="bc-kal"></div></div></div>
      <div class="lab-sag"><div class="sayac"><div><span>R² (Y’nin kendi biriminde)</span><b id="bc-r2"></b></div></div><p class="denklem" id="bc-den"></p><p class="vurgu" id="bc-yorum"></p><h3>Denediğiniz modeller</h3><div class="tblwrap" id="bc-tab"></div></div></div>
      <p><b>Sizce veriyi üreten gerçek biçim hangisi?</b></p><div class="secim-dug" id="bc-tah">${MODEL.map((m, i) => `<button type="button" data-i="${i}">${m.ad}</button>`).join('')}</div><p class="tahmin-not" id="bc-tnot" hidden></p>
      <div class="dugmeler"><button type="button" id="bc-yeni">Başka bir veri seti</button></div><h3>Görevler</h3><div id="bc-gor"></div><div id="bc-ptah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Doğrusal regresyon katsayılarda doğrusaldır, değişkenlerde değil: logaritma ve kare terimleriyle eğri ilişkiler de sıradan en küçük kareler ile tahmin edilir. Doğru biçim, kalıntılarda desen bırakmayan biçimdir. Katsayının yorumu biçime göre değişir: düzey-logda X yüzde 1 artınca Y yaklaşık b₁/100 birim, log-düzeyde X bir birim artınca Y yaklaşık yüzde 100 × b₁, log-logda X yüzde 1 artınca Y yaklaşık yüzde b₁ değişir (esneklik).</div>`;
    const fig = $(el, '#bc-fig'), kal = $(el, '#bc-kal'); const AX = eksen(D, 0.05); AX.xmin = Math.max(0, AX.xmin); AX.ymin = Math.max(0, AX.ymin);
    const gor = gorevler($(el, '#bc-gor'), [
      { t: 'En az üç farklı model deneyin ve R² değerlerini karşılaştırın.', ok: () => denendi.size >= 3 },
      { t: 'Kalıntılarda desen bırakmayan modeli bulun.', ok: () => MODEL[mi].id === V.ger },
      { t: 'Gerçek biçimi tahmin edin ve doğru bilin.', ok: () => tahminTamam }
    ]);
    const uydur = M => {
      const o = olsK(D.map(([x]) => M.X(x)), D.map(([, y]) => M.ly ? Math.log(y) : y)); const tah = x => { const l = sum(M.X(x).map((v, j) => v * o.b[j])); return M.ly ? Math.exp(l) : l; };
      const yh = D.map(([x]) => tah(x)); const my = mean(D.map(p => p[1])); const r2 = 1 - sum(D.map(([, y], i) => (y - yh[i]) ** 2)) / sum(D.map(([, y]) => (y - my) ** 2));
      return { b: o.b, tah, yh, r2 };
    };
    const parca = t => { const m = t.match(/^(.*) \((.*)\)$/); return m ? [m[1], m[2]] : [t, 'birim']; };
    const [xa, xb] = parca(V.X), [ya, yb] = parca(V.Y); const yA = low(ya);
    const yorum = (M, b) => {
      if (M.id === 'dogrusal') return `${xa} 1 ${xb} artınca ${yA} ortalamada ${fd(b[1], 3)} ${yb} değişir.`;
      if (M.id === 'karesel') { const tp = -b[1] / (2 * b[2]); return `Eğim X’e bağlıdır: b₁ + 2b₂X. ${b[2] < 0 ? 'Tepe' : 'Dip'} noktası: ${low(xa)} = ${fd(tp, 1)} ${xb}${tp < V.xr[0] || tp > V.xr[1] ? ' (veri aralığının dışında)' : ''}.`; }
      if (M.id === 'duzeylog') return `${xa} yüzde 1 artınca ${yA} yaklaşık b₁ / 100 = ${fd(b[1] / 100, 3)} ${yb} değişir.`;
      if (M.id === 'logduzey') return `${xa} 1 ${xb} artınca ${yA} yaklaşık yüzde 100 × b₁ = ${fd(100 * b[1], 1)} değişir.`;
      return `${xa} yüzde 1 artınca ${yA} yaklaşık yüzde ${fd(b[1], 2)} değişir (esneklik).`;
    };
    const ciz = () => {
      const M = MODEL[mi]; const u = uydur(M); denendi.set(M.id, u.r2);
      const egri = []; for (let i = 0; i <= 80; i++) { const x = V.xr[0] + (V.xr[1] - V.xr[0]) * i / 80; egri.push([x, u.tah(x)]); }
      fig.ciz(Object.assign({}, AX, { pts: D, curve2: egri, xlab: V.X, ylab: V.Y, r: 4, aria: 'Gözlemler ve seçilen modelin eğrisi' }));
      const res = D.map(([x, y], i) => [x, y - u.yh[i]]); const mr = Math.max(...res.map(p => Math.abs(p[1]))) * 1.15; const gy = E.guzel(-mr, mr, 4);
      kal.ciz({ xmin: AX.xmin, xmax: AX.xmax, gx: AX.gx, ymin: gy.min, ymax: gy.max, gy: gy.step, pts: res, line: { b0: 0, b1: 0 }, r: 3.5, yukseklik: 200, aria: 'Kalıntı grafiği' });
      const kats = u.b.map((v, j) => `b${'₀₁₂'[j]} = ${fd(v, Math.abs(v) < 0.1 ? 4 : 3)}`).join(', ');
      $(el, '#bc-r2').textContent = fd(u.r2, 3); $(el, '#bc-den').textContent = `${M.ad}: ${M.den}; ${kats}`; $(el, '#bc-yorum').textContent = yorum(M, u.b);
      const best = Math.max(...denendi.values());
      $(el, '#bc-tab').innerHTML = `<table class="t model-tablo"><tr><th>Model</th><th>R²</th></tr>${MODEL.filter(m => denendi.has(m.id)).map(m => `<tr><td class="l">${m.ad}</td><td${denendi.get(m.id) === best ? ' class="iyi"' : ''}>${fd(denendi.get(m.id), 3)}</td></tr>`).join('')}</table>`;
      $(el, '#bc-sec').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === mi));
      gor.kontrol();
    };
    E.bagla(fig, Object.assign({}, AX, { pts: [] })); E.bagla(kal, { xmin: 0, xmax: 1, ymin: -1, ymax: 1, pts: [], yukseklik: 200 });
    $(el, '#bc-sec').querySelectorAll('button').forEach((b, i) => b.onclick = () => { mi = i; ciz(); });
    $(el, '#bc-tah').querySelectorAll('button').forEach((b, i) => b.onclick = () => {
      if (tahminTamam) return; const ok = MODEL[i].id === V.ger; b.setAttribute('aria-pressed', 'true');
      const n = $(el, '#bc-tnot'); n.hidden = false;
      if (ok) { tahminTamam = true; $(el, `#bc-tah [data-i="${i}"]`).classList.add('dogru'); n.innerHTML = `<b>Doğru.</b> ${V.not}`; }
      else n.innerHTML = `<b>Olmadı.</b> ${MODEL[i].ad} modelin kalıntılarına bakın: desen kalıyor mu? Başka bir model deneyip yeniden tahmin edin.`;
      gor.kontrol();
    });
    $(el, '#bc-yeni').onclick = () => labBicim(el, vi);
    tahminKutusu($(el, '#bc-ptah'), 'Gerçek ilişki eğriyken doğrusal bir model kurarsanız kalıntı grafiği nasıl görünür?', ['Sıfır çevresinde rastgele dağılır', 'Bir desen gösterir: bir bölgede hep artı, başka bir bölgede hep eksi', 'Bütün kalıntılar sıfır olur'], 1,
      'Doğru eğriyi izleyemez: eğrinin doğrunun üstünde kaldığı bölgede kalıntılar hep artı, altında kaldığı bölgede hep eksi olur. Kalıntı grafiğindeki bu kavis, biçimin yanlış olduğunun en açık işaretidir.');
    ciz();
  }

  E.LAB.push(
    { id: 'veriturleri', ad: 'Veri türü atölyesi', kisa: 'Tabloyu boyayın: panel mi, havuzlanmış yatay kesit mi? Değişkenleri sınıflandırın.', kur: labVeriTuru },
    { id: 'korelasyon', ad: 'Korelasyon tahmin oyunu', kisa: 'Saçılıma bakıp r’yi tahmin edin; on turda gözünüzü ayarlayın.', kur: labKorelasyon },
    { id: 'aykiri', ad: 'Aykırı ve etkili gözlem', kisa: 'Tek bir noktayı sürükleyin; doğru ve R² nasıl değişir?', kur: labAykiri },
    { id: 'ornekleme', ad: 'Örneklem dağılımı ve sapmasızlık', kisa: 'Yüzlerce örneklem çekin: β̂ nerede toplanır, ne kadar dağılır?', kur: labOrneklem },
    { id: 'r2ekle', ad: 'Değişken ekle, R²’yi izle', kisa: 'İlgisiz değişken ekleyince R² ve düzeltilmiş R² ne yapar?', kur: labR2Ekle },
    { id: 'kismi', ad: 'Diğerleri sabitken', kisa: 'Deneyimi sabit tutun: eğitimin ücrete etkisi neden büyüyor?', kur: labKismi },
    { id: 'beta', ad: 'Piyasa modeli ve beta', kisa: 'Beta, R² ve sistematik risk: özel risk neyi değiştirir?', kur: labBeta },
    { id: 'sahte', ad: 'Korelasyon nedensellik değildir', kisa: 'Ortak neden ve bağımsız iki trendli seri arasındaki sahte ilişki.', kur: labSahte },
    { id: 'bicim', ad: 'Fonksiyonel biçim', kisa: 'Gizli biçimi bulun: doğrusal, karesel, logaritmik?', kur: el => labBicim(el) }
  );
  E.LAB2 = { olsK, duzR2, kor, tablo, surukle2 };
})(window.E);
