// Gizlilik sözü: kişi "Gönder" demeden hiçbir fotoğraf ağa çıkmaz.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
class Oge {
  constructor(t) { this.tag = t; this.cocuk = []; this.style = {}; this.olay = {}; this.textContent = ""; }
  append(...c) { this.cocuk.push(...c); } setAttribute() {} remove() { this.silindi = true; }
  addEventListener(o, f) { this.olay[o] = f; } showModal() { acik = this; } close() { acik = null; this.olay.close?.(); }
  getContext() { return { drawImage() {} }; } toBlob(ok) { ok("FOTO"); }
  bul(m) { for (const c of this.cocuk) { if (c.textContent === m) return c; const x = c.bul?.(m); if (x) return x; } }
}
let acik = null, acikSunucu = true; const istekler = [];
const oku = y => JSON.parse(readFileSync(new URL("../web/" + y, import.meta.url)));
globalThis.document = { createElement: t => new Oge(t), body: new Oge("body"), querySelector: () => null };
globalThis.fetch = async (y, o) => {
  if (y === "api/durum") return { ok: true, json: async () => ({ buyuk: acikSunucu }) };
  if (y === "api/buyuk") { istekler.push(o); return { ok: true, json: async () => ({ adaylar: [{ sinif: "Tomato___Late_blight", p: 0.9 }] }) }; }
  try { const j = oku(y); return { ok: true, json: async () => j }; } catch { return { ok: false }; }
};
const B = await import("../web/js/buyuk.js"), kaynak = () => ({ kaynak: {}, w: 800, h: 600 }), nefes = () => new Promise(r => setTimeout(r, 5));

test("sunucuda büyük model yoksa düğme çıkmaz, söz değişmez", async () => {
  acikSunucu = false; await B.baslat(); const a = new Oge("div"); B.dugmeEkle(a, kaynak); assert.equal(a.cocuk.length, 0); assert.equal(B.gizlilik(), B.GIZLILIK_KAPALI);
});
test("vazgeçince fotoğraf gitmez", async () => {
  acikSunucu = true; await B.baslat(); assert.equal(B.gizlilik(), B.GIZLILIK_ACIK); const a = new Oge("div"); B.dugmeEkle(a, kaynak);
  const is = a.cocuk[0].onclick(); await nefes(); assert.equal(istekler.length, 0); acik.bul("Vazgeç").onclick(); await is; assert.equal(istekler.length, 0);
});
test("Esc ile kapatmak izin sayılmaz", async () => {
  const a = new Oge("div"); B.dugmeEkle(a, kaynak); const is = a.cocuk[0].onclick(); await nefes(); acik.close(); await is; assert.equal(istekler.length, 0);
});
test("izin verilince tek fotoğraf izin başlığıyla gider, cevap okunur", async () => {
  const a = new Oge("div"); B.dugmeEkle(a, kaynak); const is = a.cocuk[0].onclick(); await nefes(); acik.bul("Gönder").onclick(); await is;
  assert.equal(istekler.length, 1); assert.equal(istekler[0].headers["X-Leaflm-Izin"], "evet"); assert.equal(istekler[0].body, "FOTO"); assert.match(a.cocuk[1].textContent, /^Domates, geç yanıklık/);
});
test("ağ hatasında İngilizce hata yerine anlaşılır cümle çıkar, düğme yeniden açılır", async () => {
  const eski = globalThis.fetch; globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  const a = new Oge("div"); B.dugmeEkle(a, kaynak); const is = a.cocuk[0].onclick(); await nefes(); acik.bul("Gönder").onclick(); await is; globalThis.fetch = eski;
  assert.match(a.cocuk[1].textContent, /ulaşamadım/); assert.equal(a.cocuk[0].disabled, false);
});
