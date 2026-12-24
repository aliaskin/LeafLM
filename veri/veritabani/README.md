# Yeni fotoğraflar için çevrimiçi veritabanı

Veri seti yayınlandıktan sonra da büyüsün diye: kullanıcı izin verirse fotoğrafı gelir, ekipten biri bitkinin adını
onaylar, onaylananlar bir sonraki veri sürümüne girer.

    kullanıcı izin verir -> bekliyor -> ekip bakar -> onaylandı -> veri-v2 paketi -> yeni eğitim
                                                   -> reddedildi

- **Kişisel bilgi yok:** isim, e-posta, IP ve konum saklanmaz. Fotoğrafın içindeki konum bilgisi silinir.
- **İzin kaydı var:** kullanıcının kabul ettiği cümle ve zamanı fotoğrafın yanında durur. Verilen kodla fotoğrafını sildirebilir.
- **Kendi kendine öğrenmez:** ekip onaylamadan hiçbir fotoğraf eğitime girmez, yoksa yanlış adlar modele karışır.

## Hesabı açacak kişinin yapacakları

1. [supabase.com](https://supabase.com) adresinde hesap ve `leaflm` adlı bir proje açın (ücretsiz plan yeter).
2. **SQL Editor** bölümüne `sema.sql` dosyasını yapıştırıp **Run**'a basın.
3. **Table Editor > bitki > Import data** ile `veri/liste/turler.csv` dosyasını yükleyin.
4. Proje adresini ve gizli `service_role` anahtarını Vercel'de `leaflm` projesinin **Settings > Environment Variables**
   bölümüne `SUPABASE_URL` ve `SUPABASE_SERVICE_KEY` adıyla girin. Anahtarı kimseye, sohbete ya da koda yazmayın.

Ücretsiz planın sınırları (24 Aralık 2026): 500 MB veritabanı, 1 GB fotoğraf, bir hafta hiç kullanılmazsa proje durur.
Fotoğraflar 640 piksele indirildiği için 1 GB kabaca 10 bin fotoğraf eder. Dolmadan onaylananları yeni bir veri
sürümüne alıp buradan silin.

## Bağlanması gereken yer

`foto_deposu.py` hazır, henüz siteye bağlı değil. `api/` tarafında bir yükleme ucu `kaydet(...)` işlevini çağırmalı,
sitede de `ONAY` cümlesi işaretlenmemiş bir kutu olarak gösterilmeli.
