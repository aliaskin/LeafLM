// Aracın altındaki bölümler. Bütün sayılar ve listeler veri dosyalarından gelir, elle yazılmaz.
import * as Tani from "./tani.js";
import { el, dugme, liste, kaynakYaz, karar, yaprakCiz } from "./kart.js";
const $ = id => document.getElementById(id);

function bitkiPenceresi(b) {
  const p = $("bitkiPencere"), ic = $("bitkiIc"); ic.replaceChildren(el("h2", b.ad), el("p", b.latince, "latince"));
  if (b.zehirli) ic.append(karar(b.zehirli, "yuksek"), kaynakYaz(b.zehirKaynak));
  if (b.hakkinda) ic.append(el("p", b.hakkinda));
  if (b.not) ic.append(el("p", b.not, "kaynak"));
  if (b.hastaliklar.length) {
    ic.append(el("h3", "Ayırt ettiği hastalık ve zararlar"));
    b.hastaliklar.forEach(h => { const d = el("details"); d.name = "hastalik"; d.append(el("summary", h.ad), liste(h.bakim), kaynakYaz(h.kaynak)); ic.append(d); });
  }
  p.showModal(); p.scrollTop = 0;
}
function karo(b) {
  const k = dugme(null, () => bitkiPenceresi(b), "karo"); if (b.sekil) k.innerHTML = yaprakCiz(b.sekil);
  const n = b.hastaliklar.length, y = el("span"); y.append(el("b", b.ad), el("small", b.zehirli ? "Zehirli" : n ? `${n} hastalık` : b.sekil ? "Adını söyler" : b.latince, b.zehirli ? "zehir" : "")); k.append(y); return k;
}
function kapsamYaz(ogret) {
  const K = Tani.kapsam(); $("kapsamOzet").textContent = `${K.urun.length} ürünün yaprağını ve ${K.hastalikSayisi} hastalık ya da zararı kendi eğittiğimiz modelle ayırt eder. Birine dokun, neyi tanıdığını ve ne yapman gerektiğini gör.`;
  const AZ = 12; let hepsi = false;
  $("ayricaHepsi").onclick = () => { hepsi = true; ciz(); $("ayrica").children[AZ]?.focus(); };
  const ciz = () => {
    const q = $("bitkiAra").value.trim(), s = l => q ? l.filter(b => Tani.eslesir(b, q)) : l, a = s(K.urun), b = s(K.ayrica), c = q ? Tani.ara(q) : [];
    $("urunler").replaceChildren(...a.map(karo)); const kisa = !q && !hepsi && b.length > AZ + 3; $("ayrica").replaceChildren(...(kisa ? b.slice(0, AZ) : b).map(karo)); $("ayricaHepsi").hidden = !kisa; $("ayricaHepsi").textContent = `${b.length} bitkinin hepsini göster`; $("ayricaBaslik").hidden = !b.length; $("ayricaMetin").textContent = q ? "" : K.ayricaMetin;
    const d = $("aramaDurum"); d.replaceChildren(); if (!q) return;
    if (a.length || b.length) d.textContent = `${a.length + b.length} bitki bulundu.`;
    else if (c.length) d.append(el("p", "Kartı yok ama adını tanıyabilir:"), liste(c.map(x => x.ad === x.latince ? x.ad : `${x.ad} (${x.latince})`)));
    else { d.append(el("p", `“${q}” listede yok. Birkaç kareyle sen öğretebilirsin.`), dugme("Bu bitkiyi öğret", () => ogret(q), "ana")); }
  };
  $("bitkiAra").oninput = ciz; ciz();
}
function dogrulukYaz() {
  const D = Tani.dogruluk(); $("olcumNe").textContent = D.ne;
  $("cubuklar").replaceChildren(...D.cubuk.map(c => { const d = el("div", null, "olcum"), b = el("div", null, "cubuk"), i = el("i"); i.style.width = c.oran * 100 + "%"; b.append(i); d.append(el("strong", Tani.yuzde(c.oran, 1)), el("b", c.ad), b, el("p", c.alt)); return d; }));
  $("olcumNot").textContent = D.not;
  if (!D.nokta) return $("noktaKutu").remove();
  const n = D.nokta; $("noktaMetin").textContent = n.metin;
  $("noktalar").append(...[["dogru", n.dogru], ["yanlis", n.yanlis], ["sessiz", n.sessiz]].flatMap(([s, k]) => Array.from({ length: k }, () => el("i", null, s))));
  $("noktaAnahtar").append(...[["dogru", `Doğru söyledi: ${n.dogru}`], ["yanlis", `Yanlış söyledi: ${n.yanlis}`], ["sessiz", `Emin değilim dedi: ${n.sessiz}`]].map(([s, m]) => { const l = el("li", m); l.prepend(el("i", null, s)); return l; }));
}
function anlatimYaz() {
  const a = Tani.anlatim(1); if (!a) return;
  $("anlatimFoto").src = a.foto; $("anlatimFoto").alt = `Çerçeveye alınmış ${a.ad} yaprağı`;
  $("anlatimSonuc").append(el("b", a.ad), el("em", a.latince), karar(a.karar, a.onem)); $("anlatimBilgi").append(el("b", `${a.durum}: ne yapmalı?`), liste(a.bakim), kaynakYaz(a.kaynak));
}
function kaynakListesi() {
  $("kaynaklar").append(...Tani.kaynaklar().map(k => { const l = el("li"), a = el("a", k.ad); a.href = k.url; a.target = "_blank"; a.rel = "noopener"; l.append(a, el("span", k.ne), el("small", k.lisans)); return l; }));
  $("fotoKunye").textContent = "Örnek fotoğraflar " + Tani.fotoKunyesi();
}
export function sayfayiYaz({ ogret }) { for (const f of [anlatimYaz, () => kapsamYaz(ogret), dogrulukYaz, kaynakListesi]) f(); }
