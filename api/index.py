"""Leaf LM sunucusu.

Tanıma tarayıcıda çalışır, sunucu şu iki iş için var:
  POST /api/acikla   sonucu dil modeline anlattırır (model henüz bağlı değil)
  POST /api/ornek    kullanıcının izin verdiği örnekleri eğitim için saklar
Yerelde `uvicorn api.index:app` arayüzü de sunar.
"""

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from api import depo, llm

app = FastAPI(title="Leaf LM")


class Soru(BaseModel):
    bitki: str = Field(max_length=120)
    durum: str | None = Field(default=None, max_length=120)
    guven: float = Field(ge=0, le=1)
    soru: str = Field(max_length=500)


class Ornek(BaseModel):
    ad: str = Field(min_length=1, max_length=60)
    tur: str = Field(pattern="^(ogret|duzeltme|onay)$")
    v: list[float] = Field(min_length=1280, max_length=1280)
    tahmin: str = Field(default="", max_length=120)


@app.get("/api/durum")
def durum():
    return {"llm": llm.hazir(), "depo": depo.hazir()}


@app.post("/api/acikla")
def acikla(s: Soru):
    if not llm.hazir():
        raise HTTPException(503, "Dil modeli henüz bağlı değil.")
    return {"cevap": llm.acikla(s.bitki, s.durum, s.guven, s.soru)}


@app.post("/api/ornek", status_code=201)
def ornek(o: Ornek):
    if not depo.hazir():
        raise HTTPException(503, "Örnek deposu henüz bağlı değil.")
    return {"id": depo.ekle(o.ad, o.tur, o.v, o.tahmin)}


_web = Path(__file__).resolve().parent.parent / "web"
if _web.is_dir():
    app.mount("/", StaticFiles(directory=_web, html=True), name="web")
