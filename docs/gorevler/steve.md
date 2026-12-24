# Steve: uygulama ve test

**İlk üç iş**
- [ ] **Siteyi gerçek telefonlarda dene.** En az bir iPhone ve bir Android: canlı kamera, yükleme, 10 bitki, bitki olmayan 3 şey, "Bitkiyi öğret", karanlık, zayıf internet. *Bitti:* `saha/telefon_denemesi.md` iki telefonla dolu, her hata için konu açık, en kötü üç ekran hatası düzeltildi.
- [ ] **Kendi fotoğraf test setimizi başlat.** İlk parça 20 bitkiden 60 fotoğraf, hedef 300. Fotoğraflar ortak Drive'da `LeafLM/saha/` altında, liste `saha/saha_test.csv` (`dosya, bitki, bilimsel, durum, cihaz, ortam, cekim_tarihi, dogrulayan`). *Bitti:* `saha/olc.mjs` tek komutla doğru ad, yanlış ad, "Emin değilim" ve doğru hastalık sayılarını veriyor, sonuç `saha/SONUCLAR.md` içinde.
- [ ] **Hastalık modelini Colab'da eğit.** `ml/colab/2_hastalik.ipynb` (`colab-egitim` dalı), `KISI = "3"`. Önce `TUR = 1`, `DENEY = "deneme"`, sonra `TUR = 12`, `DENEY = "k3-hastalik"`. *Bitti:* sitedeki modelle aynı testte karşılaştırıldı, sonuç iyi de olsa kötü de olsa yazıldı.

**Sonrası**
- [ ] "Sor" ekranı (`docs/API.md` gelince)
- [ ] İzin kutulu fotoğraf gönderme ve silme ekranı, kutu işaretsiz gelir
- [ ] Eski ve ucuz telefonlarda hız, ısınma ve ilk açılış ölçümü
- [ ] Büyük öğretmen model: `ml/colab/1_bitki_tanima.ipynb`, `KISI = "3"`, `DENEY = "k3-buyuk"`
- [ ] Etiket kontrolü, listenin üçüncü üçte biri
- [ ] 10 kişilik kullanıcı testi: görev listesi, izin metni, sonuç tablosu
