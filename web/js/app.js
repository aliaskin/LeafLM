// Arayüz: kamera, fotoğraf, öğretme ve son bakılanlar. Tanıma işi tani.js içinde.
import * as Tani from "./tani.js";
import * as Gecmis from "./gecmis.js";
import * as Buyuk from "./buyuk.js";
import { Tempo } from "./tempo.js";
import { el, dugme, karar, sonucKarti, bolum } from "./kart.js";
import { sayfayiYaz } from "./sayfa.js";

const $ = id => document.getElementById(id);
const uyg = $("uygulama"), video = $("video"), tuval = $("tuval");
const tempo = new Tempo();
let akis = null, canli = false, donuyor = false, yon = "environment", son = null, sira = 0, modelHazir = false, veriHazir;
const veri = new Promise(ok => veriHazir = ok);

// ---------- durum: bos | kamera | foto ----------
function durum(d) { uyg.dataset.durum = d; $("kapat").hidden = d === "bos"; $("cevir").hidden = $("dondur").hidden = d !== "kamera"; video.hidden = d !== "kamera"; tuval.hidden = d !== "foto"; $("yukle").textContent = d === "foto" ? "Başka fotoğraf" : "Fotoğraf yükle"; $("kamera").hidden = d === "kamera"; }
const etiket = m => { $("etiket").textContent = m || ""; $("etiket").hidden = !m; };
const duyur = m => { $("duyuru").textContent = m; };
let bildirimZ; function bildir(m) { $("bildirim").textContent = m; $("bildirim").hidden = false; clearTimeout(bildirimZ); bildirimZ = setTimeout(() => $("bildirim").hidden = true, 4500); }
function yerlestir(...n) { $("sonucAlani").replaceChildren(...n); }
function mesaj(baslik, metin, ...ek) { son = null; const k = el("article", null, "sonuc"); k.append(el("h2", baslik), el("p", metin), ...ek); yerlestir(k); duyur(baslik + ". " + metin); }
function sahneyeGit() { const r = $("sahne").getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.5) uyg.scrollIntoView({ block: "start" }); }
function kameraKapat() { canli = false; akis?.getTracks().forEach(t => t.stop()); akis = null; video.srcObject = null; $("ogretKat").hidden = true; }
function basaDon() { kameraKapat(); sira++; son = null; durum("bos"); etiket(""); yerlestir(); }

// ---------- görüntü ----------
const kare = document.createElement("canvas"); kare.width = kare.height = 224; const kctx = kare.getContext("2d", { willReadFrequently: true });
function kes(kaynak, w, h, oran) { // ortadaki kareyi 224x224'e indir
  const s = Math.min(w, h) * oran; kctx.imageSmoothingQuality = "high"; kctx.fillStyle = "#7f7f7f"; kctx.fillRect(0, 0, 224, 224);
  kctx.drawImage(kaynak, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 224, 224); return kctx.getImageData(0, 0, 224, 224).data;
}
const kucukResim = () => kare.toDataURL("image/jpeg", 0.7);
const videoKes = oran => kes(video, video.videoWidth, video.videoHeight, oran);
async function modelBekle() { if (modelHazir) return; etiket("Modeller iniyor, birazdan bakacağım…"); await Tani.hazir; }

/** Çerçeve, modelin gerçekten baktığı kareyi göstersin (kısa kenarın %86'sı). */
function cerceveAyarla() {
  const { videoWidth: w, videoHeight: h } = video, s = $("sahne"); if (!w) return;
  const k = 0.86 * Math.min(w, h) * Math.max(s.clientWidth / w, s.clientHeight / h); s.style.setProperty("--cerceve", Math.min(k, s.clientHeight - 16, s.clientWidth - 16) + "px");
}
video.onloadedmetadata = video.onresize = cerceveAyarla; addEventListener("resize", cerceveAyarla);

// ---------- kamera ----------
async function kameraAc() {
  const n = ++sira; kameraKapat(); sahneyeGit();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "Https" });
    const a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: yon }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (n !== sira) { a.getTracks().forEach(t => t.stop()); return false; }
    akis = a; video.srcObject = a; durum("kamera"); await video.play();
  } catch (e) {
    if (n !== sira) return false; const m = { NotAllowedError: "Kamera izni verilmedi. Tarayıcı ayarından izin ver ya da fotoğraf yükle.", NotFoundError: "Bu cihazda kamera bulamadım. Fotoğraf yükleyebilirsin.", Https: "Kamera yalnız https adresinde çalışır. Fotoğraf yükleyebilirsin." };
    kameraKapat(); durum("bos"); etiket(""); mesaj("Kamera açılamadı", m[e.name] || "Kamerayı başka bir uygulama kullanıyor olabilir. Fotoğraf yükleyebilirsin."); return false;
  }
  return true;
}
function bakmayaBasla() {
  canli = true; Tani.kareSifirla(); tempo.sifirla(); son = null; $("dondur").textContent = "Dondur"; etiket("Bakıyorum…");
  const k = el("article", null, "sonuc bekle"); k.append(el("h2", "Bakıyorum"), el("p", "Tek bir yaprağı çerçeveye al ve yaklaş. Adını bulunca burada yazar.")); yerlestir(k); dongu();
}
const dondur = () => { canli = false; video.pause(); etiket("Görüntü donduruldu"); $("dondur").textContent = "Devam et"; };
async function dongu() {
  if (donuyor) return; donuyor = true;
  try { await modelBekle(); } catch { donuyor = false; return; }
  let yerlesti = false; // ekrandaki ad son karede de aynı çıktı mı
  while (canli) {
    if (video.readyState >= 2 && !document.hidden) try {
      const p = videoKes(0.86); if (!tempo.bak(p, yerlesti, performance.now())) { await new Promise(r => setTimeout(r, 250)); continue; }
      const t0 = performance.now(), r = await Tani.kareBak(p, kucukResim()); tempo.olc(performance.now() - t0); if (!canli) break;
      etiket("Canlı");
      yerlesti = !!son?.adVar && r.s.anahtar === son.anahtar;
      if (r.s.anahtar === son?.anahtar) Object.assign(son, { v: r.s.v, kucuk: r.s.kucuk }); else if (r.kararli) goster(r.s, "kamera");
    } catch (e) { dondur(); mesaj("Bir şey ters gitti", "Görüntüye bakarken hata oldu: " + e.message); }
    await new Promise(r => setTimeout(r, tempo.bekle(yerlesti)));
  }
  donuyor = false; if (canli) dongu();
}

// ---------- fotoğraf ----------
async function resimAc(blob) { try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch { return null; } }
async function fotograf(blob, ornek) {
  const n = ++sira; kameraKapat(); sahneyeGit(); const img = await resimAc(blob); if (n !== sira) return;
  if (!img) { durum("bos"); etiket(""); return mesaj("Bu dosyayı açamadım", "JPG, PNG ya da WebP bir fotoğraf dene."); }
  const o = Math.min(1, 1400 / Math.max(img.width, img.height)); tuval.width = img.width * o; tuval.height = img.height * o; tuval.getContext("2d").drawImage(img, 0, 0, tuval.width, tuval.height);
  durum("foto"); son = null; etiket("Bakıyorum…"); const b = el("article", null, "sonuc bekle"); b.append(el("h2", "Bakıyorum"), el("p", "Yaprağa bakıyorum, bir an sürer.")); yerlestir(b);
  try {
    await modelBekle(); if (n !== sira) return; etiket("Bakıyorum…");
    const s = await Tani.fotoBak(x => kes(tuval, tuval.width, tuval.height, x), kucukResim); if (n !== sira) return;
    etiket(ornek ? "Örnek fotoğraf" : "Senin fotoğrafın"); goster(s, ornek ? "ornek" : "foto");
  } catch (e) { if (n === sira) { etiket(""); mesaj("Fotoğrafa bakamadım", "Sayfayı yenileyip yeniden dene. (" + e.message + ")"); } }
}

// ---------- sonuç ----------
function goster(s, kaynak) {
  son = s; duyur(`${s.ad}. ${s.karar}`); let alt;
  if (s.adVar) {
    alt = el("div", null, "dogru"); alt.append(el("span", "Bu doğru mu?"),
      dugme("Evet", async () => { await Tani.ornekEkle(s.ad, "onay", s); alt.replaceChildren(el("span", "Teşekkürler, bu cihaza doğru örnek olarak kaydettim.")); }),
      dugme("Hayır", () => { if (canli) dondur(); ogretPenceresi({ duzelt: s }); }));
    if (kaynak !== "ornek") { Gecmis.ekle(s, kaynak); gecmisYaz(); }
  } else {
    alt = el("div", null, "dogru"); alt.append(el("span", "Tanımadığım bir bitki olabilir."), dugme("Bu bitkiyi öğret", () => { if (canli) dondur(); ogretPenceresi({ eldeki: s }); }));
    Buyuk.dugmeEkle(alt, () => { if (canli) dondur(); return akis ? { kaynak: video, w: video.videoWidth, h: video.videoHeight } : { kaynak: tuval, w: tuval.width, h: tuval.height }; });
  }
  yerlestir(sonucKarti(s, { alt, acinca: () => { if (canli) dondur(); } }));
}

// ---------- öğretme ----------
let ogretIs = {};
function ogretPenceresi(is = {}) {
  ogretIs = is; const d = !!is.duzelt; $("ogretAd").value = is.ad || ""; $("ogretHata").textContent = "";
  $("ogretBaslik").textContent = d ? "Doğrusu ne?" : "Yeni bitki öğret";
  $("ogretMetin").textContent = d ? "Yazdığın adı bu görüntüyle birlikte bu cihaza kaydederim, bir dahaki sefere hatırlarım." : "Adını yaz, sonra bitkiyi göster. Farklı açılardan ne kadar çok görürsem o kadar iyi tanırım.";
  $("ogretKaydet").hidden = !d; $("ogretKamera").hidden = $("ogretFoto").hidden = d; $("ogretPencere").showModal(); $("ogretAd").focus();
}
function ogretAdi() { const a = $("ogretAd").value.trim(); if (!a) { $("ogretHata").textContent = "Önce bitkinin adını yaz."; $("ogretAd").focus(); } return a; }
async function ogretBitti(ad, n) {
  ogretilenYaz(); const t = Tani.ogretilenler().find(x => x.ad === ad); bildir(`${ad} öğrendim. ${n} yeni örnek kaydettim.`); return t?.adet || n;
}
async function duzeltmeKaydet() {
  const ad = ogretAdi(); if (!ad) return; const s = ogretIs.duzelt;
  try { await Tani.ornekEkle(ad, "duzeltme", s); } catch (e) { $("ogretHata").textContent = "Kaydedemedim: " + e.message; return; }
  $("ogretPencere").close(); const n = await ogretBitti(ad, 1); if (akis) { await video.play(); bakmayaBasla(); } else goster({ ...Tani.ogretilenGorunum(ad, n), v: s.v, kucuk: s.kucuk }, "ornek");
}
async function kameraylaOgret() {
  const ad = ogretAdi(); if (!ad) return; $("ogretPencere").close();
  if (!akis) { if (!await kameraAc()) return; } else { canli = false; sahneyeGit(); await video.play(); }
  etiket(""); const n = sira; const k = $("ogretKat"), basla = $("ogretBasla"); k.hidden = false; basla.hidden = false; $("ogretKatMetin").textContent = `${ad} çerçevede mi?`; basla.focus({ preventScroll: true });
  yerlestir((() => { const a = el("article", null, "sonuc"); a.append(el("h2", ad), el("p", "Bitkiyi çerçeveye al ve Başla'ya dokun. 10 kare alacağım, o sırada yavaşça çevir.")); return a; })());
  const bitir = () => { k.hidden = true; if (akis && n === sira) bakmayaBasla(); };
  $("ogretVazgec").onclick = () => { ogretIs = {}; bitir(); };
  basla.onclick = async () => {
    basla.hidden = true; ogretIs = { suren: true }; const is = ogretIs;
    try {
      $("ogretKatMetin").textContent = "Hazırlanıyorum…"; await Tani.hazir;
      let i = 0; while (i < 10 && ogretIs === is && akis && n === sira) {
        const p = videoKes(i % 2 ? 0.86 : 0.7), kucuk = kucukResim(); await Tani.ornekEkle(ad, "ogret", { v: await Tani.ozet(p), kucuk });
        $("ogretKatMetin").textContent = `Öğreniyorum: ${++i} / 10`; await new Promise(r => setTimeout(r, 350));
      }
      if (i) await ogretBitti(ad, i);
    } catch (e) { bildir("Kaydedemedim: " + e.message); }
    if (ogretIs === is) bitir();
  };
}
async function fotograflaOgret(dosyalar) {
  const ad = $("ogretAd").value.trim(); $("ogretPencere").close(); bildir(`${ad} öğreniyorum…`); let n = 0;
  try {
    await Tani.hazir;
    for (const f of dosyalar) { const img = await resimAc(f); if (!img) continue; for (const o of [1, 0.75]) { const p = kes(img, img.width, img.height, o), kucuk = kucukResim(); await Tani.ornekEkle(ad, "ogret", { v: await Tani.ozet(p), kucuk }); } n++; }
    if (n) await ogretBitti(ad, n * 2); else bildir("Bu dosyaları açamadım. JPG, PNG ya da WebP dene.");
  } catch (e) { bildir("Kaydedemedim: " + e.message); }
}
function ogretilenYaz() {
  const l = Tani.ogretilenler(), k = $("ogretilenler");
  $("ogretilenBos").hidden = l.length > 0; $("disaAktar").hidden = !Tani.disaAktar();
  k.replaceChildren(...l.map(o => { const d = el("li"), im = el("img"); im.src = o.kucuk; im.alt = ""; const y = el("span"); y.append(el("b", o.ad), el("small", `${o.adet} örnek`)); const s = dugme("Sil", async () => { await Tani.ogretilenSil(o.ad); ogretilenYaz(); }); s.setAttribute("aria-label", `${o.ad} örneklerini sil`); d.append(im, y, s); return d; }));
}

// ---------- son bakılanlar ----------
const gun = t => new Date(t).toLocaleString("tr", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
function gecmisYaz() {
  const l = Gecmis.hepsi(); $("gecmis").hidden = !l.length;
  $("gecmisListe").replaceChildren(...l.map(x => { const d = el("li"), b = dugme(null, () => gecmisAc(x), "bakilan"), im = el("img"); im.src = x.g.kucuk; im.alt = ""; const y = el("span"); y.append(el("b", x.g.ad), el("small", gun(x.t))); b.append(im, y); d.append(b); return d; }));
}
function gecmisAc(x) {
  const im = el("img", null, "bakilanFoto"), s = x.g; im.src = s.kucuk; im.alt = `${s.ad}, baktığın görüntü`;
  $("bitkiIc").replaceChildren(im, el("p", `${gun(x.t)} · ${s.ust}`, "kaynak"), el("h2", s.ad), ...(s.latince ? [el("p", s.latince, "latince")] : []), karar(s.karar, s.onem), ...s.bolumler.map(bolum), dugme("Bu kaydı sil", () => { Gecmis.sil(x.id); gecmisYaz(); $("bitkiPencere").close(); }, "yalin"));
  $("bitkiPencere").showModal(); $("bitkiPencere").scrollTop = 0;
}

// ---------- düğmeler ----------
const kamerayiKullan = async () => { if (await kameraAc()) bakmayaBasla(); };
$("kamera").onclick = $("hizliKamera").onclick = kamerayiKullan;
$("dondur").onclick = async () => { if (canli) dondur(); else { await video.play(); bakmayaBasla(); } };
$("cevir").onclick = () => { yon = yon === "environment" ? "user" : "environment"; kamerayiKullan(); };
$("kapat").onclick = () => { basaDon(); $("kamera").focus({ preventScroll: true }); };
$("yukle").onclick = () => $("dosya").click();
$("dosya").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) fotograf(f); };
$("sahne").ondragover = e => { e.preventDefault(); $("sahne").classList.add("birak"); }; $("sahne").ondragleave = () => $("sahne").classList.remove("birak");
$("sahne").ondrop = e => { e.preventDefault(); $("sahne").classList.remove("birak"); const f = e.dataTransfer.files[0]; if (f) fotograf(f); };
$("ogretAc").onclick = () => veri.then(() => ogretPenceresi());
$("ogretForm").onsubmit = e => { e.preventDefault(); ogretIs.duzelt ? duzeltmeKaydet() : kameraylaOgret(); };
$("ogretFoto").onclick = () => { if (ogretAdi()) $("ogretDosya").click(); };
$("ogretDosya").onchange = e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) fotograflaOgret(f); };
$("disaAktar").onclick = () => { const a = el("a"); a.href = URL.createObjectURL(new Blob([Tani.disaAktar()], { type: "application/json" })); a.download = "leaflm-ornekler.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
$("gecmisSil").onclick = () => { if (confirm("Son baktıklarının hepsi bu cihazdan silinsin mi?")) { Gecmis.sil(); gecmisYaz(); } };
document.querySelectorAll("dialog").forEach(d => { d.addEventListener("click", e => { if (e.target === d) d.close(); }); d.querySelector("[data-kapat]").onclick = () => d.close(); });
new IntersectionObserver(([g]) => $("hizli").classList.toggle("var", !g.isIntersecting)).observe(uyg);

// ---------- açılış ----------
gecmisYaz();
(async () => {
  try {
    await Tani.yukle(o => { $("cubuk").value = o * 100; $("yuklemeMetin").textContent = `Modeller iniyor, ${Tani.yuzde(o)}`; });
    Tani.hazir.then(() => { modelHazir = true; $("yukleme").classList.add("bitti"); $("yuklemeMetin").textContent = "Hazır. " + Buyuk.gizlilik(); }, e => { $("yukleme").classList.add("bitti"); $("yuklemeMetin").textContent = "Modeller yüklenemedi. Sayfayı yenile."; console.error(e); });
    Buyuk.baslat().then(() => { if (modelHazir) $("yuklemeMetin").textContent = "Hazır. " + Buyuk.gizlilik(); });
    Tani.baslat(); sayfayiYaz({ ogret: ad => ogretPenceresi({ ad }) }); ogretilenYaz(); veriHazir();
    Tani.adlar().forEach(x => $("adlar").append(new Option(x)));
    $("ornekler").append(...Tani.ornekFotolar().map(o => { const b = dugme(null, async () => fotograf(await (await fetch(o.yol)).blob(), true)), im = el("img"); im.src = o.yol; im.alt = o.ad; im.width = im.height = 96; b.append(im); return b; }));
  } catch (e) { $("yukleme").classList.add("bitti"); $("yuklemeMetin").textContent = "Uygulama verisi yüklenemedi. Sayfayı yenile."; console.error(e); }
})();
