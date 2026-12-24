// Tanıma katmanı: modelleri, veriyi ve karar kurallarını bilen TEK dosya.
// Arayüz (app.js, sayfa.js) yalnız buradaki işlevleri çağırır. Model değişince yalnız bu dosya ve karar.js değişir.
//
//   yukle(ilerleme)      veriyi okur, modelleri indirmeye başlar
//   hazir                modeller kullanıma hazır olunca çözülen söz
//   kareBak / fotoBak    görüntüden sonuç çıkarır, dönen değer gorunum() çıktısıdır
//   ozet(piksel)         öğretme için görüntünün sayısal özeti
//   kapsam(), ara(), dogruluk(), kaynaklar(), adlar()   sayfadaki bölümlerin içeriği
import { kararVer, SAGLIKLI_ORNEK_YOK } from "./karar.js";
import * as Ogren from "./ogren.js";

const json = y => fetch(y).then(r => { if (!r.ok) throw new Error(y); return r.json(); });
export const yuzde = (x, h = 0) => "%" + (x * 100).toFixed(h).replace(".", ",");
export const sayi = x => x.toLocaleString("tr");
let V, turler, olcum, ornekFoto, ornekler = [];

// ---------- modeller (ayrı iş parçacığında) ----------
let isci, no = 0, hazirOl, bozul; const beklenti = new Map();
export const hazir = new Promise((ok, red) => { hazirOl = ok; bozul = red; }); hazir.catch(() => {});
const calistir = async piksel => { await hazir; return new Promise((ok, red) => { const n = ++no; beklenti.set(n, [ok, red]); isci.postMessage({ tip: "calistir", no: n, piksel }); }); };

export async function yukle(ilerleme) {
  let ort; [V, turler, olcum, ort, ornekFoto] = await Promise.all(["hastaliklar", "turler", "olcum", "gomme_ortalama", "ornekler"].map(a => json(`data/${a}.json`)));
  for (const t of turler) t.l = t.l.replace("\\xd7", "×"); // melez işareti veri dosyasında kaçış kodu olarak kalmış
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
export const baslat = () => isci.postMessage({ tip: "yukle" });

// ---------- görüntüden sonuca ----------
const ALAN = ["yaprak", "tur", "emb"];
const karistir = (yeni, eski, a) => { for (const n of ALAN) for (let i = 0; i < yeni[n].length; i++) yeni[n][i] = a * yeni[n][i] + (1 - a) * eski[n][i]; return yeni; };
function sonucla(r, kucuk) {
  const v = Ogren.normallestir(r.emb);
  return { ...gorunum(kararVer(r.yaprak, r.tur, V.siniflar, turler, Ogren.enYakin(v, ornekler))), v, kucuk };
}
let yumusak = null, onceki = "", ayni = 0;
export function kareSifirla() { yumusak = null; onceki = ""; ayni = 0; }
/** Canlı kamera karesi. kararli: aynı sonuç ekrana yazılacak kadar üst üste geldi mi. */
export async function kareBak(piksel, kucuk) {
  const r = await calistir(piksel); yumusak = yumusak ? karistir(r, yumusak, 0.45) : r;
  const s = sonucla(r, kucuk); ayni = s.anahtar === onceki ? ayni + 1 : 1; onceki = s.anahtar;
  // Tek karelik yanılmalar ekrana çıkmasın: ad söylemek için aynı sonuç 5 kare üst üste gelmeli.
  return { s, kararli: ayni >= (s.adVar ? 5 : 8) };
}
/** Fotoğraf: kes(oran) ortadaki kareyi 224x224 piksel olarak verir. Tam kare ile yakın planın ortalaması alınır. */
export async function fotoBak(kes, kucukResim) {
  const p1 = kes(1), kucuk = kucukResim(), a = await calistir(p1), b = await calistir(kes(0.75));
  return sonucla(karistir(a, b, 0.5), kucuk);
}
export const ozet = async piksel => Ogren.normallestir((await calistir(piksel)).emb);

// ---------- sonucun ekrandaki hali ----------
const kaynak = k => V.kaynaklar[k] || null;
const turAdi = t => t.t || t.e || t.l;
const YEME = "Yemeden önce", YEME_YOK = "Bunun için doğrulanmış bir bilgim yok. Bu sonuca güvenip yeme.";
function gorunum(s) {
  if (s.tip === "yaprak") {
    const b = V.bitkiler[s.urun], c = s.sinif, bol = [];
    if (s.durumKesin) bol.push({ baslik: c.saglikli ? "Bakım" : `${c.durum}: ne yapmalı?`, maddeler: c.bakim, kaynak: kaynak(c.bakim_kaynak) });
    bol.push({ baslik: YEME, metin: "Fotoğrafa bakıp yenir diyemem. " + (s.durumKesin ? c.yeme : "Küflü ya da çürük ürünü yeme."), kaynak: kaynak(s.durumKesin ? c.yeme_kaynak : "iastate") },
      { baslik: "Bitki hakkında", metin: b.hakkinda, kaynak: null });
    if (s.digerDurumlar.length > 1) bol.push({ baslik: "Diğer olasılıklar", maddeler: s.digerDurumlar.map(x => `${x.s.durum}: ${yuzde(x.p)}`) });
    return { anahtar: s.anahtar, adVar: true, ad: b.ad, latince: b.latince, ust: `${s.guven >= 0.85 ? "Eminim" : "Büyük ihtimalle"} · ${yuzde(s.guven)}`, bolumler: bol,
      karar: s.durumKesin ? c.karar : SAGLIKLI_ORNEK_YOK.includes(s.urun) ? "Bu bitkinin sağlıklı yaprağını henüz öğrenmedim, durumu için bir şey söyleyemem." : "Yaprağın durumundan emin değilim. Tek yaprağı yakından ve ışıkta göster.",
      onem: s.durumKesin ? c.onem : "" };
  }
  if (s.tip === "tur") {
    const t = s.tur, zehirli = t.y?.startsWith("Zehirli"), bol = [];
    if (t.h) bol.push({ baslik: "Bitki hakkında", metin: t.h, kaynak: null });
    bol.push({ baslik: YEME, metin: t.y || YEME_YOK, kaynak: t.y ? kaynak(t.yk) : undefined });
    const d = s.adaylar.slice(1).filter(x => x.v > 0.05); if (d.length) bol.push({ baslik: "Diğer olasılıklar", maddeler: d.map(x => `${turAdi(turler[x.i])} (${turler[x.i].l}): ${yuzde(x.v)}`) });
    return { anahtar: s.anahtar, adVar: true, ad: turAdi(t), latince: t.l, ust: `${s.emin ? "Büyük ihtimalle" : "Olabilir, emin değilim"} · ${yuzde(s.guven)}`, bolumler: bol,
      karar: zehirli ? t.y : "Bu bitkinin hastalıklarını henüz öğrenmedim.", onem: zehirli ? "yuksek" : "" };
  }
  if (s.tip === "ogretilen") return ogretilenGorunum(s.ad, s.adet, s.anahtar);
  return { anahtar: s.anahtar, adVar: false, ad: "Emin değilim", latince: "", ust: "Yeterince güçlü bir eşleşme yok", bolumler: [], onem: "soru",
    karar: "Yanlış bir ad söylemektense susuyorum. Şunlar işe yarar:", ipuclari: ["Tek bir yaprağı çerçeveye al", "Yaklaş, yaprak karenin çoğunu doldursun", "Gölgede değil, aydınlık yerde çek"] };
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
const SEKIL = { "Corn_(maize)": "serit", Grape: "el", Squash: "el", Peach: "mizrak", Raspberry: "uclu", Soybean: "uclu", Strawberry: "uclu", Tomato: "tuysu", Potato: "tuysu" };
/** Sayfada listelenen bitkiler. hastaliklar boşsa yalnız adı söylenir. */
export function kapsam() {
  const urun = Object.entries(V.bitkiler).map(([k, b]) => {
    const h = V.siniflar.filter(s => s.bitki === k && !s.saglikli), soyler = !SAGLIKLI_ORNEK_YOK.includes(k);
    return { ad: b.ad, latince: b.latince, sekil: SEKIL[k] || "oval", hakkinda: b.hakkinda, hastaliklar: soyler ? h.map(s => ({ ad: s.durum, onem: s.onem, bakim: s.bakim, kaynak: kaynak(s.bakim_kaynak) })) : [],
      not: !soyler ? "Sağlıklı yaprak fotoğrafım olmadığı için durumunu söylemiyorum." : h.length ? "" : "Yalnız sağlıklı yaprağını gördüm. Hastalığını ayırt edemem." };
  });
  const ayrica = turler.filter(t => t.t && !urun.some(u => u.ad === t.t)).map(t => ({ ad: t.t, latince: t.l, sekil: "", hakkinda: t.h || "", hastaliklar: [], zehirli: t.y?.startsWith("Zehirli") ? t.y : "", zehirKaynak: kaynak(t.yk), not: "Adını söylerim, hastalıklarını henüz öğrenmedim." }));
  return { urun, ayrica, hastalikSayisi: urun.reduce((n, u) => n + u.hastaliklar.length, 0),
    ayricaMetin: `Google'ın hazır, açık modeli toplam ${sayi(turler.length - 1)} yabani bitki ve süs bitkisi adı biliyor. Çoğu Kuzey Amerika bitkisi olduğu için bunların adını ancak çok eminse söyler.` };
}
const sade = x => x.toLocaleLowerCase("tr").replace(/[ıİ]/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function eslesir(b, q) { const s = sade(q); return sade(b.ad).includes(s) || sade(b.latince).includes(s); }
/** Sayfada kartı olmayan türler arasında arama */
export function ara(q) { const s = sade(q); return s.length < 3 ? [] : turler.filter(t => !t.t && t.l !== "background" && (sade(t.e || "").includes(s) || sade(t.l).includes(s))).slice(0, 6).map(t => ({ ad: t.e || t.l, latince: t.l })); }
export const adlar = () => [...new Set([...Object.values(V.bitkiler).map(b => b.ad), ...turler.filter(x => x.t).map(x => x.t), "Maydanoz", "Fesleğen", "Nane", "Dereotu", "Roka", "Marul"])].sort((x, y) => x.localeCompare(y, "tr"));

/** Ölçümler: yalnız data/olcum.json. cubuk: oranlar, nokta: uygulamanın gerçek ortamdaki davranışı */
export function dogruluk() {
  const o = olcum, u = o.uygulama_saha;
  return {
    ne: `Modelin eğitildiği ${Object.keys(V.bitkiler).length} üründe, bitkiyi ve hastalığı birlikte doğru bilme oranı`,
    cubuk: [{ oran: o.lab.dogruluk, ad: "Laboratuvar fotoğrafı", alt: `${sayi(o.lab.adet)} fotoğraf, düz zeminde tek yaprak (PlantVillage)` },
      { oran: o.saha.dogruluk, ad: "Gerçek ortam fotoğrafı", alt: `${sayi(o.saha.adet)} fotoğraf, internetten toplanmış (PlantDoc)` }],
    nokta: u && { dogru: u.durumD, yanlis: u.durum - u.durumD, sessiz: u.n - u.durum,
      metin: `Aynı ${sayi(u.n)} gerçek ortam fotoğrafını uygulamaya verdik. ${sayi(u.durum)} tanesinde bir durum söyledi, bunların ${sayi(u.durumD)} tanesi doğruydu. Emin olmadığı ${sayi(u.n - u.durum)} fotoğrafta durum söylemedi.` },
    not: "Test fotoğraflarına eğitim sırasında da bakıldığı için sayılar biraz iyimser olabilir. Listede olmayan bitkileri kapsamaz.",
  };
}
/** Sayfadaki "nasıl çalışır" örneği: örnek fotoğrafın veri setindeki gerçek etiketi */
export function anlatim(i) { const s = V.siniflar.find(s => ornekFoto[i].ozgun.startsWith(s.sinif + "/")); return s && { foto: "img/" + ornekFoto[i].dosya, ad: V.bitkiler[s.bitki].ad, latince: V.bitkiler[s.bitki].latince, karar: s.karar, onem: s.onem, durum: s.durum, bakim: s.bakim, kaynak: kaynak(s.bakim_kaynak) }; }
export const ornekFotolar = () => ornekFoto.map((o, i) => { const a = anlatim(i); return { yol: "img/" + o.dosya, ad: a ? `Örnek: ${a.ad} yaprağı` : `Örnek fotoğraf ${i + 1}` }; });
export const kaynaklar = () => [
  { ad: "PlantVillage", ne: "Hastalık modelinin eğitimi ve laboratuvar ölçümü", lisans: "CC BY-SA 3.0", url: "https://github.com/spMohanty/PlantVillage-Dataset" },
  { ad: "PlantDoc", ne: "Eğitim ve gerçek ortam ölçümü", lisans: "CC BY 4.0", url: "https://github.com/pratikkayal/PlantDoc-Dataset" },
  { ad: "iNaturalist bitki modeli, Google Coral", ne: "Hazır tür modeli (MobileNetV2)", lisans: "Apache 2.0", url: "https://github.com/google-coral/test_data" },
  { ad: "TensorFlow flower_photos", ne: "Yaprak olmayan örnekler", lisans: "CC BY 2.0", url: "https://www.tensorflow.org/datasets/catalog/tf_flowers" },
  { ad: "ONNX Runtime Web", ne: "Modellerin tarayıcıda çalışması", lisans: "MIT", url: "https://onnxruntime.ai" },
];
export const fotoKunyesi = () => ornekFoto.map((o, i) => `${i + 1}: ${o.kaynak.replace(/^.*?(CC-BY by (.*?)) - .*$/, "$2, Flickr, CC BY 2.0")}`).join(" · ");
