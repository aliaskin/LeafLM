import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kararVer } from "../web/js/karar.js";
import { enYakin } from "../web/js/ogren.js";
const oku = y => JSON.parse(readFileSync(new URL("../web/data/" + y, import.meta.url)));
const V = oku("hastaliklar.json"), T = oku("turler.json"), S = V.siniflar;
const yaprak = o => { const p = new Float32Array(S.length + 1); for (const [k, v] of Object.entries(o)) p[k === "yok" ? S.length : S.findIndex(s => s.sinif === k)] = v; return p; };
const tur = o => { const p = new Float32Array(T.length); for (const [k, v] of Object.entries(o)) p[T.findIndex(t => t.l === k)] = v; return p; };
const sor = (y, t, o) => kararVer(yaprak(y), tur(t), S, T, o);

test("hastalığı söyler", () => { const r = sor({ "Tomato___Late_blight": .8, "Tomato___Early_blight": .1, yok: .1 }, {}); assert.equal(r.urun, "Tomato"); assert.ok(r.durumKesin); assert.equal(r.sinif.durum, "Geç yanıklık (mildiyö)"); });
test("ürün belli, hastalık belirsizse durum söylemez", () => assert.equal(sor({ "Tomato___Late_blight": .45, "Tomato___Early_blight": .45 }, {}).durumKesin, false));
test("iki model çelişirse ürün demez", () => assert.equal(sor({ "Blueberry___healthy": .9 }, { "Monstera deliciosa": .8 }).tip, "tur"));
test("zayıf sonuçta emin değilim der", () => assert.equal(sor({ yok: .9 }, { "Monstera deliciosa": .2, background: .7 }).tip, "belirsiz"));
test("sağlıklı örneği olmayan üründe hastalık demez", () => assert.equal(sor({ "Orange___Haunglongbing_(Citrus_greening)": .99 }, {}).durumKesin, false));
test("öğretilen bitki öne geçer", () => assert.equal(sor({}, {}, { ad: "Maydanoz", benzerlik: .8, adet: 10 }).ad, "Maydanoz"));
test("onaylar benzerlik aramasına girmez", () => assert.equal(enYakin([1, 0], [{ ad: "x", tur: "onay", v: [1, 0] }]), null));
test("her kartın kaynağı tanımlı ya da açıkça boş", () => { for (const s of S) for (const k of [s.bakim_kaynak, s.yeme_kaynak]) assert.ok(k === null || V.kaynaklar[k], s.sinif); });
test("tür listesi modelin çıktısıyla aynı uzunlukta", () => assert.equal(T.length, 2102));
test("betiklerin aradığı her öğe sayfada var", () => {
  const oku = y => readFileSync(new URL("../web/" + y, import.meta.url), "utf8"), sayfa = oku("index.html");
  for (const f of ["js/app.js", "js/sayfa.js"]) for (const [, id] of oku(f).matchAll(/\$\("(\w+)"\)/g)) assert.ok(sayfa.includes(`id="${id}"`), `${f}: ${id}`);
});
