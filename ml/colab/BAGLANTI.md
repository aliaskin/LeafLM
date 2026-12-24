# Claude'u Colab'a bağlama (isteğe bağlı)

Eğitim için gerekmez, defterler tarayıcıda da çalışır. Bağlarsan Mac'indeki Claude Code hücreleri senin yerine çalıştırır.
**API anahtarı istemez.** Google hesabınla tarayıcıda açık olan Colab'ı kullanır. Sohbetteki Claude'a değil, Mac'teki Claude
Code'a kurulur.

## Colab MCP (ücretsiz hesapta da bunu kullan)

Mac'te Terminal'i aç, sırayla yapıştır:

1. `uv` kur (Homebrew yoksa `pip3 install uv`):
   ```bash
   brew install uv
   ```
2. Google'ın aracını bir kez indir. Yardım yazısı çıkarsa tamam:
   ```bash
   uvx git+https://github.com/googlecolab/colab-mcp --help
   ```
3. Claude Code'a ekle:
   ```bash
   claude mcp add --scope user colab-mcp -- uvx git+https://github.com/googlecolab/colab-mcp
   ```
4. Colab'a Chrome'da giriş yap. LeafLM klasöründe `claude` yazıp şunu iste:
   > Colab'a bağlan. ml/colab/1_bitki_tanima.ipynb hücrelerini sırayla ekle ve çalıştır, KISI 1 olsun.
5. Claude tarayıcıda boş bir defter açar ve 60 saniye bekler, bağlantıya izin ver. O defterde **T4 GPU**'yu ve Drive iznini
   sen seçersin.

Mac açık, sekme de açık kalmalı. Bağlanmazsa Claude Code'da `/mcp` yazıp `colab-mcp` satırına bak.

## Colab CLI (Google AI aboneliği ya da işlem birimi varsa)

Terminalden ekran kartı açar, tarayıcıda defter gerekmez. Colab, ücretsiz kullanımda defter ekranını atlayan uzaktan kullanımı
kısıtlıyor ve Google bu aracın ücretsiz hesapta serbest olup olmadığını açıkça yazmıyor. Bu yüzden ücretsiz hesapta önermiyoruz.

```bash
uv tool install google-colab-cli
colab usage                      # kalan işlem birimin, ilk seferde Google girişi açılır
colab new -s leaflm --gpu T4
colab stop -s leaflm             # işin bitince mutlaka kapat, açık kaldıkça birim harcar
```

## Hangi parça ne veriyor

| Parça | Verdiği | Vermediği |
|---|---|---|
| Google AI aboneliği (ücretli) | Aylık Colab işlem birimi: Plus 50, Pro 200, Ultra 1.000 ya da 2.000 | Ücretsiz deneme süresinde Colab hakkı yok |
| Ücretsiz Colab | En fazla 12 saatlik oturum, ekran kartı garanti değil | Arka planda çalışma |
| Gemini API anahtarı | Gemini'ye soru sorma | Ekran kartı, eğitim gücü |
| Magnitude | Hazır modelleri kendi bilgisayarında çalıştırma | Model eğitme |
| Colab MCP | Claude Code'un Colab defterini kullanması | Fazladan ekran kartı süresi |

**Gemini'yi nerede kullanıyoruz:** kod yardımı, şüpheli etiketlere ikinci göz, bir insanın okuyup düzelttiği Türkçe metin.
**Nerede kullanmıyoruz:** dil modelini Gemini'nin cevaplarıyla eğitmek. Google'ın şartları, hizmetleriyle yarışan model
geliştirmeyi yasaklıyor. Ücretsiz anahtarla gönderilenleri Google kullanabilir, kişisel fotoğraf göndermeyin. Kullanıcı 18
yaşından büyük olmalı.

Kaynaklar (24 Aralık 2026'da bakıldı): [Colab MCP](https://github.com/googlecolab/colab-mcp),
[Colab CLI](https://github.com/googlecolab/google-colab-cli), [Colab SSS](https://research.google.com/colaboratory/faq.html),
[Google AI planları](https://one.google.com/about/google-ai-plans/), [Gemini API şartları](https://ai.google.dev/gemini-api/terms),
[Magnitude](https://github.com/magnitudedev/magnitude).
