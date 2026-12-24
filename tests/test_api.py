from fastapi.testclient import TestClient

from api.index import app

c = TestClient(app)


def test_arayuz_acilir():
    assert "Leaf LM" in c.get("/").text


def test_llm_bagli_degilken_uydurmaz():
    r = c.post("/api/acikla", json={"bitki": "Domates", "guven": 0.9, "soru": "Yenir mi?"})
    assert r.status_code == 503


def test_ornek_saklanir(tmp_path, monkeypatch):
    o = {"ad": "Maydanoz", "tur": "ogret", "v": [0.0] * 1280}
    monkeypatch.delenv("LEAFLM_DB", raising=False)
    assert c.post("/api/ornek", json=o).status_code == 503
    monkeypatch.setenv("LEAFLM_DB", str(tmp_path / "o.db"))
    assert c.post("/api/ornek", json=o).json() == {"id": 1}
    assert c.post("/api/ornek", json={**o, "v": [1.0]}).status_code == 422
