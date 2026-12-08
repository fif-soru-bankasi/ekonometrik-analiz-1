/* Arayüz: modlar, soru kâğıdı, adım adım çözüm, deneme sınavı, karne, laboratuvar dizini */
(function (E) {
  "use strict";
  const { pick, shuffle, f, esc } = E;
  const S = E.SORU, K = S.KONU;
  const $ = s => document.querySelector(s);
  const HARF = ['A', 'B', 'C', 'D', 'E'];

  // Derste henüz işlenmeyen konular: işlenince bu listeden çıkarmak yeterli
  const ISLENMEDI = ['kukla', 'r2ek'];
  const MODS = {
    vize: { ad: 'Vize', aciklama: 'Ara sınav konuları. Sorular açık uçlu, çoktan seçmeli ya da doğru – yanlış biçiminde gelir.', konular: ['veri', 'nitel', 'kavram', 'tanim', 'hata', 'varsayim', 'ols', 'tahminci', 'r2', 'cikti', 'kovkor', 'hesap', 'yorum', 'tahmin', 'birim', 'grafik', 'kareler', 'log', 'dy', 'hatabul', 'haber', 'modelkur'] },
    final: { ad: 'Final', aciklama: 'Final sınavı test olacak: bütün sorular beş seçenekli çoktan seçmeli.', konular: ['log', 'coklu', 'coklud', 'ihmal', 'dv', 'gm', 'ilgisiz', 'tahminci', 'hata', 'nitel', 'varsayim', 'r2', 'cikti', 'kareler', 'yorum', 'birim', 'tahmin', 'grafik', 'ols', 'tanim', 'veri', 'hesap', 'hatabul', 'haber', 'kalinti', 'modelkur'], test: true },
    but: { ad: 'Bütünleme', aciklama: 'Dönemin bütün konuları, karışık biçimlerde.', konular: Object.keys(K).filter(k => !ISLENMEDI.includes(k)) },
    deneme: { ad: 'Deneme sınavı', test: true, konular: ['log', 'coklu', 'coklud', 'ihmal', 'dv', 'gm', 'ilgisiz', 'r2', 'cikti', 'kareler', 'yorum', 'birim', 'tahmin', 'grafik', 'ols', 'veri', 'kavram', 'hesap', 'varsayim', 'tanim', 'nitel', 'tahminci', 'hata', 'kovkor', 'hatabul', 'haber', 'kalinti', 'modelkur'] },
    lab: { ad: 'Laboratuvar' },
    karne: { ad: 'Karnem' }
  };

  /* ---------- karne ---------- */
  const KK = 'eko1-karne-v2';
  function kaydet(konu, dogru, yanilgi) {
    const k = E.store.get(KK, { k: {}, y: {} });
    k.k[konu] = k.k[konu] || { d: 0, t: 0 }; k.k[konu].t++; if (dogru) k.k[konu].d++;
    if (yanilgi) k.y[yanilgi] = (k.y[yanilgi] || 0) + 1;
    E.store.set(KK, k);
  }

  /* ---------- durum ---------- */
  const durum = { mod: 'vize', konu: 'karisik', no: 0 };
  let simdiki = null, adimI = 0, oynat = null, den = null;

  function nav() {
    $('#modlar').innerHTML = Object.entries(MODS).map(([k, m]) => `<a href="#${k}" data-m="${k}"${durum.mod === k ? ' aria-current="page"' : ''}>${m.ad}</a>`).join('');
  }
  function serit() {
    const m = MODS[durum.mod]; const el = $('#serit');
    if (!m.konular || durum.mod === 'deneme') { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<p>${m.aciklama}</p><label>Konu <select id="konuSec"><option value="karisik">Karışık</option>${m.konular.map(k => `<option value="${k}"${durum.konu === k ? ' selected' : ''}>${K[k]}</option>`).join('')}</select></label>`;
    $('#konuSec').onchange = e => { durum.konu = e.target.value; yeniSoru(); };
  }
  function baslat() {
    durdur(); if (den && den.t) { clearInterval(den.t); den = null; }
    nav(); serit();
    if (durum.mod === 'lab') return labDizin();
    if (durum.mod === 'karne') return karne();
    if (durum.mod === 'deneme') return denemeGiris();
    yeniSoru();
  }
  window.addEventListener('hashchange', () => { const m = location.hash.slice(1).split('/')[0]; if (MODS[m] && m !== durum.mod) { durum.mod = m; durum.konu = 'karisik'; E.store.set('eko1-mod', m); baslat(); } else if (m === 'lab') baslat(); });

  function yeniSoru(ayni) {
    const m = MODS[durum.mod];
    const konu = ayni && simdiki ? simdiki.anaKonu : (durum.konu === 'karisik' ? pick(m.konular) : durum.konu);
    const q = S.uret(konu, !!m.test);
    if (!q) { $('#ana').innerHTML = '<p>Soru üretilemedi. Yeniden deneyin.</p>'; return; }
    durum.no++; simdiki = q; soru(q, {});
  }

  /* ---------- soru kâğıdı ---------- */
  function soru(q, o) {
    durdur(); adimI = 0;
    const deneme = !!o.deneme;
    let h = `<article class="kagit"><header class="kagit-bas"><span class="soru-no">${o.no || ('Soru ' + durum.no)}</span><span class="konu-ad">${K[q.konu] || K[q.anaKonu]}</span>${o.ust || ''}</header><div class="kok">${q.kok}</div><div id="etk"></div>${q.kok2 ? `<div class="kok">${q.kok2}</div>` : ''}`;
    if (q.secenek) h += `<ol class="secenekler" role="radiogroup" aria-label="Seçenekler">${q.secenek.map((s, i) => `<li><button type="button" class="secenek" data-i="${i}" role="radio" aria-checked="false"><span class="kabarcik">${HARF[i]}</span><span class="metin">${s.t}</span></button><p class="kalem" hidden></p></li>`).join('')}</ol>`;
    if (q.sayi) h += `<div class="sayilar">${q.sayi.map((p, i) => `<div class="sayi-sat"><label for="n${i}">${q.sayi.length > 1 ? String.fromCharCode(97 + i) + ') ' : 'Cevap: '}${p.e}</label><input type="text" id="n${i}" inputmode="decimal" autocomplete="off" spellcheck="false"><p class="kalem" id="fb${i}" hidden></p></div>`).join('')}<p class="ipucu">Ondalık ayırıcı olarak virgül kullanın. Örnek: 0,75</p></div>`;
    if (q.dy) h += `<ol class="dy">${q.dy.map((p, i) => `<li><span class="dy-metin">${p.t}</span><span class="dy-sec" role="radiogroup" aria-label="${i + 1}. ifade"><button type="button" data-i="${i}" data-v="1" aria-pressed="false"><span class="kabarcik">D</span></button><button type="button" data-i="${i}" data-v="0" aria-pressed="false"><span class="kabarcik">Y</span></button></span><p class="kalem" hidden></p></li>`).join('')}</ol>`;
    h += `<div class="araclar">${deneme ? '' : '<button type="button" class="ana" id="kontrol">Kontrol et</button><button type="button" id="cozum">Adım adım çözüm</button>'}${o.butonlar || '<button type="button" id="benzer">Benzer yeni soru</button><button type="button" id="sonraki">Başka konudan soru</button>'}</div>`;
    h += `<p class="olcer-not" id="olcer" hidden><b>Bu soru neyi yokluyor?</b> ${q.olcer || ''}</p><p class="puan" id="puan" hidden></p></article>`;
    h += `<section class="cozum" id="cozumKart" hidden><header><h2>Adım adım çözüm</h2><div class="adim-dug"><button type="button" id="geri">Geri</button><button type="button" id="ileri" class="ana">İleri</button><button type="button" id="oyn">Oynat</button><button type="button" id="hepsi">Tümünü aç</button></div></header><ol class="adimlar" id="adimlar"></ol></section>`;
    $('#ana').innerHTML = h;
    document.querySelectorAll('#ana [data-sekil]').forEach(el => E.bagla(el, q.sekiller[+el.dataset.sekil]));
    if (q.etkilesim) q.etkilesim($('#etk'));
    let secili = null, cevaplandi = false; const dyS = {};
    const opt = [...document.querySelectorAll('.secenek')];
    const sec = i => { if (cevaplandi && !deneme) return; secili = i; opt.forEach((b, j) => { b.classList.toggle('isaretli', j === i); b.setAttribute('aria-checked', j === i); }); if (o.onSec) o.onSec(i); };
    opt.forEach(b => b.onclick = () => sec(+b.dataset.i));
    if (o.onceki != null && opt[o.onceki]) sec(o.onceki);
    document.querySelectorAll('.dy-sec button').forEach(b => b.onclick = () => { if (cevaplandi) return; const i = +b.dataset.i, v = +b.dataset.v; dyS[i] = dyS[i] === v ? undefined : v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', dyS[i] === +x.dataset.v)); });
    const kontrol = () => {
      if (q.secenek) {
        if (secili == null) { $('#puan').hidden = false; $('#puan').textContent = 'Önce bir seçenek işaretleyin.'; return; }
        cevaplandi = true; $('#puan').hidden = true; const s = q.secenek[secili];
        opt.forEach((b, i) => { const it = q.secenek[i]; const k = b.parentElement.querySelector('.kalem'); if (it.d) b.classList.add('dogru'); if (i === secili && !it.d) b.classList.add('yanlis'); if (i === secili || it.d) { k.hidden = false; k.innerHTML = it.n; } b.disabled = true; });
        if (!o.inceleme) kaydet(q.konu, !!s.d, s.d ? null : s.y);
      }
      if (q.sayi) {
        let hepsi = true, herhangi = false; const yan = [];
        q.sayi.forEach((p, i) => {
          const v = E.parseNum($('#n' + i).value); const fb = $('#fb' + i);
          if (isNaN(v)) { fb.hidden = true; hepsi = false; return; } herhangi = true;
          const ok = Math.abs(v - p.c) <= p.tol; let msg = 'Doğru.';
          if (!ok) { const g = (p.diag || []).find(g => isFinite(g.v) && Math.abs(v - g.v) <= Math.max(p.tol, Math.abs(g.v) * 0.003)); msg = g ? g.m : 'Doğru değil. Adım adım çözüme bakın.'; if (g && g.y) yan.push(g.y); hepsi = false; }
          fb.hidden = false; fb.className = 'kalem ' + (ok ? 'iyi' : 'kotu'); fb.textContent = msg; $('#n' + i).classList.toggle('dogru', ok); $('#n' + i).classList.toggle('yanlis', !ok);
        });
        if (herhangi && !o.inceleme) kaydet(q.konu, hepsi, yan[0]);
      }
      if (q.dy) {
        cevaplandi = true; let net = 0, d = 0, y = 0, yan = null;
        document.querySelectorAll('.dy > li').forEach((li, i) => {
          const p = q.dy[i], v = dyS[i]; const k = li.querySelector('.kalem');
          li.querySelectorAll('button').forEach(b => { b.disabled = true; if (+b.dataset.v === (p.d ? 1 : 0)) b.classList.add('dogru'); else if (v !== undefined && +b.dataset.v === v) b.classList.add('yanlis'); });
          if (v === undefined) { k.hidden = false; k.innerHTML = '<i>Boş bırakıldı.</i> ' + p.n; return; }
          const ok = (v === 1) === p.d; if (ok) { net++; d++; } else { net--; y++; yan = p.y; }
          k.hidden = false; k.innerHTML = p.n;
        });
        $('#puan').hidden = false; $('#puan').textContent = `${d} doğru, ${y} yanlış, ${q.dy.length - d - y} boş. Net: ${net} / ${q.dy.length}.`;
        if (!o.inceleme) kaydet(q.konu, y === 0 && d > 0, yan);
      }
      $('#olcer').hidden = false;
    };
    if (o.inceleme) kontrol();
    const k = $('#kontrol'); if (k) k.onclick = kontrol;
    document.querySelectorAll('.sayilar input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') kontrol(); }));
    const cz = $('#cozum'); if (cz) cz.onclick = () => { cozum(q); $('#cozumKart').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    const bz = $('#benzer'); if (bz) bz.onclick = () => { yeniSoru(true); scrollTo({ top: 0, behavior: 'smooth' }); };
    const sn = $('#sonraki'); if (sn) sn.onclick = () => { const kk = durum.konu; durum.konu = 'karisik'; yeniSoru(); durum.konu = kk; serit(); scrollTo({ top: 0, behavior: 'smooth' }); };
    if (o.sonra) o.sonra();
    if (o.inceleme) cozum(q);
  }
  function cozum(q) {
    $('#cozumKart').hidden = false;
    $('#adimlar').innerHTML = q.adim.map(a => `<li class="adim"><h3>${a.b}</h3><div>${a.h}</div></li>`).join('');
    adimI = 0; adimGoster();
    $('#ileri').onclick = () => { adimI = Math.min(adimI + 1, q.adim.length - 1); adimGoster(); };
    $('#geri').onclick = () => { durdur(); adimI = Math.max(0, adimI - 1); adimGoster(); };
    $('#hepsi').onclick = () => { durdur(); adimI = q.adim.length - 1; adimGoster(); };
    $('#oyn').onclick = () => { if (oynat) { durdur(); return; } if (adimI >= q.adim.length - 1) { adimI = 0; adimGoster(); } $('#oyn').textContent = 'Durdur'; oynat = setInterval(() => { adimI++; adimGoster(); if (adimI >= q.adim.length - 1) durdur(); }, 2800); };
  }
  function adimGoster() {
    const st = [...document.querySelectorAll('.adim')];
    st.forEach((e, i) => { e.classList.toggle('acik', i <= adimI); e.classList.toggle('son', i === adimI); });
    const g = $('#geri'), il = $('#ileri'); if (g) g.disabled = adimI === 0; if (il) il.disabled = adimI >= st.length - 1;
    const s = st[adimI]; if (s && adimI > 0) s.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function durdur() { if (oynat) { clearInterval(oynat); oynat = null; } const b = $('#oyn'); if (b) b.textContent = 'Oynat'; }

  /* ---------- deneme sınavı ---------- */
  const sureYaz = ms => { ms = Math.max(0, ms); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return `${m}:${String(s).padStart(2, '0')}`; };
  function denemeGiris() {
    $('#ana').innerHTML = `<article class="kagit giris"><h2>Deneme sınavı</h2><p>Final biçiminde, karışık konulardan <b>15 çoktan seçmeli soru</b>. Süre <b>45 dakika</b>. Sorular arasında gidip gelebilirsiniz; doğru cevaplar ve çözümler sınav bittiğinde açılır.</p><p>Her denemede sorular yeniden üretilir: sayılar, değişkenler, birimler ve seçeneklerin yeri değişir.</p><div class="araclar"><button type="button" class="ana" id="basla">Sınavı başlat</button></div></article>`;
    $('#basla').onclick = () => {
      const ks = shuffle(MODS.deneme.konular).slice(0, 15);
      den = { q: ks.map(k => S.uret(k, true)).filter(Boolean), c: {}, i: 0, bitti: false, son: Date.now() + 45 * 60000 };
      den.t = setInterval(() => { const kal = den.son - Date.now(); const el = $('#sure'); if (el) el.textContent = sureYaz(kal); if (kal <= 0) denemeBitir(); }, 1000);
      denemeSoru();
    };
  }
  function denemeSoru() {
    const q = den.q[den.i];
    soru(q, { deneme: true, no: `Soru ${den.i + 1} / ${den.q.length}`, ust: `<span class="sure">Kalan süre <b id="sure">${sureYaz(den.son - Date.now())}</b></span>`, onceki: den.c[den.i], onSec: i => { den.c[den.i] = i; },
      butonlar: `<button type="button" id="dg"${den.i === 0 ? ' disabled' : ''}>Önceki</button>${den.i < den.q.length - 1 ? '<button type="button" class="ana" id="di">Sonraki</button>' : ''}<button type="button" id="db">Sınavı bitir</button>`,
      sonra: () => { const g = $('#dg'), i = $('#di'); if (g) g.onclick = () => { den.i--; denemeSoru(); }; if (i) i.onclick = () => { den.i++; denemeSoru(); }; $('#db').onclick = () => { const bos = den.q.length - Object.keys(den.c).length; if (bos > 0 && !confirm(bos + ' soru boş. Yine de bitirilsin mi?')) return; denemeBitir(); }; } });
  }
  function denemeBitir() {
    if (!den || den.bitti) return; den.bitti = true; clearInterval(den.t);
    let d = 0; den.q.forEach((q, i) => { const c = den.c[i]; const ok = c != null && q.secenek[c].d; if (ok) d++; kaydet(q.konu, ok, c != null && !ok ? q.secenek[c].y : null); });
    den.d = d; denemeSonuc();
  }
  function denemeSonuc() {
    durdur(); const d = den.d;
    $('#ana').innerHTML = `<article class="kagit giris"><h2>Sonuç: ${d} / ${den.q.length}</h2><p>Puan: ${f(d * 100 / den.q.length, 0)} / 100. Bir soruyu seçerek çözümünü görün.</p><ol class="sonuc-liste">${den.q.map((q, i) => { const c = den.c[i]; const ok = c != null && q.secenek[c].d; return `<li><button type="button" data-i="${i}"><span class="${ok ? 'iyi' : 'kotu'}">${c == null ? 'Boş' : ok ? 'Doğru' : 'Yanlış'}</span> ${K[q.konu]}</button></li>`; }).join('')}</ol><div class="araclar"><button type="button" class="ana" id="yeniden">Yeni deneme</button></div></article>`;
    document.querySelectorAll('.sonuc-liste button').forEach(b => b.onclick = () => { const i = +b.dataset.i; soru(den.q[i], { inceleme: true, no: `Soru ${i + 1}`, onceki: den.c[i], butonlar: '<button type="button" id="geriDon" class="ana">Sonuçlara dön</button>', sonra: () => { $('#geriDon').onclick = denemeSonuc; } }); scrollTo({ top: 0 }); });
    $('#yeniden').onclick = denemeGiris;
  }

  /* ---------- karne ---------- */
  function karne() {
    const k = E.store.get(KK, { k: {}, y: {} });
    const sat = Object.keys(K).filter(x => k.k[x]).map(x => ({ ad: K[x], d: k.k[x].d, t: k.k[x].t, o: k.k[x].d / k.k[x].t })).sort((a, b) => a.o - b.o);
    const yan = Object.entries(k.y).sort((a, b) => b[1] - a[1]).slice(0, 10);
    $('#ana').innerHTML = `<article class="kagit giris"><h2>Konu karnem</h2>${sat.length ? `<div class="tblwrap"><table class="t karne"><tr><th>Konu</th><th>Doğru / deneme</th><th>Başarı</th></tr>${sat.map(s => `<tr><td class="l">${s.ad}</td><td>${s.d} / ${s.t}</td><td><span class="cubuk"><span style="width:${s.o * 100}%"></span></span> yüzde ${f(s.o * 100, 0)}</td></tr>`).join('')}</table></div><p class="soluk">En zayıf konular üstte.</p>` : '<p class="soluk">Henüz soru çözmediniz.</p>'}
      <h2>En sık yaptığım hatalar</h2>${yan.length ? `<ol class="hatalar">${yan.map(([a, n]) => `<li>${esc(a)} <span class="soluk">(${n} kez)</span></li>`).join('')}</ol><p class="soluk">Yanlış seçeneklerin çoğu belirli bir düşünme hatasından gelir. Burada hangisini tekrarladığınızı görürsünüz. Kayıtlar yalnız bu tarayıcıda tutulur.</p>` : '<p class="soluk">Henüz kayıt yok.</p>'}<div class="araclar"><button type="button" id="sifirla">Karneyi sıfırla</button></div></article>`;
    $('#sifirla').onclick = () => { if (confirm('Bütün kayıtlar silinsin mi?')) { E.store.set(KK, { k: {}, y: {} }); karne(); } };
  }

  /* ---------- laboratuvar ---------- */
  function labDizin() {
    const id = location.hash.split('/')[1];
    const l = E.LAB.find(x => x.id === id);
    if (l) {
      $('#ana').innerHTML = `<nav class="lab-yol"><a href="#lab">Laboratuvarlar</a> / ${l.ad}</nav><div class="lab" id="labAlan"></div><nav class="lab-alt">${E.LAB.map(x => `<a href="#lab/${x.id}"${x === l ? ' aria-current="page"' : ''}>${x.ad}</a>`).join('')}</nav>`;
      l.kur($('#labAlan')); scrollTo({ top: 0 }); return;
    }
    $('#ana').innerHTML = `<article class="kagit giris"><h2>Laboratuvarlar</h2><p>Her laboratuvarda adı konmuş bir veri seti, tablosu ve elle oynatabileceğiniz bir çizim var. Bir şeyi değiştirmeden önce sonucu tahmin edin, sonra deneyin.</p><ol class="lab-liste">${E.LAB.map((x, i) => `<li><a href="#lab/${x.id}"><span class="lab-no">${i + 1}</span><span><b>${x.ad}</b><br><span class="soluk">${x.kisa}</span></span></a></li>`).join('')}</ol></article>`;
  }

  /* ---------- başlangıç ---------- */
  document.addEventListener('click', e => { const a = e.target.closest('#modlar a'); if (!a) return; const m = a.dataset.m; if (m === durum.mod && m !== 'lab') { e.preventDefault(); baslat(); } });
  const hm = location.hash.slice(1).split('/')[0];
  const m0 = MODS[hm] ? hm : E.store.get('eko1-mod', 'vize'); if (MODS[m0]) durum.mod = m0;
  window.__S = S;
  baslat();
})(window.E);
