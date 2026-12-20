/* Kayıtlar: K[tablo][id] = {…, g: değişme zamanı, sil?: 1}. Bu bilgisayarın tarayıcı deposunda (IndexedDB) durur;
   "Dosyaya kaydet" aynı kayıtları bu HTML'in kopyasının içine yazar. İnternete hiçbir şey gönderilmez. */
const TABLO = ['ayar', 'takip', 'kayit', 'dof', 'olay', 'egitim', 'komite', 'cihaz', 'gozlem', 'gosterge', 'ozdeg', 'belge', 'ozel'];
const bosDurum = () => Object.fromEntries(TABLO.map(t => [t, {}]));
const GOMULU = (() => { try { return JSON.parse($('#kayitlar').textContent) || {}; } catch { return {}; } })();
const KIMLIK = GOMULU.kimlik || 'ana';
let K = bosDurum(), depoVar = true, sonDegisim = 0, sonDosya = GOMULU.zaman || 0, onbellek = 0;
function birlestir(a, b) {
  const s = bosDurum();
  for (const t of TABLO) {
    const x = a?.[t] || {}, y = b?.[t] || {}; s[t] = {...x};
    for (const i in y) if (!s[t][i] || (y[i].g || 0) > (s[t][i].g || 0)) s[t][i] = y[i];
  }
  return s;
}
const idbAc = () => new Promise((c, r) => { const i = indexedDB.open('kalite-klasoru', 1); i.onupgradeneeded = () => i.result.createObjectStore('k'); i.onsuccess = () => c(i.result); i.onerror = () => r(i.error); });
let _db; const db = async () => _db ||= await idbAc();
const idbOku = async a => { const d = await db(); return new Promise((c, r) => { const q = d.transaction('k').objectStore('k').get(a); q.onsuccess = () => c(q.result); q.onerror = () => r(q.error); }); };
const idbYaz = async (a, v) => { const d = await db(); return new Promise((c, r) => { const x = d.transaction('k', 'readwrite'); x.objectStore('k').put(v, a); x.oncomplete = () => c(); x.onerror = () => r(x.error); }); };
const kanal = (() => { try { return new BroadcastChannel('kalite-' + KIMLIK); } catch { return null; } })();
let zaman, yazim = Promise.resolve();
function kaydetPlanla() { sonDegisim = Date.now(); onbellek++; durumGoster('yaz'); clearTimeout(zaman); zaman = setTimeout(depoyaYaz, 350); }
function depoyaYaz() {
  clearTimeout(zaman); zaman = 0;
  return yazim = yazim.then(async () => {
    if (!depoVar) return durumGoster('yok');
    try {
      const d = await db();
      await new Promise((c, r) => {       // başka sekmede yapılan değişiklik ezilmesin: aynı işlem içinde oku, birleştir, yaz
        const x = d.transaction('k', 'readwrite'), s = x.objectStore('k'), q = s.get('durum:' + KIMLIK);
        q.onsuccess = () => { K = birlestir(q.result?.k, K); onbellek++; s.put({k: K, degisim: sonDegisim}, 'durum:' + KIMLIK); };
        x.oncomplete = () => c(); x.onerror = () => r(x.error); x.onabort = () => r(x.error);
      });
      kanal?.postMessage('degisti'); durumGoster('tamam');
    } catch (e) { depoVar = false; durumGoster('yok'); bildir('Tarayıcı kaydı tutmuyor: ' + e.message + ' — "Dosyaya kaydet" düğmesini kullanın.', 'hata'); }
  });
}
async function depodanAl() {
  K = birlestir(bosDurum(), GOMULU.k); onbellek++;
  try {
    const s = await idbOku('durum:' + KIMLIK); if (s) { K = birlestir(K, s.k); sonDegisim = s.degisim || 0; }
    sonDosya = Math.max(sonDosya, await idbOku('dosyaZaman:' + KIMLIK) || 0);
  } catch { depoVar = false; }
  const es = Date.now() - 120 * 864e5;    // 120 günden eski silinme izleri
  for (const t of TABLO) for (const i in K[t]) if (K[t][i].sil && K[t][i].g < es) delete K[t][i];
}
if (kanal) kanal.onmessage = async () => {
  const s = await idbOku('durum:' + KIMLIK).catch(() => 0);
  if (s) { K = birlestir(K, s.k); onbellek++; if (!$('#pencere').open && !FormDurum.kirli) ciz(); }
};
const yaz = (t, i, v) => { K[t][i] = v ? {...v, g: Math.max(Date.now(), (K[t][i]?.g || 0) + 1)} : {sil: 1, g: Math.max(Date.now(), (K[t][i]?.g || 0) + 1)}; kaydetPlanla(); return K[t][i]; };
const al = (t, i) => { const x = K[t][i]; return x && !x.sil ? x : null; };
const hepsi = t => Object.entries(K[t]).filter(([, v]) => !v.sil).map(([id, v]) => ({id, ...v}));
/* ayarlar */
const AYAR0 = {kurum: '', yayin: '', hazirlayan: '', kontrol: 'Kalite Yönetim Direktörü', onay: 'Başhekim', paket: 'baslangic', tip: 'i', baslangic: '', mola: 7, tema: 'oto', logo: ''};
let _a = -1, _ay = null;
const ayar = () => { if (_a !== onbellek) { _a = onbellek; _ay = {...AYAR0, ...(al('ayar', 'genel') || {})}; } return _ay; };
const ayarYaz = o => yaz('ayar', 'genel', {...(al('ayar', 'genel') || {}), ...o});
function durumGoster(d) {
  const e = $('#kayitDurum'); if (!e) return;
  const s = t => new Date(t).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'});
  e.className = 'kd ' + d;
  e.textContent = d === 'yaz' ? 'Kaydediliyor…' : d === 'yok' ? 'Tarayıcı kayıt tutmuyor' : sonDegisim ? 'Bu bilgisayara kaydedildi · ' + s(sonDegisim) : 'Henüz kayıt yok';
  const b = $('#dosyaKaydet'); if (!b) return;
  b.classList.toggle('uyar', sonDegisim > sonDosya + 1000 && (d === 'yok' || !sonDosya || Date.now() - sonDosya > 7 * 864e5));
  b.title = sonDosya ? 'Son dosya kaydı: ' + new Date(sonDosya).toLocaleString('tr-TR') : 'Kayıtlar henüz dosyanın içine yazılmadı';
}
/* dosyanın kendisine yaz */
const gomuluMetin = o => JSON.stringify(o).replace(/</g, '\\u003c');
function dosyaHtml(icerik) {
  const h = PAYLASIM.kopya(), im = '<script id="kayitlar" type="application/json">', bas = h.indexOf(im), a = bas + im.length, s = h.indexOf('</' + 'script>', a);
  if (bas < 0 || s < 0) throw new Error('Kayıt bölümü bulunamadı.');
  return h.slice(0, a) + gomuluMetin(icerik) + h.slice(s);
}
async function dosyayaKaydet(yeniYer) {
  await depoyaYaz(); const an = Date.now(), html = dosyaHtml({kimlik: KIMLIK, zaman: an, k: K}), HT = 'text/html;charset=utf-8', AD = 'Kalite Klasörü Takip.html';
  try {
    if (window.showSaveFilePicker) {
      let h = yeniYer ? null : await idbOku('dosya:' + KIMLIK).catch(() => null);
      if (h && await h.queryPermission({mode: 'readwrite'}) !== 'granted' && await h.requestPermission({mode: 'readwrite'}) !== 'granted') h = null;
      if (!h) h = await showSaveFilePicker({suggestedName: AD, types: [{description: 'HTML dosyası', accept: {'text/html': ['.html']}}]});
      const w = await h.createWritable(); await w.write(html); await w.close();
      await idbYaz('dosya:' + KIMLIK, h).catch(() => 0); bildir('Kayıtlar dosyaya yazıldı: ' + h.name, 'iyi');
    } else { indir(AD, html, HT); bildir('Kayıtlı kopya indirildi.', 'iyi'); }
  } catch (e) {
    if (e.name === 'AbortError') return;
    indir(AD, html, HT); bildir('Dosyanın üzerine yazılamadı; kayıtlı kopya İndirilenler klasörüne indirildi.', 'hata');
  }
  sonDosya = an; await idbYaz('dosyaZaman:' + KIMLIK, an).catch(() => 0); durumGoster(depoVar ? 'tamam' : 'yok');
}
function paylasimKopyasi() {
  const g = al('ayar', 'genel') || {}, temiz = bosDurum();
  temiz.ozel = K.ozel; temiz.ayar = {genel: {paket: g.paket || 'baslangic', tip: g.tip || 'i', g: 1}};
  indir('Kalite Klasörü Takip (paylaşım).html', dosyaHtml({kimlik: 'p' + yeniId(), zaman: 0, k: temiz}), 'text/html;charset=utf-8');
  bildir('Kayıtsız paylaşım kopyası indirildi.', 'iyi');
}
const kayitSayisi = () => TABLO.reduce((a, t) => a + Object.values(K[t]).filter(x => !x.sil).length, 0);
async function yedekYukle(f) {
  try {
    let m = await f.text();
    if (/^\s*<!doctype/i.test(m)) { const x = m.match(/<script id="kayitlar" type="application\/json">([\s\S]*?)<\/script>/); if (!x) throw new Error('dosyada kayıt bölümü yok.'); m = x[1]; }
    const j = JSON.parse(m), k = j.k || j; if (!TABLO.some(t => k[t] && typeof k[t] === 'object')) throw new Error('bu dosya kalite klasörü yedeği değil.');
    const once = kayitSayisi(), geri = [];
    for (const t of TABLO) for (const i in k[t] || {}) if (!k[t][i].sil && K[t][i]?.sil && K[t][i].g >= (k[t][i].g || 0)) geri.push([t, i]);
    K = birlestir(K, k); kaydetPlanla();
    if (geri.length && await sor('Silinen kayıtlar yedekte var', `Yedekte, burada silinmiş ${geri.length} kayıt bulundu. Geri getirilsin mi?`, 'Geri getir')) { for (const [t, i] of geri) K[t][i] = {...k[t][i], g: Math.max(Date.now(), K[t][i].g + 1)}; kaydetPlanla(); }
    ciz();
    bildir(`Yedek birleştirildi: ${Math.max(0, kayitSayisi() - once)} yeni kayıt geldi.`, 'iyi');
  } catch (e) { bildir('Yedek okunamadı: ' + e.message, 'hata'); }
}
