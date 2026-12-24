// Karar mantığı: iki modelin olasılıklarını tek, kısa bir sonuca çevirir.
// Saf fonksiyonlar: tarayıcı da testler de aynı dosyayı kullanır.

export const ESIK = {
  bitkiYok: 0.5,     // "yaprak değil" olasılığı bunun üstündeyse yaprak modeline bakma
  urun: 0.85,        // 14 üründen birini söylemek için gereken toplam olasılık
  durum: 0.6,        // hastalık adı söylemek için (ürün biliniyorken) gereken olasılık
  tur: 0.75,         // Türkçe kartı olan bir türü söylemek için
  turYabanci: 0.9,   // kalan türler çoğunlukla Kuzey Amerika bitkisi, çok daha emin olmalı
  turEmin: 0.9,
  celiski: 0.4,      // tür modeli başka bir cinsten bu kadar eminse ürün sonucuna güvenme
  ogretilen: 0.4,    // kullanıcının öğrettiği bitkiyle benzerlik
};

const CINS = {
  "Apple": ["Malus"], "Blueberry": ["Vaccinium"], "Cherry_(including_sour)": ["Prunus"],
  "Corn_(maize)": ["Zea"], "Grape": ["Vitis"], "Orange": ["Citrus"], "Peach": ["Prunus"],
  "Pepper,_bell": ["Capsicum"], "Potato": ["Solanum"], "Raspberry": ["Rubus"],
  "Soybean": ["Glycine"], "Squash": ["Cucurbita"], "Strawberry": ["Fragaria"], "Tomato": ["Solanum"],
};
// Eğitim verisinde sağlıklı örneği olmayan ürünler: model her yaprağı hasta sanabilir.
export const SAGLIKLI_ORNEK_YOK = ["Orange", "Squash"];

export function enBuyuk(p, n = 1) {
  return Array.from(p, (v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([v, i]) => ({ i, v }));
}

export function kararVer(yaprakP, turP, siniflar, turler, ogretilen = null, E = ESIK) {
  if (ogretilen && ogretilen.benzerlik >= E.ogretilen) {
    return { tip: "ogretilen", anahtar: "o:" + ogretilen.ad, ad: ogretilen.ad, guven: ogretilen.benzerlik, adet: ogretilen.adet };
  }
  const son = siniflar.length;               // son sınıf: yaprak değil
  const urunler = {};
  siniflar.forEach((s, i) => { urunler[s.bitki] = (urunler[s.bitki] || 0) + yaprakP[i]; });
  const [urun, urunP] = Object.entries(urunler).sort((a, b) => b[1] - a[1])[0];
  const adaylar = enBuyuk(turP, 4).filter(a => turler[a.i].l !== "background");
  const tur = adaylar[0];
  const cins = turler[tur.i].l.split(" ")[0];
  const uyumlu = CINS[urun].includes(cins);

  if (yaprakP[son] < E.bitkiYok && urunP >= E.urun && (uyumlu || tur.v < E.celiski)) {
    const ic = siniflar.map((s, i) => ({ s, p: s.bitki === urun ? yaprakP[i] / urunP : 0 })).sort((a, b) => b.p - a.p);
    const kesin = ic[0].p >= E.durum && !SAGLIKLI_ORNEK_YOK.includes(urun);
    return { tip: "yaprak", anahtar: `y:${urun}:${kesin ? ic[0].s.sinif : "?"}`, urun, guven: urunP, sinif: ic[0].s,
      durumGuven: ic[0].p, durumKesin: kesin, digerDurumlar: ic.slice(0, 3).filter(x => x.p > 0.05), adaylar };
  }
  if (tur.v >= (turler[tur.i].t ? E.tur : E.turYabanci)) return { tip: "tur", anahtar: "t:" + tur.i, tur: turler[tur.i], guven: tur.v, emin: tur.v >= E.turEmin, adaylar };
  return { tip: "belirsiz", anahtar: "b", adaylar };
}
