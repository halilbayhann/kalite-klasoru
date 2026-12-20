"""Bütün Word formlarını üretir, Word'de sayfa sayısını ölçer; birden çok sayfalık belge sıkı düzende daha az sayfaya iniyorsa öyle yazar.
Sonuç: Word Formları/… ve veri/word-siki.json.   python word_sigdir.py <geçici klasör> [--kurum "…"]"""
import json, os, shutil, subprocess, sys
from pathlib import Path
from word_uret import KOK, uret

TMP, KURUM = Path(sys.argv[1]), (sys.argv[sys.argv.index("--kurum") + 1] if "--kurum" in sys.argv else "")
HEDEF, PARALEL = KOK / "Word Formları", 2


def olc(klasor, kodlar):
    P, L = [], sorted(kodlar)
    for i in range(PARALEL):
        c = TMP / f"olcum-{i}.txt"
        P.append((c, subprocess.Popen(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(KOK / "word_olc.ps1"), "-Klasor", str(klasor), "-Cikti", str(c), "-Yalniz", ",".join(L[i::PARALEL])], stdin=subprocess.DEVNULL)))
    R = {}
    for c, p in P:
        p.wait()
        for s in c.read_text(encoding="utf-8").splitlines():
            k, n, *son = s.split("\t")
            R[k] = int(n) if n.isdigit() else None
    return R


TMP.mkdir(parents=True, exist_ok=True)
if HEDEF.exists():
    shutil.rmtree(HEDEF)
V = dict(uret(HEDEF, None, KURUM, {}))
print(len(V), "dosya üretildi", flush=True)
sayfa = olc(HEDEF, V)
print("ölçülemeyen:", [k for k in V if not sayfa.get(k)], flush=True)
siki, kalan = {}, {k for k, n in sayfa.items() if n and n > 1}
for duzey in (1, 2):
    if not kalan:
        break
    g = TMP / f"siki{duzey}"
    shutil.rmtree(g, ignore_errors=True)
    Y = dict(uret(g, kalan, KURUM, {k: duzey for k in kalan}))
    R = olc(g, kalan)
    inen = {k for k in kalan if R.get(k) and R[k] < sayfa[k]}
    for k in inen:
        shutil.copyfile(Y[k], V[k])
        siki[k], sayfa[k] = duzey, R[k]
    kalan = {k for k in kalan - inen if sayfa[k] > 1}
    print(f"düzey {duzey}: {len(inen)} belge daha az sayfaya indi", flush=True)
(KOK / "veri/word-siki.json").write_text(json.dumps(dict(sorted(siki.items())), ensure_ascii=False, indent=0), encoding="utf-8")
(TMP / "sayfa.json").write_text(json.dumps(sayfa, ensure_ascii=False), encoding="utf-8")
from collections import Counter
print("sayfa dağılımı:", sorted(Counter(sayfa.values()).items()), "· en uzun yol", max(len(str(y)) for y in V.values()))
