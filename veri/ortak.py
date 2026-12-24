"""Leaf LM veri seti: listeyi okuyan ve fotoğrafı kaynağından getiren ortak parçalar."""
import hashlib, io, os, time, zipfile
from pathlib import Path

import pandas as pd
import requests

KOK = Path(__file__).resolve().parent
LISTE = KOK / "liste"
DEPO = os.environ.get("LEAFLM_DEPO", "aliaskin/LeafLM")
SURUM = "veri-v1"
INAT = "https://inaturalist-open-data.s3.amazonaws.com/photos/{}/medium.{}"
EN_BUYUK = 640  # hazır setlerde uzun kenar; iNaturalist fotoğrafları zaten 500 piksel


def liste_oku(sutunlar=None):
    """Bütün fotoğraflar tek tabloda. bitki/durum adları turler.csv ve hastalik listesinden gelir."""
    inat = pd.concat([pd.read_parquet(p) for p in sorted(LISTE.glob("inat_*.parquet"))], ignore_index=True)
    has = pd.read_parquet(LISTE / "hastalik.parquet")
    tur = pd.read_csv(LISTE / "turler.csv")
    inat = inat.merge(tur[["tur_id", "bilimsel", "turkce", "familya", "kategori", "konukcu", "durum"]], on="tur_id", how="left")
    inat["id"] = "inat_" + inat["foto_id"].astype(str)
    inat["kaynak"] = "inaturalist"
    inat["durum"] = inat["durum"].fillna("")
    has["foto_id"], has["gozlemci"] = -1, -1
    t = pd.concat([inat, has], ignore_index=True)
    return t[sutunlar] if sutunlar else t


def getir(oturum, url, deneme=4, **kw):
    for d in range(deneme):
        try:
            r = oturum.get(url, timeout=60, **kw)
            if r.status_code == 200:
                return r
            if r.status_code in (401, 403, 404):
                return None
        except requests.RequestException:
            pass
        time.sleep(1 + 2 * d)
    return None


def sha16(b):
    return hashlib.sha256(b).hexdigest()[:16]


def inat_foto(oturum, foto_id, uzanti, sha):
    """Fotoğrafı iNaturalist'in açık arşivinden alır, 500 pikselde yeniden sıkıştırır (ortalama 134 KB yerine 48 KB).
    İçerik listedekiyle aynı değilse None döner."""
    r = getir(oturum, INAT.format(foto_id, uzanti))
    return kucult(r.content, 80) if r is not None and sha16(r.content) == sha else None


def kucult(b, kalite=88):
    from PIL import Image, ImageOps

    im = Image.open(io.BytesIO(b))
    im.draft("RGB", (EN_BUYUK * 2, EN_BUYUK * 2))
    im = ImageOps.exif_transpose(im).convert("RGB")
    im.thumbnail((EN_BUYUK, EN_BUYUK), Image.LANCZOS)
    c = io.BytesIO()
    im.save(c, "JPEG", quality=kalite, optimize=True)
    return c.getvalue()


def set_fotolari(oturum, satirlar, url, gecici):
    """Hazır bir setin zip dosyasını indirir, listede olan fotoğrafları (id, jpg) olarak verir."""
    if satirlar.iloc[0]["yol"].startswith("http"):  # zip değil, fotoğraflar tek tek
        for s in satirlar.itertuples():
            r = getir(oturum, s.yol)
            if r is not None and sha16(r.content) == s.sha:
                yield s.id, kucult(r.content)
        return
    yol = Path(gecici) / (satirlar.iloc[0]["kaynak"] + ".zip")
    with oturum.get(url, stream=True, timeout=120) as r:
        r.raise_for_status()
        with open(yol, "wb") as f:
            for p in r.iter_content(1 << 20):
                f.write(p)
    with zipfile.ZipFile(yol) as z:
        for s in satirlar.itertuples():
            b = z.read(s.yol)
            if sha16(b) == s.sha:
                yield s.id, kucult(b)
    yol.unlink()
