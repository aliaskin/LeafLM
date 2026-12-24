# Veri, modeller ve lisanslar

| Kaynak | Ne için | Lisans | Dikkat |
|---|---|---|---|
| [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset) | Eğitim, laboratuvar testi, 3 örnek fotoğraf | CC BY-SA 3.0 | Tek yaprak, düz zemin. Aynı lisansla paylaşma şartı var |
| [PlantDoc](https://github.com/pratikkayal/PlantDoc-Dataset) | Eğitim, saha testi | CC BY 4.0 (repo öyle diyor) | Fotoğraflar internetten toplanmış, bazılarında stok sitesi damgası var. Fotoğrafları repoya koymadık |
| [TensorFlow flower_photos](https://storage.googleapis.com/download.tensorflow.org/example_images/flower_photos.tgz) | "Yaprak değil" örnekleri, tür modelinin testi, 1 örnek fotoğraf | CC BY 2.0 | Fotoğrafçı adı `web/data/ornekler.json` içinde |
| [imagenet-sample-images](https://github.com/EliSchwartz/imagenet-sample-images) | "Yaprak değil" örnekleri | Belirtilmemiş | Yalnız eğitimde kullanıldı, repoda yok |
| [Google Coral test_data](https://github.com/google-coral/test_data) iNaturalist bitki modeli | 2.101 tür adı | Apache 2.0 | Hazır model, raporda kaynak gösterilmeli |
| [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web) | Modeli tarayıcıda çalıştırma | MIT | `web/vendor/ort` |
| MobileNetV3 ImageNet ağırlıkları (Keras) | Eğitimin başlangıcı | Apache 2.0 (teyit edilecek) | |
| [Literata](https://github.com/googlefonts/literata), [Figtree](https://github.com/erikdkennedy/figtree) | Sitenin yazı tipleri, `web/fonts` | SIL OFL 1.1 | Yalnız Türkçe için gereken harfler ayıklandı. Lisans metinleri `docs/lisanslar/` içinde |

Büyük veri seti (iNaturalist, PlantVillage, AppleLeaf9 ve 20 hazır hastalık ve yabancı ot seti daha) ayrı tutulur: içeriği, lisansları ve indirme
komutu [veri/README.md](../veri/README.md) içinde, kaynak listesi `veri/liste/kaynaklar.csv` içinde.

Kendi kodumuzun lisansı henüz seçilmedi. Açık kaynak olması için ekip bir lisans seçip `LICENSE` ekleyecek.

`web/models/turler.onnx`, Google Coral modelinin ONNX'e çevrilmiş ve özellik çıkışı eklenmiş halidir (Apache 2.0, metni
`docs/lisanslar/` içinde). `web/models/yaprak.onnx` bizim eğitimimizdir; PlantVillage (CC BY-SA 3.0) ve PlantDoc
(CC BY 4.0) fotoğraflarıyla eğitildi, kullanırken ikisini de kaynak gösterin.
