# Büyük modeli telefonu yormadan kullanmak

**Öneri:** Kamerada küçük model kalsın, büyük modeller onu Colab'da eğitsin. Küçük model emin değilse ve kişi izin verirse
**tek fotoğraf** sunucudaki büyük görüntü modeline sorulsun. Dil modeli bilgi kartlarını önceden yazsın, canlı soru ikinci aşama olsun.

| Katman | Nerede | Ne zaman | Telefona yükü |
|---|---|---|---|
| Küçük model, büyüklerin öğrencisi | Telefon | Sürekli | Şimdiki kadar ya da daha az |
| Büyük görüntü modeli | Sunucu | Kişi "Büyük modele sor" deyip izin verince | Bir fotoğraf göndermek |
| Dil modeli | Colab, sonra kendi model sunucumuz | Kartlar önceden, soru istenince | Yok |

Bu dalda ilk iki satırın kodu var. **Büyük model varsayılan kapalı**, kapalıyken sitede yeni düğme çıkmaz ve fotoğraf cihazdan çıkmaz.

## Neden

Aynı bilgisayarda (Intel Xeon 2,1 GHz, tek iş parçacığı) bir kareye bakma süresi. Tarayıcı sütunu, sitenin kullandığı ONNX Runtime Web
1.31.1'in Node 22 içinde çalışmasıdır. **Gerçek telefon ve gerçek tarayıcı ölçülmedi.** Hız için rastgele ağırlık kullanıldı, sitedeki iki model gerçek.

| Model | Ağırlık sayısı | Dosya | Tarayıcı motoru | Tarayıcıda ek bellek | Sunucu | Sunucuda bellek |
|---|---|---|---|---|---|---|
| Sitedeki hastalık + tür modeli | | 6,1 + 5,2 MB | 35 + 74 ms | 277 + 157 MB | | |
| MobileNetV3-L (telefon adayı) | 5,5 M | 22 MB | 36 ms | 237 MB | 5 ms | 108 MB |
| ConvNeXt-Tiny (Colab'daki `k1-buyuk`) | 28,6 M | 114 MB, 8 bit 34 MB | 467, 8 bit 325 ms | 578, 8 bit 249 MB | 79, 8 bit 35 ms | 268, 8 bit 142 MB |
| EfficientNetV2-S (`k2-buyuk`) | 21,5 M | 85 MB | 316 ms | 629 MB | 48 ms | 226 MB |
| ConvNeXt-Large | 198 M | 790 MB, 8 bit 221 MB | ölçülmedi | ölçülmedi | 566, 8 bit 154 ms | 1.313, 8 bit 489 MB |
| ViT-Large/14 | 304 M | 1.216 MB, 8 bit 307 MB | 8 bit 4.129 ms | 8 bit 1.244 MB | 1.800, 8 bit 303 ms | 1.677, 8 bit 516 MB |

300 milyonluk model 8 bite indirilince sunucuda 0,3 saniye, tarayıcıda 4 saniye ve 1,2 GB bellek istiyor. Telefon bu bilgisayardan yavaş olabilir.
Sunucu işlemcisinde 8 bit hızlandırması vardı, Vercel'de süre farklı çıkabilir. 8 bite indirmenin doğruluğa etkisini her yeni modelde yeniden ölçün.

### Büyük model gerçekten daha mı doğru?

Evet, özellikle bitkinin adında. İnternetten toplanmış aynı 236 PlantDoc test fotoğrafıyla:

| | Bitkinin adı doğru | Bitki ve hastalık birlikte doğru |
|---|---|---|
| Sitedeki küçük hastalık modeli | %84,7 | %69,9 |
| Büyük deneme modeli, 8 bit, gerçek sunucu ucundan | %93,6 | %75,0 |

Bitki adındaki yaklaşık 10 puanlık fark kesin (%95 aralık 5,5 ile 14 puan). Hastalıktaki 5 puan **henüz kesin değil** (eksi 1 ile artı 11 puan), test küçük.
Küçük modelin %60'tan az emin olduğu 68 fotoğrafta küçük model %40, büyük model %60 doğru. Yani "emin değilse büyüğe sor" doğru yerden yararlanıyor, ama büyük model de yanılıyor.

Deneme modeli hazır ConvNeXt-Large'dır (198 M ağırlık, Meta, 21 bin sınıflı ImageNet ile önceden eğitilmiş). Gövdesine dokunulmadı, üstüne 2.342 PlantDoc eğitim fotoğrafıyla
tek katman eğitildi. 28 sınıf bilir, siteye konacak model değildir. Tamamı Colab'da eğitilirse sonuç değişir. 8 bite indirmek doğruluğu belirgin düşürmedi (tam modelde %94,1 ve %75,0).
Sunucu ucu tek iş parçacığında: ilk soru 1,3 saniye, sonrakiler ortanca 0,5 saniye, bellek 444 MB, gönderilen fotoğraf ortanca 69 KB.
Sitenin kendi ölçümü %86,4 ve %71,2, fark fotoğraf kırpmasından olabilir.

### Elenen yollar

- **Büyük modeli telefona indirmek:** yukarıdaki süre ve bellek yüzünden olmaz. Parça parça indirmek yalnız indirmeyi yumuşatır, belleği azaltmaz.
- **WebGPU:** yeni telefonlarda hızlı olabilir ama ayrıca 28 MB program ister ve her telefonda yok. Ölçüm sayfasının 3. düğmesi bunu gösterecek, sonuç gelmeden eklemeyin.
- **Çok iş parçacığı:** birkaç çekirdeği birden ısıtır, ayrıca siteye özel güvenlik başlıkları ister. Denenmedi.
- **Büyük modelin özelliklerini telefonda aramak:** sorulan fotoğrafın özelliğini yine büyük model çıkarır, yani telefonun işi azalmaz. Sunucuda, az fotoğraflı yeni bitkiler için sonra denenebilir.
- **Colab'ı sunucu yapmak:** oturum kapanır, sürekli hizmet için değildir.

## Sunucu seçenekleri

Resmi sayfalara 24 Aralık 2026'da bakıldı (* işaretli iki sayfanın elimdeki kopyası 27 Ekim tarihli). Hiçbirinde hesap açılmadı, para harcanmadı.

| Yer | Ücretsiz sınır | Bize uygun mu |
|---|---|---|
| [Vercel Hobby](https://vercel.com/docs/functions/limitations) (şimdiki yer) | 2 GB bellek, 1 işlemci, Python paketi 500 MB, istek 4,5 MB, [ayda 4 işlemci saati](https://vercel.com/docs/functions/usage-and-pricing) | **Görüntü modeli için ilk tercih.** Kitaplıklar yaklaşık 180 MB, modele 300 MB kadar yer kalıyor. Dil modeline yetmez |
| [Hugging Face ZeroGPU](https://huggingface.co/docs/hub/en/spaces-zerogpu) | Ücretsiz hesap 2 alan açar (hesap 30 günden eski olmalı), yalnız Gradio. Günlük kart süresi girişsiz 2, ücretsiz hesapla 5 dakika | **Dil modelinin ilk denemesi için.** Süre az, sunum ve deneme içindir |
| [Hugging Face Docker alanı](https://huggingface.co/docs/hub/en/spaces-overview) | Artık ücretli plan istiyor ([PRO ayda 9 dolar](https://huggingface.co/pro)) | Gerekirse. 2 işlemci, 16 GB, 48 saat boş kalınca uyur |
| [Modal](https://modal.com/pricing) | Ayda 30 dolar kredi. T4 kart saniyesi 0,00015 dolar | Yedek dil modeli yeri. Yalnız kart sayılırsa ayda yaklaşık 55 saat. Kart isteyip istemediğini sayfa yazmıyor |
| [Google Cloud Run](https://cloud.google.com/run/pricing)* | Ayda 180.000 işlemci saniyesi, 360.000 GB saniyesi | Vercel yetmezse. Ödeme hesabı gerekip gerekmediğine bakmadım |
| [Azure for Students](https://azure.microsoft.com/en-us/free/students)* | 12 ay için 100 dolar, kart istemiyor, okul e-postası istiyor | Yedek |

**Vercel'de dikkat:** aylık sınır aşılırsa [bütün site durabilir](https://vercel.com/docs/functions/usage-and-pricing#what-happens-when-a-hobby-team-exceeds-its-fluid-compute-allowance).
Fotoğraf başına 1 işlemci saniyesi sayarsak 4 saat yaklaşık 14 bin fotoğraf eder. Koddaki günlük sınır (`LEAFLM_BUYUK_SINIR`, varsayılan 500)
yalnız **tek sunucu kopyasını** sayar, Vercel aynı anda birkaç kopya açabilir. Herkese açmadan önce Vercel güvenlik duvarına `/api/buyuk` için istek sınırı da konmalı.

**Dil modeli:** Qwen3-VL-2B boyunda bir model (rastgele ağırlık) iki işlemci iş parçacığında saniyede yaklaşık 6 jeton yazdı, 5,6 GB bellek
kullandı. 150 jetonluk cevap 25 saniye sürer, bu yüzden ekran kartı gerekiyor. Yaygın sorular önceden yazılıp insan onayından geçerse kullanıcı beklemez.

## Bu dalda ne var

| Dosya | İşi |
|---|---|
| `api/buyuk.py`, `api/index.py` | `POST /api/buyuk`. İzin başlığı yoksa ya da başka siteden gelirse reddeder. Fotoğrafı diske ve günlüğe yazmaz. `GET /api/durum` içinde `buyuk` alanı |
| `web/js/buyuk.js` | "Emin değilim" kartına "Büyük modele sor" düğmesi. **Her seferinde** izin sorar. Fotoğrafı 640 piksele küçültür, konum bilgisi gitmez. Açılınca gizlilik cümlesini "sen izin vermedikçe" diye değiştirir |
| `web/js/tempo.js` | Kamerada ararken hızlı, ad bulununca seyrek bakar, görüntü aynıysa modeli hiç çalıştırmaz |
| `web/olcum/` | Telefonda hız ölçüm sayfası |
| `ml/yapay_model.py` | Ölçüm sayfasındaki 0,1 MB'lık yapay büyük modeli üretir (gerçek model kadar çalışır, hiçbir şey tanımaz) |

`tempo.js` hesabı: bu bilgisayardaki 109 ms ile, ad bulunup görüntü değişmeyince model saniyede 4,4 kez yerine 4 saniyede bir çalışır.
Kamera oynarken en çok dört işten biri kadar çalışır. Yani büyük model hiç açılmasa da telefon daha az yorulur. Gerçek kameradaki etkisi ölçülmedi.

### `POST /api/buyuk`

İstek: gövde JPEG, PNG ya da WebP (en çok 1,5 MB), başlık `X-Leaflm-Izin: evet`. Cevap:

```json
{"adaylar": [{"sinif": "Tomato___Late_blight", "p": 0.91}], "surum": "k1-buyuk", "yukleme_ms": 0, "ms": 160}
```

Hatalar: 403 izin yok, 413 büyük, 422 açılamadı, 429 günlük sınır, 503 kapalı.

## Emin: buradan devam

1. **Modeli al.** Hemen denemek için Ali'den `buyuk-model/deneme` klasörünü iste (220 MB). Asıl model için Colab'daki `egit.py` klasöründen `model.onnx` ve `sonuc.json` yeter, `api/buyuk.py` ikisini olduğu gibi okur (`image` girer, `prob` çıkar).
2. **Yerelde aç:** `LEAFLM_BUYUK_MODEL=/yol/k1-buyuk uvicorn api.index:app --port 8000`
3. **Vercel'e koy.** 100 MB'ın altındaki model `sunucu/model/` klasörüne girip repoyla yayına çıkabilir (`LEAFLM_BUYUK_MODEL=sunucu/model`). GitHub daha büyük dosyayı almaz.
   Büyüğü için `LEAFLM_BUYUK_ADRES` ve `LEAFLM_BUYUK_SHA` var: sunucu uyandığında modeli indirir ve doğrular. Vercel Blob ayda
   [10 GB aktarım](https://vercel.com/docs/vercel-blob/usage-and-pricing) veriyor, 221 MB model için ayda en çok 45 uyanma eder. Bu yüzden önce 100 MB altını deneyin.
   Ayarı değiştirince yeniden yayınla. Site açık ya da kapalı bilgisini en çok 5 dakika gecikmeyle görür.
4. **Ölç:** Vercel'de ilk soru, sonraki sorular ve bellek. `veri/` ana dala girince `vercel.json` içindeki `excludeFiles` listesine eklenmeli, yoksa paketi büyütür.
5. **Dil modeli** ayrı sunucuda durur, `api/llm.py` ona bağlanır. İlk yer önerisi ZeroGPU.

Ali: ayarları Vercel'e yalnız proje sahibi girer. **Açmadan önce ekip karar versin**, çünkü "Fotoğrafın cihazından çıkmaz" sözü değişiyor.

## Steve: telefonda ölçüm

1. Dal birleşince telefonda `leaflm.vercel.app/olcum/` aç. Önce denemek için bilgisayarda `python3 -m http.server 8000 -d web`, telefonda aynı Wi-Fi'den `http://BİLGİSAYARIN-IP'Sİ:8000/olcum/`. Bu yolda 3. düğme ve kopyalama çalışmayabilir.
2. Üç düğmeye sırayla bas, sonucu telefonun modeliyle `saha/` altına yaz. Sayfa kapanırsa onu da yaz.
3. En az bir eski ya da ucuz Android ve bir iPhone. "son 10 sn / ilk 10 sn" 1,3'ü geçiyorsa telefon ısınıp yavaşlıyor demektir.
4. Asıl sitede kamerayı 3 dakika açık tut, pil yüzdesini ve ısınmayı bu daldan önce ve sonra yaz.

Karar kuralı önerisi: iki model birlikte en ucuz telefonda 400 ms'yi geçiyorsa küçük model daha da küçülmeli.

## Denenmeyen

- Gerçek telefon, gerçek tarayıcıda izin ekranı ve kamera. Kod testleri geçiyor.
- Vercel'de büyük modelle çalışma. Önizleme derlemesi kitaplıklarla hatasız bitti, uç orada çağrılmadı.
- Colab'da baştan sona eğitilmiş büyük model, henüz yok.
- Büyük modelin 14 ürün dışındaki bitkilerde başarısı.
