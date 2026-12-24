"""Ekran kartı, internet ve Colab gerektirmeyen denemeler: python -m pytest ml/colab"""

import csv
import json
import sys
from pathlib import Path

import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import etiket_kontrol as K
import karsilastir
import ortak as O

BURASI = Path(__file__).parent


def satir(k, sinif, ayrim, **e):
    return {"kimlik": k, "sinif": sinif, "ayrim": ayrim, "kaynak": "x", **e}


def test_ayni_fotograf_testte_kalir_celiskili_etiket_atilir():
    r = O.temizle([satir("a", "nane", "train"), satir("a", "nane", "test"), satir("b", "nane", "train"), satir("b", "kekik", "train")])
    assert [(s["kimlik"], s["ayrim"]) for s in r] == [("a", "test")]


def test_surum_egitim_fotografiyla_degismez_testle_degisir():
    a = [satir("a", "nane", "test"), satir("b", "nane", "train")]
    assert O.surum(a) == O.surum(a + [satir("c", "nane", "train")])
    assert O.surum(a) != O.surum(a + [satir("c", "nane", "test")])


def test_hazir_liste_okunur_ve_adresleri_var():
    r = O.liste_oku(BURASI / "liste_v1.csv.gz")
    assert len(r) > 80000 and {s["ayrim"] for s in r} == {"train", "val", "test"}
    assert sum(not O.adresler(s) for s in r) == 0


def deney(kok, ad, dogru, mb=10, emin=0.9, surum="s1", n=300):
    k = kok / "deneyler/bitki" / ad
    k.mkdir(parents=True)
    for b in ("val", "test"):
        with open(k / f"tahmin_{b}.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["kimlik", "kaynak", "gercek", "t1", "p1", "t2", "p2", "t3", "p3", "p_gercek"])
            for i in range(n):
                g = "nane" if i % 2 else "kekik"
                w.writerow([i, "x", g, g if i < n * dogru else "gul", emin if i < n * dogru else 0.3, "", "", "", "", 0])
    (k / "sonuc.json").write_text(json.dumps({"gorev": "bitki", "surum": surum, "deney": ad, "kisi": "1", "govde": "g", "mb": mb}))


def test_siteye_yalniz_kesin_iyi_ve_kucuk_model_cikar(tmp_path):
    deney(tmp_path, "canli", 0.7)
    deney(tmp_path, "k1", 0.8)
    deney(tmp_path, "dev", 0.9, mb=60)
    assert [k["deney"] for k in karsilastir.main(tmp_path)] == ["k1"]


def test_kesin_olmayan_fark_yayina_cikmaz(tmp_path):
    deney(tmp_path, "canli", 0.700)
    deney(tmp_path, "k1", 0.703)
    assert karsilastir.main(tmp_path) == []


def test_kotu_model_kotu_diye_yazilir(tmp_path):
    deney(tmp_path, "canli", 0.9)
    deney(tmp_path, "k1", 0.5)
    assert karsilastir.main(tmp_path) == [] and "Daha kötü" in (tmp_path / "KARSILASTIRMA.md").read_text()


def test_farkli_veri_surumu_karsilastirilmaz(tmp_path):
    deney(tmp_path, "canli", 0.5, surum="eski")
    deney(tmp_path, "k1", 0.9)
    assert karsilastir.main(tmp_path) == []


class Sahte:
    """Gemini yerine geçer. bozul: kaçıncı soruda günlük hak bitsin."""

    def __init__(self, bozul=None):
        self.n, self.bozul, self.interactions = 0, bozul, self

    def create(self, model, input):
        self.n += 1
        if self.n == self.bozul:
            e = RuntimeError("gizli-anahtar")
            e.code = 403
            raise e
        return type("C", (), {"output_text": "B"})


def test_gemini_listenin_ucte_birini_sorar_ve_kaldigi_yerden_surer(tmp_path, capsys):
    s = []
    for i in range(9):
        s.append(dict(zip(K.SUTUN, [f"f{i}", "nane", "kekik", 0.9, "", "", ""])))
        Image.new("RGB", (20, 20)).save(O.dosya(tmp_path, s[-1]))
    yol = tmp_path / "o.csv"
    with pytest.raises(SystemExit):
        K.gemini_sor(s, tmp_path, "", yol, "2", bekle=0, istemci=Sahte(bozul=3))
    ikinci = Sahte()
    r = K.gemini_sor(s, tmp_path, "", yol, "2", bekle=0, istemci=ikinci)
    assert [x["kimlik"] for x in r] == ["f1", "f4", "f7"] and all(x["gemini"] == "model haklı" for x in r)
    assert ikinci.n == 1 and "gizli-anahtar" not in capsys.readouterr().out


@pytest.mark.parametrize("d", sorted([*BURASI.glob("*.ipynb"), *BURASI.parent.glob("llm/*.ipynb")]), ids=lambda d: d.name)
def test_defterde_anahtar_ya_da_cikti_yok(d):
    for c in json.loads(d.read_text(encoding="utf-8"))["cells"]:
        assert not c.get("outputs")
        assert not any(x in "".join(c["source"]) for x in ("AIza", "ghp_", "github_pat_"))
