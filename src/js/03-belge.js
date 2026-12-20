/* Birimler, klasörler, dokümanlar */
const KLAS = VERI.klasorler.map(([id, ad, kod, boyut]) => ({id, ad, kod, boyut})), KLASX = Object.fromEntries(KLAS.map(k => [k.id, k]));
const BOYUT = {K: 'Kurumsal hizmetler', H: 'Hasta ve çalışan', S: 'Sağlık hizmetleri', D: 'Destek hizmetleri'};
const BELGE0 = VERI.belgeler; let _b = -1, _belge = [], _bx = {};
function belgeler() {
  if (_b !== onbellek) {
    _b = onbellek; const oz = K.ozel, v = new Set(); _belge = [];
    for (const d of BELGE0) { v.add(d.kod); const o = oz[d.kod]; _belge.push(o && !o.sil ? {...o.d, ozel: 1} : d); }
    for (const i in oz) if (!oz[i].sil && !v.has(i)) _belge.push({...oz[i].d, ozel: 2});
    _bx = Object.fromEntries(_belge.map(d => [d.kod, d]));
  }
  return _belge;
}
const belge = kod => (belgeler(), _bx[kod]);
const belgeTur = d => d.kod.split('.')[1];
const birimTum = () => [...VERI.birimler.map(([id, ad, grup, tip]) => ({id, ad, grup: grup.split(' '), tip})),
  ...hepsi('ayar').filter(a => a.id.startsWith('ek:')).map(a => ({id: a.id.slice(3), ad: a.ad, grup: (a.grup || 'destek').split(' '), tip: 'ide', ek: 1}))]
  .map(b => { const a = al('ayar', 'birim:' + b.id); return {...b, ad: a?.ad || b.ad, sorumlu: a?.sorumlu || '', acik: a?.acik != null ? !!a.acik : b.tip.includes(ayar().tip)}; });
let _u = -1, _birim = [], _ux = {};
const birimler = () => { if (_u !== onbellek) { _u = onbellek; const t = birimTum(); _ux = Object.fromEntries(t.map(b => [b.id, b])); _birim = t.filter(b => b.acik); } return _birim; };
const birimAd = id => (birimler(), _ux[id]?.ad || id || '');
const belgeBirimleri = d => {
  const b = birimler(), s = new Set();
  for (const x of d.birim) { if (x === '*') b.forEach(u => s.add(u.id)); else if (x[0] === '@') b.forEach(u => u.grup.includes(x.slice(1)) && s.add(u.id)); else s.add(x); }
  return b.filter(u => s.has(u.id)).map(u => u.id);
};
/* takipte form kimden istenir: kullanıcının seçimi → hazır atama → kullanan birimler */
const isteBirimleri = d => { const b = al('ayar', 'isb:' + d.kod)?.b || d.iste; return b ? belgeBirimleri({birim: b}) : belgeBirimleri(d); };
const GRUPAD = {'*': 'Tüm birimler', '@hasta': 'Hasta bakılan birimler', '@yatak': 'Yataklı birimler', '@lab': 'Laboratuvarlar', '@destek': 'Destek birimleri', '@idari': 'İdari birimler'};
const birimMetni = d => d.birim.map(x => GRUPAD[x] || birimAd(x)).join(', ');
const birimSecenek = (sec, bos = 'Seçin') => (bos !== null ? `<option value="">${kac(bos)}</option>` : '') + birimler().map(b => `<option value="${kac(b.id)}"${b.id === sec ? ' selected' : ''}>${kac(b.ad)}</option>`).join('') + (sec && !birimler().some(b => b.id === sec) ? `<option value="${kac(sec)}" selected>${kac(birimAd(sec))}</option>` : '');

/* ---- form motoru: mod = bos (basılacak boş form) | doldur | dolu ---- */
const OLCEK = {uygun: ['Uygun', 'Uygun değil', 'Kapsam dışı'], evet: ['Evet', 'Hayır', 'Kapsam dışı'], yapildi: ['Yapıldı', 'Yapılmadı', 'Gerekmedi'], var: ['Var', 'Yok', 'Kapsam dışı'], anket5: ['Kesinlikle katılıyorum', 'Katılıyorum', 'Kararsızım', 'Katılmıyorum', 'Kesinlikle katılmıyorum']};
const alanCoz = s => {
  const i = s.indexOf('|'); if (i < 0) return {ad: s, tur: ''};
  const t = s.slice(i + 1), m = t.match(/^(secim|coklu):(.+)$/);
  return {ad: s.slice(0, i), tur: m ? m[1] : t, sec: m ? m[2].split(';').map(x => x.trim()).filter(Boolean) : null};
};
function girdi(a, y, v, mod, dar) {
  if (mod === 'bos') {
    if (a.sec) return `<span class="sc">${a.sec.map(s => `<span>☐ ${kac(s)}</span>`).join(' ')}</span>`;
    if (a.tur === 'onay') return '☐';
    if (dar) return '';
    return a.tur === 'tarih' ? '<span class="cz">…… / …… / 20……</span>' : a.tur === 'saat' ? '<span class="cz">…… : ……</span>' : '';
  }
  if (mod === 'dolu') {
    if (a.tur === 'coklu') return kac([].concat(v || []).join(', '));
    if (a.tur === 'onay') return v ? '☑' : '☐';
    if (a.tur === 'tarih') return tarihTR(v);
    if (a.tur === 'birim') return kac(birimAd(v));
    return kac(v).replace(/\n/g, '<br>');
  }
  const o = `data-y="${y}" aria-label="${kac(a.ad)}"`;
  if (a.tur === 'uzun') return `<textarea ${o} rows="2">${kac(v)}</textarea>`;
  if (a.tur === 'secim') return `<select ${o}><option value=""></option>${a.sec.map(s => `<option${s === v ? ' selected' : ''}>${kac(s)}</option>`).join('')}</select>`;
  if (a.tur === 'coklu') return `<span class="sc">${a.sec.map(s => `<label><input type="checkbox" data-y="${y}" data-c="${kac(s)}"${[].concat(v || []).includes(s) ? ' checked' : ''}> ${kac(s)}</label>`).join(' ')}</span>`;
  if (a.tur === 'onay') return `<input type="checkbox" ${o}${v ? ' checked' : ''}>`;
  if (a.tur === 'birim') return `<select ${o}>${birimSecenek(v)}</select>`;
  const tp = a.tur === 'tarih' ? 'date' : a.tur === 'saat' ? 'time' : 'text';
  return `<input ${o} type="${tp}"${a.tur === 'sayi' ? ' inputmode="decimal"' : ''} value="${kac(v)}">`;
}
const darTur = a => a.tur === 'tarih' ? 12 : a.tur === 'saat' ? 8 : a.tur === 'sayi' ? 9 : a.tur === 'onay' ? 7 : /^(no|sıra|sıra no)$/i.test(a.ad) ? 5 : /paraf|imza/i.test(a.ad) ? 9 : a.sec ? 14 : a.tur === 'uzun' ? 26 : 17;
const GUNIS = ['', '✓', '✗', '–'];
const CIZER = {
  alan(b, i, mod, v) {
    const A = b.alanlar.map(alanCoz), U = A.map(a => a.tur === 'uzun' || !!(a.sec && a.sec.join('').length + a.sec.length * 4 > 30) || a.ad.length > 46);
    let yari = -1; U.forEach((u, j) => { if (u) { if (yari >= 0) U[yari] = true; yari = -1; } else yari = yari >= 0 ? -1 : j; }); if (yari >= 0) U[yari] = true;   // tek kalan yarım alan satırı doldurur
    return `<div class="alan">${A.map((a, j) => {
      return `<div class="${U[j] ? 'uz' : ''}${a.tur === 'uzun' ? ' yk' : ''}"><b>${kac(a.ad)}</b><span>${girdi(a, i + '.' + j, v?.[j], mod)}</span></div>`;
    }).join('')}</div>`;
  },
  kontrol(b, i, mod, v) {
    const L = OLCEK[b.olcek] || OLCEK.uygun, an = b.olcek === 'anket5';
    const hucre = (j, s) => mod === 'doldur'
      ? `<label class="rd s${s}"><input type="radio" name="r${i}_${j}" data-y="${i}.s.${j}" value="${s}"${v?.s?.[j] === s ? ' checked' : ''} aria-label="${kac(L[s])}"><i></i><b class="dar">${kac(L[s])}</b></label>`
      : mod === 'dolu' && v?.s?.[j] === s ? (s === 1 && !an ? '☒' : '☑') : '☐';
    return `<table class="ft kon${an ? ' an' : ''}"><thead><tr><th class="no">No</th><th>${an ? 'İfade' : 'Kontrol maddesi'}</th>${L.map(x => `<th class="sn">${kac(x)}</th>`).join('')}${an ? '' : '<th class="ac">Açıklama</th>'}</tr></thead><tbody>${b.maddeler.map((m, j) =>
      `<tr${mod !== 'bos' && !an && v?.s?.[j] === 1 ? ' class="ku"' : ''}><td class="no">${j + 1}</td><td>${kac(m)}</td>${L.map((x, s) => `<td class="sn">${hucre(j, s)}</td>`).join('')}${an ? '' : `<td class="ac">${mod === 'doldur' ? `<input data-y="${i}.a.${j}" value="${kac(v?.a?.[j])}" aria-label="Açıklama" placeholder="Açıklama">` : mod === 'dolu' ? kac(v?.a?.[j]) : ''}</td>`}</tr>`).join('')}</tbody></table>${mod === 'doldur' && !an ? `<p class="araclar"><button type="button" class="kb" data-act="tumu-uygun" data-i="${i}">Boş kalanları “${kac(L[0])}” yap</button></p>` : ''}`;
  },
  cizelge(b, i, mod, v) {
    const S = b.sutunlar.map(alanCoz), top = S.reduce((a, s) => a + darTur(s), 0), sb = b.satirlar;
    const n = mod === 'bos' ? (sb ? sb.length : b.satir) : Math.max(sb ? sb.length : mod === 'doldur' ? Math.min(b.satir, 8) : 0, v?.length || 0);
    const hc = (s, r, c) => sb && c === 0 && r < sb.length ? `<td class="st">${kac(sb[r])}</td>` : `<td>${mod === 'bos' ? (s.tur === 'onay' ? '☐' : '') : girdi(s, `${i}.${r}.${c}`, v?.[r]?.[c], mod, 1)}</td>`;
    return `<table class="ft ciz"><colgroup>${S.map(s => `<col style="width:${(darTur(s) / top * 100).toFixed(1)}%">`).join('')}</colgroup><thead><tr>${S.map(s => `<th>${kac(s.ad)}${s.sec && mod === 'bos' ? `<small>${s.sec.map(kac).join(' / ')}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${Array.from({length: n}, (_, r) => `<tr>${S.map((s, c) => hc(s, r, c)).join('')}</tr>`).join('')}</tbody></table>${mod === 'doldur' && !sb ? `<p class="araclar"><button type="button" class="kb" data-act="satir-ekle" data-i="${i}">+ Satır ekle</button></p>` : ''}`;
  },
  gunluk(b, i, mod, v, o) {
    const ay = b.donem === 'ay', dn = ay && /^\d{4}-\d\d$/.test(o.donem || '') ? o.donem : null, gn = dn ? +donemSon(dn).slice(8) : 31;
    const G = ay ? Array.from({length: 31}, (_, g) => g + 1) : ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], M = b.maddeler.length;
    const sn = g => !ay ? '' : g > gn ? ' yk' : dn && [0, 6].includes(new Date(+dn.slice(0, 4), +dn.slice(5) - 1, g).getDay()) ? ' hs' : '';
    const hc = (r, g) => {
      const x = v?.[r]?.[g], c = 'g' + sn(g + 1), y = `${i}.${r}.${g}`; if (ay && g + 1 > gn) return '<td class="g yk"></td>';
      if (r >= M || b.deger) return `<td class="${c}">${mod === 'doldur' ? `<input data-y="${y}" value="${kac(x)}"${r < M ? ' inputmode="decimal"' : ' maxlength="4"'} aria-label="${g + 1}">` : mod === 'dolu' ? kac(x) : ''}</td>`;
      return `<td class="${c}${x === 2 ? ' yn' : ''}">${mod === 'doldur' ? `<button type="button" data-act="gun" data-y="${y}" aria-label="${kac(b.maddeler[r])}, ${ay ? g + 1 + '. gün' : G[g]}">${GUNIS[x || 0]}</button>` : mod === 'dolu' ? GUNIS[x || 0] : ''}</td>`;
    };
    return `<table class="ft gun ${ay ? 'ay' : 'hafta'}${b.deger ? ' dg' : ''}"><thead><tr><th class="md">${b.deger ? 'Ölçüm' : 'Yapılan iş'}</th>${G.map((g, j) => `<th class="g${sn(j + 1)}">${g}</th>`).join('')}</tr></thead><tbody>${[...b.maddeler, ...(b.alt || [])].map((m, r) => `<tr${r >= M ? ' class="pr"' : ''}><td class="md">${kac(m)}</td>${G.map((_, g) => hc(r, g)).join('')}</tr>`).join('')}</tbody></table>${b.deger ? '' : `<p class="isaret">✓ yapıldı &nbsp; ✗ yapılmadı &nbsp; – gerekmedi${mod === 'doldur' ? ' · hücreye her basışta işaret değişir' : ''}</p>`}`;
  },
  olcek(b, i, mod, v) {
    const tp = olcekToplam(b, v);
    const secn = (q, j) => q.secenek.map((s, k) => mod === 'doldur' ? `<label><input type="radio" name="o${i}_${j}" data-y="${i}.${j}" value="${k}"${v?.[j] === k ? ' checked' : ''}> ${kac(s[0])} <em>(${s[1]})</em></label>` : `<span>${mod === 'dolu' && v?.[j] === k ? '☑' : '☐'} ${kac(s[0])} <em>(${s[1]})</em></span>`).join(' ');
    return `<table class="ft olc"><thead><tr><th>Değerlendirme</th><th>Seçenekler (puan)</th><th class="pn">Puan</th></tr></thead><tbody>${b.maddeler.map((q, j) => `<tr><td><b>${kac(q.soru)}</b></td><td><span class="sc">${secn(q, j)}</span></td><td class="pn">${mod !== 'bos' && v?.[j] != null ? q.secenek[v[j]]?.[1] ?? '' : ''}</td></tr>`).join('')}<tr class="tp"><td colspan="2"><b>Toplam puan</b>${b.yorum ? ' · ' + b.yorum.map(y => `${y[0] === y[1] ? y[0] : y[0] + '–' + y[1]}: ${kac(y[2])}`).join(' · ') : ''}</td><td class="pn" data-top="${i}">${mod !== 'bos' && tp != null ? tp : ''}</td></tr></tbody></table>`;
  },
  tablo: b => `<table class="ft tab"><thead><tr>${b.sutunlar.map(s => `<th>${kac(s)}</th>`).join('')}</tr></thead><tbody>${b.satirlar.map(r => `<tr${r.some(h => !String(h).trim()) ? ' class="bs"' : ''}>${r.map(h => `<td>${kac(h).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  metin: b => (b.paragraf || []).map(p => `<p>${kac(p)}</p>`).join('') + (b.maddeler ? `<${b.sirali ? 'ol' : 'ul'}>${b.maddeler.map(m => `<li>${kac(m)}</li>`).join('')}</${b.sirali ? 'ol' : 'ul'}>` : ''),
  imza: (b, i, mod, v) => b.kisiler.map((k, j) => `<div><b>${kac(k)}</b><span>${mod === 'doldur' ? `<input data-y="${i}.${j}" value="${kac(v?.[j])}" placeholder="Ad soyad" aria-label="${kac(k)}">` : mod === 'dolu' ? kac(v?.[j]) : ''}</span><small>Ad soyad · Tarih · İmza</small></div>`).join('')
};
const bolumCiz = (b, i, mod, V, o = {}) => `<div class="bl b-${b.tip}">${b.baslik ? `<h3>${kac(b.baslik)}</h3>` : ''}${CIZER[b.tip] ? CIZER[b.tip](b, i, mod, V?.[i], o) : ''}</div>`;
function olcekToplam(b, v) { let t = 0, n = 0; b.maddeler.forEach((q, j) => { if (v?.[j] != null && q.secenek[v[j]]) { t += q.secenek[v[j]][1]; n++; } }); return n ? t : null; }
/* uygunluk yüzdesi ve uygunsuz maddeler */
function hesapla(d, V) {
  let iyi = 0, kotu = 0; const U = [];
  d.bolumler.forEach((b, i) => {
    const v = V?.[i]; if (!v) return;
    if (b.tip === 'kontrol') b.maddeler.forEach((m, j) => {
      const s = v.s?.[j]; if (s == null) return;
      if (b.olcek === 'anket5') { iyi += (4 - s) / 4; kotu += s / 4; } else if (s === 0) iyi++; else if (s === 1) { kotu++; U.push(m + (v.a?.[j] ? ' — ' + v.a[j] : '')); }
    });
    if (b.tip === 'gunluk' && !b.deger) b.maddeler.forEach((m, r) => {
      let x = 0; for (const g in v[r] || {}) { if (v[r][g] === 1) iyi++; if (v[r][g] === 2) { kotu++; x++; } }
      if (x) U.push(`${m} — ${x} gün yapılmadı`);
    });
  });
  return {puan: iyi + kotu ? Math.round(iyi / (iyi + kotu) * 100) : null, uygunsuz: U};
}
const belgeKunye = kod => ({rev: '00', revt: '', ...(al('belge', kod) || {})});
function ustBilgi(d) {
  const a = ayar(), k = belgeKunye(d.kod), yt = k.yayin || a.yayin;
  return `<table class="ust"><tr><td class="lg" rowspan="4">${a.logo ? `<img src="${a.logo}" alt="">` : '<span>LOGO</span>'}</td><td class="ba" rowspan="4"><small>${kac(a.kurum || '……………………………… HASTANESİ')}</small><strong>${kac(d.ad)}</strong></td><td>Doküman Kodu</td><td><b>${kac(d.kod)}</b></td></tr><tr><td>Yayın Tarihi</td><td>${yt ? tarihTR(yt) : '…… / …… / 20……'}</td></tr><tr><td>Revizyon Tarihi</td><td>${k.revt ? tarihTR(k.revt) : ''}</td></tr><tr><td>Revizyon No</td><td>${kac(k.rev)}</td></tr></table>`;
}
/* tıbbi/hukuki içerikte, onaylandı işaretlenene dek kâğıda da basılan uyarı */
const onayBekler = d => d.onay && !al('belge', d.kod)?.onayli;
const onayBlok = () => { const a = ayar(); return `<table class="onayb"><tr><th>Hazırlayan</th><th>Kontrol Eden</th><th>Onaylayan</th></tr><tr><td>${kac(a.hazirlayan)}</td><td>${kac(a.kontrol)}</td><td>${kac(a.onay)}</td></tr></table>`; };
const yatayMi = d => d.yon === 'yatay' || d.bolumler.some(b => b.tip === 'gunluk' && b.donem === 'ay');
const formMu = d => ['FR', 'YD'].includes(belgeTur(d));
function kagit(d, mod, V, o = {}) {
  const onay = o.onay ?? !formMu(d);
  return `<section class="kagit ${yatayMi(d) ? 'yatay' : 'dikey'}${formMu(d) ? '' : ' metin'}"><table class="cerceve"><thead><tr><td>${ustBilgi(d)}</td></tr></thead>${o.coklu ? `<tfoot><tr><td class="alt">${kac(d.kod)} · Sayfa …… / ……</td></tr></tfoot>` : ''}<tbody><tr><td>${onayBekler(d) ? `<p class="onbek">TASLAK: Kullanılmadan önce onayı alınacak: ${kac(d.onay)}.</p>` : ''}${o.ust || ''}${d.bolumler.map((b, i) => bolumCiz(b, i, mod, V, o)).join('')}${onay ? onayBlok() : ''}</td></tr></tbody></table></section>`;
}
/* ---- baskı ---- */
const MM = 96 / 25.4;
/* Az taşan form tek sayfaya (ya da bir eksik sayfaya) sığsın: en çok %18 küçültülür. Ölçüm gizli #baski kutusunda, gerçek sayfa genişliğinde yapılır. */
function sigdir() {
  const k = $('#baski'); k.classList.add('olc');
  for (const e of $$('#baski>.kagit')) {
    const yz = e.classList.contains('yatay'), P = (yz ? 188 : 274) * MM; e.style.width = (yz ? 279 : 190) * MM + 'px';
    const c = $('.cerceve', e); if (!c || e.classList.contains('kapak')) { e.style.width = ''; continue; }
    const dene = () => { const h = c.tHead.offsetHeight + (c.tFoot?.offsetHeight || 0), B = c.tBodies[0].offsetHeight; for (let m = 1; m < 40; m++) { const z = m * P / (B + m * h) * (m === 1 ? .985 : .95); if (z >= .82) return {m, z}; } return {m: 40, z: 1}; };
    let s = dene(); if (s.m > 1) { e.classList.add('siki'); const t = dene(); if (t.m < s.m) s = t; else e.classList.remove('siki'); }   // satır aralığını daraltınca sayfa azalıyorsa
    if (s.z < 1) e.style.zoom = s.z.toFixed(3);
    const al = $('.alt', e); if (al && s.m === 1) al.textContent = al.textContent.replace('…… / ……', '1 / 1');
    e.style.width = '';
  }
  k.classList.remove('olc');
}
function yazdir(html, ad, o = {}) {
  $('#baski').innerHTML = html;
  const yz = 'font:8pt "Segoe UI",Arial;color:#555', alt = o.coklu ? '' : `@bottom-left{content:"${(o.kod || '').replace(/["\\]/g, '')}";${yz}}@bottom-right{content:"Sayfa " counter(page) " / " counter(pages);${yz}}`;
  $('#sayfaStil').textContent = `@page dikey{size:210mm 297mm;margin:10mm 10mm 12mm;${alt}}@page yatay{size:297mm 210mm;margin:9mm 9mm 11mm;${alt}}`;
  const b = document.title; document.title = dosyaAd(ad || b); document.body.classList.add('baskida');
  const bitti = () => { document.title = b; document.body.classList.remove('baskida'); $('#baski').innerHTML = ''; removeEventListener('afterprint', bitti); };
  addEventListener('afterprint', bitti);
  return Promise.all($$('#baski img').map(r => r.decode().catch(() => 0))).then(() => { sigdir(); if (!window.__BASKI_DENEME) window.print(); });
}
