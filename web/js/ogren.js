// Uygulamanın "öğrenen" kısmı. Kullanıcının verdiği örnekler bu cihazda (IndexedDB) durur.
// Bir örnek = bitki modelinin çıkardığı 960 sayılık özet (gömme) + ad + küçük resim.
// Yeni örnekler anında benzerlik aramasında kullanılır, sonra model eğitimine de verilebilir.
let ort = null;
export function ortalamaAyarla(o) { ort = o; }

export function normallestir(emb) {
  const v = new Float32Array(emb.length); let n = 0;
  for (let i = 0; i < v.length; i++) { v[i] = Math.sqrt(Math.max(0, emb[i])) - (ort ? ort[i] : 0); n += v[i] * v[i]; }
  n = Math.sqrt(n) || 1; for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}
const nokta = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

export function enYakin(v, ornekler) {
  const g = new Map();
  for (const o of ornekler) { if (o.tur === "onay") continue; if (!g.has(o.ad)) g.set(o.ad, []); g.get(o.ad).push(nokta(v, o.v)); }
  let en = null;
  for (const [ad, s] of g) {
    s.sort((a, b) => b - a); const k = s.slice(0, 3); const benzerlik = k.reduce((a, b) => a + b, 0) / k.length;
    if (!en || benzerlik > en.benzerlik) en = { ad, benzerlik, adet: s.length };
  }
  return en;
}

const ac = () => new Promise((ok, no) => {
  const r = indexedDB.open("leaflm-2", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("ornek", { keyPath: "id", autoIncrement: true });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const islem = async (kip, f) => { const db = await ac(); return new Promise((ok, no) => { const t = db.transaction("ornek", kip); const r = f(t.objectStore("ornek")); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); };
export const hepsi = () => islem("readonly", s => s.getAll());
export const ekle = o => islem("readwrite", s => s.add({ ...o, tarih: new Date().toISOString() }));
export const adSil = async ad => { for (const o of await hepsi()) if (o.ad === ad) await islem("readwrite", s => s.delete(o.id)); };
