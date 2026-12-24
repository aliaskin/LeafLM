"""Kullanıcının izin verdiği fotoğrafı Supabase'e koyar, onaylananları geri verir.

Sunucuda iki ortam değişkeni ister: SUPABASE_URL ve SUPABASE_SERVICE_KEY. İkincisi gizlidir; koda, siteye
ya da sohbete yazılmaz, yalnız Vercel > Settings > Environment Variables bölümüne girilir.
"""
import hashlib, io, os, uuid
from datetime import datetime, timezone

import numpy as np
import requests
from PIL import Image, ImageOps

ONAY = "Bu fotoğrafın Leaf LM'in açık bitki veri setine CC BY 4.0 lisansıyla eklenmesine izin veriyorum."


def _iste(yontem, yol, **kw):
    a = os.environ["SUPABASE_SERVICE_KEY"]
    b = {"apikey": a, "Authorization": f"Bearer {a}", **kw.pop("headers", {})}
    r = requests.request(yontem, os.environ["SUPABASE_URL"].rstrip("/") + yol, headers=b, timeout=30, **kw)
    r.raise_for_status()
    return r


def temizle(b):
    """Yeniden kaydeder: konum ve cihaz bilgisi (EXIF) silinir, uzun kenar 640 piksele iner."""
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert("RGB")
    if min(im.size) < 200:
        raise ValueError("Fotoğraf çok küçük.")
    im.thumbnail((640, 640), Image.LANCZOS)
    g = np.asarray(im.convert("L").resize((9, 9), Image.BILINEAR), np.int16)
    c = io.BytesIO()
    im.save(c, "JPEG", quality=88)
    return c.getvalue(), np.packbits(g[:8, 1:] > g[:8, :-1]).tobytes().hex()


def kaydet(foto, oturum, onay, kullanici_adi="", tahmin="", guven=None, model_surumu=""):
    """onay, kullanıcının işaretlediği cümledir; ONAY ile aynı değilse fotoğraf alınmaz. Silme kodunu döndürür."""
    if onay != ONAY:
        raise PermissionError("Kullanıcı izin vermedi.")
    b, dhash = temizle(foto)
    kimlik = str(uuid.uuid4())
    yol = f"{kimlik[:2]}/{kimlik}.jpg"
    _iste("POST", f"/storage/v1/object/ornekler/{yol}", data=b, headers={"Content-Type": "image/jpeg"})
    satir = dict(id=kimlik, foto_yolu=yol, sha256=hashlib.sha256(b).hexdigest(), dhash=dhash, oturum=str(uuid.UUID(oturum)),
                 onay_metni=onay, onay_zamani=datetime.now(timezone.utc).isoformat(), kullanici_adi=kullanici_adi[:80] or None,
                 tahmin=tahmin[:120] or None, guven=guven, model_surumu=model_surumu or None)
    try:
        r = _iste("POST", "/rest/v1/ornek", json=satir, headers={"Prefer": "return=representation"})
    except requests.HTTPError:
        _iste("DELETE", f"/storage/v1/object/ornekler/{yol}")  # satır girmediyse fotoğraf da kalmasın
        raise
    return r.json()[0]["silme_kodu"]


def sil(silme_kodu):
    r = _iste("DELETE", f"/rest/v1/ornek?silme_kodu=eq.{uuid.UUID(silme_kodu)}", headers={"Prefer": "return=representation"})
    for s in r.json():
        _iste("DELETE", f"/storage/v1/object/ornekler/{s['foto_yolu']}")
    return len(r.json())


def yeni_veri():
    """Ekibin onayladığı, henüz bir veri sürümüne girmemiş fotoğraflar: (bilgi, jpg)."""
    for s in _iste("GET", "/rest/v1/yeni_veri?select=*").json():
        yield s, _iste("GET", f"/storage/v1/object/ornekler/{s['foto_yolu']}").content
