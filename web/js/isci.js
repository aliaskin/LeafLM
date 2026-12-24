// Modeller ayrı bir iş parçacığında çalışır ki kamera görüntüsü takılmasın.
import * as ort from "../vendor/ort/ort.wasm.min.mjs";
ort.env.wasm.wasmPaths = new URL("../vendor/ort/", import.meta.url).href;
ort.env.wasm.numThreads = 1;
let bitki, yaprak;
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
      const ad = m => new URL(`../models/${m}.onnx?s=${data.surum}`, import.meta.url);
      const [a, b] = await Promise.all([indir(ad("bitki"), bildir("a")), indir(ad("yaprak"), bildir("b"))]);
      const s = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
      bitki = await ort.InferenceSession.create(a, s); yaprak = await ort.InferenceSession.create(b, s);
      postMessage({ tip: "hazir" });
    } else {
      const t0 = performance.now(), px = data.piksel, f = new Float32Array(224 * 224 * 3);
      for (let i = 0, j = 0; i < px.length; i += 4) { f[j++] = px[i]; f[j++] = px[i + 1]; f[j++] = px[i + 2]; }
      const x = new ort.Tensor("float32", f, [1, 224, 224, 3]);
      if (data.model === "yaprak") {
        const y = await yaprak.run({ [yaprak.inputNames[0]]: x });
        postMessage({ tip: "sonuc", no: data.no, yaprak: y[yaprak.outputNames[0]].data, ms: performance.now() - t0 });
      } else {
        const y = await bitki.run({ image: x });
        postMessage({ tip: "sonuc", no: data.no, bitki: y.prob.data, emb: y.emb.data, ms: performance.now() - t0 });
      }
    }
  } catch (e) { postMessage({ tip: "hata", no: data.no, mesaj: String(e && e.message || e) }); }
};
