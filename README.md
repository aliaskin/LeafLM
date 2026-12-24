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

- 14 ürünün yaprağını ve 26 hastalık ya da zararı **kendi eğittiğimiz modelle** tanır.
- 2.101 bitki türünü **Google'ın hazır, açık modeliyle** adlandırır. Bunların hastalıklarını bilmez.
- Maydanoz iki listede de yok. Kamerayla 10 kare göstererek öğretilebilir, örnekler o cihazda kalır.
- Eğitilmediği bitkilerde yanılabilir; eşikler bunu azaltacak şekilde yüksek tutuldu. Emin değilse "Emin değilim" der. Portakal ve kabakta sağlıklı yaprak verisi olmadığı için hastalık söylemez.
- "Daha fazla bilgi al" altındaki metinler hazır yazılmıştır, kaynağı olanlarda bağlantı var. Dil modeli henüz bağlı değil.
- Mantar kapsam dışı.

## Ölçümler

<!--OLCUM-->
Eğitimde kullanılmayan fotoğraflarla:

| | Laboratuvar (PlantVillage) | İnternetten toplanmış fotoğraflar (PlantDoc) |
|---|---|---|
| Fotoğraf | 1100 | 236 |
| Bitki ve hastalık birlikte doğru | %98,4 | %71,2 |
| Bitkinin adı doğru | %99,8 | %86,4 |
| Uygulama bir durum söylediğinde doğru | %98,8 (926 fotoğraf) | %82,2 (107 fotoğraf) |

PlantDoc testi küçük (236 fotoğraf), bu yüzden birkaç puanlık oynama normaldir.
<!--/OLCUM-->

Ayrıntılar `web/data/olcum.json` içinde.

## Klasörler ve üç kişilik iş bölümü

| Alan | Klasör | Sıradaki işler |
|---|---|---|
| Veri ve model | `ml/`, `web/models/`, `docs/` | Colab GPU'da daha büyük eğitim, maydanoz ve ev bitkisi fotoğrafları, saha testi |
| Sunucu ve dil modeli | `api/`, `web/data/*.json` | `api/llm.py` içine açık dil modeli, `api/depo.py` için veritabanı, bilgi kartlarının kaynakları |
| Arayüz ve saha denemesi | `web/` | Kamera deneyimi, soru sorma ekranı, telefonlarda deneme, örnek onaylama |

Birbirini bekletmemek için sözleşmeler sabit: modellerin çıktı sırası `web/data/hastaliklar.json` ve
`web/data/turler.json` ile aynıdır, karar kuralları yalnız `web/js/karar.js` içindedir.

### Arayüz dosyaları

| Dosya | İşi |
|---|---|
| `web/js/tani.js` | Modeli ve veri dosyalarını bilen tek yer. **Model değişince yalnız bu dosya, `isci.js` ve `karar.js` değişir** |
| `web/js/app.js` | Kamera, fotoğraf, öğretme, son bakılanlar |
| `web/js/sayfa.js` | Aracın altındaki bölümler. Sayılar ve listeler `tani.js` üzerinden veri dosyalarından gelir |
| `web/js/kart.js` | Sonuç kartı ve yaprak çizimleri |
| `web/js/gecmis.js` | Son bakılanlar, cihazda durur |

24 Aralık'taki yeni tasarımdan önceki sürüm `tasarim-oncesi` etiketinde.

## Test

```bash
npm test               # karar kuralları (Node 22+)
python -m pytest       # sunucu
```

## Çalışma düzeni

Her iş için ayrı dal aç, pull request ile `main`e al, bir kişi baksın. Anahtar ve parola repoya girmez.

Veri kaynakları ve lisanslar: [docs/VERI_VE_LISANSLAR.md](docs/VERI_VE_LISANSLAR.md) · Model eğitimi: [ml/README.md](ml/README.md)
