"""Kalite Klasörü Takip derlemesi: icerik/*.json + veri/*.json + src/ → tek HTML.

    python build.py            → Kalite Klasörü Takip.html (yan klasörde Uygulamalar varsa oraya da)
    python build.py --test     → test/derleme.html  (testte hep bu açılır; gerçek dosyaya dokunulmaz)
"""
import json, re, sys
from pathlib import Path

KOK = Path(__file__).resolve().parent
sys.path.insert(0, str(KOK / "ortak"))
from paylasim_ekle import paylasim_ekle  # noqa: E402

AD = "Kalite Klasörü Takip.html"
CIKTI = [KOK / AD] + ([KOK.parent / "Uygulamalar" / AD] if (KOK.parent / "Uygulamalar").is_dir() else [])
oku = lambda p: json.loads(Path(p).read_text(encoding="utf-8"))
OZEL_KLASOR = {"SPS": "PH", "SKT": "KH", "KKB": "KBR"}


def sks_klasor(kod, idler):
    b, n = re.match(r"(\D+)(\d+)", kod).groups()
    n = int(n)
    if b == "SEN":
        return "EH" if 6 <= n <= 10 else "EN"
    if b == "SDS":
        return "DST" if n <= 2 else "DSS"
    for a in (OZEL_KLASOR.get(b), b, b[1:]):
        if a in idler:
            return a
    if b.startswith("KBR"):
        return "KBR"
    raise SystemExit(f"SKS bölümü eşlenemedi: {kod}")


def veri_kur():
    klas = oku(KOK / "veri/klasorler.json")
    idler = [k[0] for k in klas]
    belgeler, baslik, kaynak, gor, uyari = [], {}, [], set(), []
    for k in idler:
        p = KOK / "icerik" / f"{k}.json"
        if not p.exists():
            uyari.append(f"içerik yok: {k}")
            continue
        j = oku(p)
        baslik.update(j.get("sks") or {})
        for d in j["dokumanlar"]:
            if d["kod"] in gor:
                raise SystemExit(f"aynı kod iki kez: {d['kod']} ({k})")
            gor.add(d["kod"])
            belgeler.append({"_k": k, **{a: v for a, v in d.items() if v not in (None, "", [], {}, False)}, "dayanak": d.get("dayanak") or [], "amac": d.get("amac", ""), "sorumlu": d.get("sorumlu", "")})
        for x in j.get("kaynaklar") or []:
            x = {"ad": x} if isinstance(x, str) else x
            kaynak.append({"ad": (x.get("ad") or "").strip(), "url": (x.get("url") or "").strip()})
    # takip: kimden istenir (iste) ve dar başlangıç seti (bas)
    tk = oku(KOK / "veri/takip.json")
    bi = {u[0] for u in oku(KOK / "veri/birimler.json")}
    for k in [*tk["iste"], *tk["ayri"], *tk["baslangic"]]:
        if k not in gor:
            uyari.append(f"takip.json: doküman yok: {k}")
    for d in belgeler:
        if d["kod"].split(".")[1] not in ("FR", "YD") or d.get("takip") in (None, "yok"):
            if d["kod"] in tk["baslangic"]:
                uyari.append(f"başlangıç setinde ama takip edilmiyor: {d['kod']}")
            continue
        i = tk["iste"].get(d["kod"])
        if i is None and len(d["birim"]) > 1 and not any(x[0] in "*@" for x in d["birim"]) and d["kod"] not in tk["ayri"]:
            i = d["birim"][:1]
        if i:
            if any(x[0] not in "*@" and x not in bi for x in i):
                raise SystemExit(f"takip.json: bilinmeyen birim: {d['kod']} {i}")
            d["iste"] = i
        if d["kod"] in tk["baslangic"]:
            d["bas"] = 1
    # tıbbi ya da hukuki içerik: kim onaylamadan kullanılmasın
    on = oku(KOK / "veri/onay.json")
    uyari += [f"onay.json: doküman yok: {k}" for k in on if k not in gor]
    for d in belgeler:
        if d["kod"] in on:
            d["onay"] = on[d["kod"]]
    baslik.setdefault("SİY02", "Hastane ilaç listesi (formüler)")
    sks = []
    for s in oku(KOK / "veri/sks.json"):
        ad = baslik.get(s["kod"])
        if not ad:
            uyari.append(f"kısa başlık yok: {s['kod']}")
            ad = "(kısa başlık yazılmadı)"
        sks.append({"kod": s["kod"], "k": sks_klasor(s["kod"], idler), "ad": ad, "puan": s["puan"], **({"c": 1} if s.get("c") else {}), **({"o": 1} if s.get("o") else {}), "s": s.get("s")})
    sira = {k: i for i, k in enumerate(idler)}
    sks.sort(key=lambda s: sira[s["k"]])
    # kaynaklar: aynı adres bir kez
    kl = KOK / "veri/kaynaklar.json"
    kaynaklar = oku(kl) if kl.exists() else kaynak
    tek, g2 = [], set()
    for x in kaynaklar:
        a = (x["url"] or x["ad"]).lower()
        if x["ad"] and a not in g2:
            g2.add(a)
            tek.append(x)
    return {"klasorler": klas, "birimler": oku(KOK / "veri/birimler.json"), "belgeler": belgeler, "sks": sks,
            "gosterge": oku(KOK / "veri/gostergeler.json"), "kaynaklar": tek}, uyari


def derle(test=False):
    v, uyari = veri_kur()
    for u in uyari:
        print("UYARI:", u)
    kod = "\n".join(p.read_text(encoding="utf-8") for p in sorted((KOK / "src/js").glob("*.js")))
    if "</script" in kod.lower():
        raise SystemExit("kodda </script geçiyor")
    stil = (KOK / "src/stil.css").read_text(encoding="utf-8")
    h = (KOK / "src/sablon.html").read_text(encoding="utf-8")
    h = h.replace("/*STIL*/", stil).replace("/*KOD*/", kod).replace("/*VERI*/", json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"))
    h = paylasim_ekle(h)
    L = [KOK / "test/derleme.html"] if test else CIKTI
    for hedef in L:
        hedef.write_text(h, encoding="utf-8", newline="\n")
    b = v["belgeler"]
    print(f"{', '.join(map(str, L))} · {len(h.encode()) / 1e6:.2f} MB · {len(b)} doküman ({sum(d['kod'].split('.')[1] in ('FR', 'YD') for d in b)} form) · {len(v['sks'])} SKS standardı · {len(v['gosterge'])} gösterge · {len(v['kaynaklar'])} kaynak")


if __name__ == "__main__":
    derle("--test" in sys.argv)
