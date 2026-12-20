/* Ortak kayıt defteri: DÖF, olay, eğitim, komite, cihaz aynı kalıpla çalışır. Alan: [anahtar, etiket, tür, {o: seçenek, z: zorunlu}] */
const DEFTER = {
  dof: {
    ad: 'DÖF Takibi', tekil: 'DÖF', aciklama: 'Düzeltici ve önleyici faaliyetler: açılışından etkinlik sonucuna kadar.', no: 'DÖF', tarih: 'acilis',
    alan: [['no', 'DÖF no', 'no'], ['acilis', 'Açılış tarihi', 'tarih', {z: 1}], ['tur', 'Tür', 'secim', {o: ['Düzeltici', 'Önleyici']}], ['kaynak', 'Kaynak', 'secim', {o: ['Birim denetimi', 'Öz değerlendirme', 'Takip çizelgesi', 'İstenmeyen olay', 'Gösterge sonucu', 'El hijyeni gözlemi', 'Hasta/çalışan geri bildirimi', 'Komite kararı', 'Bina turu', 'Dış değerlendirme', 'Diğer']}], ['birim', 'Birim', 'birim'], ['sorumlu', 'Sorumlu', ''], ['termin', 'Termin', 'tarih'], ['durum', 'Durum', 'secim', {o: ['Açık', 'Devam ediyor', 'Etkinlik izleniyor', 'Kapandı'], z: 1}], ['tanim', 'Uygunsuzluğun tanımı', 'uzun', {z: 1}], ['neden', 'Kök neden', 'uzun'], ['faaliyet', 'Yapılacak faaliyet', 'uzun'], ['kapanis', 'Kapanış tarihi', 'tarih'], ['etkinlik', 'Etkinlik değerlendirmesi', 'uzun']],
    yeni: () => ({acilis: bugun(), tur: 'Düzeltici', durum: 'Açık', termin: gunEkle(bugun(), 30)}),
    kolon: [['No', r => kac(r.no)], ['Uygunsuzluk', r => `<b>${kac((r.tanim || '').slice(0, 140))}</b><small>${kac(birimAd(r.birim))}${r.kaynak ? ' · ' + kac(r.kaynak) : ''}</small>`, 'g'], ['Sorumlu', r => kac(r.sorumlu)], ['Termin', r => `${tarihTR(r.termin)}${dofGec(r) ? ' ' + rozet('kr', gunFark(r.termin, bugun()) + ' gün gecikti') : ''}`], ['Durum', r => rozet({'Kapandı': 'iy', 'Açık': 'uy', 'Devam ediyor': 'nt', 'Etkinlik izleniyor': 'nt'}[r.durum] || 'nt', r.durum || '')]],
    suz: r => r.durum, suzgec: ['Açık', 'Devam ediyor', 'Etkinlik izleniyor', 'Kapandı'], ozet: L => { const a = L.filter(r => r.durum !== 'Kapandı'), k = L.filter(r => r.durum === 'Kapandı'); return [['Açık', a.length], ['Termini geçen', a.filter(dofGec).length, a.some(dofGec) ? 'kr' : ''], ['Kapanan', k.length], ['Sonuçlandırma oranı', L.length ? yuzde(k.length / L.length * 100) : '–']]; }, sirala: (a, b) => (a.durum === 'Kapandı') - (b.durum === 'Kapandı') || trSira(a.termin || '9', b.termin || '9')
  },
  olay: {
    ad: 'İstenmeyen Olaylar', tekil: 'Olay', aciklama: 'Bildirenin, hastanın ve çalışanın adı yazılmaz. Amaç suçlu bulmak değil, tekrarını önlemek.', no: 'OLAY', tarih: 'tarih',
    alan: [['no', 'Olay no', 'no'], ['tarih', 'Olay tarihi', 'tarih', {z: 1}], ['saat', 'Saat', 'saat'], ['birim', 'Birim', 'birim', {z: 1}], ['konu', 'Konu', 'secim', {z: 1, o: ['Hasta düşmesi', 'İlaç hatası', 'Cerrahi güvenlik', 'Laboratuvar hatası', 'Kimlik doğrulama', 'Transfüzyon', 'Bası yarası', 'Tıbbi cihaz', 'Kesici-delici alet yaralanması', 'Kan/vücut sıvısı sıçraması', 'Şiddet (beyaz kod)', 'Mavi kod', 'Pembe kod', 'Kırmızı kod / yangın', 'Tesis ve altyapı', 'Bilgi güvenliği', 'Diğer']}], ['tip', 'Gerçekleşme', 'secim', {o: ['Gerçekleşti', 'Ramak kala'], z: 1}], ['etki', 'Etki', 'secim', {o: ['Zarar yok', 'Hafif', 'Orta', 'Ağır', 'Ölüm']}], ['durum', 'Durum', 'secim', {o: ['İnceleniyor', 'Kök neden analizinde', 'Tamamlandı']}], ['anlatim', 'Ne oldu? (kişi adı yazmayın)', 'uzun', {z: 1}], ['neden', 'Olası nedenler', 'uzun'], ['oneri', 'Yapılan ve önerilen iyileştirme', 'uzun']],
    yeni: () => ({tarih: bugun(), tip: 'Gerçekleşti', durum: 'İnceleniyor', etki: 'Zarar yok'}),
    kolon: [['Tarih', r => tarihTR(r.tarih)], ['Olay', r => `<b>${kac(r.konu)}</b><small>${kac((r.anlatim || '').slice(0, 120))}</small>`, 'g'], ['Birim', r => kac(birimAd(r.birim))], ['Tip', r => rozet(r.tip === 'Ramak kala' ? 'nt' : 'uy', r.tip)], ['Etki', r => kac(r.etki)], ['Durum', r => rozet(r.durum === 'Tamamlandı' ? 'iy' : 'nt', r.durum || '')]],
    suz: r => r.konu, suzgec: null, ozet: L => [['Toplam bildirim', L.length], ['Ramak kala', L.filter(r => r.tip === 'Ramak kala').length], ['İncelemesi süren', L.filter(r => r.durum !== 'Tamamlandı').length], ['Orta ve üzeri etki', L.filter(r => ['Orta', 'Ağır', 'Ölüm'].includes(r.etki)).length]], grafik: L => ['Konuya göre bildirim', say(L, r => r.konu)], sirala: (a, b) => trSira(b.tarih, a.tarih), dof: r => ({kaynak: 'İstenmeyen olay', birim: r.birim, tanim: `${r.konu}: ${r.anlatim || ''}`})
  },
  egitim: {
    ad: 'Eğitim Takibi', tekil: 'Eğitim', aciklama: 'Yıllık plan, gerçekleşme, katılım ve sınav sonucu tek listede.', no: 'EĞT', tarih: 'plan',
    alan: [['no', 'Eğitim no', 'no'], ['konu', 'Eğitim konusu', '', {z: 1}], ['tur', 'Tür', 'secim', {o: ['Hizmet içi eğitim', 'Genel uyum eğitimi', 'Bölüm uyum eğitimi', 'Uzaktan eğitim', 'Birim içi eğitim', 'Tatbikat', 'Hasta/yakını eğitimi', 'Stajyer eğitimi']}], ['hedef', 'Hedef grup', ''], ['birim', 'Birim (boş: tümü)', 'birim'], ['egitici', 'Eğitici', ''], ['plan', 'Planlanan tarih', 'tarih', {z: 1}], ['gercek', 'Yapıldığı tarih', 'tarih'], ['sure', 'Süre (dk)', 'sayi'], ['hedefs', 'Katılması gereken kişi', 'sayi'], ['katilan', 'Katılan kişi', 'sayi'], ['on', 'Ön test ortalaması', 'sayi'], ['son', 'Son test ortalaması', 'sayi'], ['memnun', 'Değerlendirme anketi (%)', 'sayi'], ['durum', 'Durum', 'secim', {o: ['Planlandı', 'Yapıldı', 'Ertelendi', 'İptal'], z: 1}], ['kanit', 'Evrakın yeri (imza çizelgesi, sunum)', ''], ['not', 'Not', 'uzun']],
    yeni: () => ({plan: bugun(), tur: 'Hizmet içi eğitim', durum: 'Planlandı', sure: '40'}),
    kolon: [['Plan', r => tarihTR(r.plan) + (egGec(r) ? ' ' + rozet('kr', 'Tarihi geçti') : '')], ['Konu', r => `<b>${kac(r.konu)}</b><small>${kac([r.hedef, r.birim && birimAd(r.birim), r.egitici].filter(Boolean).join(' · '))}</small>`, 'g'], ['Katılım', r => r.hedefs && r.katilan ? `${kac(r.katilan)}/${kac(r.hedefs)} <small>${yuzde(r.katilan / r.hedefs * 100)}</small>` : kac(r.katilan || '')], ['Ön → son test', r => r.on || r.son ? `${kac(r.on || '–')} → ${kac(r.son || '–')}` : ''], ['Durum', r => rozet({'Yapıldı': 'iy', 'Planlandı': 'nt', 'Ertelendi': 'uy', 'İptal': 'uy'}[r.durum] || 'nt', r.durum || '')]],
    suz: r => r.durum, suzgec: ['Planlandı', 'Yapıldı', 'Ertelendi', 'İptal'], ozet: L => { const y = L.filter(r => r.durum === 'Yapıldı'), p = L.filter(r => r.durum !== 'İptal'), h = y.filter(r => +r.hedefs && +r.katilan), t = y.filter(r => +r.on && +r.son); return [['Gerçekleşme', p.length ? yuzde(y.length / p.length * 100) : '–', '', `${y.length}/${p.length} eğitim`], ['Katılım', h.length ? yuzde(h.reduce((a, r) => a + +r.katilan, 0) / h.reduce((a, r) => a + +r.hedefs, 0) * 100) : '–'], ['Eğitim süresi', sayi(y.reduce((a, r) => a + (+r.sure || 0) * (+r.katilan || 0), 0) / 60) + ' kişi-saat'], ['Test artışı', t.length ? '+' + sayi(t.reduce((a, r) => a + (r.son - r.on), 0) / t.length, 1) + ' puan' : '–']]; },
    grafik: (L, y) => ['Aylara göre yapılan eğitim', AYK.map((a, i) => [a, L.filter(r => r.durum === 'Yapıldı' && (r.gercek || r.plan || '').startsWith(`${y}-${iki(i + 1)}`)).length])], sirala: (a, b) => trSira(a.plan, b.plan), ek: `<button type="button" class="d" data-act="egitim-taslak">Yıllık plan taslağı ekle</button>`
  },
  komite: {
    ad: 'Komiteler ve Kararlar', tekil: 'Toplantı', aciklama: 'Toplantı sayısı, alınan kararlar ve kararların durumu.', no: 'TOP', tarih: 'tarih',
    alan: [['no', 'Toplantı no', 'no'], ['komite', 'Komite', 'komite', {z: 1}], ['tarih', 'Tarih', 'tarih', {z: 1}], ['saat', 'Saat', 'saat'], ['durum', 'Durum', 'secim', {o: ['Planlandı', 'Yapıldı', 'Ertelendi'], z: 1}], ['katilan', 'Katılan üye sayısı', 'sayi'], ['gundem', 'Gündem', 'uzun'], ['kararlar', 'Kararlar', 'satir', {s: ['Karar|uzun', 'Sorumlu', 'Termin|tarih', 'Durum|secim:Açık;Tamamlandı;İptal']}]],
    yeni: () => ({tarih: bugun(), durum: 'Yapıldı', kararlar: [[], []]}),
    kolon: [['Tarih', r => tarihTR(r.tarih)], ['Komite', r => `<b>${kac(r.komite)}</b><small>${kac((r.gundem || '').slice(0, 120))}</small>`, 'g'], ['Karar', r => { const k = kararlar(r); return k.length ? `${k.filter(x => x[3] === 'Tamamlandı').length}/${k.length} tamam` : ''; }], ['Durum', r => rozet(r.durum === 'Yapıldı' ? 'iy' : 'nt', r.durum || '')]],
    suz: r => r.komite, suzgec: null, ozet: (L, y) => { const k = L.flatMap(kararlar), a = k.filter(x => x[3] !== 'Tamamlandı' && x[3] !== 'İptal'); return [['Yapılan toplantı', L.filter(r => r.durum === 'Yapıldı').length], ['Alınan karar', k.length], ['Açık karar', a.length], ['Termini geçen karar', a.filter(x => x[2] && x[2] < bugun()).length, a.some(x => x[2] && x[2] < bugun()) ? 'kr' : '']]; },
    altlik: (L, y) => `<div class="kart"><h2>${y} yılı toplantı durumu</h2><table class="lis"><thead><tr><th>Komite</th><th>Yılda en az</th><th>Yapılan</th><th>Sıradaki adım</th></tr></thead><tbody>${komiteler().map(k => { const n = L.filter(r => r.komite === k.ad && r.durum === 'Yapıldı').length, bek = Math.ceil(k.n * (y < bugun().slice(0, 4) ? 12 : y > bugun().slice(0, 4) ? 0 : +bugun().slice(5, 7)) / 12); return `<tr><td class="g"><b>${kac(k.ad)}</b><small>${kac(k.dy)}</small></td><td>${k.n || '–'}</td><td>${n}</td><td>${!k.n ? '' : n >= k.n ? rozet('iy', 'Tamam') : n >= bek ? rozet('nt', `${k.n - n} toplantı kaldı`) : rozet('kr', `Bugüne dek ${bek} olmalıydı`)}</td></tr>`; }).join('')}</tbody></table></div>`, sirala: (a, b) => trSira(b.tarih, a.tarih)
  },
  cihaz: {
    ad: 'Cihaz ve Kalibrasyon', tekil: 'Cihaz', aciklama: 'Son kalibrasyon ve süre girilince sıradaki tarih kendiliğinden hesaplanır.', no: 'CHZ', yilsiz: 1,
    alan: [['no', 'Kayıt no', 'no'], ['ad', 'Cihaz', '', {z: 1}], ['birim', 'Birim', 'birim', {z: 1}], ['marka', 'Marka / model', ''], ['seri', 'Seri / demirbaş no', ''], ['islem', 'İşlem', 'secim', {o: ['Kalibrasyon', 'Periyodik bakım', 'Kalibrasyon ve bakım', 'Periyodik kontrol (yetkili kuruluş)']}], ['son', 'Son işlem tarihi', 'tarih'], ['ay', 'Kaç ayda bir', 'sayi'], ['firma', 'Yapan kuruluş', ''], ['sonuc', 'Sonuç', 'secim', {o: ['Uygun', 'Şartlı uygun', 'Uygun değil']}], ['kullanim', 'Kullanım durumu', 'secim', {o: ['Kullanımda', 'Arızalı', 'Yedek', 'Hurda']}], ['not', 'Not (sertifika no, yeri)', 'uzun']],
    yeni: () => ({islem: 'Kalibrasyon', ay: '12', kullanim: 'Kullanımda', sonuc: 'Uygun'}),
    kolon: [['Cihaz', r => `<b>${kac(r.ad)}</b><small>${kac([r.marka, r.seri].filter(Boolean).join(' · '))}</small>`, 'g'], ['Birim', r => kac(birimAd(r.birim))], ['Son', r => tarihTR(r.son)], ['Sıradaki', r => { const s = cihazSon(r), f = s && gunFark(bugun(), s); return s ? `${tarihTR(s)} ${f < 0 ? rozet('kr', -f + ' gün geçti') : f <= 30 ? rozet('uy', f + ' gün kaldı') : ''}` : ''; }], ['Durum', r => rozet(r.kullanim === 'Kullanımda' ? 'iy' : r.kullanim === 'Arızalı' ? 'kr' : 'nt', r.kullanim || '')]],
    suz: r => birimAd(r.birim), suzgec: null, ozet: L => { const a = L.filter(r => r.kullanim !== 'Hurda' && cihazSon(r)), b = bugun(), g = a.filter(r => cihazSon(r) < b), y = a.filter(r => { const f = gunFark(b, cihazSon(r)); return f >= 0 && f <= 30; }); return [['Cihaz', L.filter(r => r.kullanim !== 'Hurda').length], ['Süresi geçen', g.length, g.length ? 'kr' : ''], ['30 gün içinde', y.length, y.length ? 'uy' : ''], ['Arızalı', L.filter(r => r.kullanim === 'Arızalı').length]]; }, sirala: (a, b) => trSira(cihazSon(a) || '9', cihazSon(b) || '9')
  }
};
const dofGec = r => r.durum !== 'Kapandı' && r.termin && r.termin < bugun();
const egGec = r => r.durum === 'Planlandı' && r.plan && r.plan < bugun();
const cihazSon = r => r.son && +r.ay ? ayEkle(r.son, +r.ay) : null;
const kararlar = r => (r.kararlar || []).filter(x => x && x[0]);
const say = (L, f) => { const m = new Map(); for (const r of L) { const a = f(r) || 'Belirtilmemiş'; m.set(a, (m.get(a) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
/* SKS 6.1 KKY06.04: kalite komiteleri yılda en az 4; Enfeksiyon Kontrol Yönetmeliği (RG 18.12.2025) md. 7: yoğun bakım varsa 4, yoksa 2 */
const komiteler = () => {
  const ybu = birimler().some(b => ['ybu', 'yybu'].includes(b.id));
  return [{ad: 'Hasta Güvenliği Komitesi', n: 4, dy: 'SKS KKY06–07'}, {ad: 'Çalışan Sağlığı ve Güvenliği Komitesi', n: 4, dy: 'SKS KKY06, KKY08'}, {ad: 'Eğitim Komitesi', n: 4, dy: 'SKS KKY06, KKY09'}, {ad: 'Tesis Güvenliği Komitesi', n: 4, dy: 'SKS KKY06, KKY10'}, {ad: 'Enfeksiyon Kontrol Komitesi', n: ybu ? 4 : 2, dy: ybu ? 'Yönetmelik md. 7: yoğun bakım var' : 'Yönetmelik md. 7: yoğun bakım yok'},
    ...hepsi('ayar').filter(a => a.id.startsWith('komite:')).map(a => ({ad: a.ad, n: +a.n || 0, dy: 'Kurumun eklediği'}))];
};
const DF = {};
for (const t in DEFTER) DF[t] = {yil: null, ara: '', suz: ''};
const defterListe = (t, s = DF[t]) => {
  const c = DEFTER[t]; let L = hepsi(t); if (!c.yilsiz) L = L.filter(r => (r[c.tarih] || '').startsWith(s.yil) || (t === 'dof' && r.durum !== 'Kapandı' && (r.acilis || '') < s.yil)); return L.sort(c.sirala);
};
const cubukGrafik = (ad, L, en = 10, ust = 0) => { if (!L.some(x => x[1])) return ''; const b = ust || Math.max(...L.map(x => x[1])), M = L.length > en ? [...L.slice(0, en - 1), ['Diğer', L.slice(en - 1).reduce((a, x) => a + x[1], 0)]] : L; return `<figure class="cg"><figcaption>${kac(ad)}</figcaption>${M.map(([a, n, m]) => `<div title="${kac(a)}: ${kac(m ?? sayi(n, 1))}"><span>${kac(a)}</span><i><b style="width:${n / b * 100}%"></b></i><em>${kac(m ?? sayi(n, 1))}</em></div>`).join('')}</figure>`; };
const kutular = L => `<div class="kts">${L.map(([a, d, c, alt]) => `<div class="kt ${c || ''}"><b>${d}</b><span>${kac(a)}</span>${alt ? `<small>${kac(alt)}</small>` : ''}</div>`).join('')}</div>`;
for (const t in DEFTER) SAYFA[t] = {
  ad: DEFTER[t].ad,
  ciz() {
    const c = DEFTER[t], s = DF[t]; s.yil ||= bugun().slice(0, 4); const H = defterListe(t), q = trKucuk(s.ara), gr = c.grafik?.(H, s.yil);
    const sz = c.suzgec || [...new Set(H.map(c.suz).filter(Boolean))].sort(trSira);
    const L = H.filter(r => (!s.suz || c.suz(r) === s.suz) && (!q || trKucuk(Object.values(r).flat(2).join(' ') + birimAd(r.birim)).includes(q)));
    return `<header class="sb"><div><h1>${c.ad}</h1><p>${c.aciklama}</p></div><div class="ar">${c.yilsiz ? '' : yilSec('df-yil:' + t, s.yil)}${c.ek || ''}<button type="button" class="d ana" data-act="df-yeni" data-t="${t}">+ ${c.tekil} ekle</button></div></header>
      ${kutular(c.ozet(H, s.yil))}
      <section class="kart"><div class="kb-ust"><input type="search" class="ara" placeholder="Listede ara" value="${kac(s.ara)}" data-gir="df-ara:${t}" aria-label="Listede ara"><select data-deg="df-suz:${t}" aria-label="Süz"><option value="">Tümü</option>${sz.map(x => `<option${x === s.suz ? ' selected' : ''}>${kac(x)}</option>`).join('')}</select><div class="ar"><button type="button" class="d" data-act="df-yazdir" data-t="${t}">Listeyi yazdır</button><button type="button" class="d" data-act="df-csv" data-t="${t}">Excel'e aktar</button></div></div>
      <div class="kay" id="df-liste">${defterTablo(t, L)}</div></section>${gr && gr[1].some(x => x[1]) ? `<section class="kart">${cubukGrafik(...gr, 12)}</section>` : ''}${c.altlik ? c.altlik(H, s.yil) : ''}`;
  }
};
function defterTablo(t, L, bas) {
  const c = DEFTER[t]; if (!L.length) return `<p class="bos">${DF[t].ara || DF[t].suz ? 'Aramaya uyan kayıt yok.' : `Bu yıl için kayıt yok. “+ ${c.tekil} ekle” ile başlayın.`}</p>`;
  return `<table class="${bas ? 'ft' : 'lis'}"><thead><tr>${c.kolon.map(k => `<th>${k[0]}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr${bas ? '' : ` data-act="df-ac" data-t="${t}" data-id="${r.id}" tabindex="0"`}>${c.kolon.map(k => `<td class="${k[2] || ''}">${k[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const satirGirdi = (S, i, v = []) => `<tr>${S.map((s, j) => { const a = alanCoz(s); return `<td>${girdi(a, `${i}.${j}`, v[j], 'doldur', 1)}</td>`; }).join('')}</tr>`;
function defterPencere(t, id, on) {
  const c = DEFTER[t], r = id ? {...al(t, id)} : {...c.yeni(), ...on};
  const al1 = ([a, e, tur, o = {}]) => {
    const v = r[a], z = o.z ? ' required' : '', et = `${kac(e)}${o.z ? ' <i class="z" title="Zorunlu">*</i>' : ''}`;
    if (tur === 'no') return r.no ? `<input type="hidden" name="no" value="${kac(r.no)}">` : '';
    if (tur === 'satir') return `<fieldset class="t"><legend>${et}</legend><table class="lis gir" data-satir="${a}"><thead><tr>${o.s.map(s => `<th>${kac(alanCoz(s).ad)}</th>`).join('')}</tr></thead><tbody>${(v?.length ? v : [[]]).map((x, i) => satirGirdi(o.s, i, x)).join('')}</tbody></table><button type="button" class="kb" data-act="df-satir" data-t="${t}" data-a="${a}">+ Satır ekle</button></fieldset>`;
    let g; if (tur === 'uzun') g = `<textarea name="${a}" rows="3"${z}>${kac(v)}</textarea>`;
    else if (tur === 'secim' || tur === 'komite') { const O = tur === 'komite' ? komiteler().map(k => k.ad) : o.o; g = `<select name="${a}"${z}><option value=""></option>${[...O, ...(v && !O.includes(v) ? [v] : [])].map(x => `<option${x === v ? ' selected' : ''}>${kac(x)}</option>`).join('')}</select>`; }
    else if (tur === 'birim') g = `<select name="${a}"${z}>${birimSecenek(v, '')}</select>`;
    else g = `<input name="${a}" type="${tur === 'tarih' ? 'date' : tur === 'saat' ? 'time' : 'text'}"${tur === 'sayi' ? ' inputmode="decimal"' : ''} value="${kac(v)}"${z}>`;
    return `<label class="${tur === 'uzun' ? 't' : ''}">${et}${g}</label>`;
  };
  const p = pencere(id ? `${r.no || c.tekil}` : `Yeni ${c.tekil === 'DÖF' ? 'DÖF' : trKucuk(c.tekil)}`, `<div class="fg">${c.alan.map(al1).join('')}</div>`,
    `${id ? `<button type="button" class="d tehlike sola" data-act="df-sil" data-t="${t}" data-id="${id}">Sil</button><button type="button" class="d" data-act="df-tek" data-t="${t}" data-id="${id}">Yazdır</button>` : ''}${id && c.dof ? `<button type="button" class="d" data-act="df-dof" data-t="${t}" data-id="${id}">DÖF aç</button>` : ''}<button type="button" class="d ana" data-act="df-kaydet" data-t="${t}" data-id="${id || ''}">Kaydet</button>`, true);
  return p;
}
function siradakiNo(t, tarih) { const c = DEFTER[t], y = (tarih || bugun()).slice(0, 4), b = `${c.no}-${y}-`; let n = 0; for (const r of Object.values(K[t])) if (String(r.no || '').startsWith(b)) n = Math.max(n, +r.no.slice(b.length) || 0); return b + String(n + 1).padStart(3, '0'); }
function defterKaydet(t, id) {
  const c = DEFTER[t], f = $('#pencere form'), r = id ? {...al(t, id)} : {}; let ek = null;
  for (const [a, e, tur, o = {}] of c.alan) {
    if (tur === 'no') continue;
    if (tur === 'satir') { r[a] = $$(`[data-satir="${a}"] tbody tr`, f).map(tr => $$('[data-y]', tr).map(x => x.value.trim())).filter(x => x[0]); continue; }
    r[a] = f.elements[a].value.trim(); if (tur === 'sayi') r[a] = r[a].replace(',', '.'); if (o.z && !r[a] && !ek) ek = [e, f.elements[a]];
  }
  if (ek) { bildir(`“${ek[0]}” alanını doldurun.`, 'hata'); ek[1].focus(); return null; }
  if (t === 'dof' && r.durum === 'Kapandı' && !r.kapanis) r.kapanis = bugun();
  if (t === 'egitim' && r.durum === 'Yapıldı' && !r.gercek) r.gercek = r.plan;
  if (!r.no) r.no = siradakiNo(t, r[c.tarih]); id ||= yeniId(); delete r.ornek; yaz(t, id, r); return id;
}
function defterKagit(t, r) {
  const c = DEFTER[t];
  return `<section class="kagit dikey"><table class="cerceve"><thead><tr><td>${ustBilgi({kod: r.no || '', ad: `${c.tekil === 'DÖF' ? 'Düzeltici / Önleyici Faaliyet' : c.tekil} Kaydı`})}</td></tr></thead><tbody><tr><td><div class="bl"><div class="alan">${c.alan.filter(x => x[2] !== 'satir' && x[2] !== 'no').map(([a, e, tur]) => `<div class="${tur === 'uzun' ? 'uz yk' : ''}"><b>${kac(e)}</b><span>${tur === 'tarih' ? tarihTR(r[a]) : tur === 'birim' ? kac(birimAd(r[a])) : kac(r[a]).replace(/\n/g, '<br>')}</span></div>`).join('')}</div></div>${c.alan.filter(x => x[2] === 'satir').map(([a, e, , o]) => `<div class="bl"><h3>${kac(e)}</h3><table class="ft"><thead><tr>${o.s.map(s => `<th>${kac(alanCoz(s).ad)}</th>`).join('')}</tr></thead><tbody>${(r[a] || []).map(x => `<tr>${o.s.map((s, j) => `<td>${girdi(alanCoz(s), '', x[j], 'dolu')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}<div class="bl b-imza">${['Kaydı tutan', 'Kalite yönetim birimi'].map(k => `<div><b>${k}</b><span></span><small>Ad soyad · Tarih · İmza</small></div>`).join('')}</div></td></tr></tbody></table></section>`;
}
const listeKagit = (baslik, govde, yon = 'yatay') => `<section class="kagit ${yon}"><table class="cerceve"><thead><tr><td><div class="lust"><div><small>${kac(ayar().kurum || '')}</small><strong>${kac(baslik)}</strong></div><span>Basım: ${tarihTR(bugun())}</span></div></td></tr></thead><tbody><tr><td>${govde}</td></tr></tbody></table></section>`;
/* yıllık eğitim planı taslağı: [ay, konu, hedef grup, süre, tür] */
const EGITIM_TASLAK = [[1, 'El hijyeni ve 5 endikasyon', 'Tüm sağlık çalışanları', 40], [1, 'Genel uyum eğitimi (yeni başlayanlar)', 'Yeni başlayan personel', 180, 'Genel uyum eğitimi'], [2, 'Hasta güvenliği ve istenmeyen olay bildirimi', 'Tüm çalışanlar', 40], [2, 'İzolasyon önlemleri ve kişisel koruyucu kullanımı', 'Sağlık çalışanları, temizlik personeli', 40], [3, 'Güvenli ilaç uygulamaları ve yüksek riskli ilaçlar', 'Hemşire, ebe, hekim', 40], [3, 'Hastane temizliği ve dezenfektan kullanımı', 'Temizlik personeli', 60], [4, 'Temel yaşam desteği ve mavi kod', 'Sağlık çalışanları', 120], [4, 'Yangın güvenliği ve kırmızı kod', 'Tüm çalışanlar', 60], [5, 'Atık yönetimi', 'Tüm çalışanlar', 40], [5, 'Kesici-delici alet yaralanmaları', 'Sağlık çalışanları, temizlik personeli', 40], [6, 'Hasta hakları, mahremiyet ve iletişim', 'Tüm çalışanlar', 60], [6, 'Düşmelerin ve bası yarasının önlenmesi', 'Hemşire, hasta bakıcı', 40], [9, 'Afet ve acil durum planı (HAP)', 'Tüm çalışanlar', 60], [9, 'Çalışana yönelik şiddet ve beyaz kod', 'Tüm çalışanlar', 40], [10, 'Güvenli transfüzyon', 'Hemşire, hekim', 40], [10, 'Bilgi güvenliği ve kişisel veriler', 'Tüm çalışanlar', 40], [11, 'Radyasyon güvenliği', 'Radyasyon alanı çalışanları', 60], [11, 'Yangın tahliye tatbikatı', 'Tüm çalışanlar', 60, 'Tatbikat'], [12, 'Antibiyotik kullanımı ve dirençli etkenler', 'Hekim, hemşire', 40], [12, 'Yıllık eğitim ihtiyaç anketi ve yeni yıl planı', 'Tüm birimler', 30, 'Birim içi eğitim']];
