"""PlantVillage + PlantDoc'tan hastalık fotoğraf listesi çıkarır: python hastalik_listesi.py VERI_KLASORU CIKTI.csv

Test kümesi yayındaki modelin testiyle aynı: ml/1_ayir.py'nin ayırdığı PlantVillage fotoğrafları, PlantDoc'un kendi test
klasörü ve bitki dışı fotoğrafların beşte biri. Aynı yaprağın fotoğrafları tek tarafta kalır.
"""

import ast
import collections
import csv
import glob
import hashlib
import json
import os
import random
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

BURASI = Path(__file__).resolve().parent


def plantdoc_adlari():
    """Ad eşlemesini ml/2_hazirla.py'den okur, iki yerde ayrı liste tutulmasın."""
    for d in ast.parse((BURASI.parent / "2_hazirla.py").read_text(encoding="utf-8")).body:
        if isinstance(d, ast.Assign) and isinstance(d.value, ast.Dict) and d.targets[0].id == "PD":
            return ast.literal_eval(d.value)
    raise SystemExit("ml/2_hazirla.py içinde PlantDoc ad listesi bulunamadı")


def oran(ad):
    return int(hashlib.sha256(ad.encode()).hexdigest()[:8], 16) / 16**8


def plantvillage(kok):
    # Gruplama, sıralama ve rastgelelik ml/1_ayir.py ile birebir aynı kalmalı
    random.seed(7)
    lm = json.load(open(kok / "leaf-map.json"))
    son = []
    for c in sorted(os.listdir(kok / "raw/color")):
        g = collections.defaultdict(list)
        for f in sorted(os.listdir(kok / "raw/color" / c)):
            k = os.path.splitext(f)[0].split("___")[-1].lower().strip()
            v = [x for x in lm.get(k, []) if x.startswith(c + ":::")]
            m = re.search(r"(\d+)\D*$", k)
            g[v[0] if v else "solo:" + (k[: m.start()] + str(int(m.group(1)) // 10) if m else k)].append(f)
        ks = sorted(g)
        random.shuffle(ks)
        nt = min(60, int(sum(map(len, g.values())) * 0.15))
        te, tr = [], []
        for k in ks:
            if len(te) < nt:
                te += g[k]
            else:
                tr += [(f, "val" if oran(c + k) < 0.05 else "train") for f in g[k]]
        for f, a in [(f, "test") for f in te[:60]] + tr:
            maske = kok / "raw/segmented" / c / (os.path.splitext(f)[0] + "_final_masked.jpg")
            son.append(("pv", c, a, kok / "raw/color" / c / f, maske if a == "train" and maske.exists() else ""))
    return son


def iz(yol):
    im = Image.open(yol).convert("RGB")
    k = min(im.size)
    x, y = (im.width - k) // 2, (im.height - k) // 2
    a = np.asarray(im.resize((16, 16), Image.BILINEAR, box=(x, y, x + k, y + k)), "f4").mean(2).ravel()
    return (a - a.mean()) / (a.std() + 1e-6)


def main(veri, cikti):
    veri = Path(veri).resolve()
    satir = plantvillage(veri / "PlantVillage-Dataset")
    ad = plantdoc_adlari()
    pd = {a: [Path(f) for f in sorted(glob.glob(str(veri / "PlantDoc-Dataset" / a / "*/*")))] for a in ("train", "test")}
    T = np.stack([iz(f) for f in pd["test"]])
    E = np.stack([iz(f) for f in pd["train"]])
    ayni = (E @ T.T / 256).max(1) >= 0.97  # testtekinin kopyası
    grup = np.arange(len(E))  # birbirinin kopyası olanlar aynı tarafta kalsın
    for i, j in zip(*np.nonzero(np.triu(E @ E.T / 256 >= 0.97, 1))):
        grup[grup == grup[j]] = grup[i]
    ilk = {}
    for f, g in zip(pd["train"], grup):
        ilk.setdefault(g, f"{f.parent.name}/{f.name}")
    for f, g, a in zip(pd["train"], grup, ayni):
        if not a:
            satir.append(("pd", ad[f.parent.name], "val" if oran(ilk[g]) < 0.15 else "train", f, ""))
    satir += [("pd", ad[f.parent.name], "test", f, "") for f in pd["test"]]
    degil = sorted(glob.glob(str(veri / "imagenet-sample-images/*.JPEG")))
    satir += [("in", "_not_leaf", "test" if i % 5 == 0 else "val" if i % 5 == 1 else "train", f, "") for i, f in enumerate(degil)]
    cicek = [f for k in ("daisy", "dandelion", "roses", "sunflowers", "tulips") for f in sorted(glob.glob(str(veri / "flower_photos" / k / "*.jpg")))]
    satir += [("cc", "_not_leaf", "train", f, "") for f in cicek[::2]]

    # Eğitimde kaynakların payı (ml/3_egit.py'deki gibi): PlantVillage %51, PlantDoc %37, yaprak olmayan %12
    pay = {"pv": 0.51, "pd": 0.37, "in": 0.06, "cc": 0.06}
    n = collections.Counter((k, c) for k, c, a, *_ in satir if a == "train")
    cesit = collections.Counter(k for k, _ in n)
    isim = {"pv": "PlantVillage", "pd": "PlantDoc", "in": "imagenet-sample-images", "cc": "flower_photos"}
    lisans = {"pv": "CC-BY-SA-3.0", "pd": "CC-BY-4.0", "in": "", "cc": "CC-BY-2.0"}
    with open(cikti, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["kimlik", "kaynak", "sinif", "ayrim", "lisans", "yol", "maske", "agirlik"])
        for k, c, a, yol, maske in satir:
            kimlik = f"{k}_{hashlib.sha256(str(Path(yol).relative_to(veri)).encode()).hexdigest()[:16]}"
            w.writerow([kimlik, isim[k], c, a, lisans[k], yol, maske, pay[k] / cesit[k] / n[k, c] if a == "train" else 0])
    print("PlantDoc eğitiminden atılan test kopyası:", int(ayni.sum()))
    print(dict(collections.Counter((isim[k], a) for k, _, a, *_ in satir)))


if __name__ == "__main__":
    main(*sys.argv[1:3])
