# Leaf LM

Kamerayı bitkiye tut, adını ve yaprağındaki hastalık belirtisini söylesin. Üniversite bitirme projesi.

Tanıma tarayıcının içinde çalışır: fotoğraf cihazdan çıkmaz, sonuç bir saniyenin altında gelir.

## Çalıştır

Yalnız arayüz (Python 3 yeter):

```bash
python3 -m http.server 8000 -d web
```

Sunucuyla birlikte:

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn api.index:app --reload --port 8000
```

`http://localhost:8000` adresini aç. Kamera `localhost` dışında yalnız `https` adresinde çalışır.

## Ne yapar, ne yapmaz

- 115 bitkinin adını **kendi eğittiğimiz modelle** söyler: mutfak otları, sebzeler, meyveler, ev ve bahçe bitkileri.
- Bunlardan 14 üründe yaprağa bakıp 26 hastalık ya da zararı da arar (ikinci, yine kendi modelimiz). Portakal ve kabakta sağlıklı yaprak verisi olmadığı için hastalık söylemez.
- Emin değilse "Emin değilim" der. Çok benzeyen iki bitkide ikisini birden yazar: "Maydanoz ya da kereviz olabilir".
- Listede olmayan bitkilerde susmaya çalışır ama yanılabilir (oranı aşağıda). Kamerayla 10 kare göstererek yeni bitki öğretilebilir, örnekler o cihazda kalır.
- "Daha fazla bilgi al" altındaki metinler hazır yazılmıştır, kaynağı olanlarda bağlantı var. Dil modeli henüz bağlı değil.
- Mantar kapsam dışı.

## Ölçümler

<!--OLCUM-->
Eğitimde kullanılmayan fotoğraflarla.

**Bitkinin adı** (115 bitki, 10335 test fotoğrafı: iNaturalist, Open Images, telefonla çekilmiş market fotoğrafları)

- Fotoğrafların %53,1 kadarında tek ad söyledi, söylediği adların %95,2 kadarı doğru.
- Listede olmayan 795 bitki fotoğrafının %7,4 kadarına yanlışlıkla ad verdi.
- Bitki olmayan 724 fotoğrafın %2,1 kadarına ad verdi, neredeyse hepsi mantar ve zencefil.

**Yaprağın durumu** (14 ürün)

| | Laboratuvar (PlantVillage) | İnternetten toplanmış fotoğraflar (PlantDoc) |
|---|---|---|
| Fotoğraf | 1100 | 236 |
| Bitki ve hastalık birlikte doğru | %98,4 | %71,2 |
| Bitkinin adı doğru | %99,8 | %86,4 |
| Uygulamanın söylediği ad doğru | %100,0 (463 fotoğraf) | %95,0 (159 fotoğraf) |
| Uygulama bir durum söylediğinde doğru | %98,8 (430 fotoğraf) | %84,6 (130 fotoğraf) |

PlantDoc testi küçük (236 fotoğraf), bu yüzden birkaç puanlık oynama normaldir.
<!--/OLCUM-->

Ayrıntılar `web/data/olcum.json` içinde.

## Klasörler ve üç kişilik iş bölümü

| Alan | Klasör | Sıradaki işler |
|---|---|---|
| Veri ve model | `ml/`, `web/models/`, `docs/` | Colab GPU'da daha büyük eğitim, daha çok bitki, saha testi |
| Sunucu ve dil modeli | `api/`, `web/data/*.json` | `api/llm.py` içine açık dil modeli, `api/depo.py` için veritabanı, bilgi kartlarının kaynakları |
| Arayüz ve saha denemesi | `web/` | Kamera deneyimi, soru sorma ekranı, telefonlarda deneme, örnek onaylama |

Birbirini bekletmemek için sözleşmeler sabit: modellerin çıktı sırası `web/data/hastaliklar.json` (`siniflar`) ve
`web/data/bitkiler.json` (`siralama`) ile aynıdır, karar kuralları yalnız `web/js/karar.js` içindedir.

### Arayüz dosyaları

| Dosya | İşi |
|---|---|
| `web/js/tani.js` | Modeli ve veri dosyalarını bilen tek yer. **Model değişince yalnız bu dosya, `isci.js` ve `karar.js` değişir** |
| `web/js/app.js` | Kamera, fotoğraf, öğretme, son bakılanlar |
| `web/js/sayfa.js` | Aracın altındaki bölümler. Sayılar ve listeler `tani.js` üzerinden veri dosyalarından gelir |
| `web/js/kart.js` | Sonuç kartı ve yaprak çizimleri |
| `web/js/gecmis.js` | Son bakılanlar, cihazda durur |

24 Aralık'taki yeni tasarımdan önceki sürüm `tasarim-oncesi` dalında.

## Test

```bash
npm test               # karar kuralları (Node 22+)
python -m pytest       # sunucu
```

## Çalışma düzeni

Her iş için ayrı dal aç, pull request ile `main`e al, bir kişi baksın. Anahtar ve parola repoya girmez.

Veri kaynakları ve lisanslar: [docs/VERI_VE_LISANSLAR.md](docs/VERI_VE_LISANSLAR.md) · Model eğitimi: [ml/README.md](ml/README.md)
