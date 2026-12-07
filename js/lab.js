/* Laboratuvarlar: her biri adı konmuş bir veri seti, görünür bir tablo,
   sürüklenebilir ya da kaydırılabilir bir çizim ve önce tahmin isteyen sorular içerir. */
(function (E) {
  "use strict";
  const { pick, shuffle, sum, mean, rnd, f, fd, low, up, esc } = E;

  /* ---------- ortak parçalar ---------- */
  const h = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
  const $ = (el, s) => el.querySelector(s);
  const lejant = items => `<div class="legend">${items.map(([k, t]) => `<span><i class="sw sw-${k}"></i>${t}</span>`).join('')}</div>`;
  const ondalik = c => c.es >= 5 ? 0 : c.es >= 0.5 ? 1 : 2;

  // Gerçekçi gürültülü veri: n gözlem, açıklayıcı değişken bağlamın aralığında
  function labVeri(n, kosul) {
    const ad = E.CTX.filter(c => c.pos && (!kosul || typeof kosul !== 'function' || kosul(c)));
    for (let t = 0; t < 200; t++) {
      const c = pick(ad); const b1 = pick(c.b1), b0 = pick(c.b0);
      const grid = []; for (let v = c.xr[0]; v <= c.xr[1] + 1e-9; v += c.xr[2]) grid.push(rnd(v, 6));
      if (grid.length < 4) continue;
      const xs = []; for (let i = 0; i < n; i++) xs.push(pick(grid));
      xs.sort((a, b) => a - b);
      const sx = Math.sqrt(mean(xs.map(x => (x - mean(xs)) ** 2))); if (!sx) continue;
      const sd = Math.abs(b1) * sx * pick([0.45, 0.55, 0.7]);
      const d = ondalik(c);
      const ys = xs.map(x => rnd(b0 + b1 * x + E.normal() * sd, d));
      if (Math.min(...ys) <= 0) continue;
      // okunaklı birim: değerler 1 ile 2000 arasında kalsın
      const ceza = v => v < 1 ? 10 : v > 2000 ? Math.log10(v / 2000) + 1 : 0;
      const ymx = Math.max(...ys.map(Math.abs)), xmx = Math.max(...xs.map(Math.abs));
      const ux = kosul && kosul.sabit ? c.x.u[0] : c.x.u.slice().sort((a, b) => ceza(xmx / a[1]) - ceza(xmx / b[1]))[0];
      const uy = kosul && kosul.sabit ? c.y.u[0] : c.y.u.slice().sort((a, b) => ceza(ymx / a[1]) - ceza(ymx / b[1]))[0];
      const dd = Math.max(0, Math.min(4, d + Math.round(Math.log10(uy[1]))));
      const pts = xs.map((x, i) => [rnd(x / ux[1], 6), rnd(ys[i] / uy[1], dd)]); const o = E.ols(pts);
      if (o.r2 < 0.4 || o.r2 > 0.93 || Math.sign(o.b1) !== Math.sign(b1)) continue;
      return { c, pts, o, d: dd, X: c.x.ad, Y: c.y.ad, ux: ux[0], uy: uy[0] };
    }
  }
  function eksen(pts, pay = 0.12) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const ax = E.guzel(Math.min(...xs) - (Math.max(...xs) - Math.min(...xs)) * pay, Math.max(...xs) + (Math.max(...xs) - Math.min(...xs)) * pay, 7);
    const ry = Math.max(...ys) - Math.min(...ys);
    const ay = E.guzel(Math.min(...ys) - ry * 0.35, Math.max(...ys) + ry * 0.35, 6);
    return { xmin: ax.min, xmax: ax.max, gx: ax.step, ymin: ay.min, ymax: ay.max, gy: ay.step };
  }
  function veriAciklama(v) {
    const c = v.c; const cer = c.cer[0];
    return `<p class="veri-bas"><b>Veri seti:</b> ${esc(up(cer.t))} içinden rastgele ${v.pts.length} ${c.birim}. <b>${esc(v.Y)}</b> (${esc(v.uy)}) bağımlı, <b>${esc(low(v.X))}</b> (${esc(v.ux)}) açıklayıcı değişkendir.</p>`;
  }
  // Önce tahmin: seçenekli küçük soru, cevaptan sonra açıklama ve isteğe bağlı devam
  function tahminKutusu(el, soru, secenekler, dogru, aciklama, sonra) {
    const kutu = h(`<div class="tahmin"><p class="tahmin-soru"><b>Önce tahmin edin.</b> ${soru}</p><div class="tahmin-sec">${secenekler.map((s, i) => `<button type="button" data-i="${i}"><span class="kabarcik">${'ABCDE'[i]}</span>${s}</button>`).join('')}</div><p class="tahmin-not" hidden></p></div>`);
    el.appendChild(kutu);
    kutu.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (kutu.dataset.bitti) return; kutu.dataset.bitti = 1;
      const i = +b.dataset.i;
      kutu.querySelectorAll('button').forEach((x, j) => { if (j === dogru) x.classList.add('dogru'); else if (j === i) x.classList.add('yanlis'); x.disabled = true; });
      const n = $(kutu, '.tahmin-not'); n.hidden = false; n.innerHTML = (i === dogru ? '<b>Doğru tahmin.</b> ' : '<b>Tahmininiz tutmadı.</b> ') + aciklama;
      if (sonra) sonra(i === dogru);
    });
    return kutu;
  }
  // Görev listesi
  function gorevler(el, liste) {
    const ul = h(`<ol class="gorevler"></ol>`); el.appendChild(ul); const yap = liste.map(() => false);
    const ciz = () => { ul.innerHTML = liste.map((g, i) => `<li class="${yap[i] ? 'tamam' : ''}">${g.t}</li>`).join(''); };
    ciz();
    return { kontrol(...a) { let deg = false; liste.forEach((g, i) => { if (!yap[i] && g.ok(...a)) { yap[i] = true; deg = true; } }); if (deg) ciz(); } };
  }
  // Yatay çubuk ölçer
  const olcer = (ad, v, max, cls, d = 2) => `<div class="olcer"><span>${ad}</span><div class="ray"><div class="dolgu ${cls}" style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></div></div><span class="deger">${f(v, d)}</span></div>`;
  // Çizim üzerinde dikey sürükleme: hedefleri (x, y) olarak al, seçileni güncelle
  function surukle(fig, hedefler, guncelle) {
    let aktif = -1;
    fig.style.touchAction = 'none';
    fig.addEventListener('pointerdown', ev => {
      const { px, py, P } = E.konum(fig, ev); if (!P) return;
      let best = -1, bd = 26;
      hedefler().forEach(([x, y], i) => { const dd = Math.hypot(P.X(x) - px, P.Y(y) - py); if (dd < bd) { bd = dd; best = i; } });
      if (best >= 0) { aktif = best; fig.setPointerCapture(ev.pointerId); fig.classList.add('suruklen'); ev.preventDefault(); }
    });
    fig.addEventListener('pointermove', ev => { if (aktif < 0) return; const { py, P } = E.konum(fig, ev); const o = fig._o; guncelle(aktif, Math.max(o.ymin, Math.min(o.ymax, P.yinv(py)))); });
    const bit = () => { aktif = -1; fig.classList.remove('suruklen'); };
    fig.addEventListener('pointerup', bit); fig.addEventListener('pointercancel', bit);
  }
  const kaydirici = (id, ad, min, max, adim, deger) => `<label class="kaydir" for="${id}"><span>${ad}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${adim}" value="${deger}"><output id="${id}-o"></output></label>`;

  /* ================= 1. EN KÜÇÜK KARELER ================= */
  function labEkk(el) {
    const v = labVeri(8); const o = v.o; const ax = eksen(v.pts); const d = v.d;
    const sx = Math.sqrt(o.sxx / o.n), sy = Math.sqrt(o.tkt / o.n);
    const bMax = Math.abs(o.b1) * 3 + sy / sx, bMin = -bMax;
    let a = o.my + (ax.ymax - ax.ymin) * 0.18, b = 0; // doğru: Ŷ = a + b (X − X̄)
    let kare = true, hayalet = false;
    const xL = ax.xmin + (ax.xmax - ax.xmin) * 0.15, xR = ax.xmin + (ax.xmax - ax.xmin) * 0.85;
    el.innerHTML = `<div class="lab-giris"><h2>En küçük kareler laboratuvarı</h2>${veriAciklama(v)}<p>Doğruyu iki kare tutamaktan sürükleyerek ya da kaydırıcılarla kendiniz yerleştirin. Kırmızımsı kareler kalıntıların kareleridir; alanlarının toplamı KKT’dir. Amacınız bu toplamı en küçük yapmak.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="ekk-fig"></div>${lejant([['nokta', 'Gözlemler'], ['dogru', 'Sizin doğrunuz'], ['hayalet', 'Sıradan en küçük kareler doğrusu'], ['kare', 'Kalıntı kareleri'], ['ortnok', '(X̄, Ȳ)']])}
        ${kaydirici('ekk-a', `X̄ noktasındaki yükseklik`, rnd(ax.ymin, 6), rnd(ax.ymax, 6), (ax.ymax - ax.ymin) / 400, a)}
        ${kaydirici('ekk-b', 'Eğim', rnd(bMin, 6), rnd(bMax, 6), (bMax - bMin) / 400, b)}
        <div class="dugmeler"><button type="button" id="ekk-h" aria-pressed="false">Sıradan en küçük kareler doğrusunu göster</button><button type="button" id="ekk-k" aria-pressed="true">Kareleri gizle</button><button type="button" id="ekk-y">Yeni veri</button></div></div>
        <div class="lab-sag"><div class="sayac"><div><span>Sizin KKT</span><b id="ekk-kkt"></b></div><div><span>En küçük KKT</span><b id="ekk-min">?</b></div><div><span>Σû</span><b id="ekk-su"></b></div></div>
        <div id="ekk-cubuk"></div><p class="denklem" id="ekk-den"></p><div class="mini"><p class="mini-bas">Eğri: doğru (X̄, Ȳ) noktasından geçerken eğime göre KKT. Nokta: sizin doğrunuzun KKT’si; doğrunuz bu noktadan geçmiyorsa eğrinin üstünde kalır.</p><div class="fig kucuk" id="ekk-par"></div></div></div></div>
      <h3>Veri ve sizin doğrunuzun kalıntıları</h3><div class="tblwrap" id="ekk-tab"></div><h3>Görevler</h3><div id="ekk-gor"></div><div id="ekk-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Sıradan en küçük kareler, kare alanlarının toplamını en küçük yapan tek doğruyu bulur. Bu doğru ortalamalar noktasından (X̄, Ȳ) geçer. Ortalamalar noktasından geçen her doğruda Σû = 0 olur; yani kalıntı toplamının sıfır olması tek başına en iyi doğruyu belirlemez. Sağdaki eğri bunu gösterir: doğru (X̄, Ȳ) noktasından geçerken KKT eğime göre bir parabol çizer ve en alt noktası sıradan en küçük kareler eğimidir.</div>`;
    const fig = $(el, '#ekk-fig'), par = $(el, '#ekk-par');
    const egri = []; for (let i = 0; i <= 60; i++) { const bb = bMin + (bMax - bMin) * i / 60; egri.push([bb, E.kkt(v.pts, o.my - bb * o.mx, bb)]); }
    const pm = Math.max(...egri.map(p => p[1])); const pa = E.guzel(0, pm, 4); const pb = E.guzel(bMin, bMax, 4);
    const gor = gorevler($(el, '#ekk-gor'), [
      { t: 'Doğrunuzun KKT’sini en küçük değerin yüzde 10 yakınına indirin.', ok: k => k <= o.kkt * 1.1 },
      { t: 'Kalıntıların toplamını (Σû) sıfıra getirin ama KKT en küçük değerin iki katından büyük kalsın. Bu nasıl mümkün olur?', ok: (k, su) => Math.abs(su) < sy * 0.08 * o.n && k > 2 * o.kkt },
      { t: 'Sıradan en küçük kareler doğrusunu açıp sizinkiyle karşılaştırın.', ok: () => hayalet },
      { t: 'Doğruyu tam ortalamalar noktasından geçirip yalnız eğimi değiştirin; sağdaki parabolde en alt noktayı bulun.', ok: k => Math.abs(a - o.my) < sy * 0.03 && k <= o.kkt * 1.02 }
    ]);
    const ciz = () => {
      const b0 = a - b * o.mx; const L = { b0, b1: b };
      const yh = v.pts.map(([x]) => b0 + b * x); const u = v.pts.map(([, y], i) => y - yh[i]);
      const kk = sum(u.map(z => z * z)), su = sum(u);
      fig.ciz(Object.assign({}, ax, { pts: v.pts, line: L, squares: kare, ghost: hayalet ? { b0: o.b0, b1: o.b1 } : null, handles: [xL, xR], marks: [{ x: o.mx, y: o.my, cls: 'ortnok', r: 5 }], xlab: `${v.X} (${v.ux})`, ylab: `${v.Y} (${v.uy})`, aria: 'Sürüklenebilir regresyon doğrusu' }));
      par.ciz({ xmin: pb.min, xmax: pb.max, gx: pb.step, ymin: 0, ymax: pa.max, gy: pa.step, pts: [[b, Math.min(kk, pa.max)]], curve: egri, xlab: 'Eğim', ylab: 'KKT', r: 5, yukseklik: 170, ySayiYok: true, vline: hayalet ? o.b1 : null });
      $(el, '#ekk-kkt').textContent = f(kk, 2); $(el, '#ekk-su').textContent = f(su, 2);
      $(el, '#ekk-min').textContent = hayalet ? f(o.kkt, 2) : '?';
      const mx = Math.max(kk, o.tkt);
      $(el, '#ekk-cubuk').innerHTML = olcer('Sizin KKT', kk, mx, 'kal') + (hayalet ? olcer('En küçük KKT', o.kkt, mx, 'acik') : '') + olcer('TKT (yatay doğru Ȳ)', o.tkt, mx, 'top');
      $(el, '#ekk-den').innerHTML = `Sizin doğrunuz: <span class="f">Ŷ = ${E.neg(b0, 3)} ${E.sg(b)} ${f(Math.abs(b), 4)} · X</span>` + (hayalet ? `<br>Sıradan en küçük kareler: <span class="f">Ŷ = ${E.neg(o.b0, 3)} ${E.sg(o.b1)} ${f(Math.abs(o.b1), 4)} · X</span>` : '');
      $(el, '#ekk-tab').innerHTML = `<table class="t"><tr><th>${up(v.c.birim)}</th><th>${esc(v.X)} (X)</th><th>${esc(v.Y)} (Y)</th><th>Ŷ</th><th>û = Y − Ŷ</th><th>û²</th></tr>${v.pts.map(([x, y], i) => `<tr><td>${i + 1}</td><td>${f(x, 4)}</td><td>${f(y, d)}</td><td>${f(yh[i], 2)}</td><td>${f(u[i], 2)}</td><td>${f(u[i] ** 2, 2)}</td></tr>`).join('')}<tr class="sum"><td>Toplam</td><td>${f(sum(v.pts.map(p => p[0])), 4)}</td><td>${f(sum(v.pts.map(p => p[1])), d)}</td><td></td><td>${f(su, 2)}</td><td>${f(kk, 2)}</td></tr></table>`;
      $(el, '#ekk-a').value = a; $(el, '#ekk-b').value = b; $(el, '#ekk-a-o').textContent = f(a, 3); $(el, '#ekk-b-o').textContent = f(b, 4);
      gor.kontrol(kk, su);
    };
    E.bagla(fig, Object.assign({}, ax, { pts: v.pts })); E.bagla(par, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, pts: [], yukseklik: 170 });
    surukle(fig, () => { const b0 = a - b * o.mx; return [[xL, b0 + b * xL], [xR, b0 + b * xR]]; }, (i, y) => {
      const b0 = a - b * o.mx; let yL = b0 + b * xL, yR = b0 + b * xR; if (i === 0) yL = y; else yR = y;
      b = Math.max(bMin, Math.min(bMax, (yR - yL) / (xR - xL))); a = yL + b * (o.mx - xL); ciz();
    });
    $(el, '#ekk-a').oninput = e => { a = +e.target.value; ciz(); };
    $(el, '#ekk-b').oninput = e => { b = +e.target.value; ciz(); };
    $(el, '#ekk-h').onclick = e => { hayalet = !hayalet; e.target.setAttribute('aria-pressed', hayalet); e.target.textContent = hayalet ? 'Sıradan en küçük kareler doğrusunu gizle' : 'Sıradan en küçük kareler doğrusunu göster'; ciz(); };
    $(el, '#ekk-k').onclick = e => { kare = !kare; e.target.setAttribute('aria-pressed', kare); e.target.textContent = kare ? 'Kareleri gizle' : 'Kareleri göster'; ciz(); };
    $(el, '#ekk-y').onclick = () => labEkk(el);
    const enUc = v.pts.length - 1;
    tahminKutusu($(el, '#ekk-tah'), `En sağdaki ${v.c.birim} (${f(v.pts[enUc][0], 4)} ${esc(v.ux)}) gerçekte çok daha yüksek bir ${low(v.Y)} değerine sahip olsaydı, sıradan en küçük kareler doğrusu ne olurdu?`,
      ['Değişmezdi; tek gözlem doğruyu etkilemez.', 'Sağ ucu yukarı kalkar, eğim artardı.', 'Bütün doğru yukarı kayar ama eğim aynı kalırdı.', 'Eğim azalırdı.'], 1,
      'Kalıntı kare alınarak toplandığı için uçtaki büyük bir sapma çok ağır cezalandırılır; doğru o gözleme doğru döner. Sıradan en küçük kareler uç değerlere duyarlıdır. Bir gözlemi sürükleyerek deneyebileceğiniz yer R² laboratuvarıdır.');
    ciz();
  }

  /* ================= 2. R² ================= */
  function labR2(el) {
    const v = labVeri(10); const o0 = v.o; const ax = eksen(v.pts, 0.1); const d = v.d;
    // kalıntıları doğruya göre ölçekle: doğru sabit kalır
    const e0 = v.pts.map(([x, y]) => y - o0.b0 - o0.b1 * x);
    let k = 1, pts = v.pts.map(p => p.slice()), elle = false;
    el.innerHTML = `<div class="lab-giris"><h2>Belirlilik katsayısı (R²) laboratuvarı</h2>${veriAciklama(v)}<p>Kaydırıcı bütün gözlemleri doğruya yaklaştırır ya da uzaklaştırır. Bir gözlemi tutup yukarı aşağı da sürükleyebilirsiniz.</p></div>
      <div id="r2-tah"></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="r2-fig"></div>${lejant([['nokta', 'Gözlemler'], ['dogru', 'Sıradan en küçük kareler doğrusu'], ['ort', 'Ȳ'], ['kal', 'Kalıntılar']])}${kaydirici('r2-k', 'Gözlemlerin doğruya uzaklığı', 0, 2.5, 0.01, 1)}<div class="dugmeler"><button type="button" id="r2-s">Başa dön</button><button type="button" id="r2-y">Yeni veri</button></div></div>
      <div class="lab-sag"><div class="sayac"><div><span>R²</span><b id="r2-r2"></b></div><div><span>r</span><b id="r2-r"></b></div><div><span>Eğim</span><b id="r2-b"></b></div></div><div id="r2-olc"></div><p class="denklem">R² = AKT / TKT = 1 − KKT / TKT</p></div></div>
      <h3>Veri</h3><div class="tblwrap" id="r2-tab"></div><h3>Görevler</h3><div id="r2-gor"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Gözlemler doğruya yaklaştıkça kalıntılar kısalır, KKT küçülür. TKT = AKT + KKT olduğundan AKT’nin payı, yani R², büyür. Hepsi doğrunun üzerine oturunca KKT = 0 ve R² = 1 olur. Kaydırıcı eğimi değiştirmez; R² ile eğim ayrı şeyler anlatır.</div>`;
    const fig = $(el, '#r2-fig');
    const gor = gorevler($(el, '#r2-gor'), [
      { t: 'R²’yi 0,95’in üzerine çıkarın.', ok: o => o.r2 > 0.95 },
      { t: 'R²’yi 0,20’nin altına indirin. Eğim değişti mi?', ok: o => o.r2 < 0.2 },
      { t: 'Kaydırıcıyı en sola getirin: KKT sıfır olunca R² kaç olur?', ok: o => o.kkt < 1e-9 },
      { t: 'Bir gözlemi sürükleyip doğrudan uzaklaştırın: hangi çubuk büyüyor, hangisi küçülüyor?', ok: (o, e) => e },
      { t: 'Bir gözlemi sürükleyerek eğimin işaretini değiştirmeyi deneyin. Kaç gözlemi oynatmanız gerekti?', ok: o => Math.sign(o.b1) !== Math.sign(o0.b1) }
    ]);
    const ciz = () => {
      const o = E.ols(pts);
      fig.ciz(Object.assign({}, ax, { pts, line: { b0: o.b0, b1: o.b1 }, mean: o.my, segs: { res: true }, xlab: `${v.X} (${v.ux})`, ylab: `${v.Y} (${v.uy})` }));
      const mx = Math.max(o.tkt, 1e-9);
      $(el, '#r2-olc').innerHTML = olcer('TKT', o.tkt, mx, 'top') + olcer('AKT', o.akt, mx, 'acik') + olcer('KKT', o.kkt, mx, 'kal');
      $(el, '#r2-r2').textContent = fd(o.r2, 3); $(el, '#r2-r').textContent = fd(o.r, 3); $(el, '#r2-b').textContent = f(o.b1, 4);
      $(el, '#r2-k-o').textContent = f(k, 2);
      $(el, '#r2-tab').innerHTML = `<table class="t"><tr><th>${up(v.c.birim)}</th><th>${esc(v.X)} (X)</th><th>${esc(v.Y)} (Y)</th><th>Ŷ</th><th>û</th><th>(Y − Ȳ)²</th><th>û²</th></tr>${pts.map(([x, y], i) => { const yh = o.b0 + o.b1 * x; return `<tr><td>${i + 1}</td><td>${f(x, 4)}</td><td>${f(y, d + 1)}</td><td>${f(yh, 2)}</td><td>${f(y - yh, 2)}</td><td>${f((y - o.my) ** 2, 2)}</td><td>${f((y - yh) ** 2, 2)}</td></tr>`; }).join('')}<tr class="sum"><td>Toplam</td><td></td><td></td><td></td><td>0</td><td>${f(o.tkt, 2)}</td><td>${f(o.kkt, 2)}</td></tr></table>`;
      gor.kontrol(o, elle);
    };
    E.bagla(fig, Object.assign({}, ax, { pts }));
    $(el, '#r2-k').oninput = e => { k = +e.target.value; elle = false; pts = v.pts.map(([x], i) => [x, o0.b0 + o0.b1 * x + e0[i] * k]); ciz(); };
    surukle(fig, () => pts, (i, y) => { pts[i] = [pts[i][0], y]; elle = true; ciz(); });
    $(el, '#r2-s').onclick = () => { k = 1; $(el, '#r2-k').value = 1; pts = v.pts.map(p => p.slice()); ciz(); };
    $(el, '#r2-y').onclick = () => labR2(el);
    tahminKutusu($(el, '#r2-tah'), 'Kaydırıcıyı en sola çekip bütün gözlemleri doğrunun üzerine oturtursak R² ne olur?',
      ['0 olur', '0,5 olur', '1 olur', 'Eğime bağlıdır'], 2, 'KKT = 0 olunca R² = 1 − 0 / TKT = 1. Eğimin büyüklüğü bunu değiştirmez. Şimdi kaydırıcıyla deneyin.');
    ciz();
  }

  /* ================= 3. KARELER TOPLAMI AYRIŞTIRMA ================= */
  function labKareler(el) {
    const v = labVeri(7); const o = v.o; const ax = eksen(v.pts, 0.1); const d = v.d;
    const yh = v.pts.map(([x]) => o.b0 + o.b1 * x);
    let sec = null; const goruldu = new Set();
    el.innerHTML = `<div class="lab-giris"><h2>Kareler toplamı laboratuvarı</h2>${veriAciklama(v)}<p>Bir gözleme dokunun. O gözlemin ortalamadan sapması iki parçaya ayrılır: doğrunun açıkladığı kısım ve kalıntı.</p></div>
      <div class="lab-izgara"><div class="lab-sol"><div class="fig" id="kt-fig"></div>${lejant([['top', 'Y − Ȳ (toplam sapma)'], ['acik', 'Ŷ − Ȳ (açıklanan)'], ['kal', 'Y − Ŷ (kalıntı)'], ['ort', 'Ȳ']])}</div>
      <div class="lab-sag"><div id="kt-ayr" class="ayrisim"><p class="soluk">Henüz bir gözlem seçmediniz.</p></div><div id="kt-olc"></div></div></div>
      <h3>Bütün gözlemler</h3><div class="tblwrap" id="kt-tab"></div><div id="kt-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Her gözlem için Y − Ȳ = (Ŷ − Ȳ) + (Y − Ŷ). Kareleri toplandığında çapraz terimler sıfırlanır ve TKT = AKT + KKT olur. Bir gözlemin açıklanan sapması büyük, kalıntısı küçükse o gözlem modelle iyi açıklanıyor demektir.</div>`;
    const fig = $(el, '#kt-fig');
    const ciz = () => {
      fig.ciz(Object.assign({}, ax, { pts: v.pts, line: { b0: o.b0, b1: o.b1 }, mean: o.my, segs: { tot: true, exp: true, res: true }, sel: sec, xlab: `${v.X} (${v.ux})`, ylab: `${v.Y} (${v.uy})` }));
      if (sec != null) {
        const [x, y] = v.pts[sec]; const t = y - o.my, a = yh[sec] - o.my, r = y - yh[sec];
        $(el, '#kt-ayr').innerHTML = `<p><b>${sec + 1}. ${v.c.birim}</b>: X = ${f(x, 4)}, Y = ${f(y, d)}, Ŷ = ${f(yh[sec], 2)}, Ȳ = ${f(o.my, 2)}</p><p class="f">Y − Ȳ = (Ŷ − Ȳ) + (Y − Ŷ)<br>${f(t, 2)} = ${f(a, 2)} + (${f(r, 2)})</p><p>Bu gözlemin toplam sapmasının ${Math.abs(t) > 1e-9 ? 'yüzde ' + f(Math.abs(a / t) * 100, 0) : '—'} kadarı doğru boyunca açıklanıyor.</p>`;
      }
      const mx = o.tkt; $(el, '#kt-olc').innerHTML = olcer('TKT', o.tkt, mx, 'top') + olcer('AKT', o.akt, mx, 'acik') + olcer('KKT', o.kkt, mx, 'kal') + `<p class="denklem">R² = ${f(o.akt, 2)} / ${f(o.tkt, 2)} = ${fd(o.r2, 3)}</p>`;
      $(el, '#kt-tab').innerHTML = `<table class="t"><tr><th>${up(v.c.birim)}</th><th>X</th><th>Y</th><th>Ŷ</th><th>Y − Ȳ</th><th>Ŷ − Ȳ</th><th>Y − Ŷ</th><th>(Y − Ȳ)²</th><th>(Ŷ − Ȳ)²</th><th>(Y − Ŷ)²</th></tr>${v.pts.map(([x, y], i) => `<tr class="${sec === i ? 'secili' : ''}"><td>${i + 1}</td><td>${f(x, 4)}</td><td>${f(y, d)}</td><td>${f(yh[i], 2)}</td><td>${f(y - o.my, 2)}</td><td>${f(yh[i] - o.my, 2)}</td><td>${f(y - yh[i], 2)}</td><td>${f((y - o.my) ** 2, 2)}</td><td>${f((yh[i] - o.my) ** 2, 2)}</td><td>${f((y - yh[i]) ** 2, 2)}</td></tr>`).join('')}<tr class="sum"><td>Toplam</td><td></td><td></td><td></td><td>0</td><td>0</td><td>0</td><td>${f(o.tkt, 2)}</td><td>${f(o.akt, 2)}</td><td>${f(o.kkt, 2)}</td></tr></table>`;
    };
    E.bagla(fig, Object.assign({}, ax, { pts: v.pts }));
    fig.addEventListener('click', ev => { const { px, py, P } = E.konum(fig, ev); let b = -1, bd = 30; v.pts.forEach(([x, y], i) => { const dd = Math.hypot(P.X(x) - px, P.Y(y) - py); if (dd < bd) { bd = dd; b = i; } }); if (b >= 0) { sec = b; goruldu.add(b); ciz(); } });
    const enb = v.pts.map(([, y], i) => Math.abs(y - yh[i])).reduce((m, z, i, a) => z > a[m] ? i : m, 0);
    const adaylar = shuffle([enb, ...shuffle(v.pts.map((_, i) => i).filter(i => i !== enb)).slice(0, 3)]);
    tahminKutusu($(el, '#kt-tah'), 'Grafiğe bakarak söyleyin: KKT’ye en büyük katkıyı hangi gözlem yapar?', adaylar.map(i => `${i + 1}. ${v.c.birim}`), adaylar.indexOf(enb),
      `KKT’ye katkı (Y − Ŷ)² ile ölçülür; doğruya dikey uzaklığı en büyük olan ${enb + 1}. gözlemdir. Ortalamadan uzak olmak (Y − Ȳ büyük) KKT’ye değil TKT’ye katkıdır.`, () => { sec = enb; ciz(); });
    ciz();
  }

  /* ================= 4. ÖLÇÜ BİRİMİ ================= */
  function labBirim(el) {
    const kb = c => c.x.u.length > 1 || c.y.u.length > 1; kb.sabit = true; const v = labVeri(6, kb); const c = v.c; const d = v.d;
    let ux = 0, uy = 0; let soruldu = false;
    el.innerHTML = `<div class="lab-giris"><h2>Ölçü birimi laboratuvarı</h2>${veriAciklama(v)}<p>Aynı veri farklı birimlerle ölçülürse katsayılar ve R² ne olur? Birimi değiştirmeden önce tahmininizi yapın.</p></div>
      <div id="bi-tah"></div>
      <div class="birim-sec"><label>${esc(v.X)} birimi <select id="bi-x">${c.x.u.map((u, i) => `<option value="${i}">${esc(u[0])}</option>`).join('')}</select></label><label>${esc(v.Y)} birimi <select id="bi-y">${c.y.u.map((u, i) => `<option value="${i}">${esc(u[0])}</option>`).join('')}</select></label></div>
      <div class="sayac genis"><div><span>${E.B0}</span><b id="bi-b0"></b></div><div><span>${E.B1}</span><b id="bi-b1"></b></div><div><span>R²</span><b id="bi-r2"></b></div></div>
      <p class="denklem" id="bi-den"></p><div class="tblwrap" id="bi-tab"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Açıklayıcı değişkenin birimi k kat büyürse eğim k kat büyür, sabit değişmez. Bağımlı değişkenin birimi k kat büyürse bütün katsayılar k kat küçülür. R² hiçbirinde değişmez: açıklanan oran birimden bağımsızdır.</div>`;
    const sx = $(el, '#bi-x'), sy = $(el, '#bi-y');
    const ciz = () => {
      const kx = c.x.u[ux][1], ky = c.y.u[uy][1];
      const pts = v.pts.map(([x, y]) => [x / kx, y / ky]); const o = E.ols(pts);
      $(el, '#bi-b0').textContent = f(o.b0, 6); $(el, '#bi-b1').textContent = f(o.b1, 6); $(el, '#bi-r2').textContent = fd(o.r2, 4);
      $(el, '#bi-den').innerHTML = `<span class="f">Tahmini ${low(v.Y)} = ${E.neg(o.b0, 6)} ${E.sg(o.b1)} ${f(Math.abs(o.b1), 6)} · ${low(v.X)}</span>`;
      $(el, '#bi-tab').innerHTML = `<table class="t"><tr><th>${up(c.birim)}</th><th>${esc(v.X)} (${esc(c.x.u[ux][0])})</th><th>${esc(v.Y)} (${esc(c.y.u[uy][0])})</th></tr>${pts.map(([x, y], i) => `<tr><td>${i + 1}</td><td>${f(x, 6)}</td><td>${f(y, 6)}</td></tr>`).join('')}</table>`;
    };
    const kilit = b => { sx.disabled = !b; sy.disabled = !b; };
    sx.onchange = e => { ux = +e.target.value; ciz(); }; sy.onchange = e => { uy = +e.target.value; ciz(); };
    const deg = c.x.u.length > 1 ? { ad: v.X, u0: c.x.u[0][0], u1: c.x.u[1][0], k: c.x.u[1][1] } : { ad: v.Y, u0: c.y.u[0][0], u1: c.y.u[1][0], k: c.y.u[1][1], y: true };
    const kat = deg.k >= 1 ? deg.k : 1 / deg.k;
    const buyur = deg.y ? deg.k < 1 : deg.k > 1; // eğimin büyüyüp büyümediği
    kilit(false);
    tahminKutusu($(el, '#bi-tah'), `${esc(deg.ad)} ${esc(deg.u0)} yerine ${esc(deg.u1)} ile ölçülürse eğime ve R²’ye ne olur?`,
      [`Eğim ${f(kat, 6)} kat büyür, R² değişmez.`, `Eğim ${f(kat, 6)} kat küçülür, R² değişmez.`, `Eğim ve R² ${f(kat, 6)} kat büyür.`, 'İkisi de değişmez.'], buyur ? 0 : 1,
      `${deg.y ? 'Bağımlı değişken' : 'Açıklayıcı değişken'} 1 ${esc(deg.u1)} = ${f(deg.k >= 1 ? deg.k : 1 / deg.k, 6)} ${esc(deg.k >= 1 ? deg.u0 : deg.u0)} ${deg.k >= 1 ? '' : '(ters yönde)'}. R² birimsizdir. Şimdi birim seçicileri açıldı; deneyin.`, () => { kilit(true); soruldu = true; });
    ciz();
  }

  /* ================= 5. LOGARİTMİK MODELLER ================= */
  function labLog(el) {
    const T = {
      ld: { ad: 'Log-düzey: ln(ücret) = β₀ + β₁ · eğitim', x: 'Eğitim süresi', xb: 'yıl', y: 'ücret', b: 0.08, bmin: -0.3, bmax: 0.3, dmin: 1, dmax: 10, dadim: 1, d0: 1 },
      ll: { ad: 'Log-log: ln(talep) = β₀ + β₁ · ln(fiyat)', x: 'Fiyat', xb: 'yüzde', y: 'talep', b: -1.2, bmin: -3, bmax: 3, dmin: 1, dmax: 50, dadim: 1, d0: 1 },
      dl: { ad: 'Düzey-log: satış = β₀ + β₁ · ln(reklam)', x: 'Reklam harcaması', xb: 'yüzde', y: 'satış', yb: 'adet', b: 300, bmin: -600, bmax: 600, dmin: 1, dmax: 50, dadim: 1, d0: 1 },
      dd: { ad: 'Düzey-düzey: tüketim = β₀ + β₁ · gelir', x: 'Gelir', xb: 'bin ₺', y: 'tüketim', yb: 'bin ₺', b: 0.75, bmin: -2, bmax: 2, dmin: 1, dmax: 20, dadim: 1, d0: 1 }
    };
    let tur = 'ld', b = T.ld.b, dx = 1;
    el.innerHTML = `<div class="lab-giris"><h2>Logaritmik modeller laboratuvarı</h2><p>Model türünü seçin, katsayıyı ve açıklayıcı değişkendeki değişmeyi oynatın. Yaklaşık kural ile kesin hesabın nerede ayrıştığını izleyin.</p></div>
      <div class="sekme" role="tablist">${Object.keys(T).map(k => `<button type="button" role="tab" data-k="${k}" aria-selected="${k === tur}">${T[k].ad.split(':')[0]}</button>`).join('')}</div>
      <p class="denklem" id="lg-ad"></p>${kaydirici('lg-b', 'Katsayı (β₁)', -1, 1, 0.01, 0)}${kaydirici('lg-d', 'Açıklayıcı değişkendeki artış', 1, 10, 1, 1)}
      <div class="sayac genis"><div><span>Yaklaşık kural</span><b id="lg-yak"></b></div><div><span>Kesin hesap</span><b id="lg-kes"></b></div><div><span>Fark</span><b id="lg-fark"></b></div></div>
      <p id="lg-cumle" class="vurgu"></p><div class="tblwrap" id="lg-tab"></div><div id="lg-tah"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Logaritmanın olduğu tarafta yüzde, olmayan tarafta birim konuşulur. Yaklaşık kurallar (100 · β, β / 100, β) küçük değişmeler için iyi çalışır; değişme büyüdükçe kesin hesaptan uzaklaşır. Log-düzey modelde kesin etki yüzde 100 · (e<sup>β·ΔX</sup> − 1)’dir.</div>`;
    const bI = $(el, '#lg-b'), dI = $(el, '#lg-d');
    const ayarla = () => { const t = T[tur]; bI.min = t.bmin; bI.max = t.bmax; bI.step = (t.bmax - t.bmin) / 400; bI.value = b; dI.min = t.dmin; dI.max = t.dmax; dI.step = t.dadim; dI.value = dx; };
    const ciz = () => {
      const t = T[tur]; let yak, kes, birim, cumle;
      if (tur === 'ld') { yak = 100 * b * dx; kes = 100 * (Math.exp(b * dx) - 1); birim = 'yüzde'; cumle = `${t.x} ${dx} ${t.xb} arttığında ${t.y} yaklaşık yüzde ${f(yak, 2)}, kesin olarak yüzde ${f(kes, 2)} değişir.`; }
      if (tur === 'll') { yak = b * dx; kes = 100 * (Math.pow(1 + dx / 100, b) - 1); birim = 'yüzde'; cumle = `${t.x} yüzde ${dx} arttığında ${t.y} yaklaşık yüzde ${f(yak, 2)}, kesin olarak yüzde ${f(kes, 2)} değişir.`; }
      if (tur === 'dl') { yak = b * dx / 100; kes = b * Math.log(1 + dx / 100); birim = t.yb; cumle = `${t.x} yüzde ${dx} arttığında ${t.y} yaklaşık ${f(yak, 2)} ${t.yb}, kesin olarak ${f(kes, 2)} ${t.yb} değişir.`; }
      if (tur === 'dd') { yak = b * dx; kes = b * dx; birim = t.yb; cumle = `${t.x} ${dx} ${t.xb} arttığında ${t.y} tam olarak ${f(kes, 2)} ${t.yb} değişir; yaklaşıklık yoktur.`; }
      $(el, '#lg-ad').textContent = t.ad; $(el, '#lg-yak').textContent = f(yak, 2) + ' ' + birim; $(el, '#lg-kes').textContent = f(kes, 2) + ' ' + birim; $(el, '#lg-fark').textContent = f(kes - yak, 2);
      $(el, '#lg-b-o').textContent = f(b, 4); $(el, '#lg-d-o').textContent = (t.xb === 'yüzde' ? 'yüzde ' + dx : dx + ' ' + t.xb);
      $(el, '#lg-cumle').textContent = cumle;
      const satir = [1, 5, 10, 25, 50].filter(z => z <= t.dmax).map(z => { let a, k2; if (tur === 'ld') { a = 100 * b * z; k2 = 100 * (Math.exp(b * z) - 1); } else if (tur === 'll') { a = b * z; k2 = 100 * (Math.pow(1 + z / 100, b) - 1); } else if (tur === 'dl') { a = b * z / 100; k2 = b * Math.log(1 + z / 100); } else { a = b * z; k2 = a; } return `<tr><td>${t.xb === 'yüzde' ? 'yüzde ' + z : z + ' ' + t.xb}</td><td>${f(a, 2)}</td><td>${f(k2, 2)}</td></tr>`; }).join('');
      $(el, '#lg-tab').innerHTML = `<table class="t"><tr><th>Artış</th><th>Yaklaşık</th><th>Kesin</th></tr>${satir}</table>`;
    };
    el.querySelectorAll('.sekme button').forEach(btn => btn.onclick = () => { tur = btn.dataset.k; b = T[tur].b; dx = T[tur].d0; el.querySelectorAll('.sekme button').forEach(x => x.setAttribute('aria-selected', x === btn)); ayarla(); ciz(); });
    bI.oninput = e => { b = +e.target.value; ciz(); }; dI.oninput = e => { dx = +e.target.value; ciz(); };
    tahminKutusu($(el, '#lg-tah'), 'Log-düzey modelde β₁ = 0,08 iken eğitim 10 yıl artarsa ücret yaklaşık yüzde 80 artar. Kesin artış bundan büyük mü, küçük mü?',
      ['Daha küçüktür', 'Aynıdır', 'Daha büyüktür', 'Hesaplanamaz'], 2, 'Kesin artış yüzde 100 · (e<sup>0,8</sup> − 1) ≈ yüzde 122,6. Pozitif katsayıda yaklaşıklık etkiyi küçük gösterir; değişme büyüdükçe fark açılır. Log-düzey sekmesinde 10 yıla getirip görün.');
    ayarla(); ciz();
  }

  /* ================= 6. İHMAL EDİLEN DEĞİŞKEN ================= */
  function cek(n, b1, b2, rho, h) {
    // x1 ~ N(0,1), x2 = rho·x1 + √(1−rho²)·z, u ~ N(0, s(x1))
    const x1 = [], x2 = [], y = [];
    for (let i = 0; i < n; i++) { const a = E.normal(), z = E.normal(); const b = rho * a + Math.sqrt(1 - rho * rho) * z; const s = h ? Math.exp(h * a) : 1; x1.push(a); x2.push(b); y.push(1 + b1 * a + b2 * b + E.normal() * s); }
    return { x1, x2, y };
  }
  function kisa(x, y) { const o = E.ols(x.map((v, i) => [v, y[i]])); const s2 = o.kkt / (o.n - 2); return { b: o.b1, se: Math.sqrt(s2 / o.sxx), o }; }
  function uzun(x1, x2, y) {
    const n = x1.length, m1 = mean(x1), m2 = mean(x2), my = mean(y);
    let s11 = 0, s22 = 0, s12 = 0, s1y = 0, s2y = 0;
    for (let i = 0; i < n; i++) { const a = x1[i] - m1, b = x2[i] - m2, c = y[i] - my; s11 += a * a; s22 += b * b; s12 += a * b; s1y += a * c; s2y += b * c; }
    const det = s11 * s22 - s12 * s12; return (s22 * s1y - s12 * s2y) / det;
  }
  function labIhmal(el) {
    const ad = pick([{ y: 'Ücret', x1: 'Eğitim süresi', x2: 'Yetenek' }, { y: 'Sınav notu', x1: 'Ders çalışma süresi', x2: 'Önceki başarı' }, { y: 'Konut fiyatı', x1: 'Metrekare', x2: 'Semtin gelir düzeyi' }]);
    let rho = 0.5, b2 = 1; const b1 = 1; let kisalar = [], uzunlar = [];
    el.innerHTML = `<div class="lab-giris"><h2>İhmal edilen değişken laboratuvarı</h2><p>Gerçek model: <span class="f">${ad.y} = 1 + 1 · ${low(ad.x1)} + β₂ · ${low(ad.x2)} + u</span>. Araştırmacı ${low(ad.x2)} değişkenini gözlemleyemiyor ve yalnız ${low(ad.x1)} ile regresyon kuruyor. Değişkenler standartlaştırılmıştır; her örneklem 60 gözlemden oluşur.</p></div>
      ${kaydirici('ih-r', `${ad.x1} ile ${low(ad.x2)} arasındaki korelasyon`, -0.9, 0.9, 0.05, rho)}${kaydirici('ih-b', `${ad.x2} değişkeninin etkisi (β₂)`, -2, 2, 0.1, b2)}
      <p class="denklem" id="ih-bek"></p><div id="ih-tah"></div>
      <div class="dugmeler"><button type="button" class="ana" id="ih-c">100 örneklem çek</button><button type="button" id="ih-s">Temizle</button></div>
      <div class="hist-ikili"><div><p class="mini-bas">Kısa model: ${low(ad.x2)} ihmal edildi</p><div id="ih-h1"></div></div><div><p class="mini-bas">Uzun model: iki değişken birlikte</p><div id="ih-h2"></div></div></div><p id="ih-oz" class="vurgu"></p>
      <div class="ders"><b>Ne görmeliyiz?</b> İhmal edilen değişken hem bağımlı değişkeni etkiliyorsa (β₂ ≠ 0) hem de modeldeki değişkenle ilişkiliyse (korelasyon ≠ 0), kısa modelin tahminleri gerçek değerin (1) etrafında değil, 1 + β₂ · δ₁ etrafında toplanır. Koşullardan biri sıfır olunca sapma kaybolur. Uzun model her durumda gerçek değerin çevresindedir.</div>`;
    const yaz = () => { $(el, '#ih-r-o').textContent = f(rho, 2); $(el, '#ih-b-o').textContent = f(b2, 1); $(el, '#ih-bek').innerHTML = `Beklenen kısa model eğimi: <span class="f">E(β̃₁) = β₁ + β₂ · δ₁ = 1 + (${f(b2, 1)}) · (${f(rho, 2)}) = ${f(1 + b2 * rho, 3)}</span>`; };
    const hist = () => {
      const lo = -2, hi = 4;
      $(el, '#ih-h1').innerHTML = E.histogram(kisalar, lo, hi, 36, [{ v: 1, t: 'Gerçek β₁ = 1', cls: 'gercek' }, ...(kisalar.length ? [{ v: mean(kisalar), t: 'Ortalama ' + f(mean(kisalar), 2), cls: 'ortalama' }] : [])]);
      $(el, '#ih-h2').innerHTML = E.histogram(uzunlar, lo, hi, 36, [{ v: 1, t: 'Gerçek β₁ = 1', cls: 'gercek' }, ...(uzunlar.length ? [{ v: mean(uzunlar), t: 'Ortalama ' + f(mean(uzunlar), 2), cls: 'ortalama' }] : [])]);
      $(el, '#ih-oz').textContent = kisalar.length ? `${kisalar.length} örneklem: kısa model ortalaması ${f(mean(kisalar), 3)}, uzun model ortalaması ${f(mean(uzunlar), 3)}. Sapma ≈ ${f(mean(kisalar) - 1, 3)}.` : '';
    };
    $(el, '#ih-r').oninput = e => { rho = +e.target.value; kisalar = []; uzunlar = []; yaz(); hist(); };
    $(el, '#ih-b').oninput = e => { b2 = +e.target.value; kisalar = []; uzunlar = []; yaz(); hist(); };
    $(el, '#ih-c').onclick = () => { for (let k = 0; k < 100; k++) { const s = cek(60, b1, b2, rho, 0); kisalar.push(kisa(s.x1, s.y).b); uzunlar.push(uzun(s.x1, s.x2, s.y)); } hist(); };
    $(el, '#ih-s').onclick = () => { kisalar = []; uzunlar = []; hist(); };
    tahminKutusu($(el, '#ih-tah'), `Korelasyonu 0’a çekip β₂’yi 2 yaparsanız kısa modelin tahminleri nerede toplanır?`, ['1’in çevresinde', '3’ün çevresinde', '2’nin çevresinde', '0’ın çevresinde'], 0,
      'Korelasyon sıfırsa δ₁ = 0 ve sapma terimi β₂ · δ₁ = 0 olur. İhmal edilen etki hata terimine geçer ama eğimi saptırmaz; yalnız tahminler daha dağınık olur. Deneyin: korelasyonu 0, β₂’yi 2 yapıp örneklem çekin.');
    yaz(); hist();
  }

  /* ================= 7. DEĞİŞEN VARYANS ================= */
  function labDv(el) {
    let hh = 0; let bs = [], kapsar = 0, top = 0;
    el.innerHTML = `<div class="lab-giris"><h2>Değişen varyans laboratuvarı</h2><p>Gerçek model: <span class="f">Gıda harcaması = 1 + 1 · gelir + u</span> (değişkenler standartlaştırılmış). Kaydırıcı, hata teriminin yayılımının gelirle ne kadar büyüdüğünü belirler. Her örneklem 40 hanedir.</p></div>
      ${kaydirici('dv-sid', 'Değişen varyansın şiddeti', 0, 1, 0.05, 0)}
      <div class="lab-izgara"><div class="lab-sol"><p class="mini-bas">Bir örneklemin kalıntıları</p><div class="fig" id="dv-fig"></div></div><div class="lab-sag"><p class="mini-bas">Eğim tahminlerinin dağılımı</p><div id="dv-h"></div><div class="sayac"><div><span>Tahminlerin ortalaması</span><b id="dv-ort">—</b></div><div><span>Yüzde 95 güven aralığı gerçek değeri kapsama oranı</span><b id="dv-kap">—</b></div></div></div></div>
      <div id="dv-tah"></div><div class="dugmeler"><button type="button" class="ana" id="dv-c">200 örneklem çek</button><button type="button" id="dv-s">Temizle</button></div>
      <div class="ders"><b>Ne görmeliyiz?</b> Değişen varyans arttıkça kalıntılar huni biçimini alır. Eğim tahminlerinin ortalaması yine gerçek değerin (1) çevresindedir: sapma yoktur. Ancak klasik formülle hesaplanan standart hatalar yanlış olur; yüzde 95’lik güven aralıkları gerçek değeri artık yüzde 95 oranında kapsamaz.</div>`;
    const fig = $(el, '#dv-fig');
    const ornek = () => { const s = cek(40, 1, 0, 0, hh * 1.2); const k = kisa(s.x1, s.y); const pts = s.x1.map((x, i) => [x, Math.max(-7.5, Math.min(7.5, s.y[i] - k.o.b0 - k.o.b1 * x))]); fig.ciz({ xmin: -3, xmax: 3, gx: 1, ymin: -8, ymax: 8, gy: 2, pts, line: { b0: 0, b1: 0 }, lineKind: 'sifir', xlab: 'Gelir (standartlaştırılmış)', ylab: 'Kalıntı', r: 4 }); };
    const yaz = () => {
      $(el, '#dv-sid-o').textContent = f(hh, 2);
      $(el, '#dv-h').innerHTML = E.histogram(bs, 0, 2, 32, [{ v: 1, t: 'Gerçek = 1', cls: 'gercek' }]);
      $(el, '#dv-ort').textContent = bs.length ? f(mean(bs), 3) : '—'; $(el, '#dv-kap').textContent = top ? 'yüzde ' + f(kapsar / top * 100, 1) : '—';
    };
    E.bagla(fig, { xmin: -3, xmax: 3, gx: 1, ymin: -8, ymax: 8, gy: 2, pts: [], yukseklik: 260 });
    $(el, '#dv-sid').oninput = e => { hh = +e.target.value; bs = []; kapsar = 0; top = 0; ornek(); yaz(); };
    $(el, '#dv-c').onclick = () => { for (let k = 0; k < 200; k++) { const s = cek(40, 1, 0, 0, hh * 1.2); const r = kisa(s.x1, s.y); bs.push(r.b); top++; if (Math.abs(r.b - 1) <= 2.02 * r.se) kapsar++; } ornek(); yaz(); };
    $(el, '#dv-s').onclick = () => { bs = []; kapsar = 0; top = 0; yaz(); };
    tahminKutusu($(el, '#dv-tah'), 'Şiddeti en sağa getirip örneklem çekerseniz eğim tahminlerinin ortalaması nerede olur?', ['Belirgin biçimde 1’in üstünde', '1’in çevresinde', 'Belirgin biçimde 1’in altında', 'Sıfırın çevresinde'], 1,
      'Değişen varyans sapma yaratmaz: tahminler ortalamada yine 1’dir. Bozulan, tahminlerin ne kadar güvenilir olduğunu söyleyen standart hatalardır. Kapsama oranını izleyin.');
    ornek(); yaz();
  }

  /* ================= 8. ÇOKLU REGRESYON TEZGÂHI ================= */
  function labCoklu(el) {
    const c = pick(E.CCTX.filter(c => c.v.length === 3));
    const ilk = v => rnd(v.r[0] + v.r[2] * Math.round((v.r[1] - v.r[0]) / v.r[2] / 2), 6);
    const A = c.v.map(ilk), B = A.slice();
    el.innerHTML = `<div class="lab-giris"><h2>Çoklu regresyon tezgâhı</h2><p>Tahmin edilmiş model:</p><p class="eq">Tahmini ${low(c.y)} = ${f(c.b0, 4)} ${c.v.map(v => `${E.sg(v.b)} ${f(Math.abs(v.b), 4)} · ${low(v.ad)}`).join(' ')}</p><p class="birim">${up(c.y)}: ${esc(c.yb)}; ${c.v.map(v => `${low(v.ad)}: ${esc(v.u)}`).join('; ')}.</p><p>İki kişinin (A ve B) özelliklerini değiştirin. Farkın hangi değişkenden geldiğini çubuklarda izleyin.</p></div>
      <div class="tezgah"><div><h3>A</h3>${c.v.map((v, i) => kaydirici('ca' + i, `${v.ad} (${v.u})`, v.r[0], v.r[1], v.r[2], A[i])).join('')}</div><div><h3>B</h3>${c.v.map((v, i) => kaydirici('cb' + i, `${v.ad} (${v.u})`, v.r[0], v.r[1], v.r[2], B[i])).join('')}</div></div>
      <div class="sayac genis"><div><span>Tahmin A</span><b id="cc-a"></b></div><div><span>Tahmin B</span><b id="cc-b"></b></div><div><span>Fark (B − A)</span><b id="cc-f"></b></div></div>
      <div id="cc-cub"></div><h3>Görevler</h3><div id="cc-gor"></div>
      <div class="ders"><b>Ne görmeliyiz?</b> İki kişi yalnız bir değişkende farklıysa, tahmin farkı o değişkenin katsayısı çarpı farktır: diğer değişkenler sabittir (ceteris paribus). Sabit terim farka hiç girmez. Birden çok değişken farklıysa farklar toplanır; biri artırırken diğeri azaltabilir.</div>`;
    const ust = Math.max(...c.v.map(v => Math.abs(v.b) * (v.r[1] - v.r[0])));
    const gor = gorevler($(el, '#cc-gor'), [
      { t: `Yalnız ${low(c.v[0].ad)} farklı olsun; fark tam olarak ${f(c.v[0].b, 4)} ${esc(c.yb)} çıksın.`, ok: (fk, dif) => dif.filter(z => Math.abs(z) > 1e-9).length === 1 && Math.abs(dif[0] - 1) < 1e-9 },
      { t: 'İki değişkeni farklı yapıp toplam farkı sıfıra indirin.', ok: (fk, dif) => dif.filter(z => Math.abs(z) > 1e-9).length >= 2 && Math.abs(fk) < ust * 0.01 },
      { t: `B’nin tahmini A’dan ${f(Math.abs(c.v[2].b) * c.v[2].r[2] * 2, 4)} ${esc(c.yb)} ${c.v[2].b < 0 ? 'düşük' : 'yüksek'} olsun; yalnız ${low(c.v[2].ad)} oynatılsın.`, ok: (fk, dif) => dif.filter(z => Math.abs(z) > 1e-9).length === 1 && Math.abs(dif[2] - 2 * c.v[2].r[2]) < 1e-9 }
    ]);
    const ciz = () => {
      const ya = c.b0 + sum(c.v.map((v, i) => v.b * A[i])), yb = c.b0 + sum(c.v.map((v, i) => v.b * B[i]));
      const dif = c.v.map((_, i) => B[i] - A[i]); const kat = c.v.map((v, i) => v.b * dif[i]);
      $(el, '#cc-a').textContent = f(ya, c.d) + ' ' + c.yb; $(el, '#cc-b').textContent = f(yb, c.d) + ' ' + c.yb; $(el, '#cc-f').textContent = f(yb - ya, c.d);
      c.v.forEach((v, i) => { $(el, '#ca' + i + '-o').textContent = f(A[i], 4); $(el, '#cb' + i + '-o').textContent = f(B[i], 4); });
      $(el, '#cc-cub').innerHTML = `<div class="katki">${c.v.map((v, i) => `<div class="katki-sat"><span>${esc(v.ad)}</span><div class="katki-ray"><div class="katki-dolgu ${kat[i] < 0 ? 'eksi' : 'arti'}" style="${kat[i] < 0 ? 'right:50%' : 'left:50%'};width:${Math.min(50, Math.abs(kat[i]) / ust * 50)}%"></div></div><span class="deger">${f(v.b, 4)} · ${f(dif[i], 4)} = ${f(kat[i], c.d + 1)}</span></div>`).join('')}<div class="katki-sat"><span>Sabit terim</span><div class="katki-ray"></div><span class="deger">farka girmez</span></div></div>`;
      gor.kontrol(yb - ya, dif);
    };
    c.v.forEach((v, i) => { $(el, '#ca' + i).oninput = e => { A[i] = +e.target.value; ciz(); }; $(el, '#cb' + i).oninput = e => { B[i] = +e.target.value; ciz(); }; });
    ciz();
  }

  E.LABARAC = { h, $, lejant, labVeri, eksen, veriAciklama, tahminKutusu, gorevler, olcer, kaydirici, kisa };
  E.LAB = [
    { id: 'ekk', ad: 'En küçük kareler', kisa: 'Doğruyu kendiniz yerleştirin; kalıntı karelerinin toplamını en küçük yapın.', kur: labEkk },
    { id: 'r2', ad: 'Belirlilik katsayısı', kisa: 'Gözlemleri doğruya yaklaştırın, R²’nin nasıl değiştiğini görün.', kur: labR2 },
    { id: 'kareler', ad: 'Kareler toplamı', kisa: 'Bir gözlemin sapmasını açıklanan ve kalıntı olarak ikiye ayırın.', kur: labKareler },
    { id: 'birim', ad: 'Ölçü birimi', kisa: 'Birim değişince katsayılar ve R² ne olur?', kur: labBirim },
    { id: 'log', ad: 'Logaritmik modeller', kisa: 'Yaklaşık kural ile kesin hesabı karşılaştırın.', kur: labLog },
    { id: 'ihmal', ad: 'İhmal edilen değişken', kisa: 'Yüz örneklem çekip sapmayı gözünüzle görün.', kur: labIhmal },
    { id: 'dv', ad: 'Değişen varyans', kisa: 'Tahmin sapmasız kalır ama güven aralıkları bozulur.', kur: labDv },
    { id: 'coklu', ad: 'Çoklu regresyon tezgâhı', kisa: 'İki kişiyi karşılaştırın; diğerleri sabitken ne olur?', kur: labCoklu }
  ];
})(window.E);
