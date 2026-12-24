# Üç kişiyle eğitim

Herkes **kendi Google hesabında** ayrı bir model eğitir. Üç ekran kartı tek kart gibi çalışmaz, ama sonunda üç büyük
modelin bilgisini tek küçük modele aktarıyoruz (4. adım).

## Kim ne yapıyor

| Sıra | Kişi 1 | Kişi 2 | Kişi 3 |
|---|---|---|---|
| 1. Kendi parçan | `1_bitki_tanima.ipynb`, `k1-telefon` | `2_hastalik.ipynb`, `k2-hastalik` | `../llm/leaflm_llm_egitim.ipynb` |
| 2. Büyük model | `1_bitki_tanima.ipynb`, `k1-buyuk` | aynı defter, `k2-buyuk` | aynı defter, `k3-buyuk` |
| 3. Veri temizliği | `5_etiket_kontrolu.ipynb`, listenin 1. üçte biri | 2. üçte biri | 3. üçte biri |
| 4. Birleştirme | aynı defter, `birlesik` | `2_hastalik.ipynb`, ikinci gövde | Dil modelinde ikinci deney |
| 5. Karar | `4_sonuclari_birlestir.ipynb`, birlikte | | |

Büyük modeller telefona sığmaz, öğretmen olurlar. `birlesik` deneyi üçünden aynı anda öğrenir ve siteye aday olur.

## Bir kerelik hazırlık

1. Bir kişi Drive'da `LeafLM` klasörü açıp diğer ikisiyle **düzenleyebilir** olarak paylaşır. Diğerleri klasöre sağ tıklayıp
   **Düzenle > Kısayol ekle > Drive'ım** der. Kısayol Drive'ın ana sayfasında durmalı.
2. Repo herkese açık değilse herkes kendi GitHub anahtarını Colab'da sol menüdeki **Secrets** bölümüne `GITHUB_TOKEN` adıyla koyar.
3. Defteri Colab'da aç: **Dosya > Not defterini aç > GitHub**, `aliaskin/LeafLM`.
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

BURAYA
