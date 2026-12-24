# Leaf LM veri seti

**2.090.116 tekil fotoğraf, 27.581 bitki türü (499 familya), 28 üründe 111 hastalık, zararlı ve eksiklik durumu.**

| Bölüm | Fotoğraf | Kapsam |
|---|---|---|
| Bitki türleri (iNaturalist) | 1.807.616 | 27.581 tür, 518 türün kendi Türkçe adı, 7.664 türün cins adı var |
| Yapraktaki hastalık etkenleri ve zararlılar (iNaturalist) | 139.575 | 661 etken (pas, külleme, mildiyö, leke ...), 1193 zararlı |
| Hazır hastalık setleri | 121.679 | 28 ürün; 96.934 hastalıklı, 24.745 sağlıklı yaprak |
| Market, ev ve "bitki değil" örnekleri | 15.894 | Open Images ve Grocery Store |

Ayrım: 1.779.996 eğitim, 112.708 doğrulama, 197.412 test. 3.500 test fotoğrafı saksı ve bahçe bitkisidir.
Lisans: %72'i ticari kullanıma da açık (CC0, CC BY, CC BY-SA, MIT, Apache), 589.573 fotoğraf CC BY-NC.

## İndir

Colab'da ya da bilgisayarda aynı komut. Yarıda kalırsa yeniden çalıştırın, kaldığı yerden sürer.

```bash
pip install pandas pyarrow requests pillow
python veri/indir.py --hedef leaf_veri --katman 1
```

| Seçenek | Ne yapar |
|---|---|
| `--en-cok 200` | Hızlı deneme: rastgele 200 fotoğraf |
| `--katman 1` ... `4` | 1: 590.612 fotoğraf, yaklaşık 29 GB; 2: 835.296 fotoğraf, yaklaşık 41 GB; 3: 1.343.901 fotoğraf, yaklaşık 66 GB; 4: 2.090.116 fotoğraf, yaklaşık 103 GB (her katman öncekileri de içerir) |
| `--yalniz bitki`, `hastalik`, `olcum` | Yalnız tür fotoğrafları, yalnız hastalık ve zararlılar, yalnız test ve doğrulama |
| `--serbest` | Ticari kullanıma da izin veren lisanslar |
| `--tur "maydanoz, Lactuca sativa"` | Yalnız bu bitkiler (Türkçe ya da bilimsel ad) |

Sonuç `leaf_veri/etiketler.csv`: dosya, bilimsel ad, Türkçe ad, familya, kategori, durum, ayrım, kalite, lisans, yazar, sayfa.

Paketler reponun Releases bölümüne konduysa oradan, konmadıysa fotoğrafların açık kaynağından iner. Repo özelken
Releases'tan indirmek için `GITHUB_TOKEN` ortam değişkeni gerekir.

## Eğitim listesi

`fotograflar.csv.gz` Colab defterlerinin kendiliğinden kullandığı listedir (`kimlik, sinif, ayrim, adres` ve kaynak bilgisi). İçinde 400.740 fotoğraf ve 2.169 bitki türü var, tür başına ortanca 162, en az 154 eğitim fotoğrafı.
Sınıf adı bilimsel addır, Türkçesi `turkce` sütununda. İki özel sınıf var: `_bilinmeyen` listede olmayan bitkiler,
`_bitki_degil` bitki olmayan kareler. Bunlar modelin bilmediği şeye ad takmaması içindir.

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
  Katman 1, insanların en çok yetiştirdiği ve en çok gözlemlediği 10 bin türdür. Katman 2 bunların en yaygın 2 binine ve
  Türkçe adını elle yazdığımız sofra, ev ve bahçe bitkilerine daha çok fotoğraf ekler. Katman 3 kalan türleri, katman 4 herkese biraz daha derinlik getirir.
- **Etiketin güvenilirliği:** `onaylı` fotoğrafların adını iNaturalist'te en az iki kişi doğruladı. `yetiştirilen`
  fotoğraflar saksı ve bahçe bitkileri; adları daha az denetlendi, yanlış olma ihtimalleri daha yüksek.
- **Tekrarlar:** aynı dosya ve aynı karenin çevrilmiş hali atıldı. Hazır setlerin bir bölümü aynı fotoğrafı döndürerek
  çoğaltmış, bunlar sayılmadı.
- **Ayrım:** eğitim, doğrulama ve test fotoğrafçıya göre bölündü, yani bir kişinin fotoğrafları iki tarafta birden yok.
  Hazır hastalık setlerinde fotoğrafçı bilgisi olmadığı için aynı yaprak ya da ardışık çekim birlikte tutuldu.
- **Telefon testi:** test ayrımındaki `yetiştirilen` fotoğraflar evde ve bahçede çekilmiş gündelik karelerdir.
  `--yalniz olcum` ile inen `etiketler.csv` içinde `kalite` sütunundan seçin. Modelin gerçek hayattaki başarısını en iyi bu gösterir.
- **Hastalık etkenleri:** `hastalık etkeni` (pas, külleme, mildiyö ...) ve `zararlı` türlerde ad etkene aittir. 133 etken için en sık görüldüğü bitki (84 bitki) ve Türkçe hastalık adı da yazılıdır (40.356 fotoğraf).
  Eşleme `kaynak/etkenler.txt` içinde, elle yazıldı. `özgü` etkende bitki bellidir; `sık` olanda etken yakın akrabalarda da görülür,
  fotoğraftaki bitki başka olabilir. Bunların bir bölümü `onay bekleyen` gözlemlerdir, yani adını ikinci bir kişi doğrulamadı;
  bunlar yalnız eğitim ayrımındadır.

## Zayıf yanlar

- **Hastalıkların çoğu birkaç üründe:** 26 üründe bitki ve hastalık etiketi birlikte var. Marul, fesleğen, nane, sarımsak gibi bitkilerde hastalık fotoğrafları etken üzerinden geliyor ve az. Maydanoz için yok.
- **En az örnekli durumlar:** ayçiçeği kurşuni küf (67), guava pas (70), guava nokta leke (76), guava kanser (77), guava mumyalaşma (83), ayçiçeği mildiyö (100).
- **Laboratuvar fotoğrafı:** PlantVillage, mango, çay ve java eriği setleri düz zeminde tek yaprak. Bahçe fotoğrafında aynı başarıyı vermez.
- **Tür başına derinlik:** her bitki türünde en az 30 eğitim fotoğrafı var, bu geniş ama derin değil.
- **Türkçe adlar:** 19.399 türün Türkçe adı boş. `turler.csv` içinde ekip tamamlayabilir. Türkçe adları ve hastalık adlarını bir ziraat mühendisi gözden geçirmedi.
- **Bitkisiz kare:** gözle baktığımız 96 iNaturalist fotoğrafından birinde bitki yerine etiket kâğıdı vardı. Hastalık etkenlerinde mikroskop görüntüleri de var. Bunlar otomatik ayıklanmadı.
- **Atılanlar:** iNaturalist'ten 2.766 tekrar, 128 boş ya da bozuk fotoğraf; hazır setlerden 27.633 tekrar ya da çoğaltılmış kare.

## Repoda fotoğrafı olmayan kaynaklar

| Set | Neden | Nasıl alınır |
|---|---|---|
| PlantDoc (2.578) | Fotoğraflar internetten toplanmış, bazılarında stok sitesi damgası var | `git clone https://github.com/pratikkayal/PlantDoc-Dataset`, saha testi için |
| PlantWild | CC BY-NC-ND, değiştirilmiş hali paylaşılamaz | Yazarların sayfasından |
| JMuBEN kahve (58.549) | 128 piksellik, çoğaltılmış kareler | Alınmadı |
| DeepWeeds (17.509) | Robotun yere bakan kamerası, uygulamanın göreceği görüntüye benzemiyor | Alınmadı |
| Pirinç ve mısır derlemeleri (AgML) | Lisansı yazmıyor, içi başka setlerden | Alınmadı |
| Pl@ntNet-300K, LeafNet, PlantExpertVQA | Bu oturumun ağ ayarları zenodo.org ve huggingface.co adreslerine izin vermiyor | Adresler açılınca eklenebilir |
