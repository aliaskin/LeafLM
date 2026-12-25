# Model

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r ml/requirements.txt
ml/veri_indir.sh                      # verileri indir
python ml/1_ayir.py                   # eğitim ve test ayrımı
python ml/2_hazirla.py main seg       # fotoğrafları 256x256 dizilere çevir
python ml/3_egit.py 2 12 200          # 2 tur baş katman, 12 tur ince ayar, tur başına 200 adım
python ml/4_disa_aktar.py veri/cikti/leaf.keras 1100
```

GPU varsa `tensorflow-cpu` yerine `tensorflow` kur.

**Yaprak modeli.** MobileNetV3-Large (ImageNet ağırlıklarıyla başlar), 38 PlantVillage sınıfı ve "yaprak değil".
Her eğitim adımında fotoğrafların yaklaşık üçte biri PlantVillage, üçte birinden fazlası PlantDoc. Kalanı, gerçek
arka planlara yapıştırılmış yapraklar ve bitki dışı fotoğraflar. PlantVillage'da aynı yaprağın fotoğrafları tek tarafta
kalır; yaprak numarası olmayan fotoğraflar dosya numarasına göre onarlı gruplanır.

## Bitki modeli (115 bitki)

MobileNetV3-Large; ayrıca "bilinmeyen bitki" ve "bitki değil" sınıfları var. 88.045 tekil fotoğraf, ayrım fotoğrafçıya göre:
aynı kişinin fotoğrafı hem eğitimde hem testte olmaz. Eşikler doğrulama kümesinde seçildi, test fotoğrafları eğitimde ve eşik seçiminde kullanılmadı.

```bash
python ml/bitki/1_indir.py                 # fotograflar.csv.xz listesini indirir (yaklaşık 3 GB)
python ml/bitki/0_yaprak_listesi.py        # PlantVillage/PlantDoc eğitim yaprakları (veri/cikti dizileri veri/bitki içine kopyalanmalı)
python ml/bitki/2_egit.py 14 400 250       # tur, tur başına adım, baş katman adımı (0: bitki.keras kaydından sürdür)
python ml/bitki/3_disa_aktar.py veri/bitki/bitki.keras
python ml/bitki/4_olc.py val && python ml/bitki/6_yaprak_ekle.py val && node ml/bitki/7_karar_olc.mjs val
python ml/bitki/4_olc.py test && python ml/bitki/6_yaprak_ekle.py test && python ml/bitki/5_uygulama.py
node ml/bitki/7_karar_olc.mjs test SURUM   # web/data/olcum.json
python ml/bitki/8_ogretme_esigi.py         # öğretme eşiği ve gömme ortalaması
```

Yayındaki model 7 + 14 turda eğitildi (4 işlemci çekirdeği, GPU yok). İkinci bölümde PlantVillage ve PlantDoc yaprakları eklendi,
öğrenme hızı 3,5e-4 (`2_egit.py 14 400 0 3.5e-4`).

**Kullanıcı örnekleriyle yeniden eğitim.** Uygulamadaki "Örnekleri eğitim için indir" bir JSON verir (ad, gömme,
küçük resim). Bunları gözden geçirip eğitime ekleyen betik henüz yok, sıradaki işlerden biri.
