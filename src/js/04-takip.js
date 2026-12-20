/* Takip: form × birim × dönem. Yalnız formlar (FR, YD) birimden istenir; talimat/prosedür gözden geçirmesi Doküman Listesi'nde. */
const kapsamda = (d, p) => p === 'tum' || (p === 'temel' ? d.oncelik === 1 : !!d.bas);
const takipte = d => {
  if (!formMu(d) || d.takip === 'yok' || !d.takip) return false;
  if (al('ayar', 'kapali:' + d.kod)) return false;
  return kapsamda(d, ayar().paket) || d.ozel === 2 || !!al('ayar', 'iste:' + d.kod);
};
let _t = -1, _gorev = [];
function gorevler() {
  if (_t !== onbellek) {
    _t = onbellek; _gorev = [];
    for (const d of belgeler()) if (takipte(d)) for (const u of isteBirimleri(d)) _gorev.push({kod: d.kod, birim: u, per: d.takip, d});
  }
  return _gorev;
}
const baslangic = () => ayar().baslangic || bugun().slice(0, 7);
const DURUM = {
  tamam: ['✓', 'Geldi, uygun'], uygunsuz: ['!', 'Geldi, eksik ya da uygunsuz'], muaf: ['–', 'Bu dönem gerekmedi'],
  suruyor: ['', 'Dönem sürüyor'], topla: ['◷', 'Dönem bitti, toplanacak'], gecikti: ['✕', 'Gecikti'], gelecek: ['', 'Henüz başlamadı'], once: ['', 'Takip başlangıcından önce']
};
function hucre(kod, birim, dn) {
  const r = al('takip', `${kod}|${birim}|${dn}`); if (r) return r.d;
  const t = bugun(), s = donemSon(dn);
  if (s < baslangic() + '-01') return 'once';
  if (donemBas(dn) > t) return 'gelecek';
  if (s >= t) return 'suruyor';
  return gunEkle(s, +ayar().mola || 0) >= t ? 'topla' : 'gecikti';
}
/* beklenen = dönemi bitmiş formlar (muaf sayılmaz); süren dönemde gelenler ayrıca sayılır (erk) */
function ozet(gl, yil) {
  const o = {bek: 0, tam: 0, uyg: 0, gec: 0, topla: 0, sur: 0, erk: 0}, t = bugun();
  for (const g of gl) for (const dn of donemler(yil, g.per)) {
    const h = hucre(g.kod, g.birim, dn);
    if ((h === 'tamam' || h === 'uygunsuz') && donemSon(dn) >= t) o.erk++; else if (h === 'tamam') { o.bek++; o.tam++; } else if (h === 'uygunsuz') { o.bek++; o.uyg++; } else if (h === 'gecikti') { o.bek++; o.gec++; } else if (h === 'topla') { o.bek++; o.topla++; } else if (h === 'suruyor') o.sur++;
  }
  o.oran = o.bek ? o.tam / o.bek * 100 : null; return o;
}
const gecikenler = (yillar = [String(+bugun().slice(0, 4) - 1), bugun().slice(0, 4)]) => {
  const L = []; for (const y of yillar) if (y + '-12' >= baslangic()) for (const g of gorevler()) for (const dn of donemler(y, g.per)) { const h = hucre(g.kod, g.birim, dn); if (h === 'gecikti' || h === 'topla') L.push({...g, dn, h}); } return L;
};
const TK = {yil: null, gore: 'birim', sec: null, hizli: false, yalniz: ''};
function takipTablo(gl, yil, satirAd, bas = 0) {
  const kol = {aylik: 1, '3aylik': 3, '6aylik': 6, yillik: 12}, t = bugun().slice(0, 7);
  return `<table class="mat${bas ? ' ft' : ''}"><thead><tr><th class="ad">${satirAd}</th><th class="pr">Dönem</th>${AYK.map((a, i) => `<th class="${`${yil}-${iki(i + 1)}` === t ? 'simdi' : ''}">${a}</th>`).join('')}</tr></thead><tbody>${gl.map(g => `<tr><td class="ad"><a href="#belge/${encodeURIComponent(g.kod)}"><b>${kac(TK.gore === 'birim' || bas ? g.kod : birimAd(g.birim))}</b> ${kac(TK.gore === 'birim' || bas ? g.d.ad : g.d.ad)}</a></td><td class="pr">${PERIYOT[g.per]}</td>${donemler(yil, g.per).map(dn => {
    const h = hucre(g.kod, g.birim, dn), r = al('takip', `${g.kod}|${g.birim}|${dn}`), m = `${donemAd(dn)}: ${DURUM[h][1]}${r?.puan != null && r.puan !== '' ? ', uygunluk %' + r.puan : ''}`;
    const ic = DURUM[h][0] + (r?.puan != null && r.puan !== '' && g.per !== 'aylik' ? ` <small>%${kac(r.puan)}</small>` : '');
    return bas ? `<td colspan="${kol[g.per]}" class="h ${h}">${ic}</td>` : `<td colspan="${kol[g.per]}" class="h"><button type="button" class="hb ${h}" data-act="hucre" data-k="${kac(`${g.kod}|${g.birim}|${dn}`)}" title="${kac(m)}" aria-label="${kac(g.d.ad + ', ' + m)}">${ic}</button></td>`;
  }).join('')}</tr>`).join('')}</tbody></table>`;
}
const SAYFA = {};
SAYFA.takip = {
  ad: 'Takip Çizelgesi',
  ciz() {
    TK.yil ||= bugun().slice(0, 4); const gl = gorevler(), B = TK.gore === 'birim';
    const grup = new Map(); for (const g of gl) { const a = B ? g.birim : g.d._k; if (!grup.has(a)) grup.set(a, []); grup.get(a).push(g); }
    const sira = B ? birimler().map(b => [b.id, b.ad]) : KLAS.map(k => [k.id, k.ad]), L = sira.filter(([i]) => grup.has(i));
    if (!L.some(([i]) => i === TK.sec)) TK.sec = L[0]?.[0];
    let sl = grup.get(TK.sec) || []; if (!B) sl = [...sl].sort((a, b) => trSira(a.kod, b.kod) || trSira(birimAd(a.birim), birimAd(b.birim)));
    else sl = [...sl].sort((a, b) => KLASX[a.d._k] && KLAS.indexOf(KLASX[a.d._k]) - KLAS.indexOf(KLASX[b.d._k]) || trSira(a.kod, b.kod));
    if (TK.yalniz === 'eksik') sl = sl.filter(g => donemler(TK.yil, g.per).some(dn => ['gecikti', 'topla', 'uygunsuz'].includes(hucre(g.kod, g.birim, dn))));
    const secAd = L.find(([i]) => i === TK.sec)?.[1] || '', oz = ozet(grup.get(TK.sec) || [], TK.yil);
    return `<header class="sb"><div><h1>Takip Çizelgesi</h1><p>Her form, her birimden dönem sonunda gelir. Kutuya basıp geldiğini işaretleyin.</p></div>
      <div class="ar"><div class="sek" role="group" aria-label="Gruplama"><button type="button" data-act="tk-gore" data-v="birim" aria-pressed="${B}">Birime göre</button><button type="button" data-act="tk-gore" data-v="klasor" aria-pressed="${!B}">Klasöre göre</button></div>${yilSec('tk-yil', TK.yil)}</div></header>
      <div class="iki"><nav class="yan" aria-label="${B ? 'Birimler' : 'Klasörler'}">${L.map(([i, a]) => { const o = ozet(grup.get(i), TK.yil); return `<button type="button" data-act="tk-sec" data-v="${kac(i)}" aria-current="${i === TK.sec}"><span>${kac(a)}</span><em>${o.bek ? yuzde(o.oran) : '–'}${o.gec ? ` <b title="Geciken">${o.gec}</b>` : ''}</em>${cubuk(o.oran || 0)}</button>`; }).join('')}</nav>
      <section class="kart"><div class="kb-ust"><h2>${kac(secAd)}</h2><p class="so">${sl.length} form${oz.bek ? ` · biten dönemlerden ${oz.tam}/${oz.bek} tamam` : ''}${oz.erk + oz.sur ? ` · süren dönemden ${oz.erk}/${oz.erk + oz.sur} geldi` : ''}${oz.gec ? ` · <b class="kr">${oz.gec} gecikmiş</b>` : ''}${oz.topla ? ` · ${oz.topla} toplanacak` : ''}</p>
        <div class="ar"><label class="ks"><input type="checkbox" data-deg="tk-hizli"${TK.hizli ? ' checked' : ''}> Hızlı işaretle</label><label class="ks"><input type="checkbox" data-deg="tk-eksik"${TK.yalniz ? ' checked' : ''}> Yalnız eksikler</label>${B ? `<button type="button" class="d" data-act="tk-toplu">Toplu işaretle…</button>` : ''}<button type="button" class="d" data-act="tk-yazdir">Çizelgeyi yazdır</button>${B ? `<button type="button" class="d" data-act="birim-dosya" data-v="${kac(TK.sec)}">Boş formları yazdır</button>` : ''}</div></div>
        <div class="kay">${sl.length ? takipTablo(sl, TK.yil, B ? 'Form' : 'Birim ve form') : '<p class="bos">Gösterilecek form yok.</p>'}</div>
        <p class="lej">${['tamam', 'uygunsuz', 'muaf', 'suruyor', 'topla', 'gecikti', 'once'].map(d => `<span><i class="hb ${d}">${DURUM[d][0]}</i> ${DURUM[d][1]}</span>`).join('')}</p></section></div>`;
  },
  sonra() { const k = $('.kay'), s = $('.kay th.simdi'); if (k && s && k.scrollWidth > k.clientWidth + 4) k.scrollLeft = s.offsetLeft + s.offsetWidth + 10 - k.clientWidth; }   // dar ekranda bu ay görünsün
};
const yilSec = (deg, sec) => { const y = +bugun().slice(0, 4), ilk = Math.min(+baslangic().slice(0, 4), y - 1); return `<label class="ys">Yıl <select data-deg="${deg}">${Array.from({length: y + 2 - ilk}, (_, i) => ilk + i).map(x => `<option${String(x) === String(sec) ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`; };
const tekrarKaydir = f => { const y = scrollY, a = $('.yan')?.scrollTop, k = $('.kay')?.scrollLeft; f(); scrollTo(0, y); if ($('.yan')) $('.yan').scrollTop = a || 0; if ($('.kay')) $('.kay').scrollLeft = k || 0; };
function hucrePencere(k) {
  const [kod, birim, dn] = k.split('|'), d = belge(kod), r = al('takip', k) || {}, h = hucre(kod, birim, dn);
  const kayit = r.kayit && al('kayit', r.kayit);
  pencere(`${d.ad}`, `<p class="so">${kac(kod)} · ${kac(birimAd(birim))} · <b>${donemAd(dn)}</b> · ${DURUM[h][1]}</p>
    <div class="dsec" role="radiogroup" aria-label="Durum">${['tamam', 'uygunsuz', 'muaf'].map(x => `<label><input type="radio" name="d" value="${x}"${(r.d || 'tamam') === x ? ' checked' : ''}><span><i class="hb ${x}">${DURUM[x][0]}</i>${DURUM[x][1]}</span></label>`).join('')}</div>
    <div class="fg"><label>Geliş tarihi<input type="date" name="t" value="${r.t || bugun()}"></label><label>Teslim eden / kontrol eden<input name="kisi" value="${kac(r.kisi ?? '')}" placeholder="${kac(_ux[birim]?.sorumlu || 'Ad soyad ya da görev')}"></label><label>Uygunluk (%)<input name="puan" inputmode="numeric" value="${kac(r.puan ?? '')}" placeholder="isteğe bağlı"></label><label class="t">Not<textarea name="not" rows="2">${kac(r.not)}</textarea></label></div>
    ${kayit ? `<p><a href="#kayit/${r.kayit}" data-act="pencere-kapat-git">Uygulamada doldurulan formu aç</a></p>` : ''}`,
    `${r.d ? `<button type="button" class="d tehlike sola" data-act="hucre-sil" data-k="${kac(k)}">İşareti kaldır</button>` : ''}${d.hasta ? '' : `<a class="d" href="#doldur/${encodeURIComponent(kod)}/${encodeURIComponent(birim)}/${encodeURIComponent(dn)}" data-act="pencere-kapat-git">Formu burada doldur</a>`}<button type="button" class="d" data-act="hucre-dof" data-k="${kac(k)}">DÖF aç</button><button type="button" class="d ana" data-act="hucre-kaydet" data-k="${kac(k)}">Kaydet</button>`);
}
function hucreKaydet(k) {
  const f = $('#pencere form'), r = al('takip', k) || {}, p = f.puan.value.replace(/[^\d]/g, '');
  yaz('takip', k, {d: f.d.value, t: f.t.value || bugun(), kisi: f.kisi.value.trim(), puan: p === '' ? null : Math.min(100, +p), not: f.not.value.trim(), kayit: r.kayit});
}
