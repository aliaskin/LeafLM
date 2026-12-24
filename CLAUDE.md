# Leaf LM: ortak kurallar

Bu dosyayı bu repoda çalışan her Claude okur. Üç kişi, üç ayrı Claude, tek proje.
Kiminle çalıştığını bilmiyorsan önce sor: **Ali, Emin ya da Steve**. Sonra onun dosyasını oku: `docs/gorevler/ali.md`, `emin.md` ya da `steve.md`.

## Proje

Telefon kamerasıyla ya da fotoğrafla bitkinin adını ve yaprağındaki hastalığı söyleyen web uygulaması. Üniversite bitirme projesi.
Site: https://leaflm.vercel.app. Kurulum ve ölçümler `README.md` içinde.

Değişmeyen kararlar:
- Yalnız bitkiler, mantar yok.
- Fotoğraftan asla "yenir" denmez. Yeme bilgisi yalnız `web/data/hastaliklar.json` içindeki kaynaklı metinden gelir.
- Tahmini kendi çalıştırdığımız modeller yapar. Dış yapay zekâ servisi uygulamaya bağlanmaz.
- Emin değilse "Emin değilim" der. Eşikleri düşürmek ölçüm ister.
- Kısa cevap önde, ayrıntı "Daha fazla bilgi al" altında. Sitedeki yazılar Türkçe.
- Fotoğraf cihazdan yalnız kullanıcı açıkça izin verirse çıkar.
- Büyük model kullanıcının cihazını yavaşlatmaz. Siteye konacak model dosyası 25 MB'ın altında kalır.

## Kim neye dokunur

| Klasör ya da dosya | Sahibi |
|---|---|
| `ml/` (`ml/llm/` dışında), `veri/` (`veri/veritabani/` dışında), `web/models/`, `web/data/` (`hastaliklar.json` metinleri dışında), `web/js/tani.js`, `karar.js`, `isci.js`, `tests/karar.test.mjs`, `docs/VERI_VE_LISANSLAR.md` | Ali |
| `api/`, `tests/test_api.py`, `requirements*.txt`, `ml/llm/`, `veri/veritabani/`, `docs/API.md`, `web/data/hastaliklar.json` metinleri | Emin |
| `web/index.html`, `web/style.css`, `web/js/app.js`, `sayfa.js`, `kart.js`, `gecmis.js`, `ogren.js`, `web/img/`, `web/fonts/`, `saha/`, arayüz testleri | Steve |
| `CLAUDE.md`, `README.md`, `vercel.json`, `package.json`, `.gitignore`, `docs/gorevler/` | Ortak, ayrı ve küçük pull request ile |

`README.md` içindeki tabloyla çelişirse bu tablo geçerlidir. Başkasının dosyasında değişiklik gerekiyorsa konu (issue) aç, kendin değiştirme.

Bozulmaması gereken bağlar:
- `web/data/hastaliklar.json` içindeki `siniflar` ve `web/data/turler.json` sırası modelin çıktısıyla aynıdır.
- Karar kuralları yalnız `web/js/karar.js` içindedir. Ekran kodu modele yalnız `tani.js` üzerinden ulaşır.
- Sunucu ile ekranın anlaşması `docs/API.md` dosyasıdır (Emin ilk uçla birlikte yazar). Uç değişirse önce o dosya değişir.

## Çalışma düzeni

1. Güncel `main`den dal aç: `ali/...`, `emin/...`, `steve/...`. Her iş ayrı dal, küçük pull request.
2. `main`e doğrudan gönderme. `main`e giren her şey canlı siteye çıkar.
3. Göndermeden önce `npm test` ve `python -m pytest`. Testi geçirmek için test silme ya da atlama.
4. Pull request'te üç şey yazar: ne değişti, nasıl denendi, ne denenmedi. Ekran değiştiyse ekran görüntüsü.
5. Ekipten başka biri bakar, birleştirme kararını insan verir.
6. İş bitince kendi görev dosyandaki kutuyu aynı pull request'te işaretle.
7. Ölçmediğin sayıyı yazma, denemediğin şeye "çalışıyor" deme.

## Önce insana sor

Pull request birleştirmek, para isteyen her şey, hesap açmak ve şart kabul etmek (insan kendisi yapar), dal ya da veri silmek, `git push --force`, başkasının klasörü, kullanıcıdan yeni bilgi toplamak.

## Anahtar, veri, lisans

- Parola ve API anahtarı koda, repoya, konuya, pull request'e ve sohbete yazılmaz. Herkes kendi anahtarını kendi Colab Secrets bölümünde ya da kendi `.env` dosyasında tutar. Yayındaki anahtarlar yalnız Vercel ayarlarında durur.
- Yanlışlıkla gönderilen anahtar silinmiş sayılmaz: hemen iptal edilir, yenisi alınır.
- Her yeni veri kaynağının lisansı `docs/VERI_VE_LISANSLAR.md` içine yazılır. Lisansı belli olmayan veri kullanılmaz.
- `saha/` listesindeki fotoğraflar yalnız ölçüm içindir, **hiçbir zaman eğitime girmez**.
- Dil modeli Gemini, ChatGPT ya da Claude cevaplarıyla eğitilmez. Türkçe soru ve cevapları insan yazar.
- Repoya yüz, plaka, ev adresi, öğrenci numarası gibi kişisel bilgi girmez.
