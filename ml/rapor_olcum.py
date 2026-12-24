"""Rapor için ölçüm özetini düz metin olarak yazar: python ml/rapor_olcum.py > olcum.txt"""
import json

import yollar as Y

o = json.loads((Y.REPO / "web/data/olcum.json").read_text())
y = lambda x: "%" + f"{100 * x:.1f}".replace(".", ",")
s, l, n = o["uygulama_saha"], o["uygulama_lab"], o["yaprak_degil"]
print(f"""Leaf LM yaprak modeli, ölçülen doğruluk

Model: MobileNetV3-Large, ImageNet ağırlıklarından başlatıldı. 38 bitki/hastalık sınıfı ve "yaprak değil".
Ölçülen dosya: web/models/yaprak.onnx (yayındaki model). Her fotoğraf için tam kare ve yakın plan sonucunun ortalaması.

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
2.101 türlük tür modeli bizim eğitimimiz değildir, bu ölçümlere dahil değildir.""")
