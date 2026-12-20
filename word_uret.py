"""Aynı içerikten Word formları: icerik/*.json → Word Formları/<boyut>/<klasör>/<KOD ad>.docx

    python word_uret.py                         → hepsi
    python word_uret.py --kurum "X Hastanesi"   → üst başlıkta kurum adıyla
    python word_uret.py --hedef KLASÖR KOD …    → yalnız verilen kodlar, başka klasöre (deneme)
veri/word-siki.json: {"KOD": 1|2} — tek sayfaya sığsın diye sıkıştırılan formlar (word_sigdir.py yazar).
"""
import argparse, json, re, shutil, sys
from pathlib import Path
from xml.sax.saxutils import escape
from docx import Document
from docx.oxml import parse_xml
from docx.shared import Mm, Pt, RGBColor

KOK = Path(__file__).resolve().parent
sys.path.insert(0, str(KOK))
from build import veri_kur  # noqa: E402

W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
BOYUT = {"K": "1 Kurumsal Hizmetler", "H": "2 Hasta ve Çalışan", "S": "3 Sağlık Hizmetleri", "D": "4 Destek Hizmetleri"}
RENK = {"K": "1F4E79", "H": "6A3D7C", "S": "0F6B5C", "D": "8A4B14"}
OLCEK = {"uygun": ["Uygun", "Uygun değil", "Kapsam dışı"], "evet": ["Evet", "Hayır", "Kapsam dışı"], "yapildi": ["Yapıldı", "Yapılmadı", "Gerekmedi"],
         "var": ["Var", "Yok", "Kapsam dışı"], "anket5": ["Kesinlikle katılıyorum", "Katılıyorum", "Kararsızım", "Katılmıyorum", "Kesinlikle katılmıyorum"]}
TW = 1440 / 25.4            # mm → twip
NB = "\u00a0"
tw = lambda mm: int(round(mm * TW))


def alan_coz(s):
    if "|" not in s:
        return s, "", None
    ad, t = s.split("|", 1)
    m = re.match(r"^(secim|coklu):(.+)$", t, re.S)
    return (ad, m[1], [x.strip() for x in m[2].split(";") if x.strip()]) if m else (ad, t, None)


def dar(a):
    ad, tur, sec = a
    return 12 if tur == "tarih" else 8 if tur == "saat" else 9 if tur == "sayi" else 7 if tur == "onay" else 5 if re.match(r"^(no|sıra|sıra no)$", ad, re.I) \
        else 9 if re.search(r"paraf|imza", ad, re.I) else 14 if sec else 26 if tur == "uzun" else 17


def kos(metin, b=False, pt=None, renk=None, i=False):
    p = ("<w:b/>" if b else "") + ("<w:i/>" if i else "") + (f'<w:color w:val="{renk}"/>' if renk else "") + (f'<w:sz w:val="{round(pt * 2)}"/><w:szCs w:val="{round(pt * 2)}"/>' if pt else "")
    parca = str(metin).split("\n")
    ic = "<w:br/>".join(f'<w:t xml:space="preserve">{escape(x)}</w:t>' for x in parca)
    return f"<w:r>{'<w:rPr>' + p + '</w:rPr>' if p else ''}{ic}</w:r>"


def par(ic, hiza=None, once=0, sonra=0, stil=None, ek="", bagli=False):
    return (f'<w:p {W}><w:pPr>' + (f'<w:pStyle w:val="{stil}"/>' if stil else "") + ("<w:keepNext/>" if bagli else "") + ek +
            ("" if stil else f'<w:spacing w:before="{once}" w:after="{sonra}" w:line="240" w:lineRule="auto"/>') + (f'<w:jc w:val="{hiza}"/>' if hiza else "") + f"</w:pPr>{ic}</w:p>")


def huc(ic, en, hiza=None, dolgu=None, yay=1, vm=None, va="center", kenar=None):
    if not ic.startswith("<w:p "):
        ic = par(ic, hiza)
    return (f'<w:tc><w:tcPr><w:tcW w:w="{en}" w:type="dxa"/>' + (f'<w:gridSpan w:val="{yay}"/>' if yay > 1 else "") + (f'<w:vMerge{"" if vm == "s" else chr(32) + "w:val=" + chr(34) + "restart" + chr(34)}/>' if vm else "") +
            (f'<w:shd w:val="clear" w:color="auto" w:fill="{dolgu}"/>' if dolgu else "") + f'<w:vAlign w:val="{va}"/></w:tcPr>{ic}</w:tc>')


def satir(hucreler, yuk=None, baslik=False, tam=False):
    return "<w:tr><w:trPr><w:cantSplit/>" + (f'<w:trHeight w:val="{tw(yuk)}" w:hRule="{"exact" if tam else "atLeast"}"/>' if yuk else "") + ("<w:tblHeader/>" if baslik else "") + f"</w:trPr>{''.join(hucreler)}</w:tr>"


def tablo(enler, satirlar, kenar="8A959E", ic=60, dik=0):
    k = "".join(f'<w:{y} w:val="single" w:sz="4" w:space="0" w:color="{kenar}"/>' for y in ("top", "left", "bottom", "right", "insideH", "insideV"))
    return (f'<w:tbl {W}><w:tblPr><w:tblW w:w="{sum(enler)}" w:type="dxa"/><w:tblBorders>{k}</w:tblBorders><w:tblLayout w:type="fixed"/>'
            f'<w:tblCellMar><w:top w:w="{dik}" w:type="dxa"/><w:left w:w="{ic}" w:type="dxa"/><w:bottom w:w="{dik}" w:type="dxa"/><w:right w:w="{ic}" w:type="dxa"/></w:tblCellMar></w:tblPr>'
            f'<w:tblGrid>{"".join(f"<w:gridCol w:w={chr(34)}{e}{chr(34)}/>" for e in enler)}</w:tblGrid>{"".join(satirlar)}</w:tbl>')


def bol(top, oran):
    s = sum(oran)
    L = [int(top * o / s) for o in oran]
    L[-1] += top - sum(L)
    return L


BAS = "E3E9EE"      # başlık satırı dolgusu
ETK = "F2F5F7"      # etiket dolgusu


class Yazici:
    def __init__(s, d, klas, kurum, siki):
        s.d, s.kurum, s.renk = d, kurum, RENK[klas["boyut"]]
        s.yatay = d.get("yon") == "yatay" or any(b["tip"] == "gunluk" and b["donem"] == "ay" for b in d["bolumler"])
        s.form = d["kod"].split(".")[1] in ("FR", "YD")
        s.pt = {0: 9.5, 1: 8.8, 2: 8}[siki] if s.form else {0: 10.5, 1: 10, 2: 9.5}[siki]
        s.o = {0: 1, 1: .86, 2: .74}[siki]          # satır yüksekliği çarpanı
        s.en = tw(277 if s.yatay else 190)
        s.num = None
        s.doc = Document()
        s.govde = s.doc.element.body
        s.son = s.govde.sectPr
        s.kur()

    def ekle(s, xml):
        s.son.addprevious(parse_xml(xml))

    def kur(s):
        d, doc = s.d, s.doc
        for p in list(s.govde.iterchildren()):
            if p is not s.son:
                s.govde.remove(p)
        n = doc.styles["Normal"]
        n.font.name, n.font.size = "Calibri", Pt(s.pt)
        rf = n.element.rPr.rFonts
        for a in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            rf.set("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}" + a[2:], "Calibri")
        n.paragraph_format.space_after = Pt(4)
        h = doc.styles["Heading 2"]
        h.font.name, h.font.size, h.font.bold, h.font.color.rgb = "Calibri", Pt(s.pt + 1.5), True, RGBColor.from_string(s.renk)
        hr = h.element.rPr.rFonts
        for a in list(hr.attrib):
            del hr.attrib[a]
        for a in ("ascii", "hAnsi", "cs", "eastAsia"):
            hr.set("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}" + a, "Calibri")
        h.paragraph_format.space_before, h.paragraph_format.space_after = Pt(7 * s.o), Pt(2.5)
        b = doc.sections[0]
        b.page_width, b.page_height = (Mm(297), Mm(210)) if s.yatay else (Mm(210), Mm(297))
        if s.yatay:
            s.son.find(".//{*}pgSz").set("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}orient", "landscape")
        b.left_margin = b.right_margin = Mm(10)
        b.top_margin, b.bottom_margin, b.header_distance, b.footer_distance = Mm(31), Mm(12), Mm(8), Mm(5)
        cp = doc.core_properties
        cp.title, cp.subject, cp.author, cp.comments, cp.language = d["ad"], d["kod"], "", "Örnek form; hastanenin onayıyla yürürlüğe girer.", "tr-TR"
        # üst başlık (her sayfada)
        E = [tw(24), s.en - tw(24 + 30 + 28), tw(30), tw(28)]
        ust = [("Doküman Kodu", d["kod"]), ("Yayın Tarihi", "…… / …… / 20……"), ("Revizyon Tarihi", ""), ("Revizyon No", "00")]
        R = []
        for i, (a, v) in enumerate(ust):
            R.append(satir([
                huc(kos("LOGO", pt=8, renk="9AA5AD") if i == 0 else "", E[0], "center", vm="b" if i == 0 else "s"),
                huc(par(kos(s.kurum or "……………………………… HASTANESİ", pt=9.5), "center") + par(kos(d["ad"], b=True, pt=12.5 if len(d["ad"]) < 60 else 11), "center", once=30) if i == 0 else "", E[1], "center", vm="b" if i == 0 else "s"),
                huc(kos(a, pt=8), E[2]), huc(kos(v, b=i == 0, pt=8), E[3])], 5.2, tam=True))
        hd = b.header
        hd.is_linked_to_previous = False
        p0 = hd.paragraphs[0]._p
        p0.addprevious(parse_xml(tablo(E, R, kenar="5B6770")))
        p0.getparent().replace(p0, parse_xml(par(kos("", pt=3))))
        ft = b.footer
        ft.is_linked_to_previous = False
        fp = ft.paragraphs[0]._p
        alan = lambda k: f'<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:instrText xml:space="preserve"> {k} </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>{kos("1", pt=8)}<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>'
        fp.getparent().replace(fp, parse_xml(par(kos(d["kod"], pt=8) + '<w:r><w:tab/></w:r>' + kos("Sayfa ", pt=8) + alan("PAGE") + kos(" / ", pt=8) + alan("NUMPAGES"), ek=f'<w:tabs><w:tab w:val="right" w:pos="{s.en}"/></w:tabs>')))

    # ---- bölümler
    def baslik(s, b):
        if b.get("baslik"):
            s.ekle(par(kos(b["baslik"]), stil="Heading2"))
        else:
            s.ara(5)

    def ara(s, pt):
        s.ekle(f'<w:p {W}><w:pPr><w:spacing w:before="0" w:after="0" w:line="{round(pt * 20)}" w:lineRule="exact"/><w:rPr><w:sz w:val="4"/></w:rPr></w:pPr></w:p>')

    @staticmethod
    def kutular(sec):
        return "   ".join("☐" + NB + x.replace(" ", NB) if len(x) < 28 else "☐" + NB + x for x in sec)

    def bos(s, a):
        ad, tur, sec = a
        return s.kutular(sec) if sec else "☐" if tur == "onay" else "…… / …… / 20……" if tur == "tarih" else "…… : ……" if tur == "saat" else ""

    def alan(s, b):
        A = [alan_coz(x) for x in b["alanlar"]]
        U = [a[1] == "uzun" or bool(a[2] and sum(map(len, a[2])) + len(a[2]) * 4 > 30) or len(a[0]) > 46 for a in A]
        E = bol(s.en, [23, 27, 23, 27])
        R, yar = [], []
        et = lambda a, en: huc(kos(a[0], b=True, pt=s.pt - .5), en, dolgu=ETK)
        def bosalt():
            if len(yar) == 2:
                R.append(satir([et(yar[0], E[0]), huc(kos(s.bos(yar[0])), E[1]), et(yar[1], E[2]), huc(kos(s.bos(yar[1])), E[3])], 6.6 * s.o))
            elif yar:
                R.append(satir([et(yar[0], E[0]), huc(kos(s.bos(yar[0])), sum(E[1:]), yay=3)], 6.6 * s.o))
            yar.clear()
        for a, u in zip(A, U):
            if u:
                bosalt()
                R.append(satir([et(a, E[0]), huc(kos(s.bos(a)), sum(E[1:]), yay=3)], (15 if a[1] == "uzun" else 6.6) * s.o))
            else:
                yar.append(a)
                if len(yar) == 2:
                    bosalt()
        bosalt()
        s.ekle(tablo(E, R, dik=10))

    def kontrol(s, b):
        L = OLCEK.get(b.get("olcek"), OLCEK["uygun"])
        an = b.get("olcek") == "anket5"
        sn = 20 if an else 15.5
        ac = 0 if an else (62 if s.yatay else 38)
        E = [tw(8), 0, *[tw(sn)] * len(L), *([] if an else [tw(ac)])]
        E[1] = s.en - sum(E)
        k = s.pt - 1.5
        R = [satir([huc(kos("No", b=True, pt=k), E[0], "center", BAS), huc(kos("İfade" if an else "Kontrol maddesi", b=True, pt=s.pt - .5), E[1], dolgu=BAS), *[huc(kos(x, b=True, pt=k), tw(sn), "center", BAS) for x in L],
                    *([] if an else [huc(kos("Açıklama", b=True, pt=k + .5), E[-1], dolgu=BAS)])], 7 * s.o, True)]
        for i, m in enumerate(b["maddeler"], 1):
            R.append(satir([huc(kos(i, pt=k), E[0], "center"), huc(kos(m), E[1]), *[huc(kos("☐", pt=s.pt + 1.5), tw(sn), "center") for _ in L], *([] if an else [huc("", E[-1])])], 6 * s.o))
        s.ekle(tablo(E, R, dik=8))

    def cizelge(s, b):
        S = [alan_coz(x) for x in b["sutunlar"]]
        E = bol(s.en, [dar(a) for a in S])
        sb = b.get("satirlar")
        k = s.pt - 1
        R = [satir([huc(par(kos(a[0], b=True, pt=k), "center") + (par(kos(" / ".join(a[2]), pt=k - 1.5), "center") if a[2] else ""), E[i], dolgu=BAS) for i, a in enumerate(S)], 7 * s.o, True)]
        for r in range(len(sb) if sb else b["satir"]):
            R.append(satir([huc(kos(sb[r], pt=k + .5) if sb and c == 0 else kos("☐", pt=s.pt + 1) if a[1] == "onay" else "", E[c], None if sb and c == 0 else "center", ETK if sb and c == 0 else None) for c, a in enumerate(S)], 7.6 * s.o))
        s.ekle(tablo(E, R, ic=45, dik=6))

    def gunluk(s, b):
        ay = b["donem"] == "ay"
        G = [str(i) for i in range(1, 32)] if ay else ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"]
        md = tw(62) if ay else (tw(92) if s.yatay else tw(64))
        E = [md, *bol(s.en - md, [1] * len(G))]
        dg = b.get("deger")
        k = s.pt - 1.5
        R = [satir([huc(kos("Ölçüm" if dg else "Yapılan iş", b=True, pt=s.pt - .5), md, dolgu=BAS), *[huc(kos(g, b=True, pt=k if ay else k - .5), E[i + 1], "center", BAS) for i, g in enumerate(G)]], 6 * s.o, True)]
        for m in b["maddeler"]:
            R.append(satir([huc(kos(m, pt=s.pt - 1), md), *[huc("", e) for e in E[1:]]], (9 if dg else 5.6) * s.o))
        for m in b.get("alt") or []:
            R.append(satir([huc(kos(m, b=True, pt=s.pt - 1), md, dolgu=ETK), *[huc("", e, dolgu=ETK) for e in E[1:]]], 8 * s.o))
        s.ekle(tablo(E, R, ic=25 if ay else 45, dik=4))
        if not dg:
            s.ekle(par(kos("✓ yapıldı    ✗ yapılmadı    – gerekmedi", pt=8), once=30))

    def olcek(s, b):
        E = bol(s.en, [30, 60, 10])
        R = [satir([huc(kos(x, b=True, pt=s.pt - .5), E[i], "center" if i == 2 else None, BAS) for i, x in enumerate(("Değerlendirme", "Seçenekler (puan)", "Puan"))], 6.5 * s.o, True)]
        for q in b["maddeler"]:
            R.append(satir([huc(kos(q["soru"], b=True), E[0]), huc(kos("   ".join(f"☐{NB}{a} ({p})" for a, p in q["secenek"])), E[1]), huc("", E[2])], 7 * s.o))
        yo = " · ".join(f"{a if a == c else f'{a}–{c}'}: {m}" for a, c, m in b.get("yorum") or [])
        R.append(satir([huc(kos("Toplam puan", b=True) + (kos("  ·  " + yo, pt=s.pt - .5) if yo else ""), E[0] + E[1], dolgu=ETK, yay=2), huc("", E[2])], 8 * s.o))
        s.ekle(tablo(E, R, dik=10))

    def tablo_(s, b):
        n = len(b["sutunlar"])
        uz = [max(8, min(60, max([len(b["sutunlar"][i])] + [sum(map(len, [str(r[i])])) / 1.0 for r in b["satirlar"] if i < len(r)]))) for i in range(n)]
        E = bol(s.en, [u ** .7 for u in uz])
        R = [satir([huc(kos(x, b=True, pt=s.pt - .5), E[i], dolgu=BAS) for i, x in enumerate(b["sutunlar"])], 6.5 * s.o, True)]
        for r in b["satirlar"]:
            r = list(r) + [""] * (n - len(r))
            R.append(satir([huc(kos(x, pt=s.pt - .5), E[i], va="top") for i, x in enumerate(r[:n])], 6 * s.o))
        s.ekle(tablo(E, R, dik=20))

    def liste_no(s, sirali):
        """Gerçek Word numaralandırması; her sıralı liste 1'den başlar."""
        nb = s.doc.part.numbering_part.element
        if s.num is None:
            for a in list(nb):
                nb.remove(a)
            for i, (bic, mt) in enumerate((("decimal", "%1."), ("bullet", "•"))):
                nb.append(parse_xml(f'<w:abstractNum {W} w:abstractNumId="{i}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="{bic}"/><w:lvlText w:val="{mt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="397" w:hanging="340"/></w:pPr></w:lvl></w:abstractNum>'))
            s.num = 0
        s.num += 1
        nb.append(parse_xml(f'<w:num {W} w:numId="{s.num}"><w:abstractNumId w:val="{0 if sirali else 1}"/>' + ('<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>' if sirali else "") + "</w:num>"))
        return s.num

    def metin(s, b):
        sn = 60 if s.form else 80
        for p in b.get("paragraf") or []:
            s.ekle(par(kos(p), sonra=sn))
        if b.get("maddeler"):
            no = s.liste_no(b.get("sirali"))
            for m in b["maddeler"]:
                s.ekle(par(kos(m), sonra=sn // 2, ek=f'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="{no}"/></w:numPr>'))

    def imza(s, b):
        n = len(b["kisiler"])
        E = bol(s.en, [1] * n)
        if not b.get("baslik"):
            s.ara(4)
        s.ekle(tablo(E, [satir([huc(par(kos(k, b=True, pt=s.pt - .5), "center", bagli=True), E[i], dolgu=ETK) for i, k in enumerate(b["kisiler"])], 6 * s.o),
                         satir([huc(kos("Ad soyad · Tarih · İmza", pt=7.5, renk="6B7780"), e, "center", va="bottom") for e in E], 15 * s.o)]))

    def onay(s):
        s.ara(12)
        E = bol(s.en, [1, 1, 1])
        s.ekle(tablo(E, [satir([huc(par(kos(k, b=True, pt=9), "center", bagli=True), E[i], dolgu=ETK) for i, k in enumerate(("Hazırlayan", "Kontrol Eden", "Onaylayan"))], 6),
                         satir([huc(kos(k, pt=8.5), E[i], "center") for i, k in enumerate(("", "Kalite Yönetim Direktörü", "Başhekim"))], 15)]))

    def yaz(s, yol):
        if s.d.get("onay"):
            s.ekle(tablo([s.en], [satir([huc(kos(f"TASLAK: Kullanılmadan önce onayı alınacak: {s.d['onay']}. (Onaydan sonra bu satırı silin.)", b=True, pt=8.5, renk="8C1D18"), s.en)], 5.5)], kenar="B3261E"))
        for b in s.d["bolumler"]:
            if b["tip"] != "imza" or b.get("baslik"):
                s.baslik(b)
            (s.tablo_ if b["tip"] == "tablo" else getattr(s, b["tip"]))(b)
        if not s.form:
            s.onay()
        s.ara(2)
        s.doc.save(str(yol))


def dosya_ad(x):
    return re.sub(r"\s+", " ", re.sub(r'[<>:"/\\|?*]', "-", x)).strip(" .")


def yol(hedef, klas, d):
    return hedef / BOYUT[klas["boyut"]] / dosya_ad(f"{klas['id']} {klas['ad'].split(' (')[0]}") / dosya_ad(f"{d['kod']} {d['ad']}.docx")


def uret(hedef, kodlar=None, kurum="", siki=None):
    v, _ = veri_kur()
    K = {k[0]: {"id": k[0], "ad": k[1], "boyut": k[3]} for k in v["klasorler"]}
    sp = KOK / "veri/word-siki.json"
    siki = siki if siki is not None else json.loads(sp.read_text(encoding="utf-8")) if sp.exists() else {}
    cikan = []
    for d in v["belgeler"]:
        if kodlar and d["kod"] not in kodlar:
            continue
        y = yol(hedef, K[d["_k"]], d)
        y.parent.mkdir(parents=True, exist_ok=True)
        Yazici(d, K[d["_k"]], kurum, siki.get(d["kod"], 0)).yaz(y)
        cikan.append((d["kod"], y))
    return cikan


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("kod", nargs="*")
    a.add_argument("--kurum", default="")
    a.add_argument("--hedef", default=str(KOK / "Word Formları"))
    o = a.parse_args()
    L = uret(Path(o.hedef), set(o.kod) or None, o.kurum)
    print(len(L), "Word dosyası ·", o.hedef, "· en uzun yol", max(len(str(y)) for _, y in L))
