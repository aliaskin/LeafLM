"""fotograflar.csv.xz listesindeki her fotoğrafı indirir, kısa kenarı 288 piksele küçültür: python ml/bitki/1_indir.py

Yarıda kesilirse yeniden çalıştırınca kaldığı yerden sürer. İnmeyen fotoğraflar listeden düşer.
"""

import csv
import io
import lzma
import os
import time
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

BURASI = Path(__file__).resolve().parent
VERI = Path(os.environ.get("LEAFLM_BITKI", BURASI.parent.parent / "veri/bitki"))
FOTO = VERI / "foto"


def indir(satir):
    hedef, adres = FOTO / f"{satir[0]}.jpg", satir[7]
    if hedef.exists():
        return True
    for deneme in range(4):
        try:
            b = urllib.request.urlopen(adres, timeout=30).read()
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert("RGB")
            k = 288 / min(im.size)
            if k < 1:
                im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            gecici = hedef.with_suffix(".t")
            im.save(gecici, "JPEG", quality=85)
            gecici.rename(hedef)
            return True
        except Exception as e:
            if "404" in str(e) or "403" in str(e):
                return False
            time.sleep(0.5 + deneme)
    return False


if __name__ == "__main__":
    FOTO.mkdir(parents=True, exist_ok=True)
    with lzma.open(BURASI / "fotograflar.csv.xz", "rt") as f:
        satirlar = list(csv.reader(f))[1:]
    with ProcessPoolExecutor(32) as havuz:
        var = list(havuz.map(indir, satirlar, chunksize=16))
    with open(VERI / "data_son.csv", "w", newline="") as f:
        csv.writer(f).writerows(r for r, v in zip(satirlar, var) if v)
    print(sum(var), "fotoğraf hazır,", len(var) - sum(var), "tanesi inmedi")
