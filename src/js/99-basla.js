/* ================= Yönlendirme ================= */
const MENU = [['panel', 'Genel Bakış'], ['takip', 'Takip Çizelgesi'], ['klasor', 'Kalite Klasörü'], ['kayitlar', 'Doldurulan Formlar'], null, ['dof', 'DÖF Takibi'], ['olay', 'İstenmeyen Olaylar'], ['egitim', 'Eğitim Takibi'], ['gozlem', 'El Hijyeni Gözlemi'], ['gosterge', 'Göstergeler'], ['komite', 'Komiteler ve Kararlar'], ['cihaz', 'Cihaz ve Kalibrasyon'], null, ['ozdeg', 'Öz Değerlendirme'], ['belgeler', 'Doküman Listesi'], ['ayarlar', 'Ayarlar ve Yedek'], ['yardim', 'Nasıl Kullanılır']];
const yolOku = () => { const p = location.hash.slice(1).split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); return SAYFA[p[0]] ? p : ['panel']; };
const ANA = {belge: 'klasor', doldur: 'klasor', kayit: 'kayitlar'};
function menuCiz(s) {
  const g = gecikenler().filter(x => x.h === 'gecikti').length, d = hepsi('dof').filter(dofGec).length, R = {takip: g, dof: d};
  $('#menu').innerHTML = MENU.map(m => m ? `<a href="#${m[0]}"${(ANA[s] || s) === m[0] ? ' aria-current="page"' : ''}>${m[1]}${R[m[0]] ? `<b title="Geciken">${R[m[0]]}</b>` : ''}</a>` : '<hr>').join('');
}
function ciz() {
  const p = yolOku(), S = SAYFA[p[0]]; menuCiz(p[0]);
  $('#icerik').innerHTML = S.ciz(...p.slice(1)); document.title = (S.ad || '') + ' · Kalite Klasörü'; S.sonra?.(...p.slice(1));
}
let sonYol = location.hash;
addEventListener('hashchange', async () => {
  if (FormDurum.kirli && !location.hash.startsWith('#doldur/' + encodeURIComponent(FormDurum.kod))) {
    const hedef = location.hash; history.replaceState(null, '', sonYol);
    if (!await sor('Form kaydedilmedi', 'Bu formda kaydedilmemiş bilgiler var. Çıkarsanız silinir.', 'Kaydetmeden çık', true)) return;
    FormDurum.kirli = false; location.hash = hedef; if (hedef === sonYol) ciz(); return;
  }
  sonYol = location.hash; document.body.classList.remove('menuacik'); ciz(); scrollTo(0, 0);
});
addEventListener('beforeunload', e => { if (FormDurum.kirli || zaman) { depoyaYaz(); if (FormDurum.kirli) e.preventDefault(); } });
const yenile = () => tekrarKaydir(ciz);
const git = h => { if (location.hash === '#' + h) ciz(); else location.hash = '#' + h; };
const dofAc = o => defterPencere('dof', null, o);

/* ================= Tıklamalar ================= */
const ACT = {
  'pencere-kapat': pencereKapat, 'pencere-kapat-git': pencereKapat,
  menu: () => document.body.classList.toggle('menuacik'),
  git: e => git(e.dataset.v),
  tema: () => { const t = {oto: 'koyu', koyu: 'acik', acik: 'oto'}[ayar().tema] || 'oto'; ayarYaz({tema: t}); temaUygula(); bildir('Görünüm: ' + {oto: 'bilgisayarla aynı', koyu: 'koyu', acik: 'açık'}[t]); },
  'dosya-kaydet': () => dosyayaKaydet(), 'dosya-farkli': () => dosyayaKaydet(true), paylasim: paylasimKopyasi,
  'yedek-indir': () => indir(`kalite-klasoru-yedek-${bugun()}.json`, JSON.stringify({kimlik: KIMLIK, zaman: Date.now(), k: K}), 'application/json'),
  'ornek-yukle': async () => { if (await sor('Örnek kayıtlar', 'Uydurma adlarla örnek kayıtlar eklenir. Kendi kayıtlarınıza dokunulmaz, istediğinizde tek tuşla silebilirsiniz.', 'Yükle')) { ornekYukle(); git('panel'); } },
  'ornek-sil': async () => { if (await sor('Örnekleri sil', 'Yalnız örnek kayıtlar silinir; sizin girdikleriniz kalır.', 'Örnekleri sil')) ornekSil(); },
  'hepsini-sil': async () => { if (await sor('Bütün kayıtları sil', 'Takip, DÖF, eğitim, olay ve diğer bütün kayıtlar silinir. Ayarlar ve düzenlediğiniz formlar kalır. Önce yedek indirmeniz önerilir.', 'Hepsini sil', true)) { for (const t of TABLO) if (!['ayar', 'ozel', 'belge'].includes(t)) for (const i in K[t]) if (!K[t][i].sil) K[t][i] = {sil: 1, g: Math.max(Date.now(), K[t][i].g + 1)}; kaydetPlanla(); ciz(); bildir('Kayıtlar silindi.'); } },
  'logo-sil': () => { ayarYaz({logo: ''}); ciz(); },
  'birim-ekle': () => { const p = pencere('Birim ekle', `<div class="fg"><label>Birim adı<input name="ad" required></label><label>Türü<select name="grup"><option value="hasta yatak">Yataklı klinik</option><option value="hasta">Hasta bakılan, yataksız</option><option value="lab">Laboratuvar</option><option value="destek">Destek birimi</option><option value="idari">İdari birim</option></select></label></div><p class="so">Birim, türüne uyan genel formları kendiliğinden alır.</p>`, '<button type="button" class="d ana" data-c>Ekle</button>'); $('[data-c]', p).onclick = () => { const f = $('form', p); if (!f.ad.value.trim()) return f.ad.focus(); yaz('ayar', 'ek:' + yeniId(), {ad: f.ad.value.trim(), grup: f.grup.value}); pencereKapat(); ciz(); }; },
  'komite-ekle': () => { const p = pencere('Komite ekle', '<div class="fg"><label>Komite adı<input name="ad"></label><label>Yılda en az kaç toplantı<input name="n" inputmode="numeric" value="4"></label></div>', '<button type="button" class="d ana" data-c>Ekle</button>'); $('[data-c]', p).onclick = () => { const f = $('form', p); if (!f.ad.value.trim()) return f.ad.focus(); yaz('ayar', 'komite:' + yeniId(), {ad: f.ad.value.trim(), n: parseInt(f.n.value) || 0}); pencereKapat(); bildir('Komite eklendi.', 'iyi'); ciz(); }; },
  yp: e => { const [a, b, c] = e.dataset.g.split(':'); if (a === 'tk') { Object.assign(TK, {gore: 'birim', sec: b, yil: bugun().slice(0, 4)}); git('takip'); } else if (a === 'df') { git(b); defterPencere(b, c); } else git(a); },
  'yp-hepsi': () => { PN.hepsi = !PN.hepsi; yenile(); },
  /* takip */
  'tk-gore': e => { TK.gore = e.dataset.v; TK.sec = null; ciz(); }, 'tk-sec': e => { TK.sec = e.dataset.v; yenile(); },
  hucre: e => { const k = e.dataset.k; if (!TK.hizli) return hucrePencere(k); const r = al('takip', k); if (r?.kayit || r?.not) return hucrePencere(k); yaz('takip', k, r ? null : {d: 'tamam', t: bugun(), kisi: '', puan: null, not: ''}); yenile(); },
  'hucre-kaydet': e => { hucreKaydet(e.dataset.k); pencereKapat(); yenile(); }, 'hucre-sil': e => { yaz('takip', e.dataset.k, null); pencereKapat(); yenile(); },
  'hucre-dof': e => { const [kod, u, dn] = e.dataset.k.split('|'); hucreKaydet(e.dataset.k); dofAc({kaynak: 'Takip çizelgesi', birim: u, tanim: `${belge(kod).ad} (${kod}), ${donemAd(dn)}: `}); },
  'tk-toplu': () => {
    const L = gorevler().filter(g => g.birim === TK.sec), D = [...new Set(L.flatMap(g => donemler(TK.yil, g.per)))].filter(d => donemBas(d) <= bugun()).sort((a, b) => trSira(donemSon(b), donemSon(a)) || trSira(a, b)); if (!D.length) return bildir('Bu yıl için açık dönem yok.');
    const gc = donemi(gunEkle(bugun().slice(0, 7) + '-01', -1), 'aylik'), v = D.includes(gc) ? gc : D[0];
    const liste = dn => L.filter(g => donemler(TK.yil, g.per).includes(dn)).map(g => { const h = hucre(g.kod, g.birim, dn); return `<label class="ks"><input type="checkbox" name="k" value="${kac(`${g.kod}|${g.birim}|${dn}`)}"${h === 'tamam' ? ' checked disabled' : ['muaf', 'uygunsuz'].includes(h) ? ' disabled' : ''}> <code>${kac(g.kod)}</code> ${kac(g.d.ad)}${h === 'tamam' ? ' <em>zaten işaretli</em>' : ''}</label>`; }).join('') || '<p class="bos">Bu dönemde form yok.</p>';
    const p = pencere(`${birimAd(TK.sec)}: gelen formlar`, `<div class="fg"><label>Dönem<select name="dn">${D.map(d => `<option value="${d}"${d === v ? ' selected' : ''}>${donemAd(d)}</option>`).join('')}</select></label><label>Geliş tarihi<input type="date" name="t" value="${bugun()}"></label><label>Teslim eden<input name="kisi"></label></div><p class="araclar"><button type="button" class="kb" data-h>Tümünü seç</button></p><div class="tops">${liste(v)}</div>`, '<button type="button" class="d ana" data-c>Seçilenleri “geldi” yap</button>', true), f = $('form', p);
    f.dn.onchange = () => { $('.tops', p).innerHTML = liste(f.dn.value); }; $('[data-h]', p).onclick = () => $$('[name=k]:not(:disabled)', p).forEach(x => x.checked = true);
    $('[data-c]', p).onclick = () => { const S = $$('[name=k]:checked:not(:disabled)', p); if (!S.length) return bildir('Form seçilmedi.', 'hata'); S.forEach(x => yaz('takip', x.value, {d: 'tamam', t: f.t.value || bugun(), kisi: f.kisi.value.trim(), puan: null, not: ''})); pencereKapat(); yenile(); bildir(`${S.length} form işaretlendi.`, 'iyi'); };
  },
  'tk-yazdir': () => { const B = TK.gore === 'birim', L = gorevler().filter(g => (B ? g.birim : g.d._k) === TK.sec).sort((a, b) => trSira(a.kod, b.kod)), ad = B ? birimAd(TK.sec) : KLASX[TK.sec].ad; yazdir(listeKagit(`Form Takip Çizelgesi ${TK.yil} – ${ad}`, (B ? takipTablo(L, TK.yil, 'Form', 1) : [...new Set(L.map(g => g.birim))].map(u => `<h3>${kac(birimAd(u))}</h3>` + takipTablo(L.filter(g => g.birim === u), TK.yil, 'Form', 1)).join('')) + '<p class="isaret">✓ geldi, uygun · ! eksik ya da uygunsuz · – gerekmedi · ◷ toplanacak · ✕ gecikti</p>'), `Takip ${TK.yil} ${ad}`); },
  'birim-dosya': e => { const u = e.dataset.v; topluBaski(`${birimAd(u)} Kalite Dosyası`, klasorSirala(belgeler().filter(d => belgeBirimleri(d).includes(u))), 'Bu birimin kullandığı dokümanlar boş olarak basılır.', u); },
  /* klasör */
  'klasor-yazdir': e => { const k = KLASX[e.dataset.v]; topluBaski(`${k.ad} Klasörü`, klasorSirala(belgeler().filter(d => d._k === k.id)), 'Klasördeki dokümanlar boş olarak basılır.'); },
  'bos-yazdir': e => { const d = belge(e.dataset.k); if (!formMu(d)) return yazdir(kagit(d, 'bos'), `${d.kod} ${d.ad}`, {kod: d.kod}); const p = pencere('Boş form yazdır', `<p>${kac(d.ad)}</p><div class="fg"><label>Kaç nüsha<input name="n" inputmode="numeric" value="1"></label></div><label class="ks"><input type="checkbox" name="onay"> Özgün nüsha: hazırlayan, kontrol eden ve onaylayan alanlarını ekle</label>`, '<button type="button" class="d ana" data-c>Yazdır</button>'); $('[data-c]', p).onclick = () => { const f = $('form', p), n = Math.max(1, Math.min(50, parseInt(f.n.value) || 1)), o = f.onay.checked; pencereKapat(); yazdir(kagit(d, 'bos', null, {onay: o, coklu: n > 1}).repeat(n), `${d.kod} ${d.ad}`, {kod: d.kod, coklu: n > 1}); }; },
  'belge-duzenle': e => duzenlePencere(belge(e.dataset.k)), 'yeni-form': e => duzenlePencere({_k: e.dataset.k || 'KY', kod: 'YENI.FR.00', ad: '', sorumlu: '', amac: '', dayanak: [], doldur: 'aylik', takip: 'aylik', birim: ['*'], bolumler: [{tip: 'alan', baslik: 'Genel bilgiler', alanlar: ['Tarih|tarih', 'Birim|birim']}, {tip: 'kontrol', baslik: 'Kontrol maddeleri', olcek: 'uygun', maddeler: ['Birinci madde']}, {tip: 'imza', kisiler: ['Dolduran', 'Birim sorumlusu']}]}, true),
  'dz-ekle': e => { duzenleOku(); const t = e.dataset.t; DZ.d.bolumler.push({alan: {tip: t, alanlar: ['Tarih|tarih']}, kontrol: {tip: t, olcek: 'uygun', maddeler: ['Yeni madde']}, cizelge: {tip: t, sutunlar: ['Tarih|tarih', 'Açıklama', 'Paraf'], satir: 12}, gunluk: {tip: t, donem: 'ay', maddeler: ['Yeni iş'], alt: ['Yapan (paraf)']}, metin: {tip: t, paragraf: ['Açıklama']}, imza: {tip: t, kisiler: ['Dolduran']}}[t]); $('#dzBolum').innerHTML = duzenleBolumler(); },
  'dz-cikar': e => { duzenleOku(); DZ.d.bolumler.splice(+e.dataset.i, 1); $('#dzBolum').innerHTML = duzenleBolumler(); }, 'dz-yukari': e => { duzenleOku(); const i = +e.dataset.i, B = DZ.d.bolumler; [B[i - 1], B[i]] = [B[i], B[i - 1]]; $('#dzBolum').innerHTML = duzenleBolumler(); },
  'dz-kaydet': duzenleKaydet, 'dz-geri': async e => { const k = e.dataset.k, oz = belge(k).ozel === 2; if (await sor(oz ? 'Formu sil' : 'Özgün hâline dön', oz ? 'Kendi eklediğiniz form klasörden kalkar.' : 'Bu formda yaptığınız değişiklikler silinir.', oz ? 'Sil' : 'Geri dön', true)) { yaz('ozel', k, null); if (oz) git('klasor'); else ciz(); } },
  'iste-sec': e => { const d = belge(e.dataset.k), v = new Set(isteBirimleri(d)), p = pencere('Form kimden istensin?', `<p class="so">${kac(d.kod)} ${kac(d.ad)}. Seçtiğiniz her birim için takip çizelgesinde ayrı satır açılır.</p><div class="bsec">${birimler().map(b => `<label class="ks"><input type="checkbox" name="b" value="${kac(b.id)}"${v.has(b.id) ? ' checked' : ''}> ${kac(b.ad)}</label>`).join('')}</div>`, '<button type="button" class="d ana" data-c>Kaydet</button>'); $('[data-c]', p).onclick = () => { const s = $$('[name=b]:checked', p).map(x => x.value); if (!s.length) return bildir('En az bir birim seçin.', 'hata'); yaz('ayar', 'isb:' + d.kod, {b: s}); pencereKapat(); yenile(); }; },
  kunye: e => kunyePencere(e.dataset.k), 'kunye-kaydet': e => { const f = $('#pencere form'); yaz('belge', e.dataset.k, {...(al('belge', e.dataset.k) || {}), yayin: f.yayin.value, rev: f.rev.value.trim() || '00', revt: f.revt.value, gozden: f.gozden.value, durum: f.durum.value, not: f.not.value.trim()}); pencereKapat(); yenile(); }, 'kunye-gozden': e => { $('#pencere form').gozden.value = bugun(); ACT['kunye-kaydet'](e); },
  'bl-csv': () => indir(`dokuman-listesi-${bugun()}.csv`, csv([['Kod', 'Doküman adı', 'Tür', 'Klasör', 'Yayın tarihi', 'Revizyon no', 'Revizyon tarihi', 'Gözden geçirme', 'Durum', 'Sorumlu', 'Kullanan birimler'], ...klasorSirala(belgeler()).map(d => { const k = belgeKunye(d.kod); return [d.kod, d.ad, TURAD[belgeTur(d)], KLASX[d._k]?.ad, tarihTR(k.yayin || ayar().yayin), k.rev, tarihTR(k.revt), tarihTR(gozdenGec(d)), k.durum || '', d.sorumlu, birimMetni(d)]; })]), 'text/csv;charset=utf-8'),
  'bl-yazdir': () => yazdir(listeKagit('Doküman Listesi', `<table class="ft"><thead><tr><th>Kod</th><th>Doküman adı</th><th>Klasör</th><th>Yayın tarihi</th><th>Rev. no</th><th>Rev. tarihi</th></tr></thead><tbody>${klasorSirala(belgeler().filter(d => (!BL.klasor || d._k === BL.klasor) && (!BL.tur || belgeTur(d) === BL.tur))).map(d => { const k = belgeKunye(d.kod); return `<tr><td>${kac(d.kod)}</td><td>${kac(d.ad)}</td><td>${kac(KLASX[d._k]?.ad)}</td><td>${tarihTR(k.yayin || ayar().yayin)}</td><td>${kac(k.rev)}</td><td>${tarihTR(k.revt)}</td></tr>`; }).join('')}</tbody></table>`), 'Doküman Listesi'),
  /* form doldurma */
  'form-kaydet': formKaydet, 'form-vazgec': () => git('belge/' + encodeURIComponent(FormDurum.kod)),
  'tumu-uygun': e => { const i = e.dataset.i, b = belge(FormDurum.kod).bolumler[i]; b.maddeler.forEach((_, j) => { if (FormDurum.v[i]?.s?.[j] == null) { const r = $(`[data-y="${i}.s.${j}"][value="0"]`, $('#formAlani')); r.checked = true; formYaz(r); } }); canliPuan(); },
  'satir-ekle': e => { const i = +e.dataset.i, b = belge(FormDurum.kod).bolumler[i], tb = $('tbody', e.closest('.bl')), r = tb.rows.length; tb.insertAdjacentHTML('beforeend', `<tr>${b.sutunlar.map((s, c) => `<td>${girdi(alanCoz(s), `${i}.${r}.${c}`, '', 'doldur', 1)}</td>`).join('')}</tr>`); $('input,select,textarea', tb.lastElementChild)?.focus(); },
  gun: e => { const [i, r, g] = e.dataset.y.split('.'), v = FormDurum.v, x = ((v[i]?.[r]?.[g] || 0) + 1) % 4; ((v[i] ||= {})[r] ||= {})[g] = x; FormDurum.kirli = true; e.textContent = GUNIS[x]; e.parentElement.classList.toggle('yn', x === 2); canliPuan(); },
  'kayit-sil': async e => { const id = e.dataset.id, r = al('kayit', id); if (!await sor('Kaydı sil', 'Doldurulan form silinir; takip çizelgesindeki “geldi” işareti kalır.', 'Sil', true)) return; const k = `${r.kod}|${r.birim}|${r.donem}`, t = al('takip', k); if (t?.kayit === id) yaz('takip', k, {...t, kayit: undefined}); yaz('kayit', id, null); git('kayitlar'); },
  'kayit-yazdir': e => { const r = al('kayit', e.dataset.id), d = belge(r.kod); yazdir(kayitKagit(r, d), `${r.kod} ${birimAd(r.birim)} ${r.tarih}`, {kod: r.kod}); },
  /* defterler */
  'df-yeni': e => defterPencere(e.dataset.t), 'df-ac': e => defterPencere(e.dataset.t, e.dataset.id), 'df-kaydet': e => { if (defterKaydet(e.dataset.t, e.dataset.id)) { pencereKapat(); yenile(); bildir('Kaydedildi.', 'iyi'); } },
  'df-sil': async e => { const {t, id} = e.dataset; if (await sor('Kaydı sil', 'Bu kayıt silinir.', 'Sil', true)) { yaz(t, id, null); yenile(); } },
  'df-satir': e => { const o = DEFTER[e.dataset.t].alan.find(x => x[0] === e.dataset.a)[3], tb = $('tbody', $(`[data-satir="${e.dataset.a}"]`)); tb.insertAdjacentHTML('beforeend', satirGirdi(o.s, tb.rows.length)); },
  'df-dof': e => { const r = al(e.dataset.t, e.dataset.id); dofAc(DEFTER[e.dataset.t].dof(r)); },
  'df-tek': e => { const r = al(e.dataset.t, e.dataset.id); pencereKapat(); yazdir(defterKagit(e.dataset.t, r), r.no, {kod: r.no}); },
  'df-yazdir': e => { const t = e.dataset.t, c = DEFTER[t]; yazdir(listeKagit(c.ad + (c.yilsiz ? '' : ' ' + DF[t].yil), defterTablo(t, defterListe(t), 1)), c.ad); },
  'df-csv': e => { const t = e.dataset.t, A = DEFTER[t].alan; indir(`${t}-${DF[t].yil || bugun()}.csv`, csv([A.map(a => a[1]), ...defterListe(t).map(r => A.map(([a, , tur]) => tur === 'tarih' ? tarihTR(r[a]) : tur === 'birim' ? birimAd(r[a]) : tur === 'satir' ? kararlar(r).map(x => `${x[0]} (${x[1] || ''}, ${tarihTR(x[2])}, ${x[3] || ''})`).join(' / ') : r[a]))]), 'text/csv;charset=utf-8'); },
  'egitim-taslak': async () => { const y = DF.egitim.yil, v = new Set(hepsi('egitim').filter(r => (r.plan || '').startsWith(y)).map(r => r.konu)), L = EGITIM_TASLAK.filter(x => !v.has(x[1])); if (!L.length) return bildir('Taslaktaki eğitimlerin hepsi listede var.'); if (!await sor(`${y} eğitim planı`, `${L.length} eğitim, aylara dağıtılmış olarak “Planlandı” durumunda eklenir. Tarihleri sonra değiştirebilirsiniz.`, 'Ekle')) return; L.forEach(([a, k, h, s, t], i) => { const p = `${y}-${iki(a)}-${iki(i % 2 ? 17 : 8)}`; yaz('egitim', yeniId() + i, {no: siradakiNo('egitim', p), konu: k, tur: t || 'Hizmet içi eğitim', hedef: h, birim: '', egitici: '', plan: p, gercek: '', sure: String(s), hedefs: '', katilan: '', on: '', son: '', memnun: '', durum: 'Planlandı', kanit: '', not: ''}); }); ciz(); bildir('Plan taslağı eklendi.', 'iyi'); },
  /* el hijyeni */
  'gz-yeni': () => { const p = pencere('Gözlem başlat', `<div class="fg"><label>Birim<select name="b">${birimSecenek(GZ.birim)}</select></label><label>Tarih<input type="date" name="t" value="${bugun()}"></label><label>Gözlemci<input name="g" value="${kac(GZ.gl || '')}"></label></div><p class="so">Çalışanların adı yazılmaz; yalnız meslek grubu seçilir.</p>`, '<button type="button" class="d ana" data-c>Başla</button>'); $('[data-c]', p).onclick = () => { const f = $('form', p); if (!f.b.value) return bildir('Birimi seçin.', 'hata'); GZ.gl = f.g.value.trim(); GZ.e = []; const id = yeniId(); yaz('gozlem', id, {tarih: f.t.value || bugun(), birim: f.b.value, gozlemci: GZ.gl, F: []}); pencereKapat(); git('gozlem/' + id); }; },
  'gz-ac': e => git('gozlem/' + e.dataset.id), 'gz-m': e => { GZ.m = +e.dataset.v; yenile(); }, 'gz-e': e => { const i = +e.dataset.v; GZ.e = GZ.e.includes(i) ? GZ.e.filter(x => x !== i) : [...GZ.e, i].sort(); yenile(); },
  'gz-y': e => { if (!GZ.e.length) return bildir('Önce endikasyonu seçin.', 'hata'); const r = al('gozlem', e.dataset.id); yaz('gozlem', e.dataset.id, {...r, F: [...r.F, [GZ.m, GZ.e, e.dataset.v]]}); GZ.e = []; yenile(); },
  'gz-geri': e => { const r = al('gozlem', e.dataset.id); yaz('gozlem', e.dataset.id, {...r, F: r.F.slice(0, -1)}); yenile(); }, 'gz-sil': async e => { if (await sor('Oturumu sil', 'Bu gözlem oturumundaki bütün işaretler silinir.', 'Sil', true)) { yaz('gozlem', e.dataset.id, null); git('gozlem'); } }, 'gz-yazdir': gozlemRapor,
  /* gösterge */
  'gs-dof': e => { const g = GOSX[e.dataset.k]; dofAc({kaynak: 'Gösterge sonucu', tanim: `${g.ad} (${g.kod}): `}); },
  'gs-el': e => { const g = GOSX[e.dataset.k]; let n = 0; for (const d of donemler(GS.yil, g.donem)) { const F = gozlemler(GS.yil).filter(r => donemi(r.tarih, g.donem) === d).flatMap(r => r.F); if (F.length) { n++; yaz('gosterge', `${g.kod}|${d}`, {...(al('gosterge', `${g.kod}|${d}`) || {}), pay: String(F.filter(uydu).length), payda: String(F.length)}); } } ciz(); bildir(n ? `${n} dönem gözlemlerden dolduruldu.` : 'Bu yıl gözlem yok.', n ? 'iyi' : ''); },
  'gs-csv': () => indir(`gostergeler-${GS.yil}.csv`, csv([['Kod', 'Gösterge', 'Bölüm', 'Dönem', 'Pay', 'Payda', 'Sonuç', 'Birim', 'Hedef', 'Not'], ...GOS.flatMap(g => donemler(GS.yil, g.donem).map(d => [g, d, al('gosterge', `${g.kod}|${d}`)]).filter(x => x[2]).map(([g, d, r]) => [g.kod, g.ad, KLASX[g.bolum]?.ad, donemAd(d), r.pay, r.payda, gosDeger(g, d) == null ? '' : sayi(gosDeger(g, d), 2), g.birim, gosHedef(g) ?? '', r.not]))]), 'text/csv;charset=utf-8'),
  /* öz değerlendirme */
  'oz-bolum': e => { OZ.bolum = e.dataset.v; yenile(); }, 'oz-git': e => { OZ.bolum = e.dataset.v; git('ozdeg'); },
  'oz-d': e => { const k = `${OZ.dn}|${e.dataset.k}`, r = al('ozdeg', k) || {}; yaz('ozdeg', k, {n: r.n || '', d: r.d === e.dataset.v ? '' : e.dataset.v}); yenile(); },
  'oz-tumu': () => { SKSL.filter(s => s.k === OZ.bolum).forEach(s => { const k = `${OZ.dn}|${s.kod}`, r = al('ozdeg', k); if (!r?.d) yaz('ozdeg', k, {n: r?.n || '', d: 'K'}); }); yenile(); },
  'oz-dof': e => { const s = SKSL.find(x => x.kod === e.dataset.k), r = al('ozdeg', `${OZ.dn}|${s.kod}`); dofAc({kaynak: 'Öz değerlendirme', tanim: `${s.kod} ${s.ad}: ${r?.n || OZAD[r?.d]}`}); }, 'oz-yazdir': ozdegRapor,
  'oz-csv': () => indir(`oz-degerlendirme-${OZ.dn}.csv`, csv([['Bölüm', 'Kod', 'Standart (kısa)', 'Puan', 'Çekirdek', 'Durum', 'Bulgu'], ...SKSL.map(s => { const r = al('ozdeg', `${OZ.dn}|${s.kod}`); return [KLASX[s.k].ad, s.kod, s.ad, s.puan, s.c ? 'Evet' : '', bolumDisi(OZ.dn, s.k) ? 'Kapsam dışı' : OZAD[r?.d] || '', r?.n]; })]), 'text/csv;charset=utf-8')
};
document.addEventListener('click', e => {
  if (e.target.closest('a[href]') && !e.target.closest('a[data-act]')) return;
  const h = e.target.closest('[data-act]'); if (!h || h.disabled) return; if (e.target.closest('input,select,textarea') && h.tagName === 'TR') return;
  ACT[h.dataset.act]?.(h, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('tr[data-act]')) ACT[e.target.dataset.act]?.(e.target, e);
  if (e.key === 'Enter' && e.target.closest('#pencere') && e.target.matches('input:not([type=checkbox]):not([type=radio])')) { e.preventDefault(); $('#pencere footer .ana')?.click(); }
  if (e.key === '/' && !e.target.matches('input,textarea,select')) { e.preventDefault(); $('#ara').focus(); }
});
/* ---- değişenler: data-deg="ad:parametre" ---- */
const DEG = {
  'tk-yil': v => { TK.yil = v; ciz(); }, 'tk-hizli': (v, _, e) => { TK.hizli = e.checked; }, 'tk-eksik': (v, _, e) => { TK.yalniz = e.checked ? 'eksik' : ''; yenile(); },
  'df-yil': (v, t) => { DF[t].yil = v; ciz(); }, 'df-suz': (v, t) => { DF[t].suz = v; yenile(); }, 'ky-birim': v => { KY.birim = v; ciz(); },
  'gz-yil': v => { GZ.yil = v; ciz(); }, 'gz-birim': v => { GZ.birim = v; ciz(); }, 'gs-yil': v => { GS.yil = v; ciz(); }, 'gs-bolum': v => { GS.bolum = v; ciz(); }, 'gs-izle': (v, _, e) => { GS.izle = e.checked; ciz(); },
  'gs-hedef': (v, k) => { yaz('ayar', 'gh:' + k, {v: v.trim().replace(',', '.')}); ciz(); }, 'gs-iz': (v, k, e) => yaz('ayar', 'gi:' + k, {v: e.checked ? 1 : 0}),
  'gs-v': (v, p) => { const i = p.lastIndexOf(':'), k = p.slice(0, i), a = p.slice(i + 1), r = al('gosterge', k) || {}; if (a !== 'not') { v = v.trim().replace(',', '.'); if (v !== '' && isNaN(v)) return bildir('Sayı girin.', 'hata'); } yaz('gosterge', k, {...r, [a]: v, ornek: undefined}); if (a !== 'not') yenile(); },
  'oz-dn': v => { OZ.dn = v; ciz(); }, 'oz-yalniz': (v, _, e) => { OZ.yalniz = e.checked; yenile(); }, 'oz-disi': (v, _, e) => { yaz('ozdeg', `${OZ.dn}|#${OZ.bolum}`, {disi: e.checked ? 1 : 0}); yenile(); },
  'oz-n': (v, k) => { const i = `${OZ.dn}|${k}`; yaz('ozdeg', i, {...(al('ozdeg', i) || {d: ''}), n: v.trim(), ornek: undefined}); },
  'bl-klasor': v => { BL.klasor = v; ciz(); }, 'bl-tur': v => { BL.tur = v; ciz(); },
  'belge-onay': (v, k, e) => { yaz('belge', k, {...(al('belge', k) || {}), onayli: e.checked ? bugun() : ''}); yenile(); },
  'takip-ac': (v, k, e) => { const d = belge(k); yaz('ayar', 'kapali:' + k, e.checked ? null : {v: 1}); yaz('ayar', 'iste:' + k, e.checked && !kapsamda(d, ayar().paket) ? {v: 1} : null); yenile(); },
  ay: (v, a) => { ayarYaz({[a]: a === 'mola' ? Math.max(0, parseInt(v) || 0) : v.trim()}); menuCiz('ayarlar'); }, 'ay-logo': (v, _, e) => e.files[0] && logoYukle(e.files[0]), yedek: (v, _, e) => { if (e.files[0]) yedekYukle(e.files[0]); e.value = ''; },
  br: (v, p, e) => { const i = p.lastIndexOf(':'), k = 'birim:' + p.slice(0, i), a = p.slice(i + 1); yaz('ayar', k, {...(al('ayar', k) || {}), [a]: a === 'acik' ? (e.checked ? 1 : 0) : v.trim()}); if (a === 'acik') menuCiz('ayarlar'); }
};
document.addEventListener('change', e => {
  const t = e.target, f = t.closest('#formAlani');
  if (f && t.dataset.y) { formYaz(t); if (t.type === 'radio' && t.name[0] === 'r') t.closest('tr').classList.toggle('ku', t.value === '1' && !t.closest('.an')); canliPuan(); return; }
  if (t.dataset.f) { FormDurum[t.dataset.f] = t.value; if (t.dataset.f === 'donem') ciz(); else ustuIsle(); return; }
  if (['paket', 'tip'].includes(t.name) && !t.closest('#pencere')) { if (t.name === 'tip') for (const i in K.ayar) if (i.startsWith('birim:') && al('ayar', i)?.acik != null) yaz('ayar', i, {...al('ayar', i), acik: undefined}); ayarYaz({[t.name]: t.value}); yenile(); return; }
  if (t.dataset.deg) { const [a, ...p] = t.dataset.deg.split(':'); DEG[a]?.(t.value, p.join(':'), t); }
});
let araZ;
const GIR = {'df-ara': (v, t) => { DF[t].ara = v; }, 'gs-ara': v => { GS.ara = v; }, 'ky-ara': v => { KY.ara = v; }, 'bl-ara': v => { BL.ara = v; }};
document.addEventListener('input', e => {
  const t = e.target; if (t.closest('#formAlani') && t.dataset.y && !/^(radio|checkbox)$/.test(t.type)) { formYaz(t); return; }
  if (t.dataset.f === 'kisi') FormDurum.kisi = t.value;
  if (!t.dataset.gir) return; const [a, p] = t.dataset.gir.split(':'); GIR[a](t.value, p); clearTimeout(araZ);
  araZ = setTimeout(() => { const s = t.selectionStart, g = t.dataset.gir; yenile(); const y = $(`[data-gir="${g}"]`); if (y) { y.focus(); y.setSelectionRange(s, s); } }, 220);
});
$('#araForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#ara').value.trim(); if (!q) return; const d = belge(q.toLocaleUpperCase('tr-TR')); git(d ? 'belge/' + encodeURIComponent(d.kod) : 'klasor/ara/' + encodeURIComponent(q)); });
const temaUygula = () => { const t = ayar().tema; if (t === 'oto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t; };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && zaman) depoyaYaz(); });
(async () => {
  await depodanAl(); onbellek++; temaUygula(); durumGoster(depoVar ? 'tamam' : 'yok'); ciz();
  if (!al('ayar', 'genel')?.baslangic) karsilama();
  window.__HAZIR = true;
})();
