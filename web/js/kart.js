// Ortak parçalar: sonuç kartı, bilgi bölümleri, yaprak çizimleri.
export const el = (tag, metin, sinif) => { const e = document.createElement(tag); if (metin != null) e.textContent = metin; if (sinif) e.className = sinif; return e; };
export const dugme = (metin, tik, sinif) => { const b = el("button", metin, sinif); b.type = "button"; b.onclick = tik; return b; };
export const liste = m => { const u = el("ul"); m.forEach(x => u.append(el("li", x))); return u; };

export function kaynakYaz(k) { // undefined: söylenecek bir şey yok, null: kaynağı eklenmemiş genel bilgi
  const p = el("p", null, "kaynak"); if (!k) { p.textContent = "Genel bilgi, kaynağı henüz eklenmedi."; return p; }
  const a = el("a", k.ad); a.href = k.url; a.target = "_blank"; a.rel = "noopener"; p.append("Kaynak: ", a); return p;
}
export function bolum(b) { const d = el("section"); d.append(el("h3", b.baslik), b.maddeler ? liste(b.maddeler) : el("p", b.metin)); if (b.kaynak !== undefined) d.append(kaynakYaz(b.kaynak)); return d; }

const IM = { "": "M12 10.8V18M12 6.2v.4", yok: "M5 12.5 10 17.5 19.5 7", orta: "M12 6v7.5M12 17.6v.4", yuksek: "M12 6v7.5M12 17.6v.4", soru: "M9 9.2a3 3 0 1 1 4.4 2.7c-1 .6-1.4 1.1-1.4 2.2M12 17.6v.4" };
export function karar(metin, onem = "") { const p = el("p", null, "karar"); p.dataset.onem = onem; p.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IM[onem] ?? IM[""]}"/></svg>`; p.append(el("span", metin)); return p; }

/** Sonuç kartı: ad, kısa karar, gerisi "Daha fazla bilgi al" arkasında. */
export function sonucKarti(s, { acinca, alt } = {}) {
  const k = el("article", null, "sonuc"); k.append(el("p", s.ust, "ust"), el("h2", s.ad)); if (s.latince) k.append(el("p", s.latince, "latince")); k.append(karar(s.karar, s.onem));
  if (s.ipuclari) k.append(liste(s.ipuclari));
  if (s.bolumler.length) {
    const ic = el("div", null, "ayrinti"); ic.hidden = true; ic.id = "ayrinti" + Math.random().toString(36).slice(2, 7);
    const b = dugme("Daha fazla bilgi al", () => { const ac = ic.hidden; ic.hidden = !ac; b.setAttribute("aria-expanded", ac); b.textContent = ac ? "Bilgiyi kapat" : "Daha fazla bilgi al"; if (ac) { ic.replaceChildren(...s.bolumler.map(bolum)); acinca?.(); } }, "ana");
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", ic.id); k.append(b, ic);
  }
  if (alt) k.append(alt); return k;
}

// Yaprakçıklardan kurulan çizimler: [x, y, açı, boy, en]
const CIZIM = { oval: [[32, 60, 0, 54, 21]], mizrak: [[32, 62, 0, 58, 11]], serit: [[26, 62, -14, 52, 6], [30, 62, 6, 58, 7], [34, 62, 26, 48, 6]],
  uclu: [[32, 40, -76, 27, 11], [32, 40, 76, 27, 11], [32, 42, 0, 38, 13]], el: [[32, 50, -98, 24, 10], [32, 50, 98, 24, 10], [32, 50, -50, 34, 12], [32, 50, 50, 34, 12], [32, 52, 0, 46, 14]],
  tuysu: [[32, 52, -66, 20, 7], [32, 52, 66, 20, 7], [32, 38, -62, 24, 9], [32, 38, 62, 24, 9], [32, 30, 0, 27, 11]] };
export function yaprakCiz(sekil) {
  const y = (x, y0, a, L, w) => `<g transform="translate(${x} ${y0})rotate(${a})"><path class="y1" d="M0 0C${-w * 1.25} ${-L * .22} ${-w * 1.15} ${-L * .7} 0 ${-L}Z"/><path class="y2" d="M0 0C${w * 1.25} ${-L * .22} ${w * 1.15} ${-L * .7} 0 ${-L}Z"/><path class="y3" d="M0 0V${-L * .86}"/></g>`;
  const c = CIZIM[sekil] || CIZIM.oval; return `<svg class="yaprakcik" viewBox="0 0 64 66" aria-hidden="true"><path class="y3" d="M32 65V${Math.min(...c.map(p => p[1]))}"/>${c.map(p => y(...p)).join("")}</svg>`;
}
