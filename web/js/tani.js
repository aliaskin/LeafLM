// Tanıma katmanı: modelleri, veriyi ve karar kurallarını bilen TEK dosya.
// Arayüz (app.js, sayfa.js) yalnız buradaki işlevleri çağırır. Model değişince yalnız bu dosya ve karar.js değişir.
//
//   yukle(ilerleme)      veriyi okur, modelleri indirmeye başlar
//   hazir                modeller kullanıma hazır olunca çözülen söz
//   kareBak / fotoBak    görüntüden sonuç çıkarır, dönen değer gorunum() çıktısıdır
//   ozet(piksel)         öğretme için görüntünün sayısal özeti
//   kapsam(), ara(), dogruluk(), kaynaklar(), adlar()   sayfadaki bölümlerin içeriği
import { adVer, durumVer, HASTALIK_URUNU, SAGLIKLI_ORNEK_YOK } from "./karar.js";
import * as Ogren from "./ogren.js";

const json = y => fetch(y).then(r => { if (!r.ok) throw new Error(y); return r.json(); });
export const yuzde = (x, h = 0) => "%" + (x * 100).toFixed(h).replace(".", ",");
export const sayi = x => x.toLocaleString("tr");
let V, B, olcum, ornekFoto, ornekler = [];

// ---------- modeller (ayrı iş parçacığında) ----------
let isci, no = 0, hazirOl, bozul; const beklenti = new Map();
export const hazir = new Promise((ok, red) => { hazirOl = ok; bozul = red; }); hazir.catch(() => {});
const calistir = async (piksel, model = "bitki") => { await hazir; return new Promise((ok, red) => { const n = ++no; beklenti.set(n, [ok, red]); isci.postMessage({ tip: "calistir", no: n, piksel, model }); }); };

export async function yukle(ilerleme) {
  let ort; [V, B, olcum, ort, ornekFoto] = await Promise.all(["hastaliklar", "bitkiler", "olcum", "gomme_ortalama", "ornekler"].map(a => json(`data/${a}.json`)));
  Object.assign(V.kaynaklar, B.kaynaklar);
  Ogren.ortalamaAyarla(ort); await ogretilenleriOku();
  isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
  isci.onerror = () => bozul(new Error("Tanıma başlatılamadı"));
  isci.onmessage = ({ data }) => {
    if (data.tip === "ilerleme") ilerleme(Math.min(1, data.bayt / olcum.model_bayt));
    else if (data.tip === "hazir") hazirOl();
    else if (data.tip === "sonuc") { beklenti.get(data.no)?.[0](data); beklenti.delete(data.no); }
    else if (data.tip === "hata") { const b = beklenti.get(data.no); if (b) { b[1](new Error(data.mesaj)); beklenti.delete(data.no); } else bozul(new Error(data.mesaj)); }
  };
}
export const baslat = () => isci.postMessage({ tip: "yukle", surum: olcum.surum });

// ---------- görüntüden sonuca ----------
const karistir = (yeni, eski, a) => { for (let i = 0; i < yeni.length; i++) yeni[i] = a * yeni[i] + (1 - a) * eski[i]; return yeni; };
let yumusak = null, onceki = "", ayni = 0, yaprakP = null, yaprakK = "";
export function kareSifirla() { yumusak = null; onceki = ""; ayni = 0; yaprakP = null; yaprakK = ""; }
/** Ad, hastalığını bildiğimiz bir ürünse yaprak modeline de sor. */
async function sonucla(r, kucuk, pikseller, canli) {
  const v = Ogren.normallestir(r.emb), s = adVer(r.bitki, B.siralama, B.benzer, Ogren.enYakin(v, ornekler));
  if (s.tip === "bitki" && HASTALIK_URUNU[s.bitki]) {
    let y = null; for (const p of pikseller) { const q = (await calistir(p, "yaprak")).yaprak; y = y ? karistir(q, y, 0.5) : q; }
    if (canli) { y = yaprakP && yaprakK === s.bitki ? karistir(y, yaprakP, 0.45) : y; yaprakP = y; yaprakK = s.bitki; }
    s.durum = durumVer(s.bitki, y, V.siniflar); s.anahtar += ":" + (s.durum?.sinif?.sinif || "?");
  }
  return { ...gorunum(s), v, kucuk };
}
/** Canlı kamera karesi. kararli: aynı sonuç ekrana yazılacak kadar üst üste geldi mi. */
export async function kareBak(piksel, kucuk) {
  const r = await calistir(piksel); if (yumusak) for (const n of ["bitki", "emb"]) karistir(r[n], yumusak[n], 0.45); yumusak = r;
  const s = await sonucla(r, kucuk, [piksel], true); ayni = s.anahtar === onceki ? ayni + 1 : 1; onceki = s.anahtar;
  return { s, kararli: ayni >= (s.adVar ? 4 : 8) }; // tek karelik yanılmalar ekrana çıkmasın
}
/** Fotoğraf: kes(oran) ortadaki kareyi 224x224 piksel olarak verir. Tam kare ve iki yakın planın ortalaması alınır. */
export async function fotoBak(kes, kucukResim) {
  const p1 = kes(1), kucuk = kucukResim(), px = [p1, kes(0.75), kes(0.55)], r = []; for (const p of px) r.push(await calistir(p));
  const a = r[0]; for (const n of ["bitki", "emb"]) for (let i = 0; i < a[n].length; i++) a[n][i] = (a[n][i] + r[1][n][i] + r[2][n][i]) / 3;
  return sonucla(a, kucuk, px.slice(0, 2), false);
}
export const ozet = async piksel => Ogren.normallestir((await calistir(piksel)).emb);

// ---------- sonucun ekrandaki hali ----------
const kaynak = k => V.kaynaklar[k] || null;
const bk = k => B.bitkiler[k];
const NEDEN = { yaprak_yok: "Durumunu söyleyebilmem için tek bir yaprağı yakından göster.", emin_degil: "Yaprağın durumundan emin değilim. Tek yaprağı yakından ve ışıkta göster.", saglikli_yok: "Bu bitkinin sağlıklı yaprağını henüz öğrenmedim, durumu için bir şey söyleyemem." };
const YEME = "Yemeden önce", YEME_YOK = "Bunun için doğrulanmış bir bilgim yok. Bu sonuca güvenip yeme.";
function gorunum(s) {
  if (s.tip === "ogretilen") return ogretilenGorunum(s.ad, s.adet, s.anahtar);
  if (s.tip === "bitki" || s.tip === "ikili") {
    const ikili = s.tip === "ikili", d = s.durum?.sinif, ks = ikili ? s.bitkiler : [s.bitki], bs = ks.map(bk), b = bs[0], bol = [];
    if (d) bol.push({ baslik: d.saglikli ? "Bakım" : `${d.durum}: ne yapmalı?`, maddeler: d.bakim, kaynak: kaynak(d.bakim_kaynak) });
    for (const x of bs) {
      const on = ikili ? x.ad + ": " : "";
      if (x.zehirli) bol.push({ baslik: on + YEME, metin: x.zehirli, kaynak: kaynak(x.zehir_kaynak) });
      else if (d) bol.push({ baslik: YEME, metin: "Fotoğrafa bakıp yenir diyemem. " + d.yeme, kaynak: kaynak(d.yeme_kaynak) });
      else bol.push({ baslik: on + YEME, metin: x.yeme || YEME_YOK, kaynak: x.yeme ? kaynak(x.yeme_kaynak) : undefined });
      if (x.uyari) bol.push({ baslik: on + "Dikkat", metin: x.uyari, kaynak: kaynak(x.uyari_kaynak) });
      bol.push({ baslik: on + "Bitki hakkında", metin: x.hakkinda, kaynak: null });
    }
    if (d && s.durum.diger.length > 1) bol.push({ baslik: "Diğer durumlar", maddeler: s.durum.diger.map(x => `${x.s.durum}: ${yuzde(x.p)}`) });
    const o = s.adaylar.filter(x => x.v > 0.05 && !ks.includes(x.k)).slice(0, 3); if (o.length) bol.push({ baslik: "Şuna da benziyor", maddeler: o.map(x => `${bk(x.k).ad}: ${yuzde(x.v)}`) });
    const uyar = bs.find(x => x.zehirli)?.zehirli || (s.baldiran && !d && b.uyari), k = { anahtar: s.anahtar, adVar: true, latince: ikili ? "" : b.latince, bolumler: bol, onem: uyar ? "yuksek" : d?.onem || "" };
    if (ikili) return { ...k, ad: bs.map(x => x.ad).join(" ya da ") + " olabilir", ust: "İkisini ayıramadım · " + s.adaylar.slice(0, 2).map(x => yuzde(x.v)).join(" ve "), karar: uyar || "Yaprağı yakından, düz bir zeminde gösterirsen ayırabilirim." };
    return { ...k, ad: b.ad, ust: `${s.guven >= 0.85 ? "Eminim" : "Büyük ihtimalle"} · ${yuzde(s.guven)}`, karar: uyar || d?.karar || (s.durum ? NEDEN[s.durum.neden] : "Bu bitkinin hastalıklarını henüz öğrenmedim.") };
  }
  const bos = { anahtar: s.anahtar, adVar: false, latince: "", bolumler: [], onem: "soru" };
  if (s.tip === "bitki_yok") return { ...bos, ad: "Bitki göremiyorum", ust: "Çerçevede bitki yok gibi", karar: "Bitkiyi çerçeveye al ve yaklaş." };
  const a = s.adaylar.filter(x => x.v >= 0.12).slice(0, 3).map(x => bk(x.k).ad);
  return { ...bos, ad: "Emin değilim", ust: s.bilinmeyen >= 0.4 ? "Tanımadığım bir bitki olabilir" : "Yeterince güçlü bir eşleşme yok",
    karar: (a.length ? `Aklıma gelen: ${a.join(", ")}. ` : "") + "Şunlar işe yarar:", ipuclari: ["Tek bir yaprağı çerçeveye al", "Yaklaş, yaprak karenin çoğunu doldursun", "Gölgede değil, aydınlık yerde çek"] };
}
export function ogretilenGorunum(ad, adet, anahtar = "o:" + ad) {
  return { anahtar, adVar: true, ad, latince: "", ust: `Senin öğrettiğin bitki · ${adet} örnek`, karar: "Bunu senin örneklerinden tanıdım. Hastalıklarını henüz öğrenmedim.", onem: "",
    bolumler: [{ baslik: "Bitki hakkında", metin: "Bu bitkiyi sen öğrettin, bilgi kartı henüz yok." }, { baslik: YEME, metin: YEME_YOK }] };
}

// ---------- öğretilenler ----------
async function ogretilenleriOku() { try { ornekler = await Ogren.hepsi(); } catch { ornekler = []; } }
export async function ornekEkle(ad, tur, s) { await Ogren.ekle({ ad, tur, v: s.v, kucuk: s.kucuk, tahmin: s.anahtar || "" }); await ogretilenleriOku(); }
export async function ogretilenSil(ad) { await Ogren.adSil(ad); await ogretilenleriOku(); }
/** [{ad, adet, kucuk}] */
export function ogretilenler() {
  const g = new Map(); for (const o of ornekler) if (o.tur !== "onay") { const x = g.get(o.ad) || { ad: o.ad, adet: 0, kucuk: o.kucuk }; x.adet++; g.set(o.ad, x); }
  return [...g.values()];
}
export const disaAktar = () => ornekler.length ? JSON.stringify(ornekler.map(({ v, ...o }) => ({ ...o, v: Array.from(v, x => +x.toFixed(4)) }))) : null;

// ---------- sayfa içeriği ----------
const SEKIL = { Apple: "oval", Blueberry: "oval", "Cherry_(including_sour)": "oval", Orange: "oval", "Pepper,_bell": "oval", "Corn_(maize)": "serit", Grape: "el", Squash: "el", Peach: "mizrak", Raspberry: "uclu", Soybean: "uclu", Strawberry: "uclu", Tomato: "tuysu", Potato: "tuysu" };
/** Sayfada listelenen bitkiler. urun: hastalık modelinin baktıkları, ayrica: yalnız adı söylenenler */
export function kapsam() {
  const hepsi = B.siralama.filter(k => !k.startsWith("_")).map(k => ({ k, b: bk(k), u: HASTALIK_URUNU[k] })).sort((x, y) => x.b.ad.localeCompare(y.b.ad, "tr"));
  const urun = hepsi.filter(x => x.u).map(({ b, u }) => {
    const h = V.siniflar.filter(s => s.bitki === u && !s.saglikli), soyler = !SAGLIKLI_ORNEK_YOK.includes(u);
    return { ad: b.ad, latince: b.latince, sekil: SEKIL[u] || "oval", hakkinda: b.hakkinda, hastaliklar: soyler ? h.map(s => ({ ad: s.durum, onem: s.onem, bakim: s.bakim, kaynak: kaynak(s.bakim_kaynak) })) : [],
      not: !soyler ? "Sağlıklı yaprak fotoğrafım olmadığı için durumunu söylemiyorum." : h.length ? "" : "Yalnız sağlıklı yaprağını gördüm. Hastalığını ayırt edemem." };
  });
  const ayrica = hepsi.filter(x => !x.u).map(({ b }) => ({ ad: b.ad, latince: b.latince, sekil: "", hakkinda: b.hakkinda, hastaliklar: [], zehirli: b.zehirli || "", zehirKaynak: kaynak(b.zehir_kaynak), not: "Adını söylerim, hastalıklarını henüz öğrenmedim." }));
  return { urun, ayrica, hastalikSayisi: urun.reduce((n, u) => n + u.hastaliklar.length, 0), ayricaMetin: `Toplam ${sayi(hepsi.length)} bitkinin adını kendi eğittiğimiz modelle söyler. Listede olmayan bitkide susmaya çalışır, yine de yanılabilir.` };
}
const sade = x => x.toLocaleLowerCase("tr").replace(/[ıİ]/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function eslesir(b, q) { const s = sade(q); return sade(b.ad).includes(s) || sade(b.latince).includes(s); }
/** Kartı olmayan bitki yok, hepsi listede */
export const ara = () => [];
export const adlar = () => Object.values(B.bitkiler).map(b => b.ad).sort((x, y) => x.localeCompare(y, "tr"));

/** Ölçümler: yalnız data/olcum.json. cubuk: oranlar, nokta: uygulamanın gerçek ortamdaki davranışı */
export function dogruluk() {
  const o = olcum, u = o.uygulama_saha, a = o.bitki;
  return {
    ne: "Söylediği bitki adı ve yaprağın durumu ne kadar doğru çıkıyor",
    cubuk: [...(a ? [{ oran: a.dogru_soylerse, ad: "Bitki adı söylediğinde", alt: `${sayi(a.adet)} fotoğraf. Listedeki bitkilerin ${yuzde(a.ad_soyleme)} kadarında ad söyledi, listede olmayanların ${yuzde(a.bilinmeyene_ad)} kadarına yanlışlıkla ad verdi` }] : []), { oran: o.lab.dogruluk, ad: "Hastalık, laboratuvar fotoğrafı", alt: `${sayi(o.lab.adet)} fotoğraf, düz zeminde tek yaprak (PlantVillage)` },
      { oran: o.saha.dogruluk, ad: "Hastalık, gerçek ortam fotoğrafı", alt: `${sayi(o.saha.adet)} fotoğraf, internetten toplanmış (PlantDoc)` }],
    nokta: u && { dogru: u.durumD, yanlis: u.durum - u.durumD, sessiz: u.n - u.durum,
      metin: `Aynı ${sayi(u.n)} gerçek ortam fotoğrafını uygulamaya verdik. ${sayi(u.durum)} tanesinde bir durum söyledi, bunların ${sayi(u.durumD)} tanesi doğruydu. Emin olmadığı ${sayi(u.n - u.durum)} fotoğrafta durum söylemedi.` },
    not: "Test fotoğraflarına eğitim sırasında da bakıldığı için hastalık sayıları biraz iyimser olabilir.",
  };
}
/** Sayfadaki "nasıl çalışır" örneği: örnek fotoğrafın veri setindeki gerçek etiketi */
export function anlatim(i) { const s = V.siniflar.find(s => ornekFoto[i].ozgun.startsWith(s.sinif + "/")); return s && { foto: "img/" + ornekFoto[i].dosya, ad: V.bitkiler[s.bitki].ad, latince: V.bitkiler[s.bitki].latince, karar: s.karar, onem: s.onem, durum: s.durum, bakim: s.bakim, kaynak: kaynak(s.bakim_kaynak) }; }
export const ornekFotolar = () => ornekFoto.map((o, i) => { const a = anlatim(i); return { yol: "img/" + o.dosya, ad: a ? `Örnek: ${a.ad} yaprağı` : `Örnek fotoğraf ${i + 1}` }; });
export const kaynaklar = () => [
  { ad: "PlantVillage", ne: "Hastalık modelinin eğitimi ve laboratuvar ölçümü", lisans: "CC BY-SA 3.0", url: "https://github.com/spMohanty/PlantVillage-Dataset" },
  { ad: "PlantDoc", ne: "Eğitim ve gerçek ortam ölçümü", lisans: "CC BY 4.0", url: "https://github.com/pratikkayal/PlantDoc-Dataset" },
  { ad: "iNaturalist kullanıcılarının fotoğrafları", ne: "Bitki modelinin eğitimi", lisans: "CC0, CC BY, BY-SA, BY-NC", url: "https://www.inaturalist.org" },
  { ad: "Open Images V7", ne: "Bitki modelinin eğitimi", lisans: "CC BY 2.0", url: "https://storage.googleapis.com/openimages/web/index.html" },
  { ad: "Grocery Store Dataset", ne: "Market ürünü fotoğrafları", lisans: "MIT", url: "https://github.com/marcusklasson/GroceryStoreDataset" },
  { ad: "ONNX Runtime Web", ne: "Modellerin tarayıcıda çalışması", lisans: "MIT", url: "https://onnxruntime.ai" },
];
export const fotoKunyesi = () => ornekFoto.map((o, i) => `${i + 1}: ${o.kaynak.replace(/^.*?(CC-BY by (.*?)) - .*$/, "$2, Flickr, CC BY 2.0")}`).join(" · ");
