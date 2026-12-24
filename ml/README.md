# Model

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r ml/requirements.txt
ml/veri_indir.sh                      # verileri indir
python ml/1_ayir.py                   # eğitim ve test ayrımı
python ml/2_hazirla.py main seg       # fotoğrafları 256x256 dizilere çevir
python ml/3_egit.py 2 12 200          # 2 tur baş katman, 12 tur ince ayar, tur başına 200 adım
python ml/4_disa_aktar.py veri/cikti/leaf.keras 1100
node ml/5_uygulama_olc.mjs            # uygulamanın karar mantığıyla ölçüm, web/data/olcum.json
```

GPU varsa `tensorflow-cpu` yerine `tensorflow` kur.

**Yaprak modeli.** MobileNetV3-Large (ImageNet ağırlıklarıyla başlar), 38 PlantVillage sınıfı ve "yaprak değil".
Her eğitim adımında fotoğrafların yaklaşık üçte biri PlantVillage, üçte birinden fazlası PlantDoc. Kalanı, gerçek
arka planlara yapıştırılmış yapraklar ve bitki dışı fotoğraflar. PlantVillage'da aynı yaprağın fotoğrafları tek tarafta
kalır; yaprak numarası olmayan fotoğraflar dosya numarasına göre onarlı gruplanır.

**Tür modeli.** Bizim eğitimimiz değil: Google Coral'ın iNaturalist ile eğitilmiş MobileNetV2 modeli.
Dönüştürme: `python -m tf2onnx.convert --tflite veri/mobilenet_v2_1.0_224_inat_plant_quant.tflite --output veri/cikti/spq.onnx --opset 13`,
sonra `tur_modeli.py`, `tur_olc.py`, `gomme_ortalama.py`. Çıkan `species.onnx`, `web/models/turler.onnx` olur.

**Kullanıcı örnekleriyle yeniden eğitim.** Uygulamadaki "Örnekleri eğitim için indir" bir JSON verir (ad, gömme,
küçük resim). Bunları gözden geçirip eğitime ekleyen betik henüz yok, sıradaki işlerden biri.
