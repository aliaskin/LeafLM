"""Büyük görüntü modeli: telefona sığmayan modele, yalnız kişi izin verirse bir fotoğraf sorulur.

Varsayılan KAPALI. Açmak için iki ayardan biri yeter:
  LEAFLM_BUYUK_MODEL   içinde model.onnx ve sonuc.json olan klasör (Colab'daki egit.py çıktısının aynısı)
  LEAFLM_BUYUK_ADRES   aynı iki dosyanın https adresi (klasör). İlk soruda /tmp altına iner,
                       LEAFLM_BUYUK_SHA (model.onnx'in sha256'sı) bu yolda zorunludur
İsteğe bağlı: LEAFLM_BUYUK_SINIR, bu sunucu kopyasının bir günde bakacağı en çok fotoğraf (varsayılan 500).

Fotoğraf yalnız bellekte açılır, diske ve günlüğe yazılmaz.
"""

import hashlib
import io
import json
import os
import shutil
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

EN_COK_BAYT = 1_500_000
EN_COK_PIKSEL = 4_000_000
_kilit = threading.Lock()
_yuklu = None  # (kimlik, oturum, siniflar, boy, surum)
_sayac = {"gun": 0, "n": 0}


class Hata(Exception):
    def __init__(self, kod, mesaj):
        super().__init__(mesaj)
        self.kod, self.mesaj = kod, mesaj


def hazir() -> bool:
    klasor = os.environ.get("LEAFLM_BUYUK_MODEL")
    if klasor:
        return (Path(klasor) / "model.onnx").is_file() and (Path(klasor) / "sonuc.json").is_file()
    return bool(os.environ.get("LEAFLM_BUYUK_ADRES") and os.environ.get("LEAFLM_BUYUK_SHA"))


def _indir() -> Path:
    adres, sha = os.environ["LEAFLM_BUYUK_ADRES"].rstrip("/"), os.environ["LEAFLM_BUYUK_SHA"].lower()
    if not adres.startswith("https://"):
        raise Hata(503, "Büyük modelin adresi https değil.")
    hedef = Path(tempfile.gettempdir()) / f"leaflm-{sha[:16]}"
    if (hedef / "tamam").is_file():
        return hedef
    hedef.mkdir(exist_ok=True)
    for ad in ("sonuc.json", "model.onnx"):
        with urllib.request.urlopen(f"{adres}/{ad}", timeout=60) as r, open(hedef / ad, "wb") as f:
            shutil.copyfileobj(r, f, 1 << 20)
    with open(hedef / "model.onnx", "rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != sha:
            (hedef / "model.onnx").unlink()
            raise Hata(503, "Büyük model dosyası beklenen dosya değil.")
    (hedef / "tamam").touch()
    return hedef


def _model():
    """Model ilk soruda yüklenir, sonra bellekte kalır."""
    global _yuklu
    kimlik = os.environ.get("LEAFLM_BUYUK_MODEL") or os.environ.get("LEAFLM_BUYUK_SHA")
    if _yuklu and _yuklu[0] == kimlik:
        return _yuklu
    import onnxruntime as ort

    klasor = Path(os.environ["LEAFLM_BUYUK_MODEL"]) if os.environ.get("LEAFLM_BUYUK_MODEL") else _indir()
    bilgi = json.loads((klasor / "sonuc.json").read_text(encoding="utf-8"))
    ayar = ort.SessionOptions()
    ayar.intra_op_num_threads = int(os.environ.get("LEAFLM_BUYUK_IS", "0")) or min(4, os.cpu_count() or 1)
    ayar.enable_cpu_mem_arena = False  # belleği sorular arasında geri ver
    oturum = ort.InferenceSession(str(klasor / "model.onnx"), ayar, providers=["CPUExecutionProvider"])
    boy = oturum.get_inputs()[0].shape[1]
    _yuklu = (kimlik, oturum, bilgi["siniflar"], boy if isinstance(boy, int) else 224, bilgi.get("deney", ""))
    return _yuklu


def _say():
    gun, sinir = int(time.time() // 86400), int(os.environ.get("LEAFLM_BUYUK_SINIR", "500"))
    if _sayac["gun"] != gun:
        _sayac.update(gun=gun, n=0)
    if _sayac["n"] >= sinir:
        raise Hata(429, "Büyük model bugünlük doldu, yarın yeniden dene.")
    _sayac["n"] += 1


def _ac(veri: bytes):
    from PIL import Image

    try:
        im = Image.open(io.BytesIO(veri), formats=["JPEG", "PNG", "WEBP"])
        if im.width * im.height > EN_COK_PIKSEL or min(im.size) < 32:
            raise Hata(413, "Fotoğrafın boyutu uygun değil.")
        return im.convert("RGB")
    except Hata:
        raise
    except Exception as e:
        raise Hata(422, "Fotoğraf açılamadı.") from e


def bak(veri: bytes) -> dict:
    """Tam kare ve yakın planın ortalaması (sitedeki küçük modelle aynı yöntem)."""
    import numpy as np
    from PIL import Image

    if len(veri) > EN_COK_BAYT:
        raise Hata(413, "Fotoğraf çok büyük.")
    im = _ac(veri)
    with _kilit:
        _say()
        t0 = time.perf_counter()
        _, oturum, siniflar, boy, surum = _model()
        t1 = time.perf_counter()
        toplam = 0
        for oran in (1.0, 0.75):
            k = min(im.size) * oran
            x, y = (im.width - k) / 2, (im.height - k) / 2
            kare = im.resize((boy, boy), Image.BILINEAR, box=(x, y, x + k, y + k))
            toplam = toplam + oturum.run(["prob"], {"image": np.asarray(kare, "float32")[None]})[0][0]
        t2 = time.perf_counter()
    p = toplam / 2
    sira = p.argsort()[::-1][:5]
    return {
        "adaylar": [{"sinif": siniflar[i], "p": round(float(p[i]), 4)} for i in sira],
        "surum": surum,
        "yukleme_ms": round((t1 - t0) * 1000),
        "ms": round((t2 - t1) * 1000),
    }
