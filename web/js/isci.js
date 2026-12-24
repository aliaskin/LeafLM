// Modeller ayrı bir iş parçacığında çalışır ki kamera görüntüsü takılmasın.
import * as ort from "../vendor/ort/ort.wasm.min.mjs";
ort.env.wasm.wasmPaths = new URL("../vendor/ort/", import.meta.url).href;
ort.env.wasm.numThreads = 1;
let yaprak, tur;
async function indir(yol, ilerle) {
  const r = await fetch(yol); if (!r.ok) throw new Error(yol + " " + r.status);
  const okuyucu = r.body.getReader(), parca = []; let n = 0;
  for (;;) { const { done, value } = await okuyucu.read(); if (done) break; parca.push(value); n += value.length; ilerle(n); }
  return new Uint8Array(await new Blob(parca).arrayBuffer());
}
onmessage = async ({ data }) => {
  try {
    if (data.tip === "yukle") {
      const say = {}; const bildir = k => n => { say[k] = n; postMessage({ tip: "ilerleme", bayt: Object.values(say).reduce((a, b) => a + b, 0) }); };
      const [a, b] = await Promise.all([indir(new URL("../models/yaprak.onnx", import.meta.url), bildir("a")), indir(new URL("../models/turler.onnx", import.meta.url), bildir("b"))]);
      const s = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
      yaprak = await ort.InferenceSession.create(a, s); tur = await ort.InferenceSession.create(b, s);
      postMessage({ tip: "hazir" });
    } else {
      const t0 = performance.now(), px = data.piksel, u = new Uint8Array(224 * 224 * 3), f = new Float32Array(u.length);
      for (let i = 0, j = 0; i < px.length; i += 4) { f[j] = u[j] = px[i]; j++; f[j] = u[j] = px[i + 1]; j++; f[j] = u[j] = px[i + 2]; j++; }
      const y = await yaprak.run({ [yaprak.inputNames[0]]: new ort.Tensor("float32", f, [1, 224, 224, 3]) });
      const t = await tur.run({ image: new ort.Tensor("uint8", u, [1, 224, 224, 3]) });
      postMessage({ tip: "sonuc", no: data.no, yaprak: y[yaprak.outputNames[0]].data, tur: t.prob.data, emb: t.emb.data, ms: performance.now() - t0 });
    }
  } catch (e) { postMessage({ tip: "hata", no: data.no, mesaj: String(e && e.message || e) }); }
};
