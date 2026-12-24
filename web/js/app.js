import { kararVer, SAGLIKLI_ORNEK_YOK } from "./karar.js";
import * as Ogren from "./ogren.js";

const $ = id => document.getElementById(id);
const json = y => fetch(y).then(r => { if (!r.ok) throw new Error(y); return r.json(); });
const el = (tag, metin, sinif) => { const e = document.createElement(tag); if (metin != null) e.textContent = metin; if (sinif) e.className = sinif; return e; };
let V, turler, olcum, ornekler = [], son = null, yumusak = null, akis = null, canli = false, no = 0, onceki = "", yon = "environment", kareler = 0, ayni = 0;

const isci = new Worker(new URL("./isci.js", import.meta.url), { type: "module" });
const beklenti = new Map();
isci.onmessage = ({ data }) => {
  if (data.tip === "ilerleme") { const mb = data.bayt / 1e6; $("cubuk").value = Math.min(100, data.bayt / toplamBayt * 100); $("yukleme").textContent = `Modeller yükleniyor… ${mb.toFixed(0)} MB`; }
  else if (data.tip === "hazir") hazir();
  else if (data.tip === "sonuc") { beklenti.get(data.no)?.[0](data); beklenti.delete(data.no); }
  else if (data.tip === "hata") { if (beklenti.has(data.no)) { beklenti.get(data.no)[1](new Error(data.mesaj)); beklenti.delete(data.no); } else $("yukleme").textContent = "Modeller yüklenemedi. Sayfayı yenile. (" + data.mesaj + ")"; }
};
let toplamBayt = 17e6, orneklerK = [];

const kare = document.createElement("canvas"); kare.width = kare.height = 224;
const kctx = kare.getContext("2d", { willReadFrequently: true });
function kes(kaynak, w, h, oran) { // ortadaki kareyi 224x224'e indir
  const s = Math.min(w, h) * oran; kctx.imageSmoothingQuality = "high";
  kctx.fillStyle = "#7f7f7f"; kctx.fillRect(0, 0, 224, 224);
  kctx.drawImage(kaynak, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 224, 224);
  return kctx.getImageData(0, 0, 224, 224).data;
}
const kucukResim = () => kare.toDataURL("image/jpeg", 0.7);
const calistir = piksel => new Promise((ok, no_) => { const n = ++no; beklenti.set(n, [ok, no_]); isci.postMessage({ tip: "calistir", no: n, piksel }); });

function degerlendir(r) {
  const v = Ogren.normallestir(r.emb);
  return { ...kararVer(r.yaprak, r.tur, V.siniflar, turler, Ogren.enYakin(v, ornekler)), v, kucuk: r.kucuk };
}

// ---------- görüntü kaynakları ----------
async function kameraAc() {
  try {
    akis?.getTracks().forEach(t => t.stop());
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "Https" });
    akis = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: yon }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (e) {
    const m = { NotAllowedError: "Kamera izni verilmedi. Tarayıcı ayarından izin ver ya da fotoğraf yükle.", NotFoundError: "Bu cihazda kamera bulamadım. Fotoğraf yükleyebilirsin.", Https: "Kamera yalnız https adresinde çalışır. Fotoğraf yükleyebilirsin." };
    return sahneYazisi("Kamera açılamadı", m[e.name] || "Kamerayı başka bir uygulama kullanıyor olabilir. Fotoğraf yükleyebilirsin.");
  }
  $("video").srcObject = akis; await $("video").play();
  $("video").hidden = false; $("tuval").hidden = true; $("bos").hidden = true; $("cevir").hidden = false; $("orneklerKutu").hidden = true;
  devam();
}
function devam() { canli = true; yumusak = null; onceki = ""; kareler = 0; ayni = 0; ayrintiKapat(); $("canliEtiket").hidden = false; $("canliEtiket").textContent = "Bakıyorum…"; $("kamera").textContent = "Dondur"; dongu(); }
function dondur(yazi = "Görüntü donduruldu") { canli = false; $("video").pause(); $("canliEtiket").textContent = yazi; $("kamera").textContent = "Devam et"; }
function sahneYazisi(b, p) { $("tuval").hidden = $("video").hidden = $("canliEtiket").hidden = true; $("sonuc").hidden = true; $("orneklerKutu").hidden = false; $("bos").hidden = false; $("bos").querySelector("h1").textContent = b; $("yukleme").textContent = p; $("cubuk").hidden = true; }

let calisiyor = false;
async function dongu() {
  if (calisiyor) return; calisiyor = true;
  while (canli) {
    const vid = $("video");
    if (vid.readyState >= 2 && !document.hidden) {
      const piksel = kes(vid, vid.videoWidth, vid.videoHeight, 0.86), kucuk = kucukResim();
      try {
        const r = await calistir(piksel); if (!canli) break;
        if (yumusak) { const a = 0.45; for (const n of ["yaprak", "tur", "emb"]) for (let i = 0; i < r[n].length; i++) r[n][i] = a * r[n][i] + (1 - a) * yumusak[n][i]; }
        yumusak = r; r.kucuk = kucuk; kareler++;
        const s = degerlendir(r);
        ayni = s.anahtar === onceki ? ayni + 1 : 1;
        // Tek karelik yanılmalar ekrana çıkmasın: ad söylemek için aynı sonuç 5 kare üst üste gelmeli.
        if (s.anahtar !== son?.anahtar && ayni >= (s.tip === "belirsiz" ? 8 : 5)) goster(s);
        else if (s.anahtar === son?.anahtar) son = s;
        onceki = s.anahtar; $("canliEtiket").textContent = `Canlı · ${Math.round(r.ms)} ms`;
      } catch (e) { dondur("Hata: " + e.message); }
    }
    await new Promise(r => setTimeout(r, 120));
  }
  calisiyor = false;
}

async function fotograf(blob) {
  canli = false; akis?.getTracks().forEach(t => t.stop()); akis = null;
  $("kamera").textContent = "Kamerayı aç"; $("cevir").hidden = true; $("video").hidden = true;
  let img; try { img = await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch { return sahneYazisi("Bu dosyayı açamadım", "JPG, PNG ya da WebP bir fotoğraf dene."); }
  const t = $("tuval"), o = Math.min(1, 1400 / Math.max(img.width, img.height)); t.width = img.width * o; t.height = img.height * o; t.getContext("2d").drawImage(img, 0, 0, t.width, t.height);
  t.hidden = false; $("bos").hidden = true; $("canliEtiket").hidden = false; $("canliEtiket").textContent = "Bakıyorum…"; ayrintiKapat();
  try { // tam kare ile yakın plan sonucunun ortalaması
    const a = await calistir(kes(t, t.width, t.height, 1)); const kucuk = kucukResim(); const b = await calistir(kes(t, t.width, t.height, 0.75));
    for (const n of ["yaprak", "tur", "emb"]) for (let i = 0; i < a[n].length; i++) a[n][i] = (a[n][i] + b[n][i]) / 2;
    a.kucuk = kucuk; goster(degerlendir(a)); $("canliEtiket").textContent = `Fotoğraf · ${Math.round(a.ms + b.ms)} ms`;
  } catch (e) { $("canliEtiket").textContent = "Hata: " + e.message; }
}

// ---------- sonuç ----------
const yuzde = x => "%" + Math.round(x * 100);
const turAdi = t => t.t || t.e || t.l;
function goster(s) {
  son = s; const k = $("karar"); k.removeAttribute("data-onem"); $("sonuc").hidden = false; ayrintiKapat(); $("dogru").hidden = s.tip === "belirsiz";
  $("daha").hidden = s.tip === "belirsiz";
  if (s.tip === "yaprak") {
    const b = V.bitkiler[s.urun]; $("ad").textContent = b.ad; $("latince").textContent = b.latince;
    $("guven").textContent = (s.guven >= 0.85 ? "Eminim" : "Büyük ihtimalle") + " · " + yuzde(s.guven);
    if (s.durumKesin) { k.textContent = s.sinif.karar; k.dataset.onem = s.sinif.onem; }
    else k.textContent = SAGLIKLI_ORNEK_YOK.includes(s.urun) ? "Bu bitkinin sağlıklı yaprağını henüz öğrenmedim, durumu için bir şey söyleyemem." : "Yaprağın durumundan emin değilim. Tek yaprağı yakından ve ışıkta göster.";
  } else if (s.tip === "tur") {
    $("ad").textContent = turAdi(s.tur); $("latince").textContent = s.tur.l;
    $("guven").textContent = (s.emin ? "Büyük ihtimalle" : "Olabilir, emin değilim") + " · " + yuzde(s.guven);
    if (s.tur.y?.startsWith("Zehirli")) { k.textContent = s.tur.y; k.dataset.onem = "yuksek"; }
    else k.textContent = "Bu bitkinin hastalıklarını henüz öğrenmedim.";
  } else if (s.tip === "ogretilen") {
    $("ad").textContent = s.ad; $("latince").textContent = ""; $("guven").textContent = `Senin öğrettiğin bitki · ${s.adet} örnek`;
    k.textContent = "Bunu senin örneklerinden tanıdım. Hastalıklarını henüz öğrenmedim.";
  } else {
    $("ad").textContent = "Emin değilim"; $("latince").textContent = ""; $("guven").textContent = "Yeterince güçlü bir eşleşme yok";
    k.textContent = "Bitkiyi çerçeveye al, yaklaş ve ışığı artır. Tanımadığım bir bitkiyse bana öğretebilirsin.";
  }
}
function ayrintiKapat() { $("ayrinti").hidden = true; $("ayrinti").replaceChildren(); $("daha").setAttribute("aria-expanded", "false"); $("daha").textContent = "Daha fazla bilgi al"; }
function bolum(baslik, icerik, kaynak) {
  const d = el("section"); d.append(el("h3", baslik));
  if (Array.isArray(icerik)) { const u = el("ul"); icerik.forEach(x => u.append(el("li", x))); d.append(u); } else d.append(el("p", icerik));
  if (kaynak !== undefined) { const p = el("p", null, "kaynak"); const q = V.kaynaklar[kaynak]; if (q) { const a = el("a", q.ad); a.href = q.url; a.target = "_blank"; a.rel = "noopener"; p.append("Kaynak: ", a); } else p.textContent = "Genel bilgi, kaynağı henüz eklenmedi."; d.append(p); }
  return d;
}
function ayrintiAc() {
  if (canli) dondur(); const s = son, a = $("ayrinti"); a.replaceChildren();
  if (s.tip === "yaprak") {
    if (s.durumKesin) { a.append(bolum(s.sinif.saglikli ? "Bakım" : `${s.sinif.durum}: ne yapmalı?`, s.sinif.bakim, s.sinif.bakim_kaynak), bolum("Yenir mi?", s.sinif.yeme, s.sinif.yeme_kaynak)); }
    else a.append(bolum("Yenir mi?", "Durumdan emin olmadığım için yenir diyemem. Küflü ya da çürük ürünü yeme.", "iastate"));
    a.append(bolum("Bitki hakkında", V.bitkiler[s.urun].hakkinda, null));
    if (s.digerDurumlar.length > 1) a.append(bolum("Diğer olasılıklar", s.digerDurumlar.map(x => `${x.s.durum}: ${yuzde(x.p)}`)));
  } else if (s.tip === "tur") {
    if (s.tur.h) a.append(bolum("Bitki hakkında", s.tur.h, null));
    a.append(bolum("Yenir mi?", s.tur.y || "Bunun için doğrulanmış bir bilgim yok. Bu sonuca güvenip yeme.", s.tur.y ? s.tur.yk : undefined));
    const d = s.adaylar.slice(1).filter(x => x.v > 0.05); if (d.length) a.append(bolum("Diğer olasılıklar", d.map(x => `${turAdi(turler[x.i])} (${turler[x.i].l}): ${yuzde(x.v)}`)));
  } else a.append(bolum("Bitki hakkında", "Bu bitkiyi sen öğrettin, bilgi kartı henüz yok."), bolum("Yenir mi?", "Bunun için doğrulanmış bir bilgim yok. Bu sonuca güvenip yeme."));
  a.append(el("p", "Yukarıdakiler hazır metin. Soru sorup cevap alacağın yapay zekâ asistanı buraya bağlanacak, henüz bağlı değil.", "llm"));
  a.hidden = false; $("daha").setAttribute("aria-expanded", "true"); $("daha").textContent = "Bilgiyi kapat";
}

// ---------- öğrenme ----------
let kip = "ogret", tutulan = null;
function ogretPenceresi(k) {
  kip = k; tutulan = son; $("ogretDurum").textContent = ""; $("ogretAd").value = "";
  $("ogretBaslik").textContent = k === "duzelt" ? "Doğrusu ne?" : "Yeni bitki öğret";
  $("ogretMetin").textContent = k === "duzelt" ? "Yazdığın adı bu görüntüyle birlikte bu cihaza kaydederim." : akis ? "Bitkiyi çerçevede tut ve yavaşça çevir. 10 kare alıp hemen öğrenirim. Kayıt bu cihazda kalır." : "Şu anki fotoğrafı örnek alırım. Kamerayla öğretirsen 10 kare alırım, daha iyi tanırım.";
  $("ogretBaslat").textContent = k === "duzelt" ? "Kaydet" : "Öğret"; $("ogretBaslat").disabled = !akis && !son; listele(); $("ogretPencere").showModal();
}
function listele() {
  const g = {}; ornekler.filter(o => o.tur !== "onay").forEach(o => g[o.ad] = (g[o.ad] || 0) + 1); const k = $("ogretilenler"); k.replaceChildren();
  Object.entries(g).forEach(([ad, n]) => { const d = el("div", null, "ogr"), b = el("button", "Sil", "yalin"); b.type = "button"; b.setAttribute("aria-label", ad + " örneklerini sil"); b.onclick = async () => { await Ogren.adSil(ad); ornekler = await Ogren.hepsi(); listele(); }; d.append(el("span", `${ad} · ${n} örnek`), b); k.append(d); });
  if (ornekler.length) { const b = el("button", "Örnekleri eğitim için indir", "yalin"); b.type = "button"; b.onclick = () => { const a = el("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(ornekler.map(({ v, ...o }) => ({ ...o, v: Array.from(v, x => +x.toFixed(4)) })))], { type: "application/json" })); a.download = "leaflm-ornekler.json"; a.click(); }; k.append(b); }
}
async function kaydet(ad, tur, s) { const o = { ad, tur, v: s.v, kucuk: s.kucuk, tahmin: s.anahtar }; await Ogren.ekle(o); ornekler.push(o); }
$("ogretForm").onsubmit = async e => {
  e.preventDefault(); const ad = $("ogretAd").value.trim(); if (!ad) return; const b = $("ogretBaslat"); b.disabled = true;
  try {
    if (kip === "ogret" && akis) {
      canli = false; const v = $("video"); await v.play();
      for (let i = 1; i <= 10; i++) { const px = kes(v, v.videoWidth, v.videoHeight, i % 2 ? 0.86 : 0.7), kucuk = kucukResim(); const r = await calistir(px); await kaydet(ad, "ogret", { v: Ogren.normallestir(r.emb), kucuk, anahtar: "" }); $("ogretDurum").textContent = `${i} / 10 kare`; await new Promise(r => setTimeout(r, 350)); }
    } else await kaydet(ad, kip === "duzelt" ? "duzeltme" : "ogret", tutulan);
    ornekler = await Ogren.hepsi(); $("ogretPencere").close(); son = null;
    if (akis) { await $("video").play(); devam(); } else goster({ tip: "ogretilen", anahtar: "o:" + ad, ad, adet: ornekler.filter(o => o.ad === ad && o.tur !== "onay").length, v: tutulan.v, kucuk: tutulan.kucuk });
  } catch (x) { $("ogretDurum").textContent = "Kaydedemedim: " + x.message; } finally { b.disabled = false; }
};
$("ogretKapat").onclick = () => $("ogretPencere").close();
$("evet").onclick = async () => { const s = son; await kaydet($("ad").textContent, "onay", s); $("dogru").hidden = true; $("canliEtiket").hidden = false; $("canliEtiket").textContent = "Kaydettim, eğitimde kullanılabilir"; };
$("hayir").onclick = () => { if (canli) dondur(); ogretPenceresi("duzelt"); };
$("ogretAc").onclick = () => ogretPenceresi("ogret");

// ---------- düğmeler ----------
$("kamera").onclick = async () => { if (!akis) return kameraAc(); if (canli) dondur(); else { await $("video").play(); devam(); } };
$("cevir").onclick = () => { yon = yon === "environment" ? "user" : "environment"; kameraAc(); };
$("yukle").onclick = () => $("dosya").click();
$("dosya").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) fotograf(f); };
$("daha").onclick = () => $("ayrinti").hidden ? ayrintiAc() : ayrintiKapat();
$("sahne").ondragover = e => e.preventDefault(); $("sahne").ondrop = e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && V) fotograf(f); };
$("hakkindaAc").onclick = () => $("hakkinda").showModal();

function hakkindaYaz() {
  const k = $("hakkindaIc"), y = x => "%" + (x * 100).toFixed(1).replace(".", ","); k.append(el("h2", "Neyi tanır, neyi tanımaz?"));
  const ul = l => { const u = el("ul"); l.forEach(x => u.append(el("li", x))); return u; };
  const hasta = V.siniflar.filter(s => !s.saglikli).length;
  k.append(ul([`${Object.keys(V.bitkiler).length} ürünün yaprağını ve ${hasta} hastalığı kendi eğittiğimiz modelle tanır.`, `${(turler.length - 1).toLocaleString("tr")} bitki türünü Google'ın açık modeliyle tanır. Bunların hastalıklarını bilmez.`, "Maydanoz ve birçok ev bitkisi bu listede yok. Kamerayla öğretebilirsin.", "Mantar tanımaz. Emin değilse söyler."]));
  k.append(el("h3", "Ölçülen doğruluk"), ul([`Laboratuvar fotoğraflarında (PlantVillage) ${y(olcum.lab.dogruluk)} (${olcum.lab.adet} fotoğraf)`, `İnternetten toplanmış gerçek ortam fotoğraflarında (PlantDoc) ${y(olcum.saha.dogruluk)} (${olcum.saha.adet} fotoğraf)`, `Bu fotoğraflarda bir durum söylediğinde ${y(olcum.uygulama_saha.durumD / olcum.uygulama_saha.durum)} doğru. Kalanında durum söylemiyor`]), el("p", "İki ölçüm de eğitimde hiç kullanılmayan fotoğraflarla yapıldı. Uygulama tarım uzmanının yerini tutmaz.", "kaynak"));
  k.append(el("h3", "Kaynaklar"), ul(["Eğitim: PlantVillage (CC BY-SA 3.0), PlantDoc (CC BY 4.0), TensorFlow flower_photos (CC BY 2.0)", "Tür modeli: Google Coral, iNaturalist ile eğitilmiş MobileNetV2 (Apache 2.0)", ...orneklerK.map((o, i) => `Örnek fotoğraf ${i + 1}: ${o.kaynak.replace(/^.*?(CC-BY by .*?) - .*$/, "$1 (Flickr, CC BY 2.0)")}`)]));
}
async function hazir() {
  $("yukleme").textContent = "Kamerayı aç ya da bir fotoğraf yükle."; $("cubuk").hidden = true;
  for (const b of ["kamera", "yukle", "ogretAc"]) $(b).disabled = false;
  document.querySelectorAll("#ornekler button").forEach(b => b.disabled = false);
}
(async () => {
  try {
    const [a, t, o, ort, orn] = await Promise.all([json("data/hastaliklar.json"), json("data/turler.json"), json("data/olcum.json"), json("data/gomme_ortalama.json"), json("data/ornekler.json")]);
    V = a; turler = t; olcum = o; orneklerK = orn; toplamBayt = o.model_bayt; Ogren.ortalamaAyarla(ort);
    try { ornekler = await Ogren.hepsi(); } catch { ornekler = []; }
    [...new Set([...Object.values(V.bitkiler).map(b => b.ad), ...turler.filter(x => x.t).map(x => x.t), "Maydanoz", "Fesleğen", "Nane", "Dereotu", "Roka", "Marul"])].sort((x, y) => x.localeCompare(y, "tr")).forEach(x => $("adlar").append(new Option(x)));
    orn.forEach((r, i) => { const b = el("button"); b.disabled = true; b.type = "button"; const im = el("img"); im.src = "img/" + r.dosya; im.alt = `Örnek fotoğraf ${i + 1}`; b.append(im); b.onclick = async () => fotograf(await (await fetch(im.src)).blob()); $("ornekler").append(b); });
    hakkindaYaz(); isci.postMessage({ tip: "yukle" });
  } catch (e) { $("yukleme").textContent = "Uygulama verisi yüklenemedi. Sayfayı yenile."; console.error(e); }
})();
