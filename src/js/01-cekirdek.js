'use strict';
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const VERI = JSON.parse($('#veri').textContent);
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const AYK = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const iki = n => String(n).padStart(2, '0');
const isoT = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const bugun = () => window.__BUGUN || isoT(new Date());
const tarihTR = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}` : (s || '');
const gunEkle = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return isoT(d); };
const ayEkle = (s, n) => { const g = +s.slice(8, 10), d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1 + n, 1, 12); const son = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(g, son)); return isoT(d); };
const gunFark = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const trKucuk = s => String(s ?? '').toLocaleLowerCase('tr-TR');
const trSira = (a, b) => String(a).localeCompare(String(b), 'tr');
const sayi = (n, k = 0) => n == null || isNaN(n) ? '–' : Number(n).toLocaleString('tr-TR', {maximumFractionDigits: k, minimumFractionDigits: 0});
const yuzde = n => n == null || isNaN(n) ? '–' : '%' + sayi(n, 0);

/* ---- dönemler: 2026-12 · 2026-Ç4 · 2026-Y2 · 2026 ---- */
const PERIYOT = {aylik: 'Aylık', '3aylik': '3 aylık', '6aylik': '6 aylık', yillik: 'Yıllık', yok: 'Takip edilmez'};
const DOLDUR = {islem: 'Her işlemde', vardiya: 'Her vardiya', gunluk: 'Her gün', haftalik: 'Haftada bir', '15gun': '15 günde bir', aylik: 'Ayda bir', '3aylik': '3 ayda bir', '6aylik': '6 ayda bir', yillik: 'Yılda bir', olay: 'Gerektiğinde'};
const TURAD = {FR: 'Form', TL: 'Talimat', PR: 'Prosedür', PL: 'Plan', LS: 'Liste', RH: 'Rehber', RB: 'Rıza belgesi', YD: 'Yardımcı doküman'};
const donemi = (t, p) => { const y = t.slice(0, 4), a = +t.slice(5, 7); return p === 'aylik' ? t.slice(0, 7) : p === '3aylik' ? `${y}-Ç${Math.ceil(a / 3)}` : p === '6aylik' ? `${y}-Y${a < 7 ? 1 : 2}` : y; };
const donemAylari = d => { const y = d.slice(0, 4), k = d.slice(5); if (!k) return [y, 1, 12]; if (k[0] === 'Ç') return [y, +k[1] * 3 - 2, +k[1] * 3]; if (k[0] === 'Y') return [y, +k[1] * 6 - 5, +k[1] * 6]; return [y, +k, +k]; };
const donemBas = d => { const [y, a] = donemAylari(d); return `${y}-${iki(a)}-01`; };
const donemSon = d => { const [y, , b] = donemAylari(d); return isoT(new Date(+y, b, 0, 12)); };
const donemAd = d => { const y = d.slice(0, 4), k = d.slice(5); if (!k) return y + ' yılı'; if (k[0] === 'Ç') return `${k[1]}. çeyrek ${y}`; if (k[0] === 'Y') return `${k[1]}. yarıyıl ${y}`; return `${AY[+k - 1]} ${y}`; };
const donemler = (y, p) => p === 'aylik' ? AY.map((_, i) => `${y}-${iki(i + 1)}`) : p === '3aylik' ? [1, 2, 3, 4].map(i => `${y}-Ç${i}`) : p === '6aylik' ? [1, 2].map(i => `${y}-Y${i}`) : [String(y)];

/* ---- bildirim ve pencere ---- */
function bildir(m, tur = '') {
  const b = document.createElement('div'); b.className = 'bildirim ' + tur; b.textContent = m; b.setAttribute('role', 'status'); $('#bildirimler').append(b);
  const s = tur === 'hata' ? 7000 : 3200; setTimeout(() => b.classList.add('gider'), s); setTimeout(() => b.remove(), s + 600);
}
function pencere(baslik, govde, dugmeler = '', genis = false) {
  const p = $('#pencere');   // açıksa kapatıp açma: 'close' olayı gecikmeli gelir, yeni soruyu "hayır" sayar
  p.className = genis ? 'genis' : '';
  p.innerHTML = `<form method="dialog" class="pen"><header><h2>${kac(baslik)}</h2><button type="button" class="ik" data-act="pencere-kapat" aria-label="Kapat">✕</button></header><div class="pen-g">${govde}</div><footer>${dugmeler}</footer></form>`;
  if (!p.open) p.showModal(); const ilk = $('.pen-g input:not([type=hidden]),.pen-g select,.pen-g textarea', p); if (ilk && innerWidth > 700) ilk.focus(); return p;
}
const pencereKapat = () => { const p = $('#pencere'); if (p.open) p.close(); };
function sor(baslik, metin, evet = 'Evet', tehlike = false) {
  return new Promise(coz => {
    const p = pencere(baslik, `<p>${metin}</p>`, `<button type="button" class="d" data-c="0">Vazgeç</button><button type="button" class="d ${tehlike ? 'tehlike' : 'ana'}" data-c="1">${kac(evet)}</button>`);
    let bitti = false; const kapandi = () => son(false);
    const son = v => { if (bitti) return; bitti = true; p.removeEventListener('close', kapandi); if (p.open) p.close(); coz(v); };
    p.addEventListener('close', kapandi); $$('footer button', p).forEach(b => b.onclick = () => son(b.dataset.c === '1'));
  });
}
function indir(ad, icerik, tur = 'text/plain;charset=utf-8') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icerik], {type: tur})); a.download = ad; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
const csv = satirlar => '\ufeff' + satirlar.map(s => s.map(h => { let x = String(h ?? ''); if (/^[=+\-@]/.test(x) && isNaN(x)) x = "'" + x; return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';')).join('\r\n');
const rozet = (tur, metin) => `<span class="rz ${tur}">${kac(metin)}</span>`;
const cubuk = (p, tur = '') => `<span class="cbk ${tur}" role="img" aria-label="${yuzde(p)}"><i style="width:${Math.max(0, Math.min(100, p || 0))}%"></i></span>`;
const dosyaAd = s => String(s).replace(/[\\/:*?"<>|]+/g, '-');
