-- Leaf LM: kullanıcıların izin verdiği yeni fotoğraflar. Supabase'de SQL Editor'a yapıştırıp Run'a basın.
-- Telefon ya da site buraya doğrudan yazmaz; yalnız sunucumuz (api/) gizli anahtarla yazar.

create type ornek_hali as enum ('bekliyor', 'onaylandi', 'reddedildi');

create table bitki (                      -- veri/liste/turler.csv olduğu gibi yüklenir
  tur_id         integer primary key,
  bilimsel       text not null unique,
  turkce         text,
  turkce_duzey   text,
  familya        text,
  kategori       text,
  egitim         integer,
  dogrulama      integer,
  test           integer,
  serbest        integer,
  hastalik_seti  integer,
  konukcu        text,
  konukcu_duzey  text,
  durum          text
);

create table ornek (
  id            uuid primary key default gen_random_uuid(),
  geldi         timestamptz not null default now(),
  foto_yolu     text not null unique,      -- "ornekler" kovasındaki dosya, EXIF ve konum silinmiş halde
  sha256        char(64) not null unique,  -- aynı dosya ikinci kez giremez
  dhash         char(16) not null,         -- birbirine çok benzeyen kareleri bulmak için
  oturum        uuid not null,             -- rastgele numara; aynı kişinin kareleri aynı ayrımda kalsın diye. İsim, e-posta, IP yok
  onay_metni    text not null,             -- kullanıcının kabul ettiği cümle
  onay_zamani   timestamptz not null,
  silme_kodu    uuid not null default gen_random_uuid(),  -- kullanıcı vazgeçerse fotoğrafını bununla sildirir
  tahmin        text,                      -- modelin söylediği
  guven         real check (guven between 0 and 1),
  model_surumu  text,
  kullanici_adi text check (length(kullanici_adi) <= 80), -- kullanıcının yazdığı bitki adı
  kaynak        text not null default 'uygulama',
  hal           ornek_hali not null default 'bekliyor',
  tur_id        integer references bitki,  -- ekip üyesinin verdiği doğru ad
  durum         text,                      -- sağlıklı, külleme, pas ...
  bakan         text,                      -- onaylayan ekip üyesi
  bakildi       timestamptz,
  veri_surumu   text,                      -- hangi veri sürümüne girdi (veri-v2 ...)
  check (hal <> 'onaylandi' or (tur_id is not null and bakan is not null))
);
create index on ornek (hal, geldi);
create index on ornek (dhash);

-- Dışarıya tamamen kapalı: kural eklenmediği için anon anahtarla ne okunur ne yazılır.
alter table bitki enable row level security;
alter table ornek enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ornekler', 'ornekler', false, 1500000, array['image/jpeg']);

-- Bir sonraki veri sürümüne girecekler. Aynı oturum hep aynı ayrıma düşer.
create view yeni_veri with (security_invoker = true) as
select o.id, o.foto_yolu, o.sha256, o.dhash, b.tur_id, b.bilimsel, b.turkce, o.durum, 'CC-BY'::text as lisans,
       case when abs(hashtext(o.oturum::text)::bigint) % 100 < 12 then 'test'
            when abs(hashtext(o.oturum::text)::bigint) % 100 < 20 then 'dogrulama' else 'egitim' end as ayrim
from ornek o join bitki b using (tur_id)
where o.hal = 'onaylandi' and o.veri_surumu is null;
