// Tanıma katmanı: modelleri, veriyi ve karar kurallarını bilen TEK dosya.
// Arayüz (app.js, sayfa.js) yalnız buradaki işlevleri çağırır. Model değişince yalnız bu dosya ve karar.js değişir.
//
//   yukle(ilerleme)      veriyi okur, modelleri indirmeye başlar
//   hazir                modeller kullanıma hazır olunca çözülen söz
//   kareBak / fotoBak    görüntüden sonuç çıkarır, dönen değer gorunum() çıktısıdır
//   ozet(piksel)         öğretme için görüntünün sayısal özeti
//   kapsam(), ara(), dogruluk(), kaynaklar(), adlar()   sayfadaki bölümlerin içeriği
import { adVer, durumVer, onaylanacak, urunOnayla, HASTALIK_URUNU, SAGLIKLI_ORNEK_YOK } from "./karar.js";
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
let yaprakHafiza = null;
/** Aynı görüntülere yaprak modeli de bakar. Canlı kamerada önceki karelerle yumuşatılır. */
async function yaprakBak(bitki, pikseller, canli) {
  let y = null; for (const p of pikseller) { const c = (await calistir(p, "yaprak")).yaprak; y = y ? karistir(c, y, 0.5) : c; }
  if (canli && yaprakHafiza?.bitki === bitki) y = karistir(y, yaprakHafiza.y, 0.45);
  yaprakHafiza = { bitki, y }; return y;
}
/** Önce ad. Ad (ya da belirsizken ilk aday) hastalığını bildiğimiz bir ürünse yaprak modeline de sorulur. */
async function sonucla(r, kucuk, pikseller, canli) {
  const v = Ogren.normallestir(r.emb); let s = adVer(r.bitki, B.siralama, B.benzer, Ogren.enYakin(v, ornekler));
  const urun = s.tip === "bitki" && HASTALIK_URUNU[s.bitki] ? s.bitki : onaylanacak(s);
  if (urun) {
    const y = await yaprakBak(urun, pikseller, canli); s = urunOnayla(s, y, V.siniflar);
    if (s.tip === "bitki") { s.durum = durumVer(s.bitki, y, V.siniflar); s.anahtar += ":" + (s.durum.sinif?.sinif || s.durum.neden); }
  }
  return { ...gorunum(s), v, kucuk };
}
let yumusak = null, onceki = "", ayni = 0;
export function kareSifirla() { yumusak = yaprakHafiza = null; onceki = ""; ayni = 0; }
/** Canlı kamera karesi. kararli: aynı sonuç ekrana yazılacak kadar üst üste geldi mi. */
export async function kareBak(piksel, kucuk) {
  const r = await calistir(piksel); if (yumusak) for (const n of ["bitki", "emb"]) karistir(r[n], yumusak[n], 0.45); yumusak = r;
  const s = await sonucla(r, kucuk, [piksel], true); ayni = s.anahtar === onceki ? ayni + 1 : 1; onceki = s.anahtar;
  // Tek karelik yanılmalar ekrana çıkmasın: ad söylemek için aynı sonuç 4 kare üst üste gelmeli.
  return { s, kararli: ayni >= (s.adVar ? 4 : 8) };
}
/** Fotoğraf: kes(oran) ortadaki kareyi 224x224 piksel olarak verir. Tam kare ve iki yakın planın ortalaması alınır. */
export async function fotoBak(kes, kucukResim) {
  const p = [kes(1)], kucuk = kucukResim(); p.push(kes(0.75), kes(0.55));
  const [a, b, c] = [await calistir(p[0]), await calistir(p[1]), await calistir(p[2])];
  for (const n of ["bitki", "emb"]) for (let i = 0; i < a[n].length; i++) a[n][i] = (a[n][i] + b[n][i] + c[n][i]) / 3;
  return sonucla(a, kucuk, p.slice(0, 2), false);
}
export const ozet = async piksel => Ogren.normallestir((await calistir(piksel)).emb);

// ---------- sonucun ekrandaki hali ----------
const kaynak = k => V.kaynaklar[k] || null;
const YEME = "Yemeden önce", YEME_YOK = "Bunun için doğrulanmış bir bilgim yok. Bu sonuca güvenip yeme.";
const NEDEN = { yaprak_yok: "Durumunu söyleyebilmem için tek bir yaprağı yakından göster.", emin_degil: "Yaprağın durumundan emin değilim. Tek yaprağı yakından ve ışıkta göster.", saglikli_yok: "Bu bitkinin sağlıklı yaprağını henüz öğrenmedim, durumu için bir şey söyleyemem." };
const bk = k => B.bitkiler[k];
function bitkiBolumleri(k, on, durum) {
  const b = bk(k), bol = [{ baslik: on + YEME, metin: b.zehirli || (durum ? "Fotoğrafa bakıp yenir diyemem. " + durum.yeme : b.yeme || YEME_YOK), kaynak: b.zehirli ? kaynak(b.zehir_kaynak) : durum ? kaynak(durum.yeme_kaynak) : b.yeme ? kaynak(b.yeme_kaynak) : undefined }];
  if (b.uyari) bol.push({ baslik: "Dikkat", metin: b.uyari, kaynak: kaynak(b.uyari_kaynak) });
  bol.push({ baslik: on + "Bitki hakkında", metin: b.hakkinda, kaynak: null }); return bol;
}
const benzeyen = (s, ...haric) => { const o = s.adaylar.filter(x => x.v > 0.05 && !haric.includes(x.k)).slice(0, 3); return o.length ? [{ baslik: "Şuna da benziyor", maddeler: o.map(x => `${bk(x.k).ad}: ${yuzde(x.v)}`) }] : []; };
function gorunum(s) {
  if (s.tip === "bitki") {
    const b = bk(s.bitki), c = s.durum?.sinif, uyar = b.uyari && s.baldiran;
    return { anahtar: s.anahtar, adVar: true, ad: b.ad, latince: b.latince, ust: `${s.guven >= 0.85 ? "Eminim" : "Büyük ihtimalle"} · ${yuzde(s.guven)}`,
      karar: b.zehirli || c?.karar || (uyar ? b.uyari : s.durum ? NEDEN[s.durum.neden] : "Bu bitkinin hastalıklarını henüz öğrenmedim."), onem: b.zehirli ? "yuksek" : c ? c.onem : uyar ? "yuksek" : "",
      bolumler: [...(c ? [{ baslik: c.saglikli ? "Bakım" : `${c.durum}: ne yapmalı?`, maddeler: c.bakim, kaynak: kaynak(c.bakim_kaynak) }] : []), ...bitkiBolumleri(s.bitki, "", c),
        ...(c && s.durum.diger.length > 1 ? [{ baslik: "Diğer durumlar", maddeler: s.durum.diger.map(x => `${x.s.durum}: ${yuzde(x.p)}`) }] : []), ...benzeyen(s, s.bitki)] };
  }
  if (s.tip === "ikili") {
    const l = s.bitkiler.map(bk), z = l.find(b => b.zehirli)?.zehirli || (s.baldiran && l.find(b => b.uyari)?.uyari) || "";
    return { anahtar: s.anahtar, adVar: true, ad: l.map((b, i) => i ? b.ad.toLocaleLowerCase("tr") : b.ad).join(" ya da ") + " olabilir", latince: "", ust: `İkisini ayıramadım · ${s.adaylar.slice(0, 2).map(x => yuzde(x.v)).join(" ve ")}`,
      karar: z || "Tek yaprağı yakından, düz bir zeminde gösterirsen ayırabilirim.", onem: z ? "yuksek" : "", bolumler: [...s.bitkiler.flatMap(k => bitkiBolumleri(k, bk(k).ad + ": ")), ...benzeyen(s, ...s.bitkiler)] };
  }
  if (s.tip === "ogretilen") return ogretilenGorunum(s.ad, s.adet, s.anahtar);
  const yok = s.tip === "bitki_yok", a = s.adaylar.filter(x => x.v >= 0.12).slice(0, 3).map(x => bk(x.k).ad);
  return { anahtar: s.anahtar, adVar: false, ad: yok ? "Bitki göremiyorum" : "Emin değilim", latince: "", ust: yok ? "Çerçevede bitki yok gibi" : s.bilinmeyen >= 0.4 ? "Tanımadığım bir bitki olabilir" : "Yeterince güçlü bir eşleşme yok", bolumler: [], onem: "soru",
    karar: yok ? "Bitkiyi çerçeveye alıp yaklaşır mısın?" : a.length ? `Aklıma gelen: ${a.join(", ")}. Emin olmam için:` : "Yanlış bir ad söylemektense susuyorum. Şunlar işe yarar:", ipuclari: yok ? undefined : ["Tek bir yaprağı çerçeveye al", "Yaklaş, yaprak karenin çoğunu doldursun", "Gölgede değil, aydınlık yerde çek"] };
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
  const bilinen = B.siralama.filter(k => !k.startsWith("_"));
  const kart = k => { const b = bk(k); return { ad: b.ad, latince: b.latince, hakkinda: b.hakkinda, zehirli: b.zehirli || "", zehirKaynak: kaynak(b.zehir_kaynak) }; };
  const urun = bilinen.filter(k => HASTALIK_URUNU[k]).map(k => {
    const u = HASTALIK_URUNU[k], h = V.siniflar.filter(s => s.bitki === u && !s.saglikli), soyler = !SAGLIKLI_ORNEK_YOK.includes(u);
    return { ...kart(k), sekil: SEKIL[u] || "oval", hastaliklar: soyler ? h.map(s => ({ ad: s.durum, onem: s.onem, bakim: s.bakim, kaynak: kaynak(s.bakim_kaynak) })) : [],
      not: !soyler ? "Sağlıklı yaprak fotoğrafım olmadığı için durumunu söylemiyorum." : h.length ? "" : "Yalnız sağlıklı yaprağını gördüm. Hastalığını ayırt edemem." };
  });
  const ayrica = bilinen.filter(k => !HASTALIK_URUNU[k]).map(k => ({ ...kart(k), sekil: "", hastaliklar: [], not: "Adını söylerim, hastalıklarını henüz öğrenmedim." })).sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  return { urun, ayrica, hastalikSayisi: urun.reduce((n, u) => n + u.hastaliklar.length, 0),
    ayricaMetin: `Toplam ${sayi(bilinen.length)} bitkinin adını kendi eğittiğimiz modelle söyler. Listede olmayan bir bitkide susmaya çalışır ama yanılabilir.` };
}
const sade = x => x.toLocaleLowerCase("tr").replace(/[ıİ]/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function eslesir(b, q) { const s = sade(q); return sade(b.ad).includes(s) || sade(b.latince).includes(s); }
/** Sayfada kartı olmayan bitkiler arasında arama. Artık her bitkinin kartı var. */
export const ara = () => [];
export const adlar = () => Object.values(B.bitkiler).map(b => b.ad).sort((x, y) => x.localeCompare(y, "tr"));

/** Ölçümler: yalnız data/olcum.json. cubuk: oranlar, nokta: uygulamanın gerçek ortamdaki davranışı */
export function dogruluk() {
  const o = olcum, u = o.uygulama_saha;
  return {
    ne: "Doğru bilme oranı: önce bitkinin adı, sonra yaprağındaki hastalık",
    cubuk: [{ oran: o.bitki.dogru_soylerse, ad: "Bitkinin adı", alt: `${sayi(o.bitki.adet)} fotoğrafın ${yuzde(o.bitki.ad_soyleme)} kadarında tek bir ad söyledi, bunların doğru olanları (iNaturalist, Open Images)` },
      { oran: o.lab.dogruluk, ad: "Hastalık, laboratuvar fotoğrafı", alt: `${sayi(o.lab.adet)} fotoğraf, düz zeminde tek yaprak (PlantVillage)` },
      { oran: o.saha.dogruluk, ad: "Hastalık, gerçek ortam fotoğrafı", alt: `${sayi(o.saha.adet)} fotoğraf, internetten toplanmış (PlantDoc)` }],
    nokta: u && { dogru: u.durumD, yanlis: u.durum - u.durumD, sessiz: u.n - u.durum,
      metin: `Aynı ${sayi(u.n)} gerçek ortam fotoğrafını uygulamaya verdik. ${sayi(u.durum)} tanesinde bir durum söyledi, bunların ${sayi(u.durumD)} tanesi doğruydu. Emin olmadığı ${sayi(u.n - u.durum)} fotoğrafta durum söylemedi.` },
    not: `Ölçümler eğitimde hiç kullanılmayan fotoğraflarla yapıldı. Listemizde olmayan ${sayi(o.bitki.bilinmeyen_adet)} bitki fotoğrafının ${yuzde(o.bitki.bilinmeyene_ad)} kadarına yanlışlıkla ad verdi. Hastalık modelinin test fotoğraflarına eğitim sırasında da bakıldı, o iki sayı biraz iyimser olabilir.`,
  };
}
/** Sayfadaki "nasıl çalışır" örneği: örnek fotoğrafın veri setindeki gerçek etiketi */
export function anlatim(i) { const s = V.siniflar.find(s => ornekFoto[i].ozgun.startsWith(s.sinif + "/")); return s && { foto: "img/" + ornekFoto[i].dosya, ad: V.bitkiler[s.bitki].ad, latince: V.bitkiler[s.bitki].latince, karar: s.karar, onem: s.onem, durum: s.durum, bakim: s.bakim, kaynak: kaynak(s.bakim_kaynak) }; }
export const ornekFotolar = () => ornekFoto.map((o, i) => { const a = anlatim(i); return { yol: "img/" + o.dosya, ad: a ? `Örnek: ${a.ad} yaprağı` : `Örnek fotoğraf ${i + 1}` }; });
export const kaynaklar = () => [
  { ad: "PlantVillage", ne: "Hastalık modelinin eğitimi ve laboratuvar ölçümü", lisans: "CC BY-SA 3.0", url: "https://github.com/spMohanty/PlantVillage-Dataset" },
  { ad: "PlantDoc", ne: "Eğitim ve gerçek ortam ölçümü", lisans: "CC BY 4.0", url: "https://github.com/pratikkayal/PlantDoc-Dataset" },
  { ad: "iNaturalist Open Data", ne: "Bitki modelinin eğitimi ve ölçümü", lisans: "Fotoğraf başına CC0, CC BY, CC BY-SA, CC BY-NC", url: "https://github.com/inaturalist/inaturalist-open-data" },
  { ad: "Open Images V7", ne: "Mutfak ve market fotoğrafları", lisans: "CC BY 2.0", url: "https://storage.googleapis.com/openimages/web/index.html" },
  { ad: "Grocery Store Dataset", ne: "Telefonla çekilmiş market fotoğrafları", lisans: "MIT", url: "https://github.com/marcusklasson/GroceryStoreDataset" },
  { ad: "TensorFlow flower_photos", ne: "Yaprak olmayan örnekler", lisans: "CC BY 2.0", url: "https://www.tensorflow.org/datasets/catalog/tf_flowers" },
  { ad: "ONNX Runtime Web", ne: "Modellerin tarayıcıda çalışması", lisans: "MIT", url: "https://onnxruntime.ai" },
];
export const fotoKunyesi = () => ornekFoto.map((o, i) => `${i + 1}: ${o.kaynak.replace(/^.*?(CC-BY by (.*?)) - .*$/, "$2, Flickr, CC BY 2.0")}`).join(" · ");
