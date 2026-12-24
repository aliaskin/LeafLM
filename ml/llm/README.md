# Dil modelinin eğitimi

`leaflm_llm_egitim.ipynb`: Qwen3-VL-2B'yi PlantExpertVQA'nın bitki hastalığı fotoğrafları ve soru-cevaplarıyla eğitir (LoRA).

1. Colab'da **Dosya > Not defterini yükle** ile aç, çalışma zamanını **T4 GPU** yap.
2. `DENEME = True` ile hücreleri sırayla çalıştır. Amaç akışın bittiğini görmek, sayıları önemli değil.
3. `DENEME = False` yapıp yeniden başlat: 500 eğitim, 100 test fotoğrafı.
4. İnen zip dosyasındaki `sonuc.json` ve `cevaplar_*.csv` rapora girer. `leaflm_lora` klasörü eğittiğimiz parça.

Yedek model için ilk hücredeki `MODEL_ADI` satırını `"Qwen/Qwen3.5-2B"` yap, başka bir şey değişmez.

**Denenen:** Her iki model ailesinin küçük, rastgele kopyalarıyla ve uydurma fotoğraflarla bütün hücreler işlemcide
çalıştı. Eğitim hatası düştü, test cevapları düzeldi, Qwen3-VL ailesinde ara kayıttan devam etti.

**Denenmeyen:** Colab, T4 ekran kartı, gerçek model ağırlıkları, gerçek verinin indirilmesi ve eğitim süresi.
Qwen3.5 T4'te daha yavaş olabilir, hızlandırıcı paketi (`flash-linear-attention`) kurulu değil.

**Bilinen eksik:** Veri seti İngilizce, model de şimdilik İngilizce cevap verir. Türkçe soru-cevap eklemek sıradaki iş.
"Yenir mi" cevabı bu modelden alınmaz, `web/data/hastaliklar.json` içindeki kaynaklı bilgiden gelir.

Kaynak: Sakib ve ark., PlantExpertVQA, arXiv:2508.17117, veri CC BY 4.0. Qwen3-VL-2B ve Qwen3.5-2B, Apache 2.0.
