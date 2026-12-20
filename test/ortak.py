"""Test ortak: test/derleme.html'i ayrı, geçici Edge profilinde açar."""
import base64, json, shutil, sys, tempfile, time
from pathlib import Path
KOK = Path(__file__).resolve().parent
sys.path.insert(0, str(KOK))
from cdp import Tarayici

KANCA = """window.__HATA=[];addEventListener('error',e=>__HATA.push(String(e.message)+' @'+e.lineno+':'+e.colno+' '+(e.error&&e.error.stack||'').slice(0,600)));
addEventListener('unhandledrejection',e=>__HATA.push('söz: '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason)));
addEventListener('securitypolicyviolation',e=>__HATA.push('csp: '+e.violatedDirective+' '+e.blockedURI));"""


class Sayfa:
    def __init__(self, bugun="2026-12-20", dosya=None, en=1440, boy=900, profil=None):
        self.profil = Path(profil) if profil else Path(tempfile.mkdtemp(prefix="kk-edge-"))
        self.tut = bool(profil)
        self.t = Tarayici(str(self.profil))
        self.dosya = Path(dosya or KOK / "derleme.html")
        self.t.call("Page.enable")
        self.t.call("Page.addScriptToEvaluateOnNewDocument", {"source": KANCA + (f"window.__BUGUN='{bugun}';" if bugun else "")})
        self.boyut(en, boy)

    def boyut(self, en, boy, telefon=False):
        self.t.call("Emulation.setDeviceMetricsOverride", {"width": en, "height": boy, "deviceScaleFactor": 1, "mobile": telefon})

    def ac(self, hash=""):
        self.t.call("Page.navigate", {"url": "about:blank"})
        for _ in range(50):                      # boş sayfa yerleşmeden ikinci gezinme bazen yanıtsız kalıyor
            if self.js("return location.href==='about:blank'&&document.readyState==='complete'"):
                break
            time.sleep(.05)
        self.t.call("Page.navigate", {"url": self.dosya.as_uri() + hash})
        for _ in range(100):
            if self.js("window.__HAZIR===true||(window.__HATA||[]).length>0"):
                break
            time.sleep(.1)
        time.sleep(.15)
        return self.hata()

    def js(self, k, sure=60):
        return self.t.js(f"(async()=>{{{k if 'return' in k else 'return (' + k + ')'}}})()", sure)

    def hata(self):
        return self.js("window.__HATA")

    def git(self, h):
        self.js(f"return (location.hash={json.dumps(h)},new Promise(r=>setTimeout(r,120)))")

    def cek(self, ad, tam=False):
        p = {"format": "png"}
        if tam:
            b = self.js("return [document.documentElement.scrollWidth,Math.min(6000,document.documentElement.scrollHeight)]")
            p |= {"captureBeyondViewport": True, "clip": {"x": 0, "y": 0, "width": b[0], "height": b[1], "scale": 1}}
        v = self.t.call("Page.captureScreenshot", p)["data"]
        Path(ad).write_bytes(base64.b64decode(v))

    def pdf(self, ad):
        v = self.t.call("Page.printToPDF", {"preferCSSPageSize": True, "printBackground": True, "transferMode": "ReturnAsBase64"}, timeout=180)["data"]
        Path(ad).write_bytes(base64.b64decode(v))

    def kapat(self):
        self.t.kapat()
        if not self.tut:
            time.sleep(.5)
            shutil.rmtree(self.profil, ignore_errors=True)
