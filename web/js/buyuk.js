// Büyük modele sorma: küçük model emin değilse ve kişi HER SEFERİNDE izin verirse tek fotoğraf sunucuya gider.
// Sunucuda büyük model bağlı değilse (varsayılan) sayfada hiçbir şey değişmez.
import { el, dugme } from "./kart.js";

export const GIZLILIK_KAPALI = "Fotoğrafın bu cihazdan çıkmaz.";
export const GIZLILIK_ACIK = "Fotoğrafın sen izin vermedikçe bu cihazdan çıkmaz.";
let acikMi = false, adlar = null;
export const gizlilik = () => acikMi ? GIZLILIK_ACIK : GIZLILIK_KAPALI;

export async function baslat() {
  try { const r = await fetch("api/durum", { signal: AbortSignal.timeout(8000) }); acikMi = r.ok && (await r.json()).buyuk === true; } catch { acikMi = false; }
  if (acikMi) { const b = document.querySelector(".teknik b"); if (b) b.textContent = GIZLILIK_ACIK; }
  return acikMi;
}

const json = y => fetch(y).then(r => r.ok ? r.json() : null, () => null);
/** Modelin sınıf adını okunur ada çevirir. Hem ürün+hastalık hem yalnız bitki sınıflarını tanır. */
export function okunurAd(sinif, V, B) {
  const s = V?.siniflar.find(x => x.sinif === sinif);
  if (s) return `${V.bitkiler[s.bitki].ad}, ${s.saglikli ? "sağlıklı görünüyor" : s.durum.toLocaleLowerCase("tr") + " belirtisi"}`;
  if (B?.bitkiler[sinif]) return B.bitkiler[sinif].ad;
  return null; // "yaprak değil", "bilinmeyen" ya da tanımadığımız sınıf
}
/** Sunucunun cevabını tek cümleye indirir. Emin değilse ad söylemez. */
export function cumle(adaylar, V, B, esik = 0.6) {
  const [a, ...d] = adaylar, ad = okunurAd(a.sinif, V, B);
  if (ad && a.p >= esik) return { emin: true, metin: `${ad} (%${Math.round(a.p * 100)}).` };
  const o = [ad, ...d.slice(0, 2).map(x => okunurAd(x.sinif, V, B))].filter(Boolean);
  return { emin: false, metin: "Büyük model de emin değil." + (o.length ? ` Aklına gelenler: ${o.join("; ")}.` : "") };
}

/** Ortadaki kareyi en çok 640 piksel JPEG yapar. Yeniden çizildiği için konum ve cihaz bilgisi gitmez. */
function kucult(kaynak, w, h) {
  const s = Math.min(w, h), n = Math.min(640, Math.round(s)), t = document.createElement("canvas"); t.width = t.height = n;
  const c = t.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(kaynak, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n);
  return new Promise(ok => t.toBlob(ok, "image/jpeg", 0.9));
}
function izinSor() {
  return new Promise(ok => {
    const d = el("dialog"), b = el("div", null, "dugmeler"); let cevap = false;
    const kapat = v => () => { cevap = v; d.close(); };
    d.setAttribute("aria-label", "Büyük modele sorma izni");
    b.append(dugme("Gönder", kapat(true), "ana"), dugme("Vazgeç", kapat(false)));
    d.append(el("h2", "Fotoğrafı gönderelim mi?"), el("p", "Bu tek fotoğraf Leaf LM sunucusuna gider, daha büyük bir model bakar. Baktıktan sonra saklanmaz."), b);
    b.style.marginTop = "20px"; d.addEventListener("close", () => { d.remove(); ok(cevap); }); document.body.append(d); d.showModal();
  });
}
/** Sonuç kartının altına düğme ekler. kaynakAl(): {kaynak, w, h} */
export function dugmeEkle(alan, kaynakAl) {
  if (!acikMi) return;
  const cevap = el("p"); cevap.setAttribute("role", "status"); cevap.hidden = true;
  const b = dugme("Büyük modele sor", async () => {
    const k = kaynakAl(), foto = await kucult(k.kaynak, k.w, k.h); // izin beklerken görüntü değişmesin
    if (!await izinSor()) return;
    b.disabled = true; cevap.hidden = false; cevap.textContent = "Büyük model bakıyor…";
    try {
      const r = await fetch("api/buyuk", { method: "POST", headers: { "Content-Type": "image/jpeg", "X-Leaflm-Izin": "evet" }, body: foto, signal: AbortSignal.timeout(45000) }), j = await r.json();
      if (!r.ok) { b.disabled = false; cevap.textContent = typeof j.detail === "string" ? j.detail : "Büyük model bu fotoğrafa bakamadı."; return; }
      adlar ??= await Promise.all([json("data/hastaliklar.json"), json("data/bitkiler.json")]);
      cevap.textContent = cumle(j.adaylar, ...adlar).metin; b.remove();
    } catch (e) { b.disabled = false; cevap.textContent = e.name === "TimeoutError" ? "Büyük model zamanında cevap vermedi. Yeniden dene." : "Büyük modele ulaşamadım. Yeniden dene."; }
  });
  alan.append(b, cevap);
}
