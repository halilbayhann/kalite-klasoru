"""Kullanım: python -I dogrula.py <KAYNAK klasörü> <icerik/XX.json> [...]   (dosya verilmezse hepsi)"""
import json,re,sys,os,glob
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KL={k[0]:k for k in json.load(open(os.path.join(KOK,"veri","klasorler.json"),encoding="utf-8"))}
BR={b[0] for b in json.load(open(os.path.join(KOK,"veri","birimler.json"),encoding="utf-8"))}|{"*","@hasta","@yatak","@lab","@destek","@idari"}
kaynak=sys.argv[1]
SKS={s["kod"]:s for s in json.load(open(os.path.join(kaynak,"sks.json"),encoding="utf-8"))}
kel=lambda t:re.findall(r"[a-zçğıöşü0-9]+",t.replace("İ","i").replace("I","ı").lower())
N=12; gram=set()
for f in ("sks_govde.txt","gosterge30.txt"):
    w=kel(open(os.path.join(kaynak,f),encoding="utf-8").read()); gram|={tuple(w[i:i+N]) for i in range(len(w)-N)}
TUR={"FR","TL","PR","PL","LS","RH","RB","YD"}; DOL={"islem","vardiya","gunluk","haftalik","15gun","aylik","3aylik","6aylik","yillik","olay"}; TAK={"aylik","3aylik","6aylik","yillik","yok"}
ATUR={"","uzun","sayi","tarih","saat","birim","onay"}; OLC={"uygun","evet","yapildi","anket5","var"}
hata=[];uyari=[]
dosya=sys.argv[2:] or sorted(glob.glob(os.path.join(KOK,"icerik","*.json")))
gor={}; toplam=0
def metinler(x):
    if isinstance(x,str): yield x
    elif isinstance(x,list):
        for y in x: yield from metinler(y)
    elif isinstance(x,dict):
        for y in x.values(): yield from metinler(y)
for yol in dosya:
    ad=os.path.basename(yol)
    try: D=json.load(open(yol,encoding="utf-8"))
    except Exception as e: hata.append(f"{ad}: JSON okunamadı: {e}"); continue
    if not isinstance(D,dict) or "dokumanlar" not in D: continue
    k=D.get("klasor"); H=lambda m,d=None:hata.append(f"{ad} {d or ''}: {m}"); U=lambda m,d=None:uyari.append(f"{ad} {d or ''}: {m}")
    if k not in KL: H(f"klasor bilinmiyor: {k}"); continue
    if ad!=k+".json": H(f"dosya adı {k}.json olmalı")
    for d in D["dokumanlar"]:
        toplam+=1; kod=d.get("kod","?"); m=re.match(r"^([A-ZÇĞİÖŞÜ]+)\.([A-Z]{2})\.(\d{2})$",kod)
        if not m: H("kod biçimi hatalı",kod); continue
        if m[1]!=KL[k][2]: H(f"bölüm kodu {KL[k][2]} olmalı",kod)
        if m[2] not in TUR: H("doküman türü bilinmiyor",kod)
        if kod in gor: H(f"kod tekrar ({gor[kod]})",kod)
        gor[kod]=ad
        for z in ("ad","birim","doldur","takip","oncelik","sorumlu","amac","dayanak","bolumler"):
            if d.get(z) in (None,"",[]) and not(z=="dayanak"): H(f"{z} eksik",kod)
        if len(d.get("ad",""))>75: H(f"ad {len(d['ad'])} karakter",kod)
        for b in d.get("birim",[]):
            if b not in BR: H(f"birim bilinmiyor: {b}",kod)
        if d.get("doldur") not in DOL: H(f"doldur hatalı: {d.get('doldur')}",kod)
        if d.get("takip") not in TAK: H(f"takip hatalı: {d.get('takip')}",kod)
        if d.get("oncelik") not in (1,2): H("oncelik 1 ya da 2",kod)
        if d.get("yon","dikey") not in("dikey","yatay"): H("yon hatalı",kod)
        if d.get("hasta") and d.get("takip")!="yok": H("hasta:true ise takip 'yok' olmalı",kod)
        for s in d.get("dayanak",[]):
            if s not in SKS: H(f"SKS kodu yok: {s}",kod)
        yat=d.get("yon")=="yatay" or any(b.get("tip")=="gunluk" and b.get("donem")=="ay" for b in d.get("bolumler",[]))
        for i,b in enumerate(d.get("bolumler",[])):
            t=b.get("tip"); y=f"{kod} #{i+1} {t}"
            if t=="alan" or t=="cizelge":
                L=b.get("alanlar" if t=="alan" else "sutunlar") or []
                if not L: H("boş",y)
                for a in L:
                    if not isinstance(a,str): H(f"alan metin olmalı: {a}",y); continue
                    tt=a.split("|",1)[1] if "|" in a else ""
                    if tt not in ATUR and not re.match(r"^(secim|coklu):.+;.+",tt): H(f"alan türü hatalı: {a}",y)
                if t=="cizelge":
                    if len(L)>(12 if yat else 8): H(f"{len(L)} sütun fazla ({'yatay' if yat else 'dikey'})",y)
                    if not b.get("satirlar") and not isinstance(b.get("satir"),int): H("satir ya da satirlar gerekli",y)
            elif t=="kontrol":
                if b.get("olcek") not in OLC: H(f"olcek hatalı: {b.get('olcek')}",y)
                if not b.get("maddeler") or not all(isinstance(x,str) for x in b["maddeler"]): H("maddeler metin dizisi olmalı",y)
            elif t=="gunluk":
                if b.get("donem") not in("ay","hafta"): H("donem hatalı",y)
                if len(b.get("maddeler",[]))>(6 if b.get("deger") and b.get("donem")=="ay" else 24): H("madde fazla",y)
                if not b.get("maddeler"): H("madde yok",y)
            elif t=="olcek":
                for q in b.get("maddeler",[]):
                    if not q.get("soru") or not all(len(s)==2 and isinstance(s[1],(int,float)) for s in q.get("secenek",[[0]])): H("ölçek maddesi hatalı",y)
                for r in b.get("yorum",[]):
                    if len(r)!=3 or not isinstance(r[0],(int,float)): H("yorum [alt,üst,metin] olmalı",y)
            elif t=="tablo":
                n=len(b.get("sutunlar",[]))
                if not n or any(len(r)!=n for r in b.get("satirlar",[[]])): H("tablo satır/sütun sayısı uyuşmuyor",y)
            elif t=="metin":
                if not b.get("paragraf") and not b.get("maddeler"): H("boş metin",y)
                if isinstance(b.get("paragraf"),str): H("paragraf dizi olmalı",y)
            elif t=="imza":
                if not b.get("kisiler"): H("kisiler yok",y)
            else: H("bilinmeyen tip",y)
        for tx in metinler(d):
            w=kel(tx)
            if any(tuple(w[i:i+N]) in gram for i in range(len(w)-N+1)): H(f"rehberden birebir kopya: “{tx[:90]}…”",kod)
        mad=sum(len(b.get("maddeler",[]))+len(b.get("alanlar",[]))+len(b.get("sutunlar",[]))+len(b.get("satirlar",[])) for b in d.get("bolumler",[]))
        if mad<6: U(f"çok kısa ({mad} öğe)",kod)
    for s,x in (D.get("sks") or {}).items():
        if s not in SKS: H(f"sks kodu yok: {s}")
        if len(x)>80: H(f"{s} başlığı {len(x)} karakter")
        if kel(x)==kel(SKS.get(s,{}).get("ad","")): H(f"{s} başlığı kitaptakiyle aynı; kendi cümlenle kısalt")
print(f"{toplam} doküman, {len(hata)} hata, {len(uyari)} uyarı")
for x in hata[:60]: print("HATA ",x)
for x in uyari[:30]: print("uyarı",x)
sys.exit(1 if hata else 0)
