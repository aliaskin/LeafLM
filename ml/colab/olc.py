"""Hazır bir ONNX modelini (örneğin sitede yayında olanı) aynı test fotoğraflarında ölçer, deney gibi kaydeder.

python ml/colab/olc.py --gorev hastalik --liste LISTE.csv --onnx web/models/yaprak.onnx --deney canli --cikti KLASOR
"""

import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import egit as E
import numpy as np
import onnxruntime as ort
import ortak as O
from PIL import Image

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    for k in ("gorev", "liste", "onnx", "deney", "cikti"):
        p.add_argument("--" + k, required=True)
    p.add_argument("--siniflar", help="modelin sınıf sırası (JSON liste ya da web/data/bitkiler.json). Verilmezse listedeki sınıfların sırası")
    p.add_argument("--foto", default="/content/foto")
    p.add_argument("--kisi", default="1")
    a = p.parse_args()
    satirlar = O.liste_oku(a.liste)
    imza, ad = O.surum(satirlar), sorted({s["sinif"] for s in satirlar})
    siniflar = [c for c in ad if c != "_not_leaf"] + ["_not_leaf"] * ("_not_leaf" in ad)
    if a.siniflar:
        siniflar = json.loads(Path(a.siniflar).read_text(encoding="utf-8"))
        siniflar = siniflar["siralama"] if isinstance(siniflar, dict) else siniflar  # web/data/bitkiler.json
    satirlar = O.fotograflari_hazirla([s for s in satirlar if s["ayrim"] != "train"], a.foto, Path(a.cikti) / "fotolar" / a.gorev, a.kisi)
    secenek = ort.SessionOptions()
    secenek.log_severity_level = 3
    m = ort.InferenceSession(a.onnx, secenek, providers=["CPUExecutionProvider"])
    g, c = m.get_inputs()[0], [o.name for o in m.get_outputs()]
    cikis = "prob" if "prob" in c else c[0]
    if m.get_outputs()[c.index(cikis)].shape[-1] != len(siniflar) or not {s["sinif"] for s in satirlar} <= set(siniflar):
        raise SystemExit("Modelin sınıfları listeyle uyuşmuyor, --siniflar ile modelin kendi sırasını ver.")

    def sor(s):
        im = Image.open(O.dosya(a.foto, s)).convert("RGB")
        x = [np.array(O.kare(im, o))[None].astype("u1" if "uint8" in g.type else "f4") for o in (1, 0.75)]
        return sum(m.run([cikis], {g.name: k})[0][0] for k in x) / 2

    k = Path(a.cikti) / "deneyler" / a.gorev / a.deney
    k.mkdir(parents=True, exist_ok=True)
    puan = {}
    for b in ("val", "test"):
        s = [x for x in satirlar if x["ayrim"] == b]
        with ThreadPoolExecutor(4) as h:
            P = np.stack(list(h.map(sor, s)))
        O.tahmin_yaz(k / f"tahmin_{b}.csv", s, P, siniflar)
        r = E.ozet_satirlari(s, P, siniflar)
        puan[b] = {"hepsi": O.puanla(r), **{n: O.puanla([x for x in r if x["kaynak"] == n]) for n in sorted({x["kaynak"] for x in r})}}
        if b == "val":
            secim = E.secim_puani(a.gorev, r)
    (k / "sonuc.json").write_text(json.dumps({"gorev": a.gorev, "deney": a.deney, "kisi": a.kisi, "surum": imza, "govde": Path(a.onnx).name,
        "siniflar": siniflar, "secim": secim, "puan": puan, "mb": round(Path(a.onnx).stat().st_size / 1e6, 1)}, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Test:", json.dumps(puan["test"], ensure_ascii=False))
