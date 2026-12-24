import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adVer, durumVer, onaylanacak, urunOnayla, HASTALIK_URUNU } from "../web/js/karar.js";
import { enYakin } from "../web/js/ogren.js";
const oku = y => JSON.parse(readFileSync(new URL("../web/data/" + y, import.meta.url)));
const V = oku("hastaliklar.json"), B = oku("bitkiler.json"), S = V.siniflar;
const sira = B.siralama.length ? B.siralama : [...Object.keys(B.bitkiler), "_bilinmeyen", "_bitki_degil"];
const ver = (o, ogr) => adVer(sira.map(k => o[k] || 0), sira, B.benzer, ogr);
const yaprak = o => { const p = new Array(S.length + 1).fill(0); for (const [k, v] of Object.entries(o)) p[k === "yok" ? S.length : S.findIndex(s => s.sinif === k)] = v; return p; };

test("güçlü sonuçta adı söyler", () => assert.equal(ver({ marul: .8 }).bitki, "marul"));
test("zayıf sonuçta ad vermez, adayları gösterir", () => { const r = ver({ marul: .35, ispanak: .15, _bilinmeyen: .4 }); assert.equal(r.tip, "belirsiz"); assert.equal(r.adaylar[0].k, "marul"); });
test("karışan iki bitkide ikisini de söyler", () => assert.deepEqual(ver({ maydanoz: .45, kisnis: .4 }).bitkiler, ["maydanoz", "kisnis"]));
test("yaprak modeli ilk aday ürünü onaylayabilir, başka ürünü öne geçiremez", () => {
  const k = ver({ domates: .3, _bilinmeyen: .2 }); assert.equal(onaylanacak(k), "domates");
  assert.equal(urunOnayla(k, yaprak({ "Tomato___Late_blight": .9 }), S).bitki, "domates");
  assert.equal(urunOnayla(k, yaprak({ "Potato___Late_blight": .95 }), S).tip, "belirsiz");
  assert.equal(onaylanacak(ver({ marul: .4 })), null);
});
test("ilgisiz iki bitkide ikili ad vermez", () => assert.equal(ver({ maydanoz: .45, lale: .4 }).tip, "belirsiz"));
test("bitki yoksa söyler", () => assert.equal(ver({ _bitki_degil: .9 }).tip, "bitki_yok"));
test("bilinmeyen bitkiye ad vermez", () => assert.equal(ver({ _bilinmeyen: .9, marul: .1 }).tip, "belirsiz"));
test("baldıran ihtimali varsa maydanozda uyarır", () => { assert.equal(ver({ maydanoz: .7, baldiran: .15 }).baldiran, true); assert.equal(ver({ maydanoz: .9 }).baldiran, false); });
test("öğretilen bitki öne geçer", () => assert.equal(ver({ marul: .9 }, { ad: "Reyhan", benzerlik: .9, adet: 10 }).ad, "Reyhan"));

test("hastalık yalnız bilinen ürünlerde sorulur", () => assert.equal(durumVer("marul", yaprak({ "Tomato___Late_blight": .9 }), S), null));
test("hastalığı söyler", () => assert.equal(durumVer("domates", yaprak({ "Tomato___Late_blight": .8, "Tomato___Early_blight": .1 }), S).sinif.durum, "Geç yanıklık (mildiyö)"));
test("iki model farklı ürün görürse durum söylemez", () => assert.equal(durumVer("domates", yaprak({ "Potato___Late_blight": .9 }), S).neden, "emin_degil"));
test("yaprak görünmüyorsa durum söylemez", () => assert.equal(durumVer("domates", yaprak({ yok: .9 }), S).neden, "yaprak_yok"));
test("sağlıklı örneği olmayan üründe hastalık demez", () => assert.equal(durumVer("turuncgil", yaprak({ "Orange___Haunglongbing_(Citrus_greening)": .99 }), S).neden, "saglikli_yok"));

test("onaylar benzerlik aramasına girmez", () => assert.equal(enYakin([1, 0], [{ ad: "x", tur: "onay", v: [1, 0] }]), null));
test("her sınıfın kartı, her kartın geçerli kaynağı var", () => {
  const K = { ...V.kaynaklar, ...B.kaynaklar };
  for (const k of sira) if (!k.startsWith("_")) { const b = B.bitkiler[k]; assert.ok(b, k); for (const f of ["yeme_kaynak", "zehir_kaynak", "uyari_kaynak"]) if (b[f]) assert.ok(K[b[f]], k + " " + b[f]); }
  for (const s of S) for (const k of [s.bakim_kaynak, s.yeme_kaynak]) assert.ok(k === null || K[k], s.sinif);
  for (const u of Object.values(HASTALIK_URUNU)) assert.ok(V.bitkiler[u], u);
});

test("betiklerin aradığı her öğe sayfada var", () => {
  const oku = y => readFileSync(new URL("../web/" + y, import.meta.url), "utf8"), sayfa = oku("index.html");
  for (const f of ["js/app.js", "js/sayfa.js"]) for (const [, id] of oku(f).matchAll(/\$\("(\w+)"\)/g)) assert.ok(sayfa.includes(`id="${id}"`), `${f}: ${id}`);
});
