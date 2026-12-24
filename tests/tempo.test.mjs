import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Tempo, izCikar, fark, AYAR } from "../web/js/tempo.js";
globalThis.document ??= {}; // kart.js yalnız çağrılınca kullanır
const { cumle, okunurAd } = await import("../web/js/buyuk.js");
const kare = (f) => { const p = new Uint8ClampedArray(224 * 224 * 4); for (let i = 0; i < 224 * 224; i++) p.fill(f(i % 224, (i / 224) | 0), i * 4, i * 4 + 3); return p; };
const A = kare(x => x), B = kare(x => x + 2), C = kare(x => 223 - x);

test("özet, düz griyi olduğu gibi verir", () => assert.ok(Math.abs(izCikar(kare(() => 100))[0] - 100) < 0.5));
test("küçük titreme aynı, başka görüntü farklı sayılır", () => { assert.ok(fark(izCikar(A), izCikar(B)) < AYAR.ayni); assert.ok(fark(izCikar(A), izCikar(C)) > AYAR.ayni); });
test("ad bulunana kadar her kareye bakar", () => { const t = new Tempo(); assert.ok(t.bak(A, false, 0)); assert.ok(t.bak(A, false, 100)); });
test("ad bulununca aynı görüntüye bakmaz, değişince ya da süre dolunca bakar", () => {
  const t = new Tempo(); t.bak(A, true, 0); assert.equal(t.bak(B, true, 500), false); assert.equal(t.bak(C, true, 1000), true); assert.equal(t.bak(C, true, 1000 + AYAR.enUzunAtlama), true);
});
test("yavaş cihazda daha çok dinlenir, sınırı aşmaz", () => {
  const t = new Tempo(); t.olc(100); assert.equal(t.bekle(false), 60); assert.equal(t.bekle(true), 400); t.sifirla(); t.olc(400); assert.equal(t.bekle(false), 200); assert.equal(t.bekle(true), 1200); t.sifirla(); t.olc(5000); assert.equal(t.bekle(true), AYAR.enCok);
});

const V = JSON.parse(readFileSync(new URL("../web/data/hastaliklar.json", import.meta.url)));
test("büyük modelin cevabı okunur ada çevrilir", () => {
  assert.match(okunurAd("Tomato___Late_blight", V, null), /^Domates, geç yanıklık/); assert.equal(okunurAd("_not_leaf", V, null), null);
  assert.equal(okunurAd("maydanoz", V, { bitkiler: { maydanoz: { ad: "Maydanoz" } } }), "Maydanoz");
});
test("emin değilse kesin ad söylemez", () => {
  const r = cumle([{ sinif: "Tomato___healthy", p: .4 }, { sinif: "_not_leaf", p: .3 }], V, null); assert.equal(r.emin, false); assert.match(r.metin, /emin değil/);
  assert.equal(cumle([{ sinif: "_not_leaf", p: .95 }], V, null).emin, false); assert.equal(cumle([{ sinif: "Tomato___healthy", p: .9 }], V, null).emin, true);
});
test("sunucu kapalıyken gizlilik sözü değişmez", async () => { const { gizlilik, GIZLILIK_KAPALI } = await import("../web/js/buyuk.js"); assert.equal(gizlilik(), GIZLILIK_KAPALI); });
