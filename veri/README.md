# Leaf LM veri seti

**519.200 tekil fotoğraf, 10.000 bitki türü (377 familya), 26 üründe 89 hastalık, zararlı ve eksiklik durumu.**

| Bölüm | Fotoğraf | Kapsam |
|---|---|---|
| Bitki türleri (iNaturalist) | 329.522 | 10.000 tür, 512 türün kendi Türkçe adı, 3.090 türün cins adı var |
| Yapraktaki hastalık etkenleri ve zararlılar (iNaturalist) | 62.586 | 480 etken (pas, külleme, mildiyö, leke ...), 899 zararlı |
| Hazır hastalık setleri | 111.188 | 26 ürün; 89.491 hastalıklı, 21.697 sağlıklı yaprak |
| Market, ev ve "bitki değil" örnekleri | 15.904 | Open Images ve Grocery Store |

Ayrım: 361.182 eğitim, 55.905 doğrulama, 102.113 test. 2.830 test fotoğrafı saksı ve bahçe bitkisidir.
Lisans: %89'i ticari kullanıma da açık (CC0, CC BY, CC BY-SA, MIT, Apache), 54.788 fotoğraf CC BY-NC.

## İndir

Colab'da ya da bilgisayarda aynı komut. Yarıda kalırsa yeniden çalıştırın, kaldığı yerden sürer.

```bash
pip install pandas pyarrow requests pillow
python veri/indir.py --hedef leaf_veri --katman 1
```

| Seçenek | Ne yapar |
|---|---|
| `--en-cok 200` | Hızlı deneme: rastgele 200 fotoğraf |
| `--katman 1`, `2`, `3` | 1: 519.200 fotoğraf, yaklaşık 25 GB (üst katman alttakileri içerir) |
| `--yalniz bitki`, `hastalik`, `olcum` | Yalnız tür fotoğrafları, yalnız hazır hastalık setleri, yalnız test ve doğrulama |
| `--serbest` | Ticari kullanıma da izin veren lisanslar |
| `--tur "maydanoz, Lactuca sativa"` | Yalnız bu bitkiler (Türkçe ya da bilimsel ad) |

Sonuç `leaf_veri/etiketler.csv`: dosya, bilimsel ad, Türkçe ad, familya, kategori, durum, ayrım, kalite, lisans, yazar, sayfa.

Paketler reponun Releases bölümüne konduysa oradan, konmadıysa fotoğrafların açık kaynağından iner. Repo özelken
Releases'tan indirmek için `GITHUB_TOKEN` ortam değişkeni gerekir.

## Paketleri Releases'a koy

Repo sahibi GitHub'da **Actions > Veri paketleri > Run workflow** yolundan başlatır. Önce katman 1. Biten paketi atlar,
yarıda kalırsa yeniden başlatmak yeter. Repo herkese açıkken GitHub bu çalıştırmalardan ücret almaz, özelken aylık
ücretsiz dakikadan düşer.

## Dosyalar

| Dosya | İçinde |
|---|---|
| `liste/inat_*.parquet` | iNaturalist fotoğrafları: numara, tür, fotoğrafçı, lisans, ayrım, katman, paket, hash |
| `liste/hastalik.parquet` | Hazır setler: bitki, durum, zip içindeki yol, lisans, ayrım, hash |
| `liste/turler.csv` | Her tür: bilimsel ad, Türkçe ad, familya, fotoğraf sayıları |
| `liste/durumlar.csv` | Her bitki ve hastalık çifti, fotoğraf sayılarıyla |
| `liste/kaynaklar.csv`, `liste/yazarlar.parquet` | Kaynaklar ve fotoğrafçı adları |
| `liste/ozet.json` | Bütün sayılar, elenenler dahil |
| `veritabani/` | Yayından sonra gelecek yeni fotoğraflar için çevrimiçi veritabanı |

## Nasıl seçildi

- **Tür seçimi:** hiçbir bitkiye öncelik verilmedi. iNaturalist'te en az 150 uygun gözlemi olan her bitki türü aday oldu.
  Katman 1, insanların en çok yetiştirdiği ve en çok gözlemlediği 10 bin türdür.
- **Etiketin güvenilirliği:** `onaylı` fotoğrafların adını iNaturalist'te en az iki kişi doğruladı. `yetiştirilen`
  fotoğraflar saksı ve bahçe bitkileri; adları daha az denetlendi, yanlış olma ihtimalleri daha yüksek.
- **Tekrarlar:** aynı dosya ve aynı karenin çevrilmiş hali atıldı. Hazır setlerin bir bölümü aynı fotoğrafı döndürerek
  çoğaltmış, bunlar sayılmadı.
- **Ayrım:** eğitim, doğrulama ve test fotoğrafçıya göre bölündü, yani bir kişinin fotoğrafları iki tarafta birden yok.
  Hazır hastalık setlerinde fotoğrafçı bilgisi olmadığı için aynı yaprak ya da ardışık çekim birlikte tutuldu.
- **Telefon testi:** test ayrımındaki `yetiştirilen` fotoğraflar evde ve bahçede çekilmiş gündelik karelerdir.
  `--yalniz olcum` ile inen `etiketler.csv` içinde `kalite` sütunundan seçin. Modelin gerçek hayattaki başarısını en iyi bu gösterir.
- **Hastalık etkenleri:** `hastalık etkeni` (pas, külleme, mildiyö ...) ve `zararlı` türlerde ad etkene aittir, hangi bitkide olduğu yazmaz.

## Zayıf yanlar

- **Hastalıkların çoğu birkaç üründe:** 24 üründe hastalık etiketi var, geri kalan bitkilerde yalnız türün adı biliniyor. Maydanoz, marul, nane gibi mutfak bitkilerinde hastalık fotoğrafı yok.
- **En az örnekli durumlar:** guava pas (70), guava nokta leke (76), guava kanser (77), guava mumyalaşma (83), soğan mor leke (121), java eriği bakteriyel leke (147).
- **Laboratuvar fotoğrafı:** PlantVillage, mango, çay ve java eriği setleri düz zeminde tek yaprak. Bahçe fotoğrafında aynı başarıyı vermez.
- **Az örnekli türler:** 10.000 bitki türünün 30'dan az eğitim fotoğrafı var.
- **Türkçe adlar:** 6.398 türün Türkçe adı boş. `turler.csv` içinde ekip tamamlayabilir. Türkçe adları ve hastalık adlarını bir ziraat mühendisi gözden geçirmedi.
- **Bitkisiz kare:** gözle baktığımız 96 iNaturalist fotoğrafından birinde bitki yerine etiket kâğıdı vardı. Bunlar otomatik ayıklanmadı.
- **Atılanlar:** iNaturalist'ten 285 tekrar, 29 boş ya da bozuk fotoğraf; hazır setlerden 15.919 tekrar ya da çoğaltılmış kare.

## Repoda fotoğrafı olmayan kaynaklar

| Set | Neden | Nasıl alınır |
|---|---|---|
| PlantDoc (2.578) | Fotoğraflar internetten toplanmış, bazılarında stok sitesi damgası var | `git clone https://github.com/pratikkayal/PlantDoc-Dataset`, saha testi için |
| PlantWild | CC BY-NC-ND, değiştirilmiş hali paylaşılamaz | Yazarların sayfasından |
| JMuBEN kahve (58.549) | 128 piksellik, çoğaltılmış kareler | Alınmadı |
| DeepWeeds (17.509) | Robotun yere bakan kamerası, uygulamanın göreceği görüntüye benzemiyor | Alınmadı |
| Pirinç ve mısır derlemeleri (AgML) | Lisansı yazmıyor, içi başka setlerden | Alınmadı |
| Pl@ntNet-300K, LeafNet, PlantExpertVQA | Bu oturumun ağ ayarları zenodo.org ve huggingface.co adreslerine izin vermiyor | Adresler açılınca eklenebilir |
