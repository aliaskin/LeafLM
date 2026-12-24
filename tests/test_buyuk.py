import hashlib
import io
import json

import numpy as np
import onnx
import pytest
from fastapi.testclient import TestClient
from onnx import TensorProto, helper
from PIL import Image

from api import buyuk
from api.index import app

c = TestClient(app)
IZIN = {"X-Leaflm-Izin": "evet"}


@pytest.fixture(autouse=True)
def temiz(monkeypatch):
    for a in ("MODEL", "ADRES", "SHA", "SINIR"):
        monkeypatch.delenv(f"LEAFLM_BUYUK_{a}", raising=False)
    monkeypatch.setattr(buyuk, "_yuklu", None)
    monkeypatch.setattr(buyuk, "_sayac", {"gun": 0, "n": 0})


@pytest.fixture
def klasor(tmp_path):
    """Colab çıktısıyla aynı biçimde küçük bir model: kırmızı, yeşil, mavi ortalamasının en büyüğünü seçer."""
    g = helper.make_graph(
        [
            helper.make_node("ReduceMean", ["image", "eksen"], ["ort"], keepdims=0),
            helper.make_node("Softmax", ["ort"], ["prob"]),
            helper.make_node("Identity", ["ort"], ["emb"]),
        ],
        "g",
        [helper.make_tensor_value_info("image", TensorProto.FLOAT, [1, 32, 32, 3])],
        [helper.make_tensor_value_info(a, TensorProto.FLOAT, [1, 3]) for a in ("prob", "emb")],
        [helper.make_tensor("eksen", TensorProto.INT64, [2], [1, 2])],
    )
    m = helper.make_model(g, opset_imports=[helper.make_opsetid("", 18)], ir_version=9)
    onnx.save(m, tmp_path / "model.onnx")
    (tmp_path / "sonuc.json").write_text(json.dumps({"siniflar": ["kirmizi", "yesil", "mavi"], "deney": "deneme"}))
    return tmp_path


def foto(renk=(0, 200, 0), boy=(80, 60), bicim="JPEG"):
    b = io.BytesIO()
    Image.new("RGB", boy, renk).save(b, bicim)
    return b.getvalue()


def test_varsayilan_kapali():
    r = c.get("/api/durum")
    assert r.json()["buyuk"] is False and "s-maxage" in r.headers["cache-control"]
    assert c.post("/api/buyuk", content=foto(), headers=IZIN).status_code == 503


def test_izinsiz_ve_baska_siteden_bakmaz(klasor, monkeypatch):
    monkeypatch.setenv("LEAFLM_BUYUK_MODEL", str(klasor))
    assert c.post("/api/buyuk", content=foto()).status_code == 403
    assert c.post("/api/buyuk", content=foto(), headers={**IZIN, "Sec-Fetch-Site": "cross-site"}).status_code == 403
    assert buyuk._yuklu is None


def test_izinle_bakar_ve_iz_birakmaz(klasor, monkeypatch):
    monkeypatch.setenv("LEAFLM_BUYUK_MODEL", str(klasor))
    once = sorted(klasor.iterdir())
    assert c.get("/api/durum").json()["buyuk"] is True
    r = c.post("/api/buyuk", content=foto(), headers=IZIN)
    assert r.status_code == 200 and r.headers["cache-control"] == "no-store"
    assert r.json()["adaylar"][0]["sinif"] == "yesil" and r.json()["surum"] == "deneme"
    assert sorted(klasor.iterdir()) == once


def test_bozuk_ve_buyuk_dosya(klasor, monkeypatch):
    monkeypatch.setenv("LEAFLM_BUYUK_MODEL", str(klasor))
    assert c.post("/api/buyuk", content=b"foto degil", headers=IZIN).status_code == 422
    assert c.post("/api/buyuk", content=b"x" * (buyuk.EN_COK_BAYT + 1), headers=IZIN).status_code == 413
    assert c.post("/api/buyuk", content=foto(boy=(3000, 3000), bicim="PNG"), headers=IZIN).status_code == 413


def test_gunluk_sinir(klasor, monkeypatch):
    monkeypatch.setenv("LEAFLM_BUYUK_MODEL", str(klasor))
    monkeypatch.setenv("LEAFLM_BUYUK_SINIR", "1")
    assert c.post("/api/buyuk", content=foto(), headers=IZIN).status_code == 200
    assert c.post("/api/buyuk", content=foto(), headers=IZIN).status_code == 429


def test_adresten_inen_model_dogrulanir(klasor, tmp_path_factory, monkeypatch):
    gecici = tmp_path_factory.mktemp("gecici")
    monkeypatch.setattr(buyuk.tempfile, "gettempdir", lambda: str(gecici))
    monkeypatch.setattr(buyuk.urllib.request, "urlopen", lambda a, timeout: open(klasor / a.rsplit("/", 1)[1], "rb"))
    monkeypatch.setenv("LEAFLM_BUYUK_ADRES", "https://ornek.test/model")
    assert c.get("/api/durum").json()["buyuk"] is False  # sha verilmeden açılmaz
    monkeypatch.setenv("LEAFLM_BUYUK_SHA", "0" * 64)
    assert c.post("/api/buyuk", content=foto(), headers=IZIN).status_code == 503
    monkeypatch.setenv("LEAFLM_BUYUK_SHA", hashlib.sha256((klasor / "model.onnx").read_bytes()).hexdigest())
    assert c.post("/api/buyuk", content=foto((0, 0, 200)), headers=IZIN).json()["adaylar"][0]["sinif"] == "mavi"


def test_on_isleme_kucuk_modelle_ayni(klasor, monkeypatch):
    """İki kesimin (tam ve %75) ortalaması alınır: ortası yeşil, kenarı kırmızı görüntüde yeşil kazanır."""
    monkeypatch.setenv("LEAFLM_BUYUK_MODEL", str(klasor))
    a = np.zeros((100, 100, 3), "uint8")
    a[..., 0] = 200
    a[14:86, 14:86] = (0, 200, 0)
    b = io.BytesIO()
    Image.fromarray(a).save(b, "PNG")
    assert buyuk.bak(b.getvalue())["adaylar"][0]["sinif"] == "yesil"
