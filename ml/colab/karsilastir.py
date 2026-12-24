"""Üç kişinin deneylerini tek tabloda toplar ve hangisinin siteye çıkacağını söyler.

python ml/colab/karsilastir.py /content/drive/MyDrive/LeafLM [--sitede canli]

Kazananı doğrulama fotoğrafları seçer. Test yalnız en sonda, sitedeki modelle karşılaştırmak için kullanılır.
"""

import argparse
import collections
import csv
import json
from pathlib import Path

import numpy as np
import ortak as O

TELEFON_MB = 25  # bundan büyük model telefonda geç açılır, yalnız öğretmen olarak kullanılır


def oku(yol):
    with open(yol, encoding="utf-8", newline="") as f:
        return {s["kimlik"]: s for s in csv.DictReader(f)}


def esas(gorev, r):
    r = r if gorev != "hastalik" else {k: s for k, s in r.items() if s["kaynak"] == "PlantDoc"}
    return r


def fark_araligi(yeni, eski, tekrar=2000):
    """Aynı fotoğraflarda doğruluk farkı ve %95 aralığı (yüzde puan)."""
    k = sorted(set(yeni) & set(eski))
    f = np.array([(yeni[i]["t1"] == yeni[i]["gercek"]) - float(eski[i]["t1"] == eski[i]["gercek"]) for i in k])
    r = np.random.default_rng(0)
    o = [f[r.integers(len(f), size=len(f))].mean() for _ in range(tekrar)]
    return 100 * f.mean(), 100 * np.percentile(o, 2.5), 100 * np.percentile(o, 97.5)


def main(kok, sitede="canli"):
    kok = Path(kok)
    grup = collections.defaultdict(list)
    for y in sorted(kok.glob("deneyler/*/*/sonuc.json")):
        s = json.loads(y.read_text(encoding="utf-8"))
        s["klasor"] = y.parent
        grup[s["gorev"], s["surum"]].append(s)
    dil = [json.loads(y.read_text(encoding="utf-8")) for y in sorted(kok.glob("dil/*/sonuc.json"))]
    if not grup and not dil:
        raise SystemExit("Bitmiş deney yok. Üçünüzün klasörü de aynı LeafLM klasöründe mi?")
    yazi, karar = ["# Deneylerin karşılaştırması", ""], []
    for (gorev, surum), deney in sorted(grup.items()):
        for s in deney:
            s["val"], s["test"] = (esas(gorev, oku(s["klasor"] / f"tahmin_{b}.csv")) for b in ("val", "test"))
            s["pv"], s["pt"] = O.puanla(list(s["val"].values())), O.puanla(list(s["test"].values()))
        canli = next((s for s in deney if s["deney"] == sitede), None)
        yeni = sorted((s for s in deney if s is not canli), key=lambda s: -s["pv"]["sinif_ort"])
        baslik = {"bitki": "Bitki tanıma", "hastalik": "Hastalık (internetten toplanmış fotoğraflar)"}[gorev]
        yazi += [f"## {baslik}, veri sürümü {surum}", "",
                 "| Deney | Kişi | Gövde | MB | Seçim puanı | Test doğruluğu | Emin ama yanlış |", "|---|---|---|---|---|---|---|"]
        for s in yeni + [canli] * bool(canli):
            secim = "sitede" if s is canli else s["pv"]["sinif_ort"]
            yazi.append(f"| {s['deney']} | {s['kisi']} | {s['govde']} | {s['mb']} | {secim} | {s['pt']['dogru']} | {s['pt']['emin_yanlis']} |")
        aday = next((s for s in yeni if s["mb"] <= TELEFON_MB), None)
        if yeni and yeni[0] is not aday:
            yazi += ["", f"En yüksek puan **{yeni[0]['deney']}** ama telefona büyük. Öğretmen olarak kullanın."]
        if not aday:
            sonuc = "Telefona sığan yeni model yok."
        elif not canli:
            sonuc = f"En iyi telefon modeli **{aday['deney']}**. Sitedeki model bu sürümde ölçülmediği için yayına alma kararı verilemez."
        else:
            f, a, u = fark_araligi(aday["test"], canli["test"])
            guvenli = aday["pt"]["emin_yanlis"] <= canli["pt"]["emin_yanlis"]
            cumle = f"**{aday['deney']}** sitedeki modelden {f:+.1f} puan farklı (%95 aralık {a:+.1f} ile {u:+.1f})."
            if a > 0 and guvenli:
                sonuc = cumle + " Siteye çıkabilir."
                karar.append({"gorev": gorev, "surum": surum, "deney": aday["deney"], "onnx": str((aday["klasor"] / "model.onnx").relative_to(kok))})
            elif a > 0:
                sonuc = cumle + " Ama emin olup yanıldığı fotoğraf daha çok, siteye çıkmasın."
            elif u < 0:
                sonuc = cumle + " Daha kötü, sitedeki kalsın."
            else:
                sonuc = cumle + " Fark kesin değil, sitedeki kalsın."
        yazi += ["", sonuc, ""]
    if len({s for g, s in grup if g == "bitki"}) > 1 or len({s for g, s in grup if g == "hastalik"}) > 1:
        yazi += ["Farklı veri sürümleri ayrı tablolarda, puanları birbiriyle karşılaştırılmaz."]
    if dil:
        yazi += ["## Dil modeli", "", "| Temel model | Eğitim fotoğrafı | Ad doğruluğu, önce | sonra | ROUGE-L, önce | sonra |", "|---|---|---|---|---|---|"]
        yazi += [f"| {s['model']}{' (deneme)' if s['deneme'] else ''} | {s['egitim_foto']} | {s['once']['ad_dogrulugu']} | {s['sonra']['ad_dogrulugu']} "
                 f"| {s['once']['rouge_l']} | {s['sonra']['rouge_l']} |" for s in dil]
    (kok / "KARSILASTIRMA.md").write_text("\n".join(yazi) + "\n", encoding="utf-8")
    (kok / "karar.json").write_text(json.dumps(karar, ensure_ascii=False, indent=1), encoding="utf-8")
    return karar


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("kok")
    p.add_argument("--sitede", default="canli")
    a = p.parse_args()
    main(a.kok, a.sitede)
    print(Path(a.kok, "KARSILASTIRMA.md").read_text(encoding="utf-8"))
