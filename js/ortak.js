/* Ortak araçlar: sayı biçimi, seçenek kurucular, sıradan en küçük kareler, çizim */
window.E = window.E || {};
(function (E) {
  "use strict";
  E.rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  E.pick = a => a[Math.floor(Math.random() * a.length)];
  E.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  E.sample = (a, k) => E.shuffle(a).slice(0, k);
  E.sum = a => a.reduce((s, v) => s + v, 0);
  E.mean = a => E.sum(a) / a.length;
  E.rnd = (x, d) => { const p = Math.pow(10, d); return Math.round(x * p) / p; };
  E.f = (x, d = 2) => { if (Math.abs(x) < 1e-12) x = 0; return E.rnd(x, d).toLocaleString('tr-TR', { maximumFractionDigits: d }).replace('-', '−'); };
  E.fd = (x, d = 2) => { if (Math.abs(x) < 1e-12) x = 0; return x.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−'); };
  E.sg = x => x < 0 ? '−' : '+';
  E.neg = (x, d = 4) => x < 0 ? '−' + E.f(-x, d) : E.f(x, d);
  E.low = s => /^(Borsa|Avro|Türkiye|Muğla|Konya|Merkez Bankası)/.test(s) ? s : s.charAt(0).toLocaleLowerCase('tr-TR') + s.slice(1);
  E.up = s => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
  E.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  E.parseNum = s => {
    if (s == null) return NaN; s = String(s).replace(/[\s₺%]/g, '').replace(/[−–]/g, '-');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if ((s.match(/\./g) || []).length > 1 || /^-?\d{1,3}\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
    return parseFloat(s);
  };
  E.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };

  /* Türkçe sayı ekleri: sayının okunuşundaki son kelimeye göre */
  const EK = {
    i: { bir: 'i', iki: 'si', üç: 'ü', dört: 'ü', beş: 'i', altı: 'sı', yedi: 'si', sekiz: 'i', dokuz: 'u', on: 'u', yirmi: 'si', otuz: 'u', kırk: 'ı', elli: 'si', altmış: 'ı', yetmiş: 'i', seksen: 'i', doksan: 'ı', yüz: 'ü', bin: 'i', milyon: 'u', sıfır: 'ı' },
    dir: { bir: 'dir', iki: 'dir', üç: 'tür', dört: 'tür', beş: 'tir', altı: 'dır', yedi: 'dir', sekiz: 'dir', dokuz: 'dur', on: 'dur', yirmi: 'dir', otuz: 'dur', kırk: 'tır', elli: 'dir', altmış: 'tır', yetmiş: 'tir', seksen: 'dir', doksan: 'dır', yüz: 'dür', bin: 'dir', milyon: 'dur', sıfır: 'dır' },
    lik: { bir: 'lik', iki: 'lik', üç: 'lük', dört: 'lük', beş: 'lik', altı: 'lık', yedi: 'lik', sekiz: 'lik', dokuz: 'luk', on: 'luk', yirmi: 'lik', otuz: 'luk', kırk: 'lık', elli: 'lik', altmış: 'lık', yetmiş: 'lik', seksen: 'lik', doksan: 'lık', yüz: 'lük', bin: 'lik', milyon: 'luk', sıfır: 'lık' }
  };
  const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const sonKelime = str => {
    str = String(str).replace(/[−-]/g, '');
    let v = str.includes(',') ? parseInt(str.split(',')[1], 10) : parseInt(str.replace(/\./g, ''), 10);
    if (!v) return 'sıfır';
    if (v % 1e6 === 0) return 'milyon'; if (v % 1000 === 0) return 'bin';
    v = v % 1000; if (v % 100 === 0) return 'yüz'; v = v % 100;
    return v % 10 ? BIRLER[v % 10] : ONLAR[v / 10];
  };
  E.ek = (str, t) => str + '’' + EK[t][sonKelime(str)];
  E.B0 = 'β̂<sub>0</sub>'; E.B1 = 'β̂<sub>1</sub>'; E.B2 = 'β̂<sub>2</sub>';
  E.ROMA = ['I', 'II', 'III', 'IV', 'V'];

  /* --- seçenek kurucular: her seçenek {t, d, n, y} --- */
  E.opts = function (correct, wrongs, fill) {
    const seen = new Set([correct.t]); const out = [{ ...correct, d: true }];
    for (const w of wrongs) { if (out.length >= 5) break; if (!w || seen.has(w.t)) continue; seen.add(w.t); out.push({ ...w, d: false }); }
    let g = 0;
    while (out.length < 5 && fill && g++ < 300) { const w = fill(); if (w && !seen.has(w.t)) { seen.add(w.t); out.push({ ...w, d: false }); } }
    return E.shuffle(out);
  };
  E.numOpts = function (c, d, diags, unit) {
    const u = unit ? ' ' + unit : '';
    const tol = Math.pow(10, -d) / 2;
    const wr = (diags || []).filter(g => isFinite(g.v) && Math.abs(g.v - c) > tol).map(g => ({ t: E.fd(g.v, d) + u, n: g.m, y: g.y }));
    const fill = () => { const k = E.pick([0.5, 0.75, 0.8, 1.25, 1.5, 2, -1, 0.9, 1.1, 1.2]); const v = c * k + (c === 0 ? E.pick([1, -1, 2]) : 0); return { t: E.fd(v, d) + u, n: 'Bu değer doğru hesaptan çıkmıyor. Adım adım çözümü inceleyin.' }; };
    return E.opts({ t: E.fd(c, d) + u, n: 'Doğru.' }, wr, fill);
  };
  const KOMB = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const kAd = k => k.length === 1 ? 'Yalnız ' + E.ROMA[k[0]] : k.length === 3 ? 'I, II ve III' : E.ROMA[k[0]] + ' ve ' + E.ROMA[k[1]];
  E.onermeOpts = function (dogru) {
    const ci = dogru.map((v, i) => v ? i : -1).filter(i => i >= 0);
    const cAd = kAd(ci);
    const others = E.sample(KOMB.filter(k => kAd(k) !== cAd), 4).map(k => {
      const fazla = k.filter(i => !dogru[i]).map(i => E.ROMA[i]);
      const eksik = ci.filter(i => !k.includes(i)).map(i => E.ROMA[i]);
      const m = []; if (fazla.length) m.push(fazla.join(' ve ') + ' yanlış'); if (eksik.length) m.push(eksik.join(' ve ') + ' de doğru');
      return { t: kAd(k), n: E.up(m.join('; ')) + '.', y: 'Önermeleri tek tek sınamama' };
    });
    return E.opts({ t: cAd, n: 'Doğru.' }, others);
  };

  /* --- sıradan en küçük kareler --- */
  E.ols = function (pts) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const mx = E.mean(xs), my = E.mean(ys);
    let sxy = 0, sxx = 0, syy = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; });
    const b1 = sxx ? sxy / sxx : 0, b0 = my - b1 * mx; let kkt = 0; pts.forEach(([x, y]) => { kkt += (y - b0 - b1 * x) ** 2; });
    return { b0, b1, mx, my, sxx, sxy, tkt: syy, kkt, akt: syy - kkt, r2: syy ? 1 - kkt / syy : 0, r: (sxx && syy) ? sxy / Math.sqrt(sxx * syy) : 0, n: pts.length };
  };
  E.kkt = (pts, b0, b1) => E.sum(pts.map(([x, y]) => (y - b0 - b1 * x) ** 2));

  /* --- çizim: gerçek piksel boyutunda, kutuya göre yeniden çizilir --- */
  // o: {xmin,xmax,ymin,ymax,gx,gy,pts,line,mean,segs,squares,ghost,xlab,ylab,r,sel,labels,oran,yukseklik}
  E.svgCiz = function (o, W) {
    const H = o.yukseklik || Math.round(Math.max(240, Math.min(400, W * (o.oran || 0.6))));
    const pl = o.ySayiYok ? 24 : 54, pr = 14, pt = 14, pb = o.xlab ? 46 : 28;
    const X = x => pl + (x - o.xmin) / (o.xmax - o.xmin) * (W - pl - pr);
    const Y = y => H - pb - (y - o.ymin) / (o.ymax - o.ymin) * (H - pt - pb);
    const dar = W < 520;
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${E.esc(o.aria || 'Serpilme diyagramı')}">`;
    // milimetrik kâğıt: ince ara çizgiler
    if (o.gx && o.gy) {
      const ix = o.gx / 5, iy = o.gy / 5;
      for (let x = o.xmin; x <= o.xmax + 1e-9; x += ix) s += `<line class="mm" x1="${X(x)}" y1="${pt}" x2="${X(x)}" y2="${H - pb}"/>`;
      for (let y = o.ymin; y <= o.ymax + 1e-9; y += iy) s += `<line class="mm" x1="${pl}" y1="${Y(y)}" x2="${W - pr}" y2="${Y(y)}"/>`;
    }
    let k = 0;
    if (o.gx) for (let x = o.xmin; x <= o.xmax + 1e-9; x += o.gx, k++) { s += `<line class="gr" x1="${X(x)}" y1="${pt}" x2="${X(x)}" y2="${H - pb}"/>`; if (!dar || k % 2 === 0) s += `<text x="${X(x)}" y="${H - pb + 16}" text-anchor="middle">${E.f(x, 3)}</text>`; }
    k = 0;
    if (o.gy) for (let y = o.ymin; y <= o.ymax + 1e-9; y += o.gy, k++) { s += `<line class="gr" x1="${pl}" y1="${Y(y)}" x2="${W - pr}" y2="${Y(y)}"/>`; if (!o.ySayiYok && (!dar || k % 2 === 0)) s += `<text x="${pl - 6}" y="${Y(y) + 4}" text-anchor="end">${E.f(y, 3)}</text>`; }
    s += `<line class="ax" x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}"/><line class="ax" x1="${pl}" y1="${pt}" x2="${pl}" y2="${H - pb}"/>`;
    if (o.xlab) s += `<text x="${(pl + W - pr) / 2}" y="${H - 10}" text-anchor="middle" class="lab">${E.esc(o.xlab)}</text>`;
    if (o.ylab) s += `<text x="${pl + 6}" y="${pt + 12}" class="lab">${E.esc(o.ylab)}</text>`;
    const cid = 'c' + Math.random().toString(36).slice(2, 8);
    s += `<clipPath id="${cid}"><rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}"/></clipPath><g clip-path="url(#${cid})">`;
    const L = o.line;
    if (o.mean != null) s += `<line x1="${pl}" y1="${Y(o.mean)}" x2="${W - pr}" y2="${Y(o.mean)}" class="ort"/>`;
    if (o.squares && L) o.pts.forEach(([x, y]) => { const a = Y(y), b = Y(L.b0 + L.b1 * x); const side = Math.abs(a - b); s += `<rect x="${X(x)}" y="${Math.min(a, b)}" width="${side}" height="${side}" class="kare"/>`; });
    if (o.curve) s += `<polyline class="egri" points="${o.curve.map(([x, y]) => X(x).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}"/>`;
    if (o.curve2) s += `<polyline class="egri2" points="${o.curve2.map(([x, y]) => X(x).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}"/>`;
    if (o.ghost) s += `<line x1="${X(o.xmin)}" y1="${Y(o.ghost.b0 + o.ghost.b1 * o.xmin)}" x2="${X(o.xmax)}" y2="${Y(o.ghost.b0 + o.ghost.b1 * o.xmax)}" class="hayalet"/>`;
    if (L) s += `<line x1="${X(o.xmin)}" y1="${Y(L.b0 + L.b1 * o.xmin)}" x2="${X(o.xmax)}" y2="${Y(L.b0 + L.b1 * o.xmax)}" class="dogru${o.lineKind ? ' ' + o.lineKind : ''}"/>`;
    const sg2 = o.segs || {};
    o.pts.forEach(([x, y], i) => {
      const yh = L ? L.b0 + L.b1 * x : null, xo = X(x);
      const on = o.sel == null || o.sel === i;
      if (on && sg2.tot && o.mean != null) s += `<line x1="${xo - 4}" y1="${Y(y)}" x2="${xo - 4}" y2="${Y(o.mean)}" class="s-top"/>`;
      if (on && sg2.exp && o.mean != null && L) s += `<line x1="${xo + 4}" y1="${Y(yh)}" x2="${xo + 4}" y2="${Y(o.mean)}" class="s-acik"/>`;
      if (on && sg2.res && L) s += `<line x1="${xo}" y1="${Y(y)}" x2="${xo}" y2="${Y(yh)}" class="s-kal"/>`;
    });
    o.pts.forEach(([x, y], i) => {
      s += `<circle cx="${X(x)}" cy="${Y(y)}" r="${o.r || 5.5}" class="nokta${o.sel === i ? ' secili' : ''}${o.soluk ? ' soluk' : ''}"/>`;
      if (o.labels) s += `<text x="${X(x) + 8}" y="${Y(y) - 8}" class="etiket">${E.esc(o.labels[i])}</text>`;
    });
    if (o.marks) o.marks.forEach(m => { s += `<g class="isaret ${m.cls || ''}"><circle cx="${X(m.x)}" cy="${Y(m.y)}" r="${m.r || 6}"/>${m.t ? `<text x="${X(m.x) + 9}" y="${Y(m.y) + 16}">${E.esc(m.t)}</text>` : ''}</g>`; });
    if (o.vline != null) s += `<line class="dikey" x1="${X(o.vline)}" y1="${pt}" x2="${X(o.vline)}" y2="${H - pb}"/>`;
    if (o.handles && L) o.handles.forEach(hx => { s += `<rect x="${X(hx) - 7}" y="${Y(L.b0 + L.b1 * hx) - 7}" width="14" height="14" class="tutamak"/>`; });
    s += '</g></svg>';
    return { svg: s, X, Y, W, H, pl, pr, pt, pb, xinv: px => o.xmin + (px - pl) / (W - pl - pr) * (o.xmax - o.xmin), yinv: py => o.ymin + (H - pb - py) / (H - pt - pb) * (o.ymax - o.ymin) };
  };
  // Bir kutuya bağlı çizim: el.ciz(o) ile yenilenir
  E.bagla = function (el, o) {
    el._o = o;
    const draw = () => { const W = Math.max(280, el.clientWidth || 600); const P = E.svgCiz(el._o, W); el._P = P; el.innerHTML = P.svg; };
    el.ciz = no => { if (no) el._o = no; draw(); };
    if (!el._ro) { el._ro = new ResizeObserver(() => { if (el.isConnected) draw(); }); el._ro.observe(el); }
    draw();
    return el;
  };
  // olay koordinatını çizim koordinatına çevir
  E.konum = function (el, ev) { const r = el.getBoundingClientRect(); const P = el._P; return { px: (ev.clientX - r.left), py: (ev.clientY - r.top), P }; };


  /* okunaklı eksen aralığı */
  E.guzel = function (lo, hi, adet = 6) {
    if (hi - lo < 1e-9) { hi = lo + 1; }
    const ham = (hi - lo) / adet; const p = Math.pow(10, Math.floor(Math.log10(ham))); const r = ham / p;
    const step = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * p;
    return { min: Math.floor(lo / step) * step, max: Math.ceil(hi / step) * step, step };
  };
  /* --- histogram (HTML) --- */
  E.histogram = function (vals, lo, hi, bins, isaret) {
    const w = (hi - lo) / bins; const c = new Array(bins).fill(0);
    vals.forEach(v => { const i = Math.floor((v - lo) / w); if (i >= 0 && i < bins) c[i]++; });
    const m = Math.max(1, ...c);
    const mark = isaret ? isaret.map(s => `<div class="h-isaret ${s.cls || ''}" style="left:${(s.v - lo) / (hi - lo) * 100}%"><span>${s.t}</span></div>`).join('') : '';
    return `<div class="hist">${c.map(v => `<div class="h-bar" style="height:${v / m * 100}%"></div>`).join('')}${mark}</div><div class="h-eksen"><span>${E.f(lo, 2)}</span><span>${E.f((lo + hi) / 2, 2)}</span><span>${E.f(hi, 2)}</span></div>`;
  };
  E.normal = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
})(window.E);
