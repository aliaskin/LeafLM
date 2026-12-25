// Karar mantığı: modellerin olasılıklarını tek, kısa bir sonuca çevirir.
// Saf fonksiyonlar: tarayıcı da testler de ölçüm betikleri de aynı dosyayı kullanır.
//
// 1. Bitki modeli adı söyler. "Bilinmeyen bitki" ve "bitki değil" de onun sınıflarıdır.
// 2. Yalnız ad 14 üründen biriyse hastalık modeline sorulur.
// 3. Ad belirsiz ama ilk aday bu 14 üründen biriyse, yakın çekim yaprakta daha iyi olan hastalık modeli onaylayabilir.

export const ESIK = {
  ad: 0.65,         // tek ad söylemek için
  adRahat: 0.55,    // "bilinmeyen bitki" ihtimali çok düşükse bu da yeter
  bilinmeyen: 0.05,
  adayUrun: 0.1,    // ad belirsizken ilk aday ürünse ve buna ulaşıyorsa yaprak modeline de sorulur
  urunOnay: 0.85,   // yaprak modeli aynı ürünü bu kadar emin görürse ad söylenir
  benzer: 0.55,     // "maydanoz ya da kişniş olabilir" demek için iki adın toplamı
  bitkiDegil: 0.5,
  yaprak: 0.5,      // hastalık modeli yaprak görmüyorsa durum söyleme
  urun: 0.5,        // hastalık modeli de aynı ürünü görmeli
  durum: 0.65,      // ürün biliniyorken hastalık adı için
  baldiran: 0.1,    // bu kadar baldıran ihtimali varsa maydanozgillerde uyar
  ogretilen: 0.5,   // kullanıcının öğrettiği bitkiyle benzerlik
};

export const HASTALIK_URUNU = {
  elma: "Apple", yaban_mersini: "Blueberry", kiraz: "Cherry_(including_sour)", misir: "Corn_(maize)", asma: "Grape",
  turuncgil: "Orange", seftali: "Peach", biber: "Pepper,_bell", patates: "Potato", ahududu: "Raspberry", soya: "Soybean",
  kabak: "Squash", cilek: "Strawberry", domates: "Tomato",
};
// Eğitim verisinde sağlıklı örneği olmayan ürünler: model her yaprağı hasta sanabilir.
export const SAGLIKLI_ORNEK_YOK = ["Orange", "Squash"];

export function enBuyuk(p, n = 1) {
  return Array.from(p, (v, i) => ({ i, v })).sort((a, b) => b.v - a.v).slice(0, n);
}

/** bitkiP: bitki modelinin çıktısı, sira: sınıf anahtarları, benzer: karışan grup listesi */
export function adVer(bitkiP, sira, benzer, ogretilen = null, E = ESIK) {
  if (ogretilen && ogretilen.benzerlik >= E.ogretilen)
    return { tip: "ogretilen", anahtar: "o:" + ogretilen.ad, ad: ogretilen.ad, guven: ogretilen.benzerlik, adet: ogretilen.adet };
  const p = k => { const i = sira.indexOf(k); return i < 0 ? 0 : bitkiP[i]; };
  const adaylar = enBuyuk(bitkiP, 6).map(a => ({ k: sira[a.i], v: a.v })).filter(a => !a.k.startsWith("_"));
  const [a, b] = adaylar, baldiran = p("baldiran") >= E.baldiran || p("yabani_maydanozgil") >= E.baldiran;
  if (a.v >= E.ad || (a.v >= E.adRahat && p("_bilinmeyen") <= E.bilinmeyen)) return { tip: "bitki", anahtar: "b:" + a.k, bitki: a.k, guven: a.v, adaylar, baldiran };
  if (benzer.some(g => g.includes(a.k) && g.includes(b.k)) && a.v + b.v >= E.benzer)
    return { tip: "ikili", anahtar: "i:" + [a.k, b.k].sort().join("+"), bitkiler: [a.k, b.k], guven: a.v + b.v, adaylar, baldiran };
  if (p("_bitki_degil") >= E.bitkiDegil) return { tip: "bitki_yok", anahtar: "yok", adaylar };
  return { tip: "belirsiz", anahtar: "?", adaylar, bilinmeyen: p("_bilinmeyen") };
}

/** Ad belirsizken yaprak modeline sorulacak ürün, yoksa null */
export function onaylanacak(k, E = ESIK) {
  const a = k.adaylar?.[0];
  return (k.tip === "belirsiz" || k.tip === "ikili") && a.v >= E.adayUrun && HASTALIK_URUNU[a.k] ? a.k : null;
}
/** Yaprak modeli ilk adayı onaylıyorsa sonucu tek ada çevirir, onaylamıyorsa olduğu gibi bırakır. */
export function urunOnayla(k, yaprakP, siniflar, E = ESIK) {
  const b = onaylanacak(k, E); if (!b || yaprakP[siniflar.length] >= E.yaprak) return k;
  const v = siniflar.reduce((t, s, i) => t + (s.bitki === HASTALIK_URUNU[b] ? yaprakP[i] : 0), 0);
  return v >= E.urunOnay ? { tip: "bitki", anahtar: "b:" + b, bitki: b, guven: v, adaylar: k.adaylar, baldiran: k.baldiran, onayli: true } : k;
}

/** yaprakP: hastalık modelinin çıktısı. Sonuç null ise durum hakkında bir şey söylenmez. */
export function durumVer(bitki, yaprakP, siniflar, E = ESIK) {
  const urun = HASTALIK_URUNU[bitki]; if (!urun) return null;
  if (yaprakP[siniflar.length] >= E.yaprak) return { neden: "yaprak_yok" };
  if (SAGLIKLI_ORNEK_YOK.includes(urun)) return { neden: "saglikli_yok" };
  const ic = siniflar.map((s, i) => ({ s, p: s.bitki === urun ? yaprakP[i] : 0 })).filter(x => x.s.bitki === urun).sort((a, b) => b.p - a.p);
  const top = ic.reduce((t, x) => t + x.p, 0);
  if (top < E.urun || ic[0].p / top < E.durum) return { neden: "emin_degil" };
  return { sinif: ic[0].s, guven: ic[0].p / top, diger: ic.slice(0, 3).map(x => ({ s: x.s, p: x.p / top })).filter(x => x.p > 0.05) };
}
