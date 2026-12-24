"""Rapor için ölçüm özetini düz metin olarak yazar: python ml/rapor_olcum.py > olcum.txt"""
import json

import yollar as Y

o = json.loads((Y.REPO / "web/data/olcum.json").read_text())
y = lambda x: "%" + f"{100 * x:.1f}".replace(".", ",")
s, l, n, b = o["uygulama_saha"], o["uygulama_lab"], o["yaprak_degil"], o["bitki"]
print(f"""Leaf LM, ölçülen doğruluk (sürüm {o["surum"]})

A) BİTKİ MODELİ (web/models/bitki.onnx): 115 bitki, "bilinmeyen bitki", "bitki değil"
MobileNetV3-Large, ImageNet ağırlıklarından başlatıldı. 88.045 tekil fotoğraf: eğitim 69.299, doğrulama 6.892, test 11.854.
Ayrıca PlantVillage ve PlantDoc eğitim yaprakları. Ayrım fotoğrafçıya göre yapıldı. Eşikler yalnız doğrulama kümesinde seçildi.

   Listedeki bitkiler ({b["adet"]} test fotoğrafı: iNaturalist, Open Images, telefonla çekilmiş market fotoğrafları)
   Tek ad söylediği: {y(b["ad_soyleme"])}, söylediği adların doğru olanı: {y(b["dogru_soylerse"])}
   "Şu ya da bu olabilir" dediği: {y(b["ikili"])}. Kalanında "Emin değilim".
   Listede olmayan bitkiler ({b["bilinmeyen_adet"]} fotoğraf): {y(b["bilinmeyene_ad"])} kadarına yanlışlıkla ad verdi.
   Bitki olmayan fotoğraflar ({b["bitki_degil_adet"]}): {y(b["bitki_olmayana_ad"])} kadarına ad verdi (mantar ve zencefil).

B) YAPRAK DURUMU MODELİ, 14 ürün

Model: MobileNetV3-Large, ImageNet ağırlıklarından başlatıldı. 38 bitki/hastalık sınıfı ve "yaprak değil".
Ölçülen dosya: web/models/yaprak.onnx. Her fotoğraf için tam kare ve yakın plan sonucunun ortalaması.

1) PlantVillage test fotoğrafları ({o["lab"]["adet"]} fotoğraf)
   Laboratuvarda düz zeminde çekilmiş tek yapraklar. Aynı yaprağın fotoğrafları eğitim ve teste bölünmedi.
   Yaprak numarası olmayan fotoğraflar dosya numarasına göre gruplandı, o kısımda küçük bir sızıntı ihtimali var.
   Bitki ve hastalık birlikte doğru: {y(o["lab"]["dogruluk"])}
   Bitki doğru: {y(o["lab_urun"]["dogruluk"])}
   Uygulama bir durum söylediğinde doğru: {y(l["durumD"] / l["durum"])} ({l["durum"]} fotoğrafta söyledi)

2) PlantDoc test fotoğrafları ({o["saha"]["adet"]} fotoğraf)
   Veri kümesinin kendi test bölümü. Fotoğraflar internetten toplanmış; ortamları karışık, etiketlerde hata olabilir.
   Bu test bölümüne çok benzeyen 15 fotoğraf eğitimden çıkarıldı.
   Bitki ve hastalık birlikte doğru: {y(o["saha"]["dogruluk"])}
   Bitki doğru: {y(o["saha_urun"]["dogruluk"])}
   Uygulama bir durum söylediğinde doğru: {y(s["durumD"] / s["durum"])} ({s["durum"]} fotoğrafta söyledi)

3) Yaprak olmayan fotoğraflar ({n["adet"]} fotoğraf, imagenet-sample-images)
   "Yaprak değil" diye doğru ayırdığı: {y(n["dogruluk"])}

Dikkat: Eğitim sırasında her turda bu test fotoğraflarına da bakıldı, ayrı bir doğrulama kümesi yok. Bu yüzden
rakamlar biraz iyimser olabilir. {s["n"]} fotoğraflık testte birkaç puanlık fark rastlantı olabilir.
Bu not yalnız yaprak modeli (B) içindir; bitki modelinin ayrı doğrulama kümesi var.""")
