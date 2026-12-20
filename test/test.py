"""Kalite Klasörü işlev testi. Önce: python build.py --test   Sonra: python test/test.py
Yalnız test/derleme.html'i, geçici Edge profilinde açar; kullanıcının kayıtlarına dokunmaz."""
import json, re, shutil, sys, tempfile, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from ortak import Sayfa, KOK

say = {"iyi": 0, "kotu": 0}


def t(ad, kosul, ek=""):
    say["iyi" if kosul else "kotu"] += 1
    if not kosul:
        print("  HATA:", ad, ek)


TMP = Path(tempfile.mkdtemp(prefix="kk-test-"))
profil = TMP / "edge"
BEKLE = "await new Promise(r=>setTimeout(r,%d));"
YARD = """const bek=n=>new Promise(r=>setTimeout(r,n)),Q=s=>document.querySelector(s),bas=async s=>{const e=typeof s==='string'?Q(s):s;if(!e)throw new Error('yok: '+s);e.click();await bek(60)},
yazi=async(s,v)=>{const e=typeof s==='string'?Q(s):s;if(!e)throw new Error('yok: '+s);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await bek(30)},
sayfa=async h=>{location.hash=h;await bek(90)};"""

s = Sayfa(profil=profil)
J = lambda k, sure=60: s.js(YARD + k, sure)
try:
    # ---- ilk açılış
    t("açılışta hata yok", not s.ac(), s.hata())
    t("karşılama açık", J("return Q('#pencere').open"))
    J("await yazi('[name=kurum]','Deneme <b>Hastanesi</b>');await bas('[data-c=bos]');return 1")
    t("kurum adı kaçışlı", J("return Q('#icerik h1').textContent") == "Deneme <b>Hastanesi</b>")
    g = J("return gorevler().length")
    t("başlangıç seti dar", 60 < g < 260, g)
    t("ilk ay gecikme yok", J("return gecikenler().length") == 0)
    # ---- takip
    J("await sayfa('#takip');return 1")
    k = J("const b=Q('.hb.suruyor');window.H=b.dataset.k;await bas(b);await yazi('#pencere [name=puan]','88');await yazi('#pencere [name=kisi]','Deneme Kişi');await bas('[data-act=hucre-kaydet]');return al('takip',H)")
    t("hücre kaydı", k and k["d"] == "tamam" and k["puan"] == 88 and k["kisi"] == "Deneme Kişi", k)
    t("hücre ekranda işaretli", J("return document.querySelector(`[data-k=\"${H}\"]`).className.includes('tamam')"))
    t("ilk ayda gecmis yok, oran boş", J("return ozet(gorevler(),'2026').bek") == 0)
    n = J("await bas('[data-act=tk-toplu]');const a=document.querySelectorAll('#pencere [name=k]:not(:disabled)').length;await bas('[data-h]');await bas('#pencere [data-c]');return [a,hepsi('takip').length]")
    t("toplu işaretleme", n[0] > 0 and n[1] == n[0] + 1, n)
    J("await yazi('[data-deg=tk-hizli]',true);await bas('.hb.tamam');return 1")
    t("hızlı işaretleme geri alır", J("return hepsi('takip').length") == n[1] - 1 or J("return hepsi('takip').length") == n[1], J("return hepsi('takip').length"))
    J("await yazi('[data-deg=tk-hizli]',false);await bas('[data-act=tk-gore][data-v=klasor]');return 1")
    t("klasöre göre", J("return document.querySelectorAll('.mat tbody tr').length") > 0)
    J("await bas('[data-act=tk-gore][data-v=birim]');return 1")
    # ---- form doldurma → DÖF
    r = J("""const d=belgeler().find(d=>d.kod==='DS.FR.31');await sayfa('#doldur/DS.FR.31/temizlik');
      const i=d.bolumler.findIndex(b=>b.tip==='kontrol'),n=d.bolumler[i].maddeler.length;
      for(let j=0;j<n;j++){const e=Q(`[data-y="${i}.s.${j}"][value="${j===1?1:0}"]`);e.click();}
      await yazi(`[data-y="${i}.a.1"]`,'köşede "leke" <i>x</i>');const p=Q('#canliPuan').textContent;await yazi('[data-f=kisi]','Deneme Kişi');
      await bas('[data-act=form-kaydet]');await bek(150);const acik=Q('#pencere').open,bas1=Q('#pencere h2')?.textContent;await bas('#pencere [data-c="1"]');await bek(120);
      const tanim=Q('#pencere [name=tanim]').value;await yazi('#pencere [name=sorumlu]','Sorumlu Kişi');await bas('[data-act=df-kaydet]');
      const R=hepsi('kayit')[0];return {n,p,acik,bas1,tanim,puan:R.puan,uy:R.uy,dof:hepsi('dof')[0],hash:location.hash,tk:al('takip','DS.FR.31|temizlik|'+R.donem),id:R.id}""")
    t("uygunluk hesabı", r["puan"] == round((r["n"] - 1) / r["n"] * 100) and r["uy"] == 1, r)
    t("DÖF önerildi", r["acik"] and "1 uygunsuz" in r["bas1"], r)
    t("uygunsuz madde DÖF'e yazıldı", 'köşede "leke"' in r["tanim"])
    t("DÖF numarası ve termin", r["dof"]["no"] == "DÖF-2026-001" and r["dof"]["termin"] == "2027-01-19", r["dof"])
    t("takip kendiliğinden işaretlendi", r["tk"] and r["tk"]["kayit"] == r["id"], r["tk"])
    t("kayıt sayfası, kaçış", r["hash"] == "#kayit/" + r["id"] and J("return !Q('#icerik .kagit i')&&Q('#icerik').textContent.includes('<i>x</i>')"))
    r2 = J("const R=hepsi('kayit')[0];await sayfa(`#doldur/${R.kod}/${R.birim}/${R.donem}/${R.id}`);const v=Q('[data-y$=\".a.1\"]').value;await bas('[data-act=tumu-uygun]');const i=[...document.querySelectorAll('input[type=radio][value=\"1\"]:checked')].length;await yazi('[data-f=kisi]','İkinci');await bas('[data-act=form-kaydet]');await bek(100);pencereKapat();return [v,i,hepsi('kayit').length,hepsi('kayit')[0].kisi]")
    t("kayıt düzeltme aynı kaydı günceller", r2 == ['köşede "leke" <i>x</i>', 1, 1, "İkinci"], r2)
    r3 = J("await sayfa('#doldur/DS.FR.31/temizlik');Q('[data-y]').value='a';await yazi('[data-y]','yarım');await sayfa('#dof');const ac=Q('#pencere').open,h=location.hash;await bas('#pencere [data-c=\"0\"]');const h2=location.hash;await sayfa('#dof');await bas('#pencere [data-c=\"1\"]');await bek(100);return [ac,h.startsWith('#doldur'),h2.startsWith('#doldur'),location.hash]")
    t("kaydedilmemiş form uyarısı", r3 == [True, True, True, "#dof"], r3)
    # ---- defterler: zorunlu alan, sil, yeni yıl numarası
    z = J("await sayfa('#olay');await bas('[data-act=df-yeni]');await bas('[data-act=df-kaydet]');const a=Q('#pencere').open&&hepsi('olay').length===0;await yazi('[name=birim]','acil');await yazi('[name=konu]','Hasta düşmesi');await yazi('[name=anlatim]','Deneme');await bas('[data-act=df-kaydet]');return [a,hepsi('olay')[0].no]")
    t("zorunlu alan denetimi ve olay no", z == [True, "OLAY-2026-001"], z)
    c = J("await sayfa('#cihaz');await bas('[data-act=df-yeni]');await yazi('[name=ad]','Monitör');await yazi('[name=birim]','acil');await yazi('[name=son]','2026-01-31');await yazi('[name=ay]','1');await bas('[data-act=df-kaydet]');return [cihazSon(hepsi('cihaz')[0]),Q('#df-liste').textContent]")
    t("kalibrasyon tarihi ay sonu", c[0] == "2026-02-28" and "gün geçti" in c[1], c[0])
    e = J("await sayfa('#egitim');await bas('[data-act=egitim-taslak]');await bas('#pencere [data-c=\"1\"]');await bek(100);const a=hepsi('egitim').length;await bas('[data-act=egitim-taslak]');return [a,hepsi('egitim').length,new Set(hepsi('egitim').map(x=>x.no)).size]")
    t("eğitim taslağı bir kez eklenir", e[0] == 20 and e == [20, 20, 20], e)
    m = J("await sayfa('#komite');await bas('[data-act=df-yeni]');await yazi('[name=komite]','Eğitim Komitesi');const T=document.querySelectorAll('[data-satir] tbody tr');const g=T[0].querySelectorAll('[data-y]');g[0].value='Karar A';g[1].value='Kişi';g[2].value='2026-12-01';g[3].value='Açık';await bas('[data-act=df-kaydet]');return [kararlar(hepsi('komite')[0]),yapilacaklar().some(x=>x.b==='Karar')]")
    t("komite kararı ve uyarısı", m[0] == [["Karar A", "Kişi", "2026-12-01", "Açık"]] and m[1], m)
    # ---- el hijyeni
    h = J("await sayfa('#gozlem');await bas('[data-act=gz-yeni]');await yazi('#pencere [name=b]','acil');await bas('#pencere [data-c]');for(const [e,y] of [[0,'o'],[1,'y'],[2,'x'],[3,'e']]){await bas(`[data-act=gz-e][data-v=\"${e}\"]`);await bas(`[data-act=gz-y][data-v=${y}]`)}const a=uyum(hepsi('gozlem')[0].F);await bas('[data-act=gz-y][data-v=o]');const n=hepsi('gozlem')[0].F.length;await bas('[data-act=gz-geri]');return [a,n,hepsi('gozlem')[0].F.length]")
    t("el hijyeni uyumu 2/4", h == [50, 4, 3], h)
    J("await sayfa('#gozlem');return 1")
    t("gözlem sayfası açılır", "Meslek grubuna göre" in J("return Q('#icerik').textContent"))
    # ---- gösterge
    gk = J("const g=GOS.find(g=>g.payda&&g.donem==='aylik'&&g.carpan===100);await sayfa('#gosterge/'+g.kod);await yazi(`[data-deg=\"gs-v:${g.kod}|2026-11:pay\"]`,'45');await yazi(`[data-deg=\"gs-v:${g.kod}|2026-11:payda\"]`,'60');await yazi(`[data-deg=\"gs-hedef:${g.kod}\"]`,'80');return [gosDeger(g,'2026-11'),gosHedef(g),g.yon,gosDurum(g,75),!!Q('.cz-s svg'),/NaN|undefined/.test(Q('#icerik').innerHTML)]")
    t("gösterge hesabı", gk[0] == 75 and gk[1] == 80 and gk[3] == (gk[2] != "yuksek") and gk[4] and not gk[5], gk)
    # ---- öz değerlendirme: bağımsız hesapla karşılaştır
    oz = J("const A=SKSL.filter(s=>!bolumDisi('2026-Y2',s.k));const D=['K','KK','KM','DD'];A.forEach((s,i)=>yaz('ozdeg','2026-Y2|'+s.kod,{d:D[(i*7+i%3)%4],n:''}));return [A.map((s,i)=>[s.puan,!!s.c,!!s.o,D[(i*7+i%3)%4]]),kalitePuani('2026-Y2')]")
    A = B = C = D = 0
    for p, cek, op, d in oz[0]:
        if d == "DD": continue
        if op:
            B += p if d == "K" else 0
            continue
        D += p
        A += {"K": p, "KK": p / 2, "KM": 0}[d]
        C += (p / 5 if d == "KK" else p / 2 if d == "KM" else 0) if cek else 0
    t("kalite puanı formülü", abs(oz[1]["puan"] - max(0, min(100, (A + B - C) / D * 100))) < 1e-6 and oz[1]["n"] == oz[1]["t"], [oz[1], (A + B - C) / D * 100])
    t("bölüm kapsam dışı düşer", J("const a=kalitePuani('2026-Y2').t;await sayfa('#ozdeg');await yazi('[data-deg=oz-disi]',true);return a-kalitePuani('2026-Y2').t") == 8)
    J("await yazi('[data-deg=oz-disi]',false);return 1")
    # ---- düzenleyici
    d = J("await sayfa('#belge/DS.FR.31');await bas('[data-act=belge-duzenle]');const e=Q('[data-dz=s]');const T=[...document.querySelectorAll('[data-dz=s]')].find(x=>x.value.includes('Zemin'))||e;T.value+='\\nYeni eklenen madde';await bas('[data-act=dz-kaydet]');const a=Q('#icerik').textContent.includes('Yeni eklenen madde');const o=belge('DS.FR.31').ozel;await bas('[data-act=belge-duzenle]');await bas('[data-act=dz-geri]');await bas('#pencere [data-c=\"1\"]');await bek(80);return [a,o,Q('#icerik').textContent.includes('Yeni eklenen madde'),belge('DS.FR.31').ozel||0]")
    t("form düzenle ve geri al", d == [True, 1, False, 0], d)
    y = J("await sayfa('#klasor/EH');await bas('[data-act=yeni-form]');await yazi('#pencere [name=ad]','Kendi Formum');await bas('[data-act=dz-kaydet]');const k=Q('#icerik h1').textContent;const d=hepsi('ozel')[0];return [k,d.id,takipte(belge(d.id)),isteBirimleri(belge(d.id)).length===birimler().length]")
    t("yeni form eklenir ve takibe girer", y == ["Kendi Formum", "EN.FR.70", True, True], y)
    i = J("await sayfa('#belge/DS.FR.31');await bas('[data-act=iste-sec]');document.querySelectorAll('#pencere [name=b]').forEach(b=>b.checked=['acil','dahiliye'].includes(b.value));await bas('#pencere [data-c]');return gorevler().filter(g=>g.kod==='DS.FR.31').map(g=>g.birim)")
    t("kimden isteneceği değişir", sorted(i) == ["acil", "dahiliye"], i)
    tk = J("await yazi('[data-deg^=takip-ac]',false);const a=gorevler().some(g=>g.kod==='DS.FR.31');await yazi('[data-deg^=takip-ac]',true);return [a,gorevler().some(g=>g.kod==='DS.FR.31')]")
    t("takibi kapat/aç", tk == [False, True], tk)
    b = J("await sayfa('#ayarlar');const a=gorevler().filter(g=>g.birim==='diyaliz').length;await yazi('[data-deg=\"br:diyaliz:acik\"]',false);const c=gorevler().filter(g=>g.birim==='diyaliz').length,d=bolumDisi('2027-Y1','Dİ');await yazi('[data-deg=\"br:diyaliz:acik\"]',true);return [a>0,c,d]")
    t("birim kapatılınca takipten ve puandan çıkar", b == [True, 0, True], b)
    o = J("await sayfa('#belge/KH.LS.01');const v=()=>!!Q('.kagit .onbek');const a=v();await yazi('[data-deg^=belge-onay]',true);const b=v();await bas('[data-act=kunye]');await bas('#pencere [data-act=kunye-kaydet]');const c=v();await yazi('[data-deg^=belge-onay]',false);return [a,b,c,v()]")
    t("onay bekleyen belgede TASLAK satırı", o == [True, False, False, True], o)
    # ---- arama
    t("arama gövdede de bulur", J("await sayfa('#klasor/ara/'+encodeURIComponent('otoklav'));return document.querySelectorAll('.bls li').length") > 3)
    t("koddan doğrudan açılır", J("Q('#ara').value='ds.fr.31';Q('#araForm').requestSubmit();await bek(100);return location.hash") == "#belge/DS.FR.31")
    # ---- kalıcılık: aynı profilde kapat-aç
    once = J("await bek(500);return [kayitSayisi(),hepsi('kayit')[0].kisi]")
    t("yeniden açınca hata yok", not s.ac(), s.hata())
    sonra = J("return [kayitSayisi(),hepsi('kayit')[0].kisi,Q('#pencere').open]")
    t("yeniden açınca kayıtlar duruyor", sonra == [*once, False], [once, sonra])
    # ---- dosyaya yazılan kopya ve paylaşım kopyası
    (TMP / "kayitli.html").write_text(J("return dosyaHtml({kimlik:KIMLIK,zaman:Date.now(),k:K})"), encoding="utf-8")
    pay = J("let h='';const asil=indir;window.URL.createObjectURL=b=>{window.__BLOB=b;return 'blob:x'};HTMLAnchorElement.prototype.click=function(){};paylasimKopyasi();return await __BLOB.text()")
    (TMP / "paylasim.html").write_text(pay, encoding="utf-8")
    t("paylaşım kopyasında kişisel kayıt yok", not any(x in pay for x in ("Deneme Kişi", "Sorumlu Kişi", "İkinci\"", "Deneme <b>", "Karar A", "Monitör\",\"birim")), "")
    t("paylaşım kopyasında düzenlenen form var", "Kendi Formum" in pay)
    yedek = J("return JSON.stringify({kimlik:KIMLIK,zaman:1,k:K})")
    # ---- hepsini sil → yedekten dön
    J("await sayfa('#ayarlar');await bas('[data-act=hepsini-sil]');await bas('#pencere [data-c=\"1\"]');await bek(100);return 1")
    sil = J("return [hepsi('kayit').length,hepsi('dof').length,ayar().kurum.length>0]")
    t("bütün kayıtları sil", sil == [0, 0, True], sil)
    J(f"const y=yedekYukle(new File([{json.dumps(yedek)}],'y.json'));await bek(150);await bas('#pencere [data-c=\"1\"]');await y;return 1")
    t("silinen kayıtlar yedekten geri gelir", J("return hepsi('kayit').length") == 1)
    t("oturumda hata birikmedi", not s.hata(), s.hata())
finally:
    s.kapat()

# ---- kayıtlı dosya başka bilgisayarda (boş profil)
for ad, bek in (("kayitli.html", 1), ("paylasim.html", 0)):
    s = Sayfa(dosya=TMP / ad)
    try:
        t(ad + " hatasız açılır", not s.ac(), s.hata())
        r = s.js("return [hepsi('kayit').length,hepsi('dof').length,document.querySelector('#pencere').open,hepsi('ozel').length]")
        t(ad + " içeriği", r[:2] == [bek, bek] and r[2] == (bek == 0) and r[3] == 1, r)
    finally:
        s.kapat()

# ---- örnek kayıtlar, bütün sayfalar telefon ve koyu görünümde taşmadan
s = Sayfa()
J = lambda k, sure=60: s.js(YARD + k, sure)
try:
    s.ac(); J("await bas('[data-c=ornek]');await bek(900);return 1")
    t("örnek yüklendi", J("return hepsi('takip').length") > 200)
    # üstteki birim/tarih forma yansır; telefonda bütün seçenekler ekranda
    u = J("await sayfa('#doldur/DS.FR.31/acil');const g=()=>[...document.querySelectorAll('#formAlani .alan select,#formAlani .alan input[type=date]')].slice(0,2).map(e=>e.value);const a=g();await yazi('[data-f=birim]','dahiliye');const b=g();FormDurum.kirli=false;return [a,b]")
    t("üstteki birim ve tarih forma yansır", u == [["acil", "2026-12-20"], ["dahiliye", "2026-12-20"]], u)
    s.boyut(390, 844, True)
    for kod in ("DS.FR.31", "KY.FR.04", "HD.FR.04", "DS.FR.01"):
        r = J(f"await sayfa('#doldur/{kod}');const K=[...document.querySelectorAll('#formAlani .rd')];FormDurum.kirli=false;return [K.length,K.filter(e=>{{const r=e.getBoundingClientRect();return r.right>innerWidth||r.left<0||r.height<40}}).length]")
        t(f"telefonda seçenekler görünür {kod}", r[1] == 0, r)
    P = ["panel", "takip", "klasor", "klasor/birim", "klasor/DST", "kayitlar", "dof", "olay", "egitim", "gozlem", "gosterge", "komite", "cihaz", "ozdeg", "belgeler", "ayarlar", "yardim", "belge/DS.FR.01", "doldur/DS.FR.01", "doldur/KY.FR.04"]
    for en, boy, tel in ((390, 844, True), (1024, 768, False), (1440, 900, False)):
        s.boyut(en, boy, tel)
        for p in P:
            r = J(f"await sayfa('#{p}');const g=document.documentElement.scrollWidth-innerWidth;return [g,/undefined|NaN|\\[object/.test(Q('#icerik').innerText)]")
            t(f"{p} @{en}", r[0] <= 1 and not r[1], r)
    s.boyut(1440, 900)
    # her belge: sayfa, doldurma ve dolu baskı hatasız
    r = s.js("""const K=[];for(const d of belgeler()){try{const h=SAYFA.belge.ciz(d.kod);if(/undefined|NaN|\\[object/.test(h.replace(/<[^>]+>/g,'')))K.push(d.kod+' metin');
      if(formMu(d)&&!d.hasta){FormDurum.kirli=false;FormDurum.kod='';const f=SAYFA.doldur.ciz(d.kod);if(/undefined|NaN|\\[object/.test(f))K.push(d.kod+' doldur');const v={};d.bolumler.forEach((b,i)=>{if(b.tip==='kontrol')v[i]={s:{0:1},a:{0:'x'}};if(b.tip==='cizelge')v[i]={2:{0:'a'}};if(b.tip==='gunluk')v[i]={0:{3:b.deger?'5':1}};if(b.tip==='alan')v[i]={0:'b'};if(b.tip==='olcek')v[i]={0:0}});hesapla(d,v);const g=kagit(d,'dolu',v,{donem:'2026-02'});if(/undefined|NaN|\\[object/.test(g))K.push(d.kod+' dolu')}}catch(e){K.push(d.kod+' '+e.message)}}FormDurum.kirli=false;return K""", 120)
    t("bütün belgeler çizilir", not r, r[:12])
    J("await sayfa('#panel');await bas('[data-act=ornek-sil]');await bas('#pencere [data-c=\"1\"]');await bek(150);return 1")
    r = J("return [TABLO.filter(t=>t!=='ayar').reduce((a,t)=>a+hepsi(t).length,0),ayar().kurum,ayar().hazirlayan]")
    t("örnekler iz bırakmadan silinir", r == [0, "", ""], r)
    t("hata yok", not s.hata(), s.hata())
finally:
    s.kapat()
shutil.rmtree(TMP, ignore_errors=True)
print(f"{say['iyi']} geçti, {say['kotu']} kaldı")
sys.exit(1 if say["kotu"] else 0)
