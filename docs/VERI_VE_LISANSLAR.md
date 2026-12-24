# Veri, modeller ve lisanslar

| Kaynak | Ne için | Lisans | Dikkat |
|---|---|---|---|
| [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset) | Eğitim, laboratuvar testi, 3 örnek fotoğraf | CC BY-SA 3.0 | Tek yaprak, düz zemin. Aynı lisansla paylaşma şartı var |
| [PlantDoc](https://github.com/pratikkayal/PlantDoc-Dataset) | Eğitim, saha testi | CC BY 4.0 (repo öyle diyor) | Fotoğraflar internetten toplanmış, bazılarında stok sitesi damgası var. Fotoğrafları repoya koymadık |
| [TensorFlow flower_photos](https://storage.googleapis.com/download.tensorflow.org/example_images/flower_photos.tgz) | "Yaprak değil" örnekleri, 1 örnek fotoğraf | CC BY 2.0 | Fotoğrafçı adı `web/data/ornekler.json` içinde |
| [imagenet-sample-images](https://github.com/EliSchwartz/imagenet-sample-images) | "Yaprak değil" örnekleri | Belirtilmemiş | Yalnız eğitimde kullanıldı, repoda yok |
| [iNaturalist Open Data](https://github.com/inaturalist/inaturalist-open-data) | Bitki modelinin eğitimi ve testi | Fotoğraf başına CC0, CC BY, CC BY-SA ya da CC BY-NC | Her fotoğrafın lisansı ve sayfası `ml/bitki/fotograflar.csv.xz` içinde. Fotoğraflar repoda yok. CC BY-NC olanlar ticari kullanıma kapalı |
| [Open Images V7](https://storage.googleapis.com/openimages/web/index.html) | Bitki modelinin eğitimi ve testi | CC BY 2.0 (Flickr) | Aynı listede |
| [Grocery Store Dataset](https://github.com/marcusklasson/GroceryStoreDataset) | Telefonla çekilmiş market fotoğrafları, çoğu test | MIT | Aynı listede |
| [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web) | Modeli tarayıcıda çalıştırma | MIT | `web/vendor/ort` |
| MobileNetV3 ImageNet ağırlıkları (Keras) | Eğitimin başlangıcı | Apache 2.0 (teyit edilecek) | |
| [Literata](https://github.com/googlefonts/literata), [Figtree](https://github.com/erikdkennedy/figtree) | Sitenin yazı tipleri, `web/fonts` | SIL OFL 1.1 | Yalnız Türkçe için gereken harfler ayıklandı. Lisans metinleri `docs/lisanslar/` içinde |

Kendi kodumuzun lisansı henüz seçilmedi. Açık kaynak olması için ekip bir lisans seçip `LICENSE` ekleyecek.

`web/models/bitki.onnx` bizim eğitimimizdir: iNaturalist, Open Images, Grocery Store, PlantVillage ve PlantDoc fotoğrafları. `web/models/yaprak.onnx` bizim eğitimimizdir; PlantVillage (CC BY-SA 3.0) ve PlantDoc
(CC BY 4.0) fotoğraflarıyla eğitildi, kullanırken ikisini de kaynak gösterin.
