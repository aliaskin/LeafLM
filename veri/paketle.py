"""Bir paketi hazırlar: python paketle.py <paket adı> <çıktı klasörü>. Paket adları: python paketle.py --liste [katman]"""
import concurrent.futures as cf, io, json, sys, tarfile, tempfile, threading
from pathlib import Path

import pandas as pd
import requests

import ortak as o


def ekle(t, ad, b):
    i = tarfile.TarInfo(ad)
    i.size = len(b)
    t.addfile(i, io.BytesIO(b))


def main():
    pk = pd.read_csv(o.LISTE / "paketler.csv")
    if sys.argv[1] == "--liste":
        k = sys.argv[2] if len(sys.argv) > 2 else "hepsi"
        print(json.dumps(pk[(pk.katman.astype(str) == k) | (k == "hepsi")].paket.tolist()))
        return
    ad, cikti = sys.argv[1], Path(sys.argv[2])
    cikti.mkdir(parents=True, exist_ok=True)
    t = o.liste_oku()
    t = t[t.paket == ad]
    assert len(t), f"{ad} diye bir paket yok"
    yerel, eksik = threading.local(), []

    def bir(s):
        if not hasattr(yerel, "s"):
            yerel.s = requests.Session()
        return s, o.inat_foto(yerel.s, s.foto_id, s.uzanti, s.sha)

    with tarfile.open(cikti / f"{ad}.tar", "w") as tar:
        if not ad.startswith("k"):  # hastalık setleri ve ek setler
            kay = pd.read_csv(o.LISTE / "kaynaklar.csv").set_index("kaynak")
            with tempfile.TemporaryDirectory(dir=cikti) as g:
                for k, x in t.groupby("kaynak"):
                    for i, b in o.set_fotolari(requests.Session(), x, kay.loc[k, "indirme"], g):
                        ekle(tar, f"{ad}/{i}.jpg", b)
        else:
            satirlar = list(t.itertuples())
            with cf.ThreadPoolExecutor(32) as h:
                for i in range(0, len(satirlar), 2000):  # bellekte en çok 2000 fotoğraf
                    for s, b in h.map(bir, satirlar[i : i + 2000]):
                        if b is None:
                            eksik.append(s.id)
                        else:
                            ekle(tar, f"{ad}/{s.id}.jpg", b)
    print(ad, "liste:", len(t), "eksik:", len(eksik), "MB:", (cikti / f"{ad}.tar").stat().st_size // 1_000_000)
    assert len(eksik) <= len(t) * 0.02, "Fotoğrafların %2'sinden fazlası gelmedi, paket yüklenmesin"


main()
