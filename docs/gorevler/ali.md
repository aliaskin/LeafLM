# Ali: veri ve tanıma modeli

**İlk üç iş**
- [ ] **Bitki modelini Colab'da çalıştır.** `ml/colab/1_bitki_tanima.ipynb` (`colab-egitim` dalı), `KISI = "1"`. Önce `TUR = 1`, `DENEY = "deneme"`, sonra `TUR = 12`, `DENEY = "k1-telefon"`. *Bitti:* sonuç Drive'da, sitedeki modelle aynı fotoğraflarda karşılaştırıldı.
- [ ] **Veri setini ortak hale getir.** `veri-seti` ve `colab-egitim` dallarını incele ve `main`e al, **Actions > Veri paketleri > Run workflow** ile katman 1'i başlat. *Bitti:* `python veri/indir.py --hedef leaf_veri --katman 1 --en-cok 200` temiz bir Colab'da sorunsuz iniyor, üç kişide de veri sürümü aynı.
- [ ] **Geniş bitki modelini siteye çıkar.** *Bitti:* sitedekinden aynı testte kesin iyi, yanlış ad oranı artmamış, 25 MB'ın altında, `README.md` ölçümleri güncel.

**Sonrası**
- [ ] Büyük öğretmen model: `DENEY = "k1-buyuk"`, `convnext_tiny`
- [ ] Üç öğretmenden öğrenen küçük model: `DENEY = "birlesik"`
- [ ] Etiket kontrolü, listenin birinci üçte biri: `ml/colab/5_etiket_kontrolu.ipynb`
- [ ] Hastalık fotoğrafı az olan bitkiler için yeni açık kaynak bulmak, lisansını yazmak
- [ ] Onaylanan kullanıcı fotoğraflarını yeni veri sürümüne almak
- [ ] Kod lisansını ekiple seçip `LICENSE` eklemek
