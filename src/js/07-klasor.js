/* ================= Kalite klasörü: bölüm bölüm ya da birim birim ================= */
const KS = {gore: 'bolum', birim: ''};
const turSira = ['PR', 'TL', 'FR', 'YD', 'PL', 'LS', 'RH', 'RB'], kodSira = (a, b) => turSira.indexOf(belgeTur(a)) - turSira.indexOf(belgeTur(b)) || trSira(a.kod, b.kod);
const belgeSatir = d => `<li><a href="#belge/${encodeURIComponent(d.kod)}"><code>${kac(d.kod)}</code><span><b>${kac(d.ad)}</b><small>${[TURAD[belgeTur(d)], formMu(d) ? DOLDUR[d.doldur] : '', d.sorumlu].filter(Boolean).map(kac).join(' · ')}</small></span></a>${d.hasta ? rozet('nt', 'Hasta dosyasında') : takipte(d) ? rozet('iy', PERIYOT[d.takip]) : ''}${d.ozel ? rozet('cek', 'Düzenlendi') : ''}</li>`;
const belgeAra = q => { const s = trKucuk(q).split(/\s+/).filter(Boolean); return belgeler().map(d => { const a = trKucuk(d.kod + ' ' + d.ad); d._m ||= trKucuk([d.amac, d.sorumlu, KLASX[d._k]?.ad, ...d.bolumler.flatMap(b => [b.baslik, ...(b.maddeler || []).map(m => m.soru || m), ...(b.alanlar || []), ...(b.sutunlar || [])])].join(' ')); return {d, p: s.every(x => a.includes(x)) ? 2 : s.every(x => (a + ' ' + d._m).includes(x)) ? 1 : 0}; }).filter(x => x.p).sort((a, b) => b.p - a.p || trSira(a.d.kod, b.d.kod)).map(x => x.d); };
SAYFA.klasor = {
  ad: 'Kalite Klasörü',
  ciz(id, alt) {
    if (id === 'birim') { KS.gore = 'birim'; if (alt) KS.birim = alt; } else if (KLASX[id]) return klasorSayfa(id); else if (id === 'ara') return araSayfa(alt);
    else KS.gore = 'bolum';
    const bel = belgeler(), fr = bel.filter(formMu).length;
    const ust = `<header class="sb"><div><h1>Kalite Klasörü</h1><p>${bel.length} doküman: ${fr} form, ${bel.length - fr} talimat, prosedür, plan, liste ve rehber.</p></div><div class="ar"><div class="sek" role="group" aria-label="Görünüm"><a role="button" href="#klasor" aria-pressed="${KS.gore === 'bolum'}">Bölüme göre</a><a role="button" href="#klasor/birim" aria-pressed="${KS.gore === 'birim'}">Birim dosyaları</a></div><button type="button" class="d" data-act="yeni-form">+ Kendi formunu ekle</button></div></header>`;
    if (KS.gore === 'birim') {
      const B = birimler(); if (!B.some(b => b.id === KS.birim)) KS.birim = B[0]?.id; const L = bel.filter(d => belgeBirimleri(d).includes(KS.birim)), g = KLAS.map(k => [k, L.filter(d => d._k === k.id).sort(kodSira)]).filter(x => x[1].length);
      return ust + `<div class="iki"><nav class="yan" aria-label="Birimler">${B.map(b => `<a role="button" href="#klasor/birim/${encodeURIComponent(b.id)}" aria-current="${b.id === KS.birim}"><span>${kac(b.ad)}</span><em>${bel.filter(d => belgeBirimleri(d).includes(b.id)).length}</em></a>`).join('')}</nav><section class="kart"><div class="kb-ust"><h2>${kac(birimAd(KS.birim))} dosyası</h2><p class="so">${L.length} doküman</p><div class="ar"><button type="button" class="d ana" data-act="birim-dosya" data-v="${kac(KS.birim)}">Birim dosyasını yazdır…</button></div></div>${(i => i.length ? `<h3 class="gb">Bu birimden istenen formlar (${i.length})</h3><ul class="bls">${i.map(belgeSatir).join('')}</ul><h3 class="gb" style="margin-top:34px">Birimin kullandığı bütün dokümanlar</h3>` : '')(klasorSirala(bel.filter(d => takipte(d) && isteBirimleri(d).includes(KS.birim))))}${g.map(([k, l]) => `<h3 class="gb b${k.boyut}">${kac(k.ad)}</h3><ul class="bls">${l.map(belgeSatir).join('')}</ul>`).join('')}</section></div>`;
    }
    const y = bugun().slice(0, 4);
    return ust + Object.entries(BOYUT).map(([b, ad]) => `<section class="raf b${b}"><h2>${ad}</h2><div class="sirt">${KLAS.filter(k => k.boyut === b).map(k => { const n = bel.filter(d => d._k === k.id).length, gl = gorevler().filter(g => g.d._k === k.id), o = ozet(gl, y); return `<a href="#klasor/${encodeURIComponent(k.id)}" class="${klasorAcik(k.id) ? '' : 'sol'}"><i>${kac(k.id === 'EH' || k.id === 'DST' || k.id === 'DSS' ? k.kod : k.id)}</i><b>${kac(k.ad)}</b><span>${n} doküman${klasorAcik(k.id) ? o.bek ? ` · geldi ${yuzde(o.oran)}` : '' : ' · birim kapalı'}</span></a>`; }).join('')}</div></section>`).join('');
  }
};
function klasorSayfa(id) {
  const k = KLASX[id], L = belgeler().filter(d => d._k === id), S = VERI.sks.filter(s => s.k === id);
  return `<header class="sb"><div><p class="yol"><a href="#klasor">Kalite Klasörü</a> · ${BOYUT[k.boyut]}</p><h1>${kac(k.ad)}</h1><p>${L.length} doküman${S.length ? ` · ${S.length} SKS standardı` : ''}${klasorAcik(id) ? '' : ' · bu birim Ayarlar’da kapalı'}</p></div><div class="ar">${S.length ? `<button type="button" class="d" data-act="oz-git" data-v="${id}">Öz değerlendirme</button>` : ''}<button type="button" class="d" data-act="yeni-form" data-k="${id}">+ Form ekle</button><button type="button" class="d ana" data-act="klasor-yazdir" data-v="${id}">Klasörü yazdır…</button></div></header>
  <section class="kart">${[['Formlar', ['FR', 'YD']], ['Prosedür ve talimatlar', ['PR', 'TL']], ['Plan, liste, rehber ve rıza belgeleri', ['PL', 'LS', 'RH', 'RB']]].map(([a, t]) => { const l = L.filter(d => t.includes(belgeTur(d))).sort(kodSira); return l.length ? `<h3 class="gb b${k.boyut}">${a}</h3><ul class="bls">${l.map(belgeSatir).join('')}</ul>` : ''; }).join('')}</section>`;
}
const araSayfa = q => { const L = belgeAra(q || ''); return `<header class="sb"><div><h1>“${kac(q)}”</h1><p>${L.length} doküman bulundu. Form adlarında ve maddelerin içinde arandı.</p></div></header><section class="kart"><ul class="bls">${L.slice(0, 120).map(belgeSatir).join('')}</ul>${L.length > 120 ? `<p class="so">İlk 120 sonuç gösteriliyor; aramayı daraltın.</p>` : ''}</section>`; };

/* ---- tek doküman ---- */
SAYFA.belge = {
  ad: 'Doküman',
  ciz(kod) {
    const d = belge(kod); if (!d) return '<section class="kart"><p class="bos">Bu kodda doküman yok.</p></section>';
    const k = KLASX[d._k], f = formMu(d), bk = belgeKunye(kod), R = hepsi('kayit').filter(r => r.kod === kod).sort((a, b) => trSira(b.tarih, a.tarih)), tk = takipte(d);
    return `<header class="sb"><div><p class="yol"><a href="#klasor">Kalite Klasörü</a> · <a href="#klasor/${encodeURIComponent(d._k)}">${kac(k?.ad || '')}</a></p><h1>${kac(d.ad)}</h1><p>${kac(d.amac)}</p></div><div class="ar">${f && !d.hasta ? `<a class="d ana" href="#doldur/${encodeURIComponent(kod)}">Uygulamada doldur</a>` : ''}<button type="button" class="d${f && !d.hasta ? '' : ' ana'}" data-act="bos-yazdir" data-k="${kac(kod)}">${f ? 'Boş formu yazdır' : 'Yazdır'}</button><button type="button" class="d" data-act="belge-duzenle" data-k="${kac(kod)}">Düzenle</button></div></header>
    <div class="dok"><div class="kagitlik">${kagit(d, 'bos')}</div><aside class="kun"><dl><dt>Kod</dt><dd>${kac(kod)}</dd><dt>Tür</dt><dd>${TURAD[belgeTur(d)]}</dd>${f ? `<dt>Doldurma</dt><dd>${DOLDUR[d.doldur]}</dd>` : ''}<dt>Sorumlu</dt><dd>${kac(d.sorumlu)}</dd><dt>Kullanan birimler</dt><dd>${kac(birimMetni(d))}</dd>${d.dayanak?.length ? `<dt>SKS standardı</dt><dd>${d.dayanak.map(s => { const x = VERI.sks.find(y => y.kod === s); return `<span title="${kac(x?.ad || '')}">${s}</span>`; }).join(', ')}</dd>` : ''}${d.mevzuat ? `<dt>Mevzuat</dt><dd>${[].concat(d.mevzuat).map(kac).join('<br>')}</dd>` : ''}<dt>Yayın / revizyon</dt><dd>${tarihTR(bk.yayin || ayar().yayin) || 'yayın tarihi girilmedi'} · Rev ${kac(bk.rev)} <button type="button" class="kb" data-act="kunye" data-k="${kac(kod)}">Değiştir</button></dd></dl>
    ${d.onay ? `<label class="ks"><input type="checkbox" data-deg="belge-onay:${kac(kod)}"${onayBekler(d) ? '' : ' checked'}> Onay alındı: ${kac(d.onay)}</label>${onayBekler(d) ? '<p class="so">İşaretleyince kâğıttaki “TASLAK” satırı kalkar.</p>' : ''}` : ''}
    ${d.hasta ? '<p class="not">Hasta ya da çalışan adı içerir. Basılı doldurulup kişinin dosyasında saklanır; uygulama bu formda kayıt tutmaz.</p>' : f && d.takip !== 'yok' ? `<label class="ks"><input type="checkbox" data-deg="takip-ac:${kac(kod)}"${tk ? ' checked' : ''}> Takip çizelgesinde izle (${trKucuk(PERIYOT[d.takip])})</label>${tk ? `<p class="so">Kimden istenir: ${isteBirimleri(d).map(u => kac(birimAd(u))).join(', ') || 'açık birim yok'} <button type="button" class="kb" data-act="iste-sec" data-k="${kac(kod)}">Değiştir</button></p>` : ''}` : ''}
    ${f && !d.hasta ? `<h3>Doldurulmuş kayıtlar (${R.length})</h3>${R.length ? `<ul class="kys">${R.slice(0, 12).map(r => `<li><a href="#kayit/${r.id}">${tarihTR(r.tarih)} · ${kac(birimAd(r.birim))}</a>${r.puan != null ? ` <b>${yuzde(r.puan)}</b>` : ''}</li>`).join('')}</ul>` : '<p class="so">Henüz yok.</p>'}` : ''}</aside></div>`;
  }
};
/* ---- doldurma ---- */
const FormDurum = {kirli: false};
SAYFA.doldur = {
  ad: 'Form doldur',
  ciz(kod, birim, dn, id) {
    const d = belge(kod); if (!d || d.hasta) return SAYFA.belge.ciz(kod);
    if (!FormDurum.kirli || FormDurum.kod !== kod) { const r = id && al('kayit', id); Object.assign(FormDurum, {kod, id: id || null, v: r ? structuredClone(r.v) : {}, birim: r?.birim || birim || belgeBirimleri(d)[0] || '', donem: r?.donem || dn || (d.takip !== 'yok' ? donemi(bugun(), d.takip) : ''), tarih: r?.tarih || bugun(), kisi: r?.kisi || '', kirli: false}); }
    const F = FormDurum, y = F.donem ? F.donem.slice(0, 4) : bugun().slice(0, 4), D = d.takip === 'yok' ? [] : [+y - 1, +y, +y + 1].flatMap(x => donemler(x, d.takip)).filter(x => donemBas(x) <= bugun() || x === F.donem).reverse();
    return `<header class="sb"><div><p class="yol"><a href="#belge/${encodeURIComponent(kod)}">${kac(kod)}</a></p><h1>${kac(d.ad)}</h1></div><div class="ar"><span class="puan" id="canliPuan"></span><button type="button" class="d" data-act="form-vazgec">Vazgeç</button><button type="button" class="d ana" data-act="form-kaydet">Kaydet</button></div></header>
    <section class="kart fg ust4"><label>Birim<select data-f="birim">${birimSecenek(F.birim)}</select></label>${D.length ? `<label>Dönem<select data-f="donem">${D.map(x => `<option value="${x}"${x === F.donem ? ' selected' : ''}>${donemAd(x)}</option>`).join('')}</select></label>` : ''}<label>Tarih<input type="date" data-f="tarih" value="${F.tarih}"></label><label>Dolduran<input data-f="kisi" value="${kac(F.kisi)}" placeholder="Ad soyad ya da görev"></label></section>
    <div class="kagitlik doldur" id="formAlani">${kagit(d, 'doldur', F.v, {donem: F.donem})}</div><div class="altk"><button type="button" class="d ana" data-act="form-kaydet">Kaydet</button></div>`;
  },
  sonra() { canliPuan(); ustuIsle(); }
};
function canliPuan() {
  const d = belge(FormDurum.kod), e = $('#canliPuan'); if (!d || !e) return; const h = hesapla(d, FormDurum.v);
  e.innerHTML = h.puan == null ? '' : `Uygunluk <b>${yuzde(h.puan)}</b>${h.uygunsuz.length ? ` · ${h.uygunsuz.length} uygunsuz` : ''}`;
  d.bolumler.forEach((b, i) => { if (b.tip === 'olcek') { const t = $(`[data-top="${i}"]`), p = olcekToplam(b, FormDurum.v[i]); if (t) t.textContent = p ?? ''; } });
}
/* üstte seçilen birim ve tarih, formun içindeki boş Birim/Tarih alanına da yazılır; elle yazılan değişmez */
const ustAlan = d => d.bolumler.flatMap((b, i) => b.tip !== 'alan' ? [] : b.alanlar.map(alanCoz).flatMap((a, j) => a.tur === 'birim' && /^(birim|birimi|denetlenen birim)$/i.test(a.ad) ? [[i, j, 'birim']] : a.tur === 'tarih' && /^(tarih|denetim tarihi|form tarihi)$/i.test(a.ad) ? [[i, j, 'tarih']] : []));
function ustuIsle() {
  const F = FormDurum, d = belge(F.kod); if (!d) return;
  for (const [i, j, k] of ustAlan(d)) { const e = $(`[data-y="${i}.${j}"]`, $('#formAlani')); if (e && F.v[i]?.[j] == null) e.value = F[k] || ''; }
}
function formYaz(el) {
  const y = el.dataset.y.split('.'); let o = FormDurum.v, v;
  if (el.type === 'checkbox' && el.dataset.c != null) v = $$(`[data-y="${el.dataset.y}"]`, $('#formAlani')).filter(x => x.checked).map(x => x.dataset.c);
  else if (el.type === 'checkbox') v = el.checked ? 1 : 0; else if (el.type === 'radio') v = +el.value; else v = el.value;
  for (let i = 0; i < y.length - 1; i++) o = o[y[i]] ||= {}; o[y[y.length - 1]] = v; FormDurum.kirli = true; return v;
}
/* kayıtta satırlar {0:{…}} nesneleri olur; boş satır sayısı için uzunluk gerekir */
const satirSay = v => v && typeof v === 'object' && !Array.isArray(v) ? Math.max(-1, ...Object.keys(v).filter(k => /^\d+$/.test(k)).map(Number)) + 1 : v?.length || 0;
CIZER.cizelge = (asil => (b, i, mod, v, o) => { if (v && !Array.isArray(v)) v = Object.assign(Array.from({length: satirSay(v)}), v); return asil(b, i, mod, v, o); })(CIZER.cizelge);
async function formKaydet() {
  const F = FormDurum, d = belge(F.kod); if (!F.birim) { bildir('Birimi seçin.', 'hata'); return; }
  const h = hesapla(d, F.v); if (!Object.keys(F.v).length) { bildir('Form boş; en az bir alan doldurun.', 'hata'); return; }
  for (const [i, j, k] of ustAlan(d)) if (F.v[i]?.[j] == null && F[k]) (F.v[i] ||= {})[j] = F[k];
  const id = F.id || yeniId(); yaz('kayit', id, {kod: F.kod, birim: F.birim, donem: F.donem, tarih: F.tarih, kisi: F.kisi, v: F.v, puan: h.puan, uy: h.uygunsuz.length});
  if (F.donem && takipte(d)) { const k = `${F.kod}|${F.birim}|${F.donem}`, e = al('takip', k) || {}; yaz('takip', k, {d: 'tamam', t: F.tarih, kisi: F.kisi, puan: h.puan, not: e.not || '', kayit: id}); }
  F.kirli = false; F.id = id; bildir('Form kaydedildi.', 'iyi'); location.hash = '#kayit/' + id;
  if (h.uygunsuz.length && await sor(`${h.uygunsuz.length} uygunsuz madde var`, 'Bu maddeler için düzeltici faaliyet (DÖF) açılsın mı?', 'DÖF aç')) defterPencere('dof', null, {kaynak: 'Birim denetimi', birim: F.birim, tanim: `${d.ad} (${F.kod}, ${tarihTR(F.tarih)}):\n- ` + h.uygunsuz.join('\n- ')});
}
SAYFA.kayit = {
  ad: 'Kayıt',
  ciz(id) {
    const r = al('kayit', id), d = r && belge(r.kod); if (!d) return '<section class="kart"><p class="bos">Kayıt bulunamadı.</p></section>';
    return `<header class="sb"><div><p class="yol"><a href="#kayitlar">Doldurulan formlar</a> · <a href="#belge/${encodeURIComponent(r.kod)}">${kac(r.kod)}</a></p><h1>${kac(d.ad)}</h1><p>${kac(birimAd(r.birim))} · ${tarihTR(r.tarih)}${r.donem ? ' · ' + donemAd(r.donem) : ''}${r.kisi ? ' · ' + kac(r.kisi) : ''}${r.puan != null ? ` · uygunluk <b>${yuzde(r.puan)}</b>` : ''}</p></div><div class="ar"><button type="button" class="d tehlike" data-act="kayit-sil" data-id="${id}">Sil</button><a class="d" href="#doldur/${encodeURIComponent(r.kod)}/${encodeURIComponent(r.birim)}/${encodeURIComponent(r.donem || '')}/${id}">Düzelt</a><button type="button" class="d ana" data-act="kayit-yazdir" data-id="${id}">Yazdır</button></div></header><div class="kagitlik">${kayitKagit(r, d)}</div>`;
  }
};
const kayitKagit = (r, d, o) => kagit(d, 'dolu', r.v, {donem: r.donem, ust: `<p class="kyt"><b>Birim:</b> ${kac(birimAd(r.birim))} <b>Tarih:</b> ${tarihTR(r.tarih)}${r.donem ? ` <b>Dönem:</b> ${donemAd(r.donem)}` : ''}${r.kisi ? ` <b>Dolduran:</b> ${kac(r.kisi)}` : ''}${r.puan != null ? ` <b>Uygunluk:</b> ${yuzde(r.puan)}` : ''}</p>`, ...o});
const KY = {ara: '', birim: ''};
SAYFA.kayitlar = {
  ad: 'Doldurulan Formlar',
  ciz() {
    const q = trKucuk(KY.ara), T = hepsi('kayit').sort((a, b) => trSira(b.tarih, a.tarih)), L = T.filter(r => (!KY.birim || r.birim === KY.birim) && (!q || trKucuk(r.kod + ' ' + (belge(r.kod)?.ad || '') + ' ' + birimAd(r.birim) + ' ' + r.kisi).includes(q))), p = L.filter(r => r.puan != null);
    return `<header class="sb"><div><h1>Doldurulan Formlar</h1><p>Uygulamada doldurulan formlar. Kâğıtta doldurulanların yalnız geldiği bilgisi Takip Çizelgesi’ndedir.</p></div></header>${kutular([['Kayıt', L.length], ['Ortalama uygunluk', p.length ? yuzde(p.reduce((a, r) => a + r.puan, 0) / p.length) : '–'], ['Uygunsuz maddesi olan', L.filter(r => r.uy).length]])}
    <section class="kart"><div class="kb-ust"><input type="search" class="ara" placeholder="Form, birim ya da kişi ara" value="${kac(KY.ara)}" data-gir="ky-ara" aria-label="Ara"><select data-deg="ky-birim" aria-label="Birim">${birimSecenek(KY.birim, 'Tüm birimler')}</select></div><div class="kay">${L.length ? `<table class="lis"><thead><tr><th>Tarih</th><th>Form</th><th>Birim</th><th>Dolduran</th><th>Uygunluk</th></tr></thead><tbody>${L.slice(0, 400).map(r => `<tr data-act="git" data-v="kayit/${r.id}" tabindex="0"><td>${tarihTR(r.tarih)}</td><td class="g"><b>${kac(belge(r.kod)?.ad || r.kod)}</b><small>${kac(r.kod)}${r.donem ? ' · ' + donemAd(r.donem) : ''}</small></td><td>${kac(birimAd(r.birim))}</td><td>${kac(r.kisi)}</td><td>${r.puan == null ? '' : yuzde(r.puan)}${r.uy ? ' ' + rozet('uy', r.uy + ' uygunsuz') : ''}</td></tr>`).join('')}</tbody></table>${L.length > 400 ? '<p class="so">Son 400 kayıt gösteriliyor.</p>' : ''}` : '<p class="bos">Kayıt yok. Klasörden bir form açıp “Uygulamada doldur”a basın.</p>'}</div></section>`;
  }
};
/* ---- toplu baskı ---- */
function topluBaski(baslik, L, alt, birim) {
  const ist = L.filter(d => takipte(d) && (!birim || isteBirimleri(d).includes(birim)));
  const gr = [['Formlar', d => ['FR', 'YD'].includes(belgeTur(d))], ['Prosedür ve talimatlar', d => ['PR', 'TL'].includes(belgeTur(d))], ['Plan, liste, rehber, rıza belgesi', d => ['PL', 'LS', 'RH', 'RB'].includes(belgeTur(d))]];
  const p = pencere(`${baslik} – yazdır`, `<p>${alt}</p><div class="dsec dik">${gr.map(([a, f], i) => `<label class="ks"><input type="checkbox" name="g${i}"${i === 0 ? ' checked' : ''}> ${a} (${L.filter(f).length})</label>`).join('')}<label class="ks"><input type="checkbox" name="istenen"${ist.length ? ' checked' : ' disabled'}> Formlardan yalnız ${birim ? 'bu birimden istenenler' : 'takip çizelgesindekiler'} (${ist.length})</label><label class="ks"><input type="checkbox" name="kapak" checked> Kapak ve içindekiler sayfası</label></div><p class="so">Yazdırma penceresinde “PDF olarak kaydet” seçerseniz klasör tek PDF olur. Yatay ve dikey sayfalar kendiliğinden ayarlanır.</p>`, '<button type="button" class="d ana" data-c="1">Yazdır</button>');
  $('[data-c]', p).onclick = () => {
    const f = $('form', p), S = L.filter(d => gr.some(([, t], i) => f['g' + i].checked && t(d)) && (!f.istenen.checked || !formMu(d) || ist.includes(d))); if (!S.length) return bildir('Seçime uyan doküman yok.', 'hata');
    const kapak = f.kapak.checked; pencereKapat();
    yazdir((kapak ? `<section class="kagit dikey kapak"><div class="kpk">${ayar().logo ? `<img src="${ayar().logo}" alt="">` : ''}<small>${kac(ayar().kurum || '')}</small><h1>${kac(baslik)}</h1><p>${S.length} doküman · ${tarihTR(bugun())}</p></div><table class="ft"><thead><tr><th>Kod</th><th>Doküman</th><th>Doldurma</th></tr></thead><tbody>${S.map(d => `<tr><td>${kac(d.kod)}</td><td>${kac(d.ad)}</td><td>${formMu(d) ? DOLDUR[d.doldur] : TURAD[belgeTur(d)]}</td></tr>`).join('')}</tbody></table></section>` : '') + S.map(d => kagit(d, 'bos', null, {coklu: 1})).join(''), baslik, {coklu: 1});
  };
}
const klasorSirala = L => [...L].sort((a, b) => KLAS.indexOf(KLASX[a._k]) - KLAS.indexOf(KLASX[b._k]) || kodSira(a, b));
/* ---- düzenleyici: satır satır metin ---- */
const bolumSatir = b => b.tip === 'alan' ? b.alanlar : b.tip === 'cizelge' ? b.sutunlar : b.tip === 'tablo' ? [b.sutunlar, ...b.satirlar].map(r => r.join(' | ')) : b.tip === 'imza' ? b.kisiler : b.tip === 'metin' ? (b.maddeler || b.paragraf) : b.tip === 'olcek' ? null : b.maddeler;
const TIPAD = {alan: 'Doldurulacak alanlar', kontrol: 'Kontrol listesi', cizelge: 'Çizelge sütunları', gunluk: 'Günlük işaretleme satırları', olcek: 'Puanlı ölçek', tablo: 'Bilgi tablosu (ilk satır başlık, sütunlar | ile ayrılır)', metin: 'Metin', imza: 'İmza yerleri'};
let DZ = null;
function duzenlePencere(d, yeni) {
  DZ = {d: structuredClone({...d, _m: undefined, ozel: undefined}), yeni};
  const x = DZ.d, f = formMu(x);
  const secim = (ad, O, v) => `<select name="${ad}">${Object.entries(O).map(([k, a]) => `<option value="${k}"${k === v ? ' selected' : ''}>${a}</option>`).join('')}</select>`;
  pencere(yeni ? 'Yeni form' : `${x.kod} düzenle`, `<div class="fg">${yeni ? `<label>Klasör<select name="_k">${KLAS.map(k => `<option value="${k.id}"${k.id === x._k ? ' selected' : ''}>${kac(k.ad)}</option>`).join('')}</select></label>` : ''}<label class="${yeni ? '' : 't'}">Ad<input name="ad" value="${kac(x.ad)}" maxlength="90" required></label><label>Sorumlu<input name="sorumlu" value="${kac(x.sorumlu)}"></label>${f ? `<label>Doldurma sıklığı${secim('doldur', DOLDUR, x.doldur)}</label><label>Kalite birimi ne sıklıkla ister${secim('takip', PERIYOT, x.takip)}</label>` : ''}<label>Sayfa${secim('yon', {dikey: 'Dikey', yatay: 'Yatay'}, yatayMi(x) ? 'yatay' : 'dikey')}</label>
    <fieldset class="t"><legend>Kullanan birimler</legend><div class="bsec">${Object.entries(GRUPAD).map(([k, a]) => `<label class="ks"><input type="checkbox" name="b" value="${k}"${x.birim.includes(k) ? ' checked' : ''}> <b>${a}</b></label>`).join('')}${birimler().map(b => `<label class="ks"><input type="checkbox" name="b" value="${kac(b.id)}"${x.birim.includes(b.id) ? ' checked' : ''}> ${kac(b.ad)}</label>`).join('')}</div></fieldset></div>
    <div id="dzBolum">${duzenleBolumler()}</div><div class="araclar">Bölüm ekle: ${['alan', 'kontrol', 'cizelge', 'gunluk', 'metin', 'imza'].map(t => `<button type="button" class="kb" data-act="dz-ekle" data-t="${t}">+ ${TIPAD[t].split(' (')[0]}</button>`).join(' ')}</div><p class="so">Her satır bir maddedir. Alan ve sütunlarda tür belirtmek için sonuna ekleyin: <code>|tarih</code>, <code>|saat</code>, <code>|sayi</code>, <code>|uzun</code>, <code>|onay</code>, <code>|secim:Evet;Hayır</code></p>`,
  `${!yeni && d.ozel ? `<button type="button" class="d tehlike sola" data-act="dz-geri" data-k="${kac(d.kod)}">${d.ozel === 2 ? 'Formu sil' : 'Özgün hâline dön'}</button>` : ''}<button type="button" class="d ana" data-act="dz-kaydet">Kaydet</button>`, true);
}
const duzenleBolumler = () => DZ.d.bolumler.map((b, i) => { const s = bolumSatir(b); return `<fieldset class="dz"><legend>${TIPAD[b.tip] || b.tip}</legend><div class="dzb"><input data-dz="b" data-i="${i}" value="${kac(b.baslik || '')}" placeholder="Başlık" aria-label="Bölüm başlığı">${b.tip === 'kontrol' ? `<select data-dz="o" data-i="${i}" aria-label="Seçenekler">${Object.entries(OLCEK).map(([k, a]) => `<option value="${k}"${k === b.olcek ? ' selected' : ''}>${a.slice(0, 2).join(' / ')}</option>`).join('')}</select>` : ''}${b.tip === 'cizelge' && !b.satirlar ? `<label class="ks">Satır <input data-dz="n" data-i="${i}" inputmode="numeric" value="${b.satir}" size="3"></label>` : ''}<button type="button" class="kb" data-act="dz-yukari" data-i="${i}" ${i ? '' : 'disabled'}>↑</button><button type="button" class="kb" data-act="dz-cikar" data-i="${i}">Çıkar</button></div>${s ? `<textarea data-dz="s" data-i="${i}" rows="${Math.min(14, Math.max(3, s.length + 1))}" aria-label="Satırlar">${kac(s.join('\n'))}</textarea>` : '<p class="so">Puanlı ölçek burada değiştirilemez.</p>'}</fieldset>`; }).join('');
function duzenleOku() {
  $$('#dzBolum [data-dz]').forEach(e => {
    const b = DZ.d.bolumler[+e.dataset.i], t = e.dataset.dz; if (t === 'b') { if (e.value.trim()) b.baslik = e.value.trim(); else delete b.baslik; } if (t === 'o') b.olcek = e.value; if (t === 'n') b.satir = Math.max(1, Math.min(60, parseInt(e.value) || 10));
    if (t === 's') { const L = e.value.split('\n').map(x => x.trim()).filter(Boolean); if (b.tip === 'alan') b.alanlar = L; else if (b.tip === 'cizelge') b.sutunlar = L; else if (b.tip === 'imza') b.kisiler = L; else if (b.tip === 'tablo') { const T = L.map(x => x.split('|').map(y => y.trim())), n = T[0]?.length || 1; b.sutunlar = T[0] || ['']; b.satirlar = T.slice(1).map(r => Array.from({length: n}, (_, j) => r[j] || '')); } else if (b.tip === 'metin' && !b.maddeler) b.paragraf = L; else b.maddeler = L; }
  });
}
function duzenleKaydet() {
  duzenleOku(); const f = $('#pencere form'), x = DZ.d; if (!f.ad.value.trim()) return bildir('Form adını yazın.', 'hata');
  x.ad = f.ad.value.trim(); x.sorumlu = f.sorumlu.value.trim(); if (f.doldur) { x.doldur = f.doldur.value; x.takip = x.hasta ? 'yok' : f.takip.value; } x.yon = f.yon.value; x.birim = $$('[name=b]:checked', f).map(b => b.value); if (!x.birim.length) return bildir('En az bir birim seçin.', 'hata');
  x.bolumler = x.bolumler.filter(b => { const s = bolumSatir(b); return !s || s.length; }); if (!x.bolumler.length) return bildir('Formda en az bir bölüm olmalı.', 'hata');
  if (DZ.yeni) { x._k = f._k.value; const on = `${KLASX[x._k].kod}.FR.`; let n = 70; while (belge(on + n)) n++; x.kod = on + n; x.oncelik = 1; }
  yaz('ozel', x.kod, {d: x}); const k = belgeKunye(x.kod);
  if (!DZ.yeni && al('belge', x.kod) === null && ayar().yayin) yaz('belge', x.kod, {rev: '01', revt: bugun(), yayin: k.yayin});
  else if (!DZ.yeni && al('belge', x.kod)) yaz('belge', x.kod, {...al('belge', x.kod), rev: iki((parseInt(k.rev) || 0) + 1), revt: bugun(), onayli: ''});
  pencereKapat(); bildir(DZ.yeni ? `Form eklendi: ${x.kod}` : 'Form güncellendi.', 'iyi'); location.hash = '#belge/' + encodeURIComponent(x.kod); ciz();
}
/* ---- ana doküman listesi ---- */
const BL = {ara: '', klasor: '', tur: ''};
const gozdenGec = d => { const k = belgeKunye(d.kod), t = k.gozden || k.revt || k.yayin || ayar().yayin; return t ? gunEkle(t, 365) : null; };
SAYFA.belgeler = {
  ad: 'Doküman Listesi',
  ciz() {
    const q = trKucuk(BL.ara), T = belgeler(), L = klasorSirala(T.filter(d => (!BL.klasor || d._k === BL.klasor) && (!BL.tur || belgeTur(d) === BL.tur) && (!q || trKucuk(d.kod + ' ' + d.ad).includes(q)))), g = T.filter(d => { const x = gozdenGec(d); return x && x < bugun(); }).length;
    return `<header class="sb"><div><h1>Doküman Listesi</h1><p>Kod, yayın ve revizyon bilgileri. Bir satıra basıp revizyon girin; basılan belgelerin üst başlığı buradan dolar.</p></div><div class="ar"><button type="button" class="d" data-act="bl-csv">Excel'e aktar</button><button type="button" class="d ana" data-act="bl-yazdir">Listeyi yazdır</button></div></header>
    ${kutular([['Doküman', T.length], ['Yürürlükte', T.filter(d => (belgeKunye(d.kod).durum || (belgeKunye(d.kod).yayin || ayar().yayin ? 'Yürürlükte' : 'Taslak')) === 'Yürürlükte').length], ['Yıllık gözden geçirmesi gelen', g, g ? 'uy' : ''], ['Sizin düzenlediğiniz', T.filter(d => d.ozel).length]])}
    <section class="kart"><div class="kb-ust"><input type="search" class="ara" placeholder="Kod ya da ad ara" value="${kac(BL.ara)}" data-gir="bl-ara" aria-label="Ara"><select data-deg="bl-klasor" aria-label="Klasör"><option value="">Tüm klasörler</option>${KLAS.map(k => `<option value="${k.id}"${k.id === BL.klasor ? ' selected' : ''}>${kac(k.ad)}</option>`).join('')}</select><select data-deg="bl-tur" aria-label="Tür"><option value="">Tüm türler</option>${Object.entries(TURAD).map(([k, a]) => `<option value="${k}"${k === BL.tur ? ' selected' : ''}>${a}</option>`).join('')}</select></div>
    <div class="kay"><table class="lis"><thead><tr><th>Kod</th><th>Doküman</th><th>Yayın</th><th>Rev.</th><th>Rev. tarihi</th><th>Gözden geçirme</th><th>Durum</th></tr></thead><tbody>${L.map(d => { const k = belgeKunye(d.kod), y = k.yayin || ayar().yayin, gg = gozdenGec(d), du = k.durum || (y ? 'Yürürlükte' : 'Taslak'); return `<tr data-act="kunye" data-k="${kac(d.kod)}" tabindex="0"><td><code>${kac(d.kod)}</code></td><td class="g"><b>${kac(d.ad)}</b><small>${kac(KLASX[d._k]?.ad || '')} · ${TURAD[belgeTur(d)]}</small></td><td>${tarihTR(y)}</td><td>${kac(k.rev)}</td><td>${tarihTR(k.revt)}</td><td>${gg ? tarihTR(gg) + (gg < bugun() ? ' ' + rozet('uy', 'zamanı geldi') : '') : ''}</td><td>${rozet(du === 'Yürürlükte' ? 'iy' : 'nt', du)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  }
};
function kunyePencere(kod) {
  const k = belgeKunye(kod), d = belge(kod);
  pencere(`${kod} künyesi`, `<p class="so">${kac(d.ad)}</p><div class="fg"><label>Yayın tarihi<input type="date" name="yayin" value="${k.yayin || ayar().yayin || ''}"></label><label>Revizyon no<input name="rev" value="${kac(k.rev)}"></label><label>Revizyon tarihi<input type="date" name="revt" value="${k.revt || ''}"></label><label>Son gözden geçirme<input type="date" name="gozden" value="${k.gozden || ''}"></label><label>Durum<select name="durum">${['Yürürlükte', 'Taslak', 'Yürürlükten kalktı'].map(x => `<option${x === (k.durum || 'Yürürlükte') ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label class="t">Değişiklik notu<textarea name="not" rows="2">${kac(k.not)}</textarea></label></div>`, `<button type="button" class="d" data-act="kunye-gozden" data-k="${kac(kod)}">Bugün gözden geçirildi</button><a class="d" href="#belge/${encodeURIComponent(kod)}" data-act="pencere-kapat-git">Dokümanı aç</a><button type="button" class="d ana" data-act="kunye-kaydet" data-k="${kac(kod)}">Kaydet</button>`);
}
