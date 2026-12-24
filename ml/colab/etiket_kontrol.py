"""Yanlış etiketli olabilecek eğitim fotoğraflarını bulur. Son kararı insan verir.

1. bul: eğittiğimiz model bir fotoğrafa etiketinden başka bir adı emin olarak veriyorsa listeye alır.
2. gemini_sor: isteğe bağlı ikinci göz. Herkes kendi anahtarıyla listenin kendi üçte birini sorar.
   Gemini'nin cevabı etiketin yerine geçmez, yalnız hangi fotoğrafa önce bakılacağını söyler.
"""

import base64
import csv
import json
import time
from pathlib import Path

import egit as E
import numpy as np
import ortak as O
import torch

SUTUN = ["kimlik", "etiket", "model_diyor", "eminlik", "sayfa", "gemini", "karar"]


def bul(deney, liste, foto, esik=0.6, en_fazla=600, isci=2):
    deney = Path(deney)
    s = json.loads((deney / "sonuc.json").read_text(encoding="utf-8"))
    cihaz = "cuda" if torch.cuda.is_available() else "cpu"
    ag = O.ag_kur(s["govde"], len(s["siniflar"]), False)
    ag.load_state_dict(torch.load(deney / "en_iyi.pt", map_location="cpu", weights_only=True))
    r = [x for x in O.liste_oku(liste) if x["ayrim"] == "train" and O.dosya(foto, x).exists()]
    P = E.tahmin(ag.to(cihaz), r, foto, cihaz, 64, isci)
    son = []
    for x, p in zip(r, P):
        i = int(np.argmax(p))
        if s["siniflar"][i] != x["sinif"] and p[i] >= esik:
            son.append([x["kimlik"], x["sinif"], s["siniflar"][i], round(float(p[i]), 3), x.get("sayfa", ""), "", ""])
    son.sort(key=lambda x: -x[3])
    print(f"{len(r)} eğitim fotoğrafından {len(son)} tanesi şüpheli, en eminler başta.")
    return [dict(zip(SUTUN, x)) for x in son[:en_fazla]]


def yaz(yol, satirlar):
    with open(yol, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, SUTUN)
        w.writeheader()
        w.writerows(satirlar)


def gemini_sor(satirlar, foto, anahtar, yol, kisi, model="gemini-3.5-flash-lite", bekle=5.0, istemci=None):
    """Listenin kisi'ye düşen üçte birini sorar. Yarıda kalırsa yol dosyasından sürer."""
    if istemci is None:
        from google import genai

        istemci = genai.Client(api_key=anahtar)
    yol = Path(yol)
    eski = {s["kimlik"]: s for s in csv.DictReader(open(yol, encoding="utf-8"))} if yol.exists() else {}
    benim = [dict(eski.get(s["kimlik"], s)) for s in satirlar[int(kisi) - 1 :: 3]]
    for n, s in enumerate(benim, 1):
        if s["gemini"]:
            continue
        a, b = s["etiket"], s["model_diyor"]
        soru = (f"Bu fotoğrafta hangisi var? Yalnız A, B ya da C yaz.\nA: {a}\nB: {b}\nC: ikisi de değil ya da belli değil\n"
                "(_bilinmeyen: listemizde olmayan bir bitki, _bitki_degil ve _not_leaf: bitki yok)")
        veri = base64.b64encode(O.dosya(foto, s).read_bytes()).decode()
        for deneme in range(4):
            try:
                c = istemci.interactions.create(model=model, input=[{"type": "text", "text": soru},
                                                {"type": "image", "data": veri, "mime_type": "image/jpeg"}])
                h = (c.output_text or "").strip()[:1].upper()
                s["gemini"] = {"A": "etiket doğru", "B": "model haklı", "C": "belirsiz"}.get(h, "belirsiz")
                break
            except Exception as e:  # anahtarı yazdırmamak için yalnız hata türü
                kod = getattr(e, "code", None) or getattr(e, "status_code", None)
                print("  Gemini cevap vermedi:", type(e).__name__, kod or "")
                if kod not in (429, 500, 503, 504) or deneme == 3:
                    yaz(yol, benim)
                    raise SystemExit("Durdu, yapılanlar kaydedildi. Günlük hak bittiyse yarın aynı hücreyi çalıştır.") from None
                time.sleep(bekle * 4 * (deneme + 1))
        if n % 10 == 0:
            yaz(yol, benim)
            print(f"  {n}/{len(benim)}", flush=True)
        time.sleep(bekle)
    yaz(yol, benim)
    return benim
