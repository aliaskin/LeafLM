# Üç kişiyle eğitim

Herkes **kendi Google hesabında** ayrı bir model eğitir. Üç ekran kartı tek kart gibi çalışmaz, ama sonunda üç büyük
modelin bilgisini tek küçük modele aktarıyoruz (4. adım).

## Kim ne yapıyor

| Sıra | Kişi 1 | Kişi 2 | Kişi 3 |
|---|---|---|---|
| 1. Kendi parçan | `1_bitki_tanima.ipynb`, `k1-telefon` | `../llm/leaflm_llm_egitim.ipynb` | `2_hastalik.ipynb`, `k3-hastalik` |
| 2. Büyük model | `1_bitki_tanima.ipynb`, `k1-buyuk` | aynı defter, `k2-buyuk` | aynı defter, `k3-buyuk` |
| 3. Veri temizliği | `5_etiket_kontrolu.ipynb`, listenin 1. üçte biri | 2. üçte biri | 3. üçte biri |
| 4. Birleştirme | aynı defter, `birlesik` | Dil modelinde ikinci deney | `2_hastalik.ipynb`, ikinci gövde |
| 5. Karar | `4_sonuclari_birlestir.ipynb`, birlikte | | |

Rapordaki rollere göre: Kişi 1 veri ve model, Kişi 2 sunucu ve dil modeli, Kişi 3 uygulama ve saha testi.

Büyük modeller telefona sığmaz, öğretmen olurlar. `birlesik` deneyi üçünden aynı anda öğrenir ve siteye aday olur.

## Bir kerelik hazırlık

1. Bir kişi Drive'da `LeafLM` klasörü açıp diğer ikisiyle **düzenleyebilir** olarak paylaşır. Diğerleri klasöre sağ tıklayıp
   **Düzenle > Kısayol ekle > Drive'ım** der. Kısayol Drive'ın ana sayfasında durmalı.
2. Repo herkese açık değilse herkes kendi GitHub anahtarını Colab'da sol menüdeki **Secrets** bölümüne `GITHUB_TOKEN` adıyla koyar.
3. Defteri Colab'da aç: **Dosya > Not defterini aç > GitHub**, `aliaskin/LeafLM`, dal olarak `colab-egitim` (defterler `main` dalına geçince `main`).
   Repo özelse özel repoları göster kutusunu işaretle.
4. **Çalışma zamanı > Türünü değiştir > T4 GPU**, ilk hücrede `KISI` sayını yaz, **Tümünü çalıştır**.

Anahtarlar koda, repoya, sohbete yazılmaz. Herkes yalnız kendi hesabını kullanır: Colab, sınırı aşmak için birden çok hesap
kullanmayı yasaklıyor.

## Kurallar

- **Yarıda kalırsa** aynı hücreleri yeniden çalıştır. 10 dakikada bir Drive'a kayıt var.
- **Ayar değiştirince** `DENEY` adını da değiştir. Aynı adla farklı ayar kabul edilmez.
- **Veri sürümü** üçünüzde aynı olmalı. Veri seti büyüyünce sürüm değişir, eski ve yeni puan karşılaştırılmaz.
- **Kazananı** doğrulama fotoğrafları seçer, test yalnız sitedeki modelle son karşılaştırma için kullanılır.
- **Siteye çıkma şartı:** 25 MB'ın altında, testte sitedekinden kesin olarak iyi, "emin ama yanlış" oranı artmamış.

## Dosyalar

- `egit.py` eğitir, `olc.py` hazır bir modeli aynı testte ölçer, `karsilastir.py` tabloyu çıkarır.
- `hastalik_listesi.py` PlantVillage ve PlantDoc'tan liste çıkarır. PlantVillage testi `1_ayir.py` ile aynı.
- `liste_v1.csv.gz` ilk bitki listesi: 88 bin fotoğraf, 117 sınıf, lisansı ve kaynağı her satırda. `veri/` altına yeni
  `fotograflar*.csv` gelince defterler onu kullanır. Gerekli sütunlar: `kimlik, sinif, ayrim, adres` (`ayrim`: train, val, test).
- `python -m pytest ml/colab` denemeleri çalıştırır.

## Denenen ve denenmeyen

**Denenen (ekran kartsız bir bilgisayarda, gerçek fotoğraflarla küçük kümelerde):** fotoğraf indirme, zorla kapatılan
eğitimin kaldığı yerden sürmesi, iki öğretmenden öğrenen küçük model, dışa aktarılan dosyanın eğitilen modelle aynı cevabı
vermesi, karşılaştırma ve 1, 2, 4, 5 numaralı defterlerin baştan sona çalışması. Sitedeki hastalık modeli bu düzende
PlantVillage'da %98,4, PlantDoc'ta %68,6 veriyor. Sitenin kendi ölçümü %98,4 ve %71,2, fark fotoğraf kırpmasından olabilir.

**Denenmeyen:** gerçek Colab, T4 kartı, 88 bin fotoğrafın tamamı, büyük gövdeler, paylaşılan Drive klasörü, gerçek Gemini
anahtarı ve Mac'teki Colab bağlantısı. İlk çalıştırmada `TUR = 1` yapıp `DENEY` adını `deneme` koyun, akışın bittiğini görün.
