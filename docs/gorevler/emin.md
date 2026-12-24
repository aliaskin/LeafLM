# Emin: sunucu ve dil modeli

**İlk üç iş**
- [ ] **Dil modelini Colab'da ilk kez çalıştır.** `ml/llm/leaflm_llm_egitim.ipynb` (`colab-egitim` dalı). Önce `DENEME = True`, sonra `False`. *Bitti:* eğitimden önceki ve sonraki puan `ml/llm/SONUCLAR.md` içinde, 20 cevap elle okunup doğru, eksik, yanlış diye işaretli.
- [ ] **Veritabanını bağla.** Tasarım `veri/veritabani/` (`veri-seti` dalı). `POST /api/foto` ve `POST /api/foto/sil`: izin yoksa ret, konum bilgisi silinir, isim, e-posta ve IP saklanmaz. Deneme kendi Supabase projende, canlı projeyi Ali açar. *Bitti:* izinli kayıt, izinsiz ret, silme ve ayarsız 503 durumlarının testi var, `docs/API.md` yazılı.
- [ ] **"Sor" özelliğinin sunucu tarafı.** `api/llm.py`, `LEAFLM_LLM_URL` ayarındaki kendi model sunucumuza sorar, cevap bilgi kartına dayanır. "Yenir mi" sorusu modele hiç sorulmaz, karttan cevaplanır. *Bitti:* sahte sunucuyla testler geçiyor, sunucu kapalıyken en geç 20 saniyede anlaşılır hata dönüyor.

**Sonrası**
- [ ] Modelin nerede çalışacağı: `docs/BUYUK_MODEL.md` gelince seçenekleri dene, sınırlarını ölç
- [ ] Bilgi kartlarını yeni bitkilere genişletmek, her cümleye kaynak
- [ ] İnsan yazımı Türkçe soru ve cevap seti, ilk hedef 200
- [ ] Büyük öğretmen model: `ml/colab/1_bitki_tanima.ipynb`, `KISI = "2"`, `DENEY = "k2-buyuk"`
- [ ] Etiket kontrolü, listenin ikinci üçte biri
- [ ] İstek sınırı ve kötüye kullanım koruması
