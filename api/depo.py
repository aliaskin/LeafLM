"""Örnek deposu: yerelde SQLite. LEAFLM_DB tanımlı değilse kapalıdır.
Vercel'de kalıcı disk yok, orada bu dosya bir veritabanına bağlanmalı."""

import json
import os
import sqlite3


def _yol():
    return os.environ.get("LEAFLM_DB")


def hazir() -> bool:
    return bool(_yol())


def ekle(ad, tur, v, tahmin) -> int:
    db = sqlite3.connect(_yol())
    try:
        with db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS ornek(id INTEGER PRIMARY KEY, ad TEXT, tur TEXT, v TEXT, tahmin TEXT, tarih TEXT DEFAULT CURRENT_TIMESTAMP)"
            )
            return db.execute(
                "INSERT INTO ornek(ad,tur,v,tahmin) VALUES(?,?,?,?)", (ad, tur, json.dumps(v), tahmin)
            ).lastrowid
    finally:
        db.close()
