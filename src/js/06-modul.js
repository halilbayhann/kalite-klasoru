/* ---- klasör ↔ birim: birim hastanede yoksa klasörü de soluk gösterilir, öz değerlendirmede kapsam dışı sayılır ---- */
const KLBIRIM = {AS: 'acil', AH: 'amel', YB: 'ybu', YD: 'yybu', DH: 'dogum', 'Dİ': 'diyaliz', END: 'endo', PH: 'psikiyatri', RH: 'trsm', BL: 'biyokimya', ML: 'mikro', PL: 'patoloji', DL: 'doku', KH: 'kemo', ON: 'nakil', FR: 'ftr', PB: 'palyatif', ES: 'evde', STA: 'aferez', TH: 'kan', RG: 'radyoloji', POL: 'pol'};
const klasorAcik = k => !KLBIRIM[k] || birimler().some(b => b.id === KLBIRIM[k]);

/* ================= El hijyeni gözlemi ================= */
const MESLEK = ['Hekim', 'Hemşire / ebe', 'Yardımcı sağlık personeli', 'Diğer'];
const ENDK = ['Hasta ile temas öncesi', 'Aseptik işlem öncesi', 'Vücut sıvısı bulaşma riski sonrası', 'Hasta ile temas sonrası', 'Hasta çevresi ile temas sonrası'];
const EYLEM = {o: 'Ovma', y: 'Yıkama', e: 'Yalnız eldiven', x: 'Yapılmadı'};
const uydu = f => f[2] === 'o' || f[2] === 'y';
const uyum = F => F.length ? F.filter(uydu).length / F.length * 100 : null;
const GZ = {yil: null, birim: '', ac: null, m: 1, e: [], gl: null};
const gozlemler = (y, b) => hepsi('gozlem').filter(r => (!y || r.tarih.startsWith(y)) && (!b || r.birim === b)).sort((a, c) => trSira(c.tarih, a.tarih));
SAYFA.gozlem = {
  ad: 'El Hijyeni Gözlemi',
  ciz(id) {
    if (id && al('gozlem', id)) return gozlemSayfa(id);
    GZ.yil ||= bugun().slice(0, 4); const G = gozlemler(GZ.yil, GZ.birim), F = G.flatMap(r => r.F.map(f => [...f, r])), hb = birimler().filter(b => b.grup.includes('hasta'));
    const grup = (L, f) => L.map((a, i) => { const x = F.filter(y => f(y, i)), u = uyum(x); return [a, u || 0, x.length ? `${yuzde(u)} (${x.length})` : '–', x.length]; }).filter(x => x[3]);
    const cey = [1, 2, 3, 4].map(c => [`${c}. çeyrek`, F.filter(f => donemi(f[3].tarih, '3aylik') === `${GZ.yil}-Ç${c}`)]).filter(x => x[1].length).map(([a, x]) => [a, uyum(x), `${yuzde(uyum(x))} (${x.length})`]);
    const bg = [...new Set(G.map(r => r.birim))], bir = bg.map(b => { const x = G.filter(r => r.birim === b).flatMap(r => r.F), u = uyum(x); return [birimAd(b), u || 0, `${yuzde(u)} (${x.length})`]; }).sort((a, b) => b[1] - a[1]);
    const eksik = hb.filter(b => !gozlemler(GZ.yil).some(r => r.birim === b.id));
    return `<header class="sb"><div><h1>El Hijyeni Gözlemi</h1><p>Haberli gözlem, 5 endikasyon. Uyum = (ovma + yıkama) ÷ gözlenen fırsat.</p></div><div class="ar">${yilSec('gz-yil', GZ.yil)}<label class="ys">Birim <select data-deg="gz-birim">${birimSecenek(GZ.birim, 'Tümü')}</select></label><button type="button" class="d" data-act="gz-yazdir">Sonuçları yazdır</button><button type="button" class="d ana" data-act="gz-yeni">+ Gözlem başlat</button></div></header>
      ${kutular([['Uyum', yuzde(uyum(F))], ['Gözlenen fırsat', sayi(F.length)], ['Gözlem oturumu', G.length], ['Gözlem yapılmayan birim', eksik.length, eksik.length ? 'uy' : '', eksik.slice(0, 3).map(b => b.ad).join(', ') + (eksik.length > 3 ? '…' : '')]])}
      ${F.length ? `<section class="kart dort">${cubukGrafik('Meslek grubuna göre uyum', grup(MESLEK, (f, i) => f[0] === i), 10, 100)}${cubukGrafik('Endikasyona göre uyum', grup(ENDK, (f, i) => f[1].includes(i)), 10, 100)}${cubukGrafik('Birime göre uyum', bir, 40, 100)}${cubukGrafik('Çeyreklere göre uyum', cey, 10, 100)}</section>` : ''}
      <section class="kart"><h2>Oturumlar</h2><div class="kay">${G.length ? `<table class="lis"><thead><tr><th>Tarih</th><th>Birim</th><th>Gözlemci</th><th>Fırsat</th><th>Uyum</th></tr></thead><tbody>${G.map(r => `<tr data-act="gz-ac" data-id="${r.id}" tabindex="0"><td>${tarihTR(r.tarih)}</td><td class="g"><b>${kac(birimAd(r.birim))}</b></td><td>${kac(r.gozlemci)}</td><td>${r.F.length}</td><td>${yuzde(uyum(r.F))}</td></tr>`).join('')}</tbody></table>` : '<p class="bos">Bu yıl gözlem yok. “+ Gözlem başlat” ile birimi seçip klinikte telefon ya da bilgisayardan işaretleyin.</p>'}</div></section>`;
  }
};
function gozlemSayfa(id) {
  const r = al('gozlem', id), u = uyum(r.F);
  return `<header class="sb"><div><p class="yol"><a href="#gozlem">El Hijyeni Gözlemi</a></p><h1>${kac(birimAd(r.birim))}</h1><p>${tarihTR(r.tarih)} · Gözlemci: ${kac(r.gozlemci || '–')} · ${r.F.length} fırsat · uyum <b>${yuzde(u)}</b></p></div><div class="ar"><button type="button" class="d tehlike" data-act="gz-sil" data-id="${id}">Oturumu sil</button><a class="d ana" href="#gozlem">Bitir</a></div></header>
  <section class="kart gzl"><fieldset><legend>1. Kim</legend><div class="sek">${MESLEK.map((m, i) => `<button type="button" data-act="gz-m" data-v="${i}" aria-pressed="${GZ.m === i}">${m}</button>`).join('')}</div></fieldset>
  <fieldset><legend>2. Endikasyon (birden çok olabilir)</legend><div class="end">${ENDK.map((m, i) => `<button type="button" data-act="gz-e" data-v="${i}" aria-pressed="${GZ.e.includes(i)}"><b>${i + 1}</b>${m}</button>`).join('')}</div></fieldset>
  <fieldset><legend>3. Ne yaptı (basınca kaydedilir)</legend><div class="eyl">${Object.entries(EYLEM).map(([k, a]) => `<button type="button" class="e-${k}" data-act="gz-y" data-id="${id}" data-v="${k}">${a}</button>`).join('')}</div></fieldset></section>
  <section class="kart"><div class="kb-ust"><h2>Bu oturum</h2><div class="ar">${r.F.length ? `<button type="button" class="d" data-act="gz-geri" data-id="${id}">Son işareti geri al</button>` : ''}</div></div>${r.F.length ? `<div class="kay"><table class="lis"><thead><tr><th>No</th><th>Meslek</th><th>Endikasyon</th><th>Eylem</th></tr></thead><tbody>${r.F.map((f, i) => [f, i]).reverse().map(([f, i]) => `<tr><td>${i + 1}</td><td>${MESLEK[f[0]]}</td><td class="g">${f[1].map(e => ENDK[e]).join('; ')}</td><td>${rozet(uydu(f) ? 'iy' : 'kr', EYLEM[f[2]])}</td></tr>`).join('')}</tbody></table></div>` : '<p class="bos">Önce kimi gözlediğinizi ve endikasyonu seçin, sonra yaptığı işleme basın.</p>'}</section>`;
}
function gozlemRapor() {
  const G = gozlemler(GZ.yil, GZ.birim), F = G.flatMap(r => r.F), sat = (L, f) => L.map((a, i) => { const x = F.filter(y => f(y, i)), s = k => x.filter(y => y[2] === k).length; return `<tr><td>${kac(a)}</td><td>${x.length}</td><td>${s('o')}</td><td>${s('y')}</td><td>${s('e')}</td><td>${s('x')}</td><td><b>${yuzde(uyum(x))}</b></td></tr>`; }).join('');
  const bas = a => `<thead><tr><th>${a}</th><th>Fırsat</th><th>Ovma</th><th>Yıkama</th><th>Yalnız eldiven</th><th>Yapılmadı</th><th>Uyum</th></tr></thead>`;
  const B = [...new Set(G.map(r => r.birim))];
  yazdir(listeKagit(`El Hijyeni Gözlem Sonuçları – ${GZ.yil}${GZ.birim ? ' – ' + birimAd(GZ.birim) : ''}`, `<p>Toplam ${F.length} fırsat, genel uyum <b>${yuzde(uyum(F))}</b>. Uyum = (ovma + yıkama) ÷ fırsat.</p><table class="ft">${bas('Meslek')}<tbody>${sat(MESLEK, (f, i) => f[0] === i)}</tbody></table><table class="ft">${bas('Endikasyon')}<tbody>${sat(ENDK, (f, i) => f[1].includes(i))}</tbody></table><table class="ft">${bas('Birim')}<tbody>${B.map(b => { const x = G.filter(r => r.birim === b).flatMap(r => r.F), s = k => x.filter(y => y[2] === k).length; return `<tr><td>${kac(birimAd(b))}</td><td>${x.length}</td><td>${s('o')}</td><td>${s('y')}</td><td>${s('e')}</td><td>${s('x')}</td><td><b>${yuzde(uyum(x))}</b></td></tr>`; }).join('')}</tbody></table>`, 'dikey'), `El hijyeni gözlem sonuçları ${GZ.yil}`);
}

/* ================= Göstergeler ================= */
const GOS = VERI.gosterge, GOSX = Object.fromEntries(GOS.map(g => [g.kod, g]));
const GS = {yil: null, bolum: '', izle: true, ara: ''};
const gosIzle = g => { const a = al('ayar', 'gi:' + g.kod); return a ? !!a.v : klasorAcik(g.bolum); };
const gosHedef = g => { const a = al('ayar', 'gh:' + g.kod); return a ? (a.v === '' ? null : +a.v) : g.hedef; };
const gosDeger = (g, dn) => { const r = al('gosterge', `${g.kod}|${dn}`); if (!r || r.pay === '' || r.pay == null) return null; if (!g.payda) return +r.pay; return +r.payda ? +r.pay / +r.payda * (g.carpan || 1) : null; };
const gosDurum = (g, v) => { const h = gosHedef(g); if (v == null || h == null || isNaN(h)) return null; return g.yon === 'yuksek' ? v >= h : v <= h; };
const gosYaz = (g, v) => v == null ? '–' : (g.birim === '%' || g.birim === '‰' ? g.birim + sayi(v, 2) : sayi(v, 2) + (g.birim ? ' ' + g.birim : ''));
function cizgi(g, yil) {
  const D = donemler(yil, g.donem), V = D.map(d => gosDeger(g, d)), h = gosHedef(g), X = V.filter(v => v != null); if (!X.length) return '';
  const W = 720, H = 240, l = 46, s = 16, u = 16, a = 28, mx = Math.max(...X, h ?? 0) * 1.12 || 1, x = i => D.length === 1 ? (l + W - s) / 2 : l + i * (W - l - s) / (D.length - 1), y = v => u + (1 - v / mx) * (H - u - a);
  const ad = d => g.donem === 'aylik' ? AYK[+d.slice(5) - 1] : g.donem === 'yillik' ? d : donemAd(d).replace(' ' + yil, '');
  let yol = '', kes = true; V.forEach((v, i) => { if (v == null) { kes = true; return; } yol += `${kes ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; kes = false; });
  const son = V.map((v, i) => v != null ? i : -1).filter(i => i >= 0).pop();
  return `<figure class="cz-s"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kac(g.ad)}, ${yil}">${[0, .25, .5, .75, 1].map(t => `<line class="iz" x1="${l}" x2="${W - s}" y1="${y(mx * t)}" y2="${y(mx * t)}"/><text x="${l - 6}" y="${y(mx * t) + 4}" text-anchor="end">${sayi(mx * t, mx < 10 ? 1 : 0)}</text>`).join('')}${D.map((d, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${ad(d)}</text>`).join('')}${h != null && !isNaN(h) ? `<line class="hd" x1="${l}" x2="${W - s}" y1="${y(h)}" y2="${y(h)}"/><text class="ht" x="${W - s}" y="${y(h) - 5}" text-anchor="end">Hedef ${sayi(h, 2)}</text>` : ''}<path class="sr" d="${yol}"/>${V.map((v, i) => v == null ? '' : `<g class="nk" tabindex="0"><circle class="dk" cx="${x(i)}" cy="${y(v)}" r="14"/><circle cx="${x(i)}" cy="${y(v)}" r="4.5"/><title>${donemAd(D[i])}: ${gosYaz(g, v)}</title>${i === son ? `<text class="dg" x="${x(i)}" y="${y(v) - 10}" text-anchor="${i === D.length - 1 ? 'end' : 'middle'}">${gosYaz(g, v)}</text>` : ''}</g>`).join('')}</svg></figure>`;
}
SAYFA.gosterge = {
  ad: 'Göstergeler',
  ciz(kod) {
    GS.yil ||= bugun().slice(0, 4); const g = GOSX[kod];
    if (g) return gostergeSayfa(g);
    const q = trKucuk(GS.ara), L = GOS.filter(g => (!GS.izle || gosIzle(g)) && (!GS.bolum || g.bolum === GS.bolum) && (!q || trKucuk(g.kod + g.ad).includes(q)));
    const T = L.map(g => { const D = donemler(GS.yil, g.donem), V = D.map(d => gosDeger(g, d)), i = V.map((v, j) => v != null ? j : -1).filter(j => j >= 0).pop(); return {g, D, V, son: i == null ? null : V[i], sd: i == null ? '' : D[i]}; });
    const dl = T.filter(x => x.son != null), hd = dl.filter(x => gosDurum(x.g, x.son) != null);
    return `<header class="sb"><div><h1>Göstergeler</h1><p>Bakanlığın Gösterge Yönetimi Rehberi (Sürüm 3.0) hastane göstergeleri. Pay ve paydayı girin, sonucu uygulama hesaplar.</p></div><div class="ar">${yilSec('gs-yil', GS.yil)}</div></header>
    ${kutular([['İzlenen gösterge', GOS.filter(gosIzle).length, '', GOS.length + ' göstergeden'], ['Verisi girilen', dl.length], ['Hedefi tutan', hd.filter(x => gosDurum(x.g, x.son)).length, '', hd.length + ' hedefli göstergeden'], ['Hedef dışı', hd.filter(x => !gosDurum(x.g, x.son)).length, hd.some(x => !gosDurum(x.g, x.son)) ? 'uy' : '']])}
    <section class="kart"><div class="kb-ust"><input type="search" class="ara" placeholder="Gösterge ara" value="${kac(GS.ara)}" data-gir="gs-ara" aria-label="Gösterge ara"><select data-deg="gs-bolum" aria-label="Bölüm"><option value="">Tüm bölümler</option>${[...new Set(GOS.map(g => g.bolum))].map(b => `<option value="${b}"${b === GS.bolum ? ' selected' : ''}>${kac(KLASX[b]?.ad || b)}</option>`).join('')}</select><label class="ks"><input type="checkbox" data-deg="gs-izle"${GS.izle ? ' checked' : ''}> Yalnız izlenenler</label><div class="ar"><button type="button" class="d" data-act="gs-csv">Excel'e aktar</button></div></div>
    <div class="kay">${T.length ? `<table class="lis"><thead><tr><th>Gösterge</th><th>Dönem</th><th>Hedef</th><th>Son değer</th><th>${GS.yil} seyri</th></tr></thead><tbody>${T.map(({g, V, son, sd}) => { const d = gosDurum(g, son), X = V.filter(v => v != null), mx = Math.max(...X, 0) || 1; return `<tr data-act="git" data-v="gosterge/${kac(g.kod)}" tabindex="0"><td class="g"><b>${kac(g.ad)}</b><small>${kac(g.kod)} · ${kac(KLASX[g.bolum]?.ad || '')}</small></td><td>${PERIYOT[g.donem] || ''}</td><td>${gosHedef(g) != null ? (g.yon === 'yuksek' ? '≥ ' : '≤ ') + gosYaz(g, gosHedef(g)) : ''}</td><td>${son != null ? `${gosYaz(g, son)} ${d == null ? '' : rozet(d ? 'iy' : 'uy', d ? 'hedefte' : 'hedef dışı')}<small>${donemAd(sd)}</small>` : ''}</td><td><span class="mn" aria-hidden="true">${V.map(v => `<i style="height:${v == null ? 0 : Math.max(6, v / mx * 100)}%"></i>`).join('')}</span></td></tr>`; }).join('')}</tbody></table>` : '<p class="bos">Bu süzgeçte gösterge yok.</p>'}</div></section>`;
  }
};
function gostergeSayfa(g) {
  const h = gosHedef(g), el = /el hijyeni uyum/i.test(g.ad);
  return `<header class="sb"><div><p class="yol"><a href="#gosterge">Göstergeler</a> · ${kac(KLASX[g.bolum]?.ad || '')}</p><h1>${kac(g.ad)}</h1><p>${kac(g.kod)} · ${PERIYOT[g.donem]}</p></div><div class="ar">${yilSec('gs-yil', GS.yil)}${el ? `<button type="button" class="d" data-act="gs-el" data-k="${kac(g.kod)}">Gözlemlerden doldur</button>` : ''}<button type="button" class="d" data-act="gs-dof" data-k="${kac(g.kod)}">DÖF aç</button></div></header>
  <section class="kart"><div class="fml"><div><small>Pay</small>${kac(g.pay)}</div>${g.payda ? `<div><small>Payda</small>${kac(g.payda)}</div><div><small>Çarpan</small>× ${g.carpan}</div>` : ''}<label><small>Hedef (${g.yon === 'yuksek' ? 'en az' : 'en çok'})</small><input inputmode="decimal" value="${h ?? ''}" data-deg="gs-hedef:${kac(g.kod)}" placeholder="kurum belirler"></label><label class="ks"><input type="checkbox" data-deg="gs-iz:${kac(g.kod)}"${gosIzle(g) ? ' checked' : ''}> İzleniyor</label></div>
  ${cizgi(g, GS.yil)}
  <div class="kay"><table class="lis gir"><thead><tr><th>Dönem</th><th>${g.payda ? 'Pay' : 'Değer'}</th>${g.payda ? '<th>Payda</th>' : ''}<th>Sonuç</th><th>Analiz ve iyileştirme notu</th></tr></thead><tbody>${donemler(GS.yil, g.donem).map(d => { const r = al('gosterge', `${g.kod}|${d}`) || {}, v = gosDeger(g, d), k = kac(`${g.kod}|${d}`), s = gosDurum(g, v); return `<tr><td>${donemAd(d)}</td><td><input inputmode="decimal" data-deg="gs-v:${k}:pay" value="${kac(r.pay ?? '')}" aria-label="Pay, ${donemAd(d)}"></td>${g.payda ? `<td><input inputmode="decimal" data-deg="gs-v:${k}:payda" value="${kac(r.payda ?? '')}" aria-label="Payda, ${donemAd(d)}"></td>` : ''}<td>${gosYaz(g, v)} ${s == null ? '' : rozet(s ? 'iy' : 'uy', s ? 'hedefte' : 'hedef dışı')}</td><td class="g"><input data-deg="gs-v:${k}:not" value="${kac(r.not ?? '')}" aria-label="Not, ${donemAd(d)}"></td></tr>`; }).join('')}</tbody></table></div></section>`;
}

/* ================= Öz değerlendirme (SKS Hastane 6.1) ================= */
const SKSL = VERI.sks, OZ = {dn: null, bolum: null, yalniz: false};
const OZAD = {K: 'Karşılanıyor', KK: 'Kısmen', KM: 'Karşılanmıyor', DD: 'Değerl. dışı'};
const sksKl = s => s.k;
const bolumDisi = (dn, k) => { const r = al('ozdeg', `${dn}|#${k}`); return r ? !!r.disi : !klasorAcik(k); };
/* kitabın formülü: [(A + B − C) / D] × 100 */
function kalitePuani(dn, L = SKSL) {
  let A = 0, B = 0, C = 0, D = 0, n = 0, t = 0;
  for (const s of L) {
    if (bolumDisi(dn, s.k)) continue; t++; const r = al('ozdeg', `${dn}|${s.kod}`); if (!r?.d) continue; n++;
    if (r.d === 'DD') continue;
    if (s.o) { if (r.d === 'K') B += s.puan; continue; }
    D += s.puan; if (r.d === 'K') A += s.puan; else if (r.d === 'KK') { A += s.puan / 2; if (s.c) C += s.puan / 5; } else if (s.c) C += s.puan / 2;
  }
  return {puan: D ? Math.max(0, Math.min(100, (A + B - C) / D * 100)) : null, n, t};
}
SAYFA.ozdeg = {
  ad: 'Öz Değerlendirme',
  ciz() {
    OZ.dn ||= donemi(bugun(), '6aylik'); const y = +bugun().slice(0, 4), G = KLAS.filter(k => SKSL.some(s => s.k === k.id)); OZ.bolum ||= G[0].id;
    const top = kalitePuani(OZ.dn), k = OZ.bolum, S = SKSL.filter(s => s.k === k), bp = kalitePuani(OZ.dn, S), dis = bolumDisi(OZ.dn, k);
    const acik = SKSL.filter(s => !bolumDisi(OZ.dn, s.k)), say2 = d => acik.filter(s => al('ozdeg', `${OZ.dn}|${s.kod}`)?.d === d).length, cek = acik.filter(s => s.c && ['KM', 'KK'].includes(al('ozdeg', `${OZ.dn}|${s.kod}`)?.d)).length;
    const L = OZ.yalniz ? S.filter(s => ['KM', 'KK'].includes(al('ozdeg', `${OZ.dn}|${s.kod}`)?.d)) : S;
    return `<header class="sb"><div><h1>Öz Değerlendirme</h1><p>SKS Hastane Sürüm 6.1 standartları, kitaptaki puanlama formülüyle. Yılda en az iki kez yapılır.</p></div><div class="ar"><label class="ys">Dönem <select data-deg="oz-dn">${[y - 1, y, y + 1].flatMap(x => donemler(x, '6aylik')).map(d => `<option value="${d}"${d === OZ.dn ? ' selected' : ''}>${donemAd(d)}</option>`).join('')}</select></label><button type="button" class="d" data-act="oz-yazdir">Raporu yazdır</button><button type="button" class="d" data-act="oz-csv">Excel'e aktar</button></div></header>
    ${kutular([['Kalite puanı', top.puan == null ? '–' : sayi(top.puan, 1), '', `${top.n}/${top.t} standart puanlandı`], ['Karşılanıyor', say2('K')], ['Kısmen / karşılanmıyor', say2('KK') + ' / ' + say2('KM'), say2('KM') ? 'uy' : ''], ['Eksik çekirdek standart', cek, cek ? 'kr' : '']])}
    <div class="iki"><nav class="yan" aria-label="Bölümler">${G.map(g => { const p = kalitePuani(OZ.dn, SKSL.filter(s => s.k === g.id)), ds = bolumDisi(OZ.dn, g.id); return `<button type="button" data-act="oz-bolum" data-v="${g.id}" aria-current="${g.id === k}" class="${ds ? 'sol' : ''}"><span>${kac(g.ad)}</span><em>${ds ? 'kapsam dışı' : p.n ? `${sayi(p.puan)} · ${p.n}/${p.t}` : `0/${p.t}`}</em>${ds ? '' : cubuk(p.t ? p.n / p.t * 100 : 0)}</button>`; }).join('')}</nav>
    <section class="kart"><div class="kb-ust"><h2>${kac(KLASX[k].ad)}</h2><p class="so">${dis ? 'Bu dönem kapsam dışı' : `${bp.n}/${bp.t} puanlandı${bp.puan != null ? ` · bölüm puanı ${sayi(bp.puan, 1)}` : ''}`}</p><div class="ar"><label class="ks"><input type="checkbox" data-deg="oz-disi"${dis ? ' checked' : ''}> Bölüm kapsam dışı</label><label class="ks"><input type="checkbox" data-deg="oz-yalniz"${OZ.yalniz ? ' checked' : ''}> Yalnız eksikler</label>${dis ? '' : `<button type="button" class="d" data-act="oz-tumu">Boşları “karşılanıyor” yap</button>`}</div></div>
    ${dis ? '<p class="bos">Hastanede bu hizmet yoksa bölüm puana katılmaz. Gerekçesini öz değerlendirme raporuna yazın.</p>' : `<div class="kay"><table class="lis oz"><thead><tr><th>Standart</th><th>Puan</th><th>Durum</th><th>Bulgu / kanıt</th></tr></thead><tbody>${L.map(s => { const r = al('ozdeg', `${OZ.dn}|${s.kod}`) || {}, bg = belgeler().filter(d => d.dayanak?.includes(s.kod)); return `<tr class="${r.d === 'KM' ? 'ku' : ''}"><td class="g"><b>${s.kod}</b> ${kac(s.ad)} ${s.c ? rozet('cek', 'Çekirdek') : ''}${s.o ? rozet('nt', 'Opsiyonel') : ''}<small>Kitap s. ${s.s}${bg.length ? ' · İlgili: ' + bg.slice(0, 4).map(d => `<a href="#belge/${encodeURIComponent(d.kod)}" title="${kac(d.ad)}">${kac(d.kod)}</a>`).join(', ') + (bg.length > 4 ? ` +${bg.length - 4}` : '') : ''}</small></td><td>${s.puan}</td><td><div class="sek kc" role="group" aria-label="${s.kod} durumu">${Object.keys(OZAD).map(x => `<button type="button" class="o-${x}" data-act="oz-d" data-k="${s.kod}" data-v="${x}" aria-pressed="${r.d === x}" title="${OZAD[x]}">${x === 'DD' ? 'Dışı' : x}</button>`).join('')}</div></td><td><input data-deg="oz-n:${s.kod}" value="${kac(r.n ?? '')}" aria-label="${s.kod} bulgu">${['KK', 'KM'].includes(r.d) ? `<button type="button" class="kb" data-act="oz-dof" data-k="${s.kod}">DÖF aç</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>${L.length ? '' : '<p class="bos">Bu bölümde eksik işaretlenen standart yok.</p>'}`}
    <p class="so kn">K karşılanıyor (tam puan), KK kısmen (yarı puan), KM karşılanmıyor (0). Çekirdek standart kısmen ise puanın beşte biri, karşılanmıyorsa yarısı ayrıca düşer. Göstergeler (her biri 20 puan) bu hesaba katılmadı. Standartların tam metni Bakanlığın SKS Hastane 6.1 kitabındadır; buradaki başlıklar kısaltmadır.</p></section></div>`;
  }
};
function ozdegRapor() {
  const t = kalitePuani(OZ.dn), G = KLAS.filter(k => SKSL.some(s => s.k === k.id)), E = SKSL.filter(s => !bolumDisi(OZ.dn, s.k) && ['KK', 'KM'].includes(al('ozdeg', `${OZ.dn}|${s.kod}`)?.d));
  yazdir(listeKagit(`SKS Öz Değerlendirme Raporu – ${donemAd(OZ.dn)}`, `<p>Kalite puanı: <b>${t.puan == null ? '–' : sayi(t.puan, 1)}</b> · puanlanan standart ${t.n}/${t.t}. Gösterge puanları dahil değildir.</p><table class="ft"><thead><tr><th>Bölüm</th><th>Puanlanan</th><th>Bölüm puanı</th><th>Kısmen</th><th>Karşılanmıyor</th></tr></thead><tbody>${G.map(g => { const S = SKSL.filter(s => s.k === g.id), p = kalitePuani(OZ.dn, S), n = d => S.filter(s => al('ozdeg', `${OZ.dn}|${s.kod}`)?.d === d).length; return bolumDisi(OZ.dn, g.id) ? `<tr><td>${kac(g.ad)}</td><td colspan="4">Kapsam dışı</td></tr>` : `<tr><td>${kac(g.ad)}</td><td>${p.n}/${p.t}</td><td>${p.puan == null ? '' : sayi(p.puan, 1)}</td><td>${n('KK') || ''}</td><td>${n('KM') || ''}</td></tr>`; }).join('')}</tbody></table><h3>İyileştirilecek standartlar (${E.length})</h3><table class="ft"><thead><tr><th>Kod</th><th>Standart</th><th>Durum</th><th>Bulgu</th></tr></thead><tbody>${E.map(s => { const r = al('ozdeg', `${OZ.dn}|${s.kod}`); return `<tr><td>${s.kod}${s.c ? ' (Ç)' : ''}</td><td>${kac(s.ad)}</td><td>${OZAD[r.d]}</td><td>${kac(r.n)}</td></tr>`; }).join('')}</tbody></table>`, 'dikey'), `SKS öz değerlendirme ${OZ.dn}`);
}
