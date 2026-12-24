"""Leaf LM sunucusu.

Tanıma tarayıcıda çalışır, sunucu şu üç iş için var:
  POST /api/acikla   sonucu dil modeline anlattırır (model henüz bağlı değil)
  POST /api/ornek    kullanıcının izin verdiği örnekleri eğitim için saklar
  POST /api/buyuk    izinle gönderilen tek fotoğrafa büyük modelle bakar, saklamaz (varsayılan kapalı)
Yerelde `uvicorn api.index:app` arayüzü de sunar.
"""

from pathlib import Path

from fastapi import FastAPI, Header, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from api import buyuk, depo, llm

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
def durum(yanit: Response):
    # Her ziyarette sorulur: Vercel 5 dakika kendi önbelleğinden cevaplasın, sunucu boşuna uyanmasın.
    yanit.headers["Cache-Control"] = "public, max-age=60, s-maxage=300"
    return {"llm": llm.hazir(), "depo": depo.hazir(), "buyuk": buyuk.hazir()}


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


@app.post("/api/buyuk")
async def buyuk_bak(
    istek: Request,
    yanit: Response,
    x_leaflm_izin: str = Header(default=""),
    sec_fetch_site: str = Header(default="same-origin"),
):
    if not buyuk.hazir():
        raise HTTPException(503, "Büyük model henüz bağlı değil.")
    if x_leaflm_izin != "evet":
        raise HTTPException(403, "Fotoğraf göndermek için izin gerekiyor.")
    if sec_fetch_site != "same-origin":
        raise HTTPException(403, "Bu uç yalnız Leaf LM sayfasından kullanılır.")
    veri = bytearray()
    async for parca in istek.stream():
        veri += parca
        if len(veri) > buyuk.EN_COK_BAYT:
            raise HTTPException(413, "Fotoğraf çok büyük.")
    yanit.headers["Cache-Control"] = "no-store"
    try:
        return await run_in_threadpool(buyuk.bak, bytes(veri))
    except buyuk.Hata as e:
        raise HTTPException(e.kod, e.mesaj) from e


_web = Path(__file__).resolve().parent.parent / "web"
if _web.is_dir():
    app.mount("/", StaticFiles(directory=_web, html=True), name="web")
