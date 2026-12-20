"""Derleme betiklerinin ortak yardımcısı: HTML'e "paylaşım kopyası" modülünü yerleştirir.

    import sys; sys.path.insert(0, "ortak")
    from paylasim_ekle import paylasim_ekle
    html = paylasim_ekle(html)

<head> ardına işaret, gövdedeki ilk <script>'ten önce modül konur. Bir kez eklenir (tekrar çağrı zararsız).
Şart: <head> içinde çalışan betik olmamalı ve gövdede ilk betikten sonra yalnız betikler gelmeli.
"""
import os, re

KOK = os.path.dirname(os.path.abspath(__file__))


def modul_metni():
    with open(os.path.join(KOK, "paylasim.js"), encoding="utf-8") as f:
        return f.read()


def paylasim_ekle(html):
    if 'name="paylasim-bas"' in html:
        return html
    m = re.search(r"<head[^>]*>", html, re.I)
    if not m:
        raise ValueError("paylasim_ekle: <head> bulunamadı")
    html = html[:m.end()] + '\n<meta name="paylasim-bas" content="">' + html[m.end():]
    g = re.search(r"<body[^>]*>", html, re.I)
    if not g:
        raise ValueError("paylasim_ekle: <body> bulunamadı")
    s = re.search(r"<script\b", html[g.end():], re.I)
    if not s:
        raise ValueError("paylasim_ekle: gövdede <script> yok")
    i = g.end() + s.start()
    js = modul_metni().replace("</script", "<\\/script")
    return html[:i] + '<script id="paylasim-kabuk">\n' + js + '\n</script>\n' + html[i:]
