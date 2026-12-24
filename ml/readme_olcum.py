"""README.md içindeki ölçüm bölümünü web/data/olcum.json'dan yazar."""
import json
import re

import yollar as Y

o = json.loads((Y.REPO / "web/data/olcum.json").read_text())
y = lambda x: "%" + f"{100 * x:.1f}".replace(".", ",")
s, l, b = o["uygulama_saha"], o["uygulama_lab"], o["bitki"]
t = f"""<!--OLCUM-->
Eğitimde kullanılmayan fotoğraflarla.

**Bitkinin adı** (115 bitki, {b["adet"]} test fotoğrafı: iNaturalist, Open Images, telefonla çekilmiş market fotoğrafları)

- Fotoğrafların {y(b["ad_soyleme"])} kadarında tek ad söyledi, söylediği adların {y(b["dogru_soylerse"])} kadarı doğru.
- Listede olmayan {b["bilinmeyen_adet"]} bitki fotoğrafının {y(b["bilinmeyene_ad"])} kadarına yanlışlıkla ad verdi.
- Bitki olmayan {b["bitki_degil_adet"]} fotoğrafın {y(b["bitki_olmayana_ad"])} kadarına ad verdi, neredeyse hepsi mantar ve zencefil.

**Yaprağın durumu** (14 ürün)

| | Laboratuvar (PlantVillage) | İnternetten toplanmış fotoğraflar (PlantDoc) |
|---|---|---|
| Fotoğraf | {o["lab"]["adet"]} | {o["saha"]["adet"]} |
| Bitki ve hastalık birlikte doğru | {y(o["lab"]["dogruluk"])} | {y(o["saha"]["dogruluk"])} |
| Bitkinin adı doğru | {y(o["lab_urun"]["dogruluk"])} | {y(o["saha_urun"]["dogruluk"])} |
| Uygulamanın söylediği ad doğru | {y(l["urunD"] / l["yaprak"])} ({l["yaprak"]} fotoğraf) | {y(s["urunD"] / s["yaprak"])} ({s["yaprak"]} fotoğraf) |
| Uygulama bir durum söylediğinde doğru | {y(l["durumD"] / l["durum"])} ({l["durum"]} fotoğraf) | {y(s["durumD"] / s["durum"])} ({s["durum"]} fotoğraf) |

PlantDoc testi küçük ({s["n"]} fotoğraf), bu yüzden birkaç puanlık oynama normaldir.
<!--/OLCUM-->"""
p = Y.REPO / "README.md"
r = p.read_text()
p.write_text(re.sub(r"<!--OLCUM-->(.*?<!--/OLCUM-->)?", lambda _: t, r, count=1, flags=re.S))
