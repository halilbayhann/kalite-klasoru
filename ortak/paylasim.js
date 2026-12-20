/* Projelerim ortak modülü: "Kişisel kayıtlar olmadan paylaşım kopyası indir"
   Sayfa kendi dosyasını (eklentiler, Saklama Kutusu köprüsü ve tarayıcı verisi olmadan) yeniden kurar;
   uygulama kendi gizli bilgilerini temizle() ile çıkarır, sonuç indirilir.

   Derleme betiği (_ortak/paylasim_ekle.py) sayfaya iki şey koyar:
   1) <head> etiketinin hemen ardına   <meta name="paylasim-bas" content="">
   2) gövdedeki sabit işaretlemeden sonra, İLK <script>'ten önce bu dosyanın kendisi (<script id="paylasim-kabuk">)
   Saklama Kutusu sayfayı açarken <head> ardına kendi betiğini ekler (içinde tarayıcı deposunun kopyası vardır);
   o betik işaretten önce kaldığı için kopyaya hiç girmez.

   Kullanım:  PAYLASIM.indir("Uygulama (paylaşım).html", html => PAYLASIM.anahtarDegistir(html, ESKI_ANAHTAR))
*/
(function () {
  'use strict';
  if (window.PAYLASIM) return;
  var ben = document.currentScript, bas = document.querySelector('meta[name="paylasim-bas"]');
  var kacir = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  function nitelikler(el) {
    var s = '';
    for (var i = 0; i < el.attributes.length; i++) { var a = el.attributes[i]; s += ' ' + a.name + (a.value === '' ? '' : '="' + a.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'); }
    return s;
  }
  function dugum(n) { return n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? kacir(n.data) : n.nodeType === 8 ? '<!--' + n.data + '-->' : ''; }
  // Saklama Kutusu'nun eklediği betikler (işaret yoksa diye ikinci güvence): yalnız başlangıçlarına bakılır,
  // uygulamanın kendi betiğinde aynı adlar geçebilir
  var EKLENTI = /^\s*\(function depoKoprusu\s*\(|^\s*window\.__skDosya\s*=/;
  // --- ilk görüntü: sayfanın betikleri çalışmadan önceki hâli ---
  var K = {html: nitelikler(document.documentElement), govde: document.body ? nitelikler(document.body) : '', bas: '', kabuk: '', sonra: null};
  var acik = !bas;
  for (var n = document.head.firstChild; n; n = n.nextSibling) {
    if (n === bas) acik = true;
    if (!acik || (n.nodeType === 1 && n.tagName === 'SCRIPT' && EKLENTI.test(n.textContent))) continue;
    K.bas += dugum(n);
  }
  if (document.body && ben && ben.parentNode === document.body)
    for (var m = document.body.firstChild; m && m !== ben; m = m.nextSibling) if (!(m.nodeType === 1 && m.tagName === 'SCRIPT' && EKLENTI.test(m.textContent))) K.kabuk += dugum(m);
  // ilk görüntüden sonraki betikler: sayfa ayrıştırması bitince listelenir (çalışma sırasında eklenenler girmesin).
  // Her betiğin ilk uzunluğu, ayrıştırıcı onu eklediği anda kaydedilir (gözlemci bir sonraki betik çalışmadan önce haber verir):
  // uygulama bir veri bloğunu sonradan boşaltır ya da değiştirirse bozuk kopya yerine açık hata verilir.
  // Büyük bloklar parça parça ayrıştırılır: bir betiğin uzunluğu, ayrıştırıcı ondan SONRAKİ düğümü eklediğinde (betik bittiğinde) kaydedilir.
  var ilkUzunluk = typeof WeakMap === 'function' ? new WeakMap() : null, gozcu = null;
  var kaydet = function (d) { if (d && d.nodeType === 1 && d.tagName === 'SCRIPT' && !ilkUzunluk.has(d)) ilkUzunluk.set(d, d.textContent.length); };
  var oncekiBetik = function (d) { var p = d.previousSibling; while (p && p.nodeType !== 1) p = p.previousSibling; return p; };
  var isle = function (kayitlar) { for (var i = 0; i < kayitlar.length; i++) for (var j = 0; j < kayitlar[i].addedNodes.length; j++) kaydet(oncekiBetik(kayitlar[i].addedNodes[j])); };
  if (ilkUzunluk && typeof MutationObserver === 'function' && document.body && document.readyState === 'loading') {
    gozcu = new MutationObserver(isle);
    gozcu.observe(document.body, {childList: true});
  }
  var betikleriAl = function () {
    if (K.sonra) return;
    if (gozcu) { isle(gozcu.takeRecords()); gozcu.disconnect(); gozcu = null; }
    K.sonra = []; for (var s = ben.nextSibling; s; s = s.nextSibling) if (s.nodeType === 1 && s.tagName === 'SCRIPT' && !EKLENTI.test(s.textContent)) K.sonra.push(s);
    if (ilkUzunluk) K.sonra.forEach(kaydet);   // son betik (sonrasında düğüm yok): ayrıştırma bitti, şimdi kaydedilir
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', betikleriAl); else betikleriAl();

  function kopya() {
    betikleriAl();
    var degisen = K.sonra.filter(function (s) { return ilkUzunluk && ilkUzunluk.has(s) && ilkUzunluk.get(s) !== s.textContent.length; });
    if (degisen.length) throw new Error('Sayfanın veri bloğu çalışma sırasında değişti (' + (degisen[0].id || degisen[0].getAttribute('data-f') || 'betik') + '); paylaşım kopyası güvenle hazırlanamıyor.');
    return '<!doctype html>\n<html' + K.html + '>\n<head>' + K.bas + '</head>\n<body' + K.govde + '>' + K.kabuk +
      ben.outerHTML + '\n' + K.sonra.map(function (s) { return s.outerHTML; }).join('\n') + '\n</body>\n</html>\n';
  }
  function yeniAnahtar(n) { var a = new Uint8Array(Math.ceil((n || 32) / 2)); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('').slice(0, n || 32); }
  function anahtarDegistir(html, eski, yeni) {
    if (!eski || String(eski).length < 8) return html;
    return html.split(String(eski)).join(yeni == null ? yeniAnahtar(String(eski).length) : yeni);
  }
  function indir(ad, temizle) {
    var html = kopya();
    if (typeof temizle === 'function') html = temizle(html);
    if (typeof html !== 'string' || html.length < 200) throw new Error('Paylaşım kopyası hazırlanamadı.');
    var b = new Blob([html], {type: 'text/html;charset=utf-8'}), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = ad || 'paylasim.html'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return html.length;
  }
  window.PAYLASIM = {kopya: kopya, indir: indir, yeniAnahtar: yeniAnahtar, anahtarDegistir: anahtarDegistir, surum: 1};
})();
