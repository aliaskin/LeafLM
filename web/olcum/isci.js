const CDN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
onmessage = async ({ data }) => {
  try {
    let ort;
    if (data.gpu) {
      if (!navigator.gpu || !await navigator.gpu.requestAdapter()) throw new Error("bu tarayıcıda WebGPU yok");
      ort = await import(CDN + "ort.webgpu.min.mjs"); ort.env.wasm.wasmPaths = CDN;
    } else { ort = await import("../vendor/ort/ort.wasm.min.mjs"); ort.env.wasm.wasmPaths = new URL("../vendor/ort/", import.meta.url).href; }
    ort.env.wasm.numThreads = 1;
    const dosya = await Promise.all(data.model.map(async y => { const r = await fetch(y); if (!r.ok) throw new Error(y + " " + r.status); return new Uint8Array(await r.arrayBuffer()); }));
    postMessage({ ara: "açılıyor…" });
    const t = performance.now(), o = []; for (const d of dosya) o.push(await ort.InferenceSession.create(d, { executionProviders: [data.gpu ? "webgpu" : "wasm"], graphOptimizationLevel: "all" }));
    const yukle = performance.now() - t;
    const giris = o.map(s => { const m = s.inputMetadata[0], b = m.shape.map(v => typeof v === "number" && v > 0 ? v : 1), n = b.reduce((a, c) => a * c); return { [m.name]: new ort.Tensor(m.type, m.type === "uint8" ? new Uint8Array(n).fill(90) : new Float32Array(n).fill(0.4), b) }; });
    const sur = [], bas = performance.now(); let ilk = 0;
    for (;;) {
      const a = performance.now(); for (let i = 0; i < o.length; i++) { const c = await o[i].run(giris[i]); for (const k in c) await c[k].getData(); }
      const g = performance.now() - a; if (!ilk) ilk = g; else sur.push([a - bas, g]);
      if (performance.now() - bas > data.sure && sur.length >= 3) break;
      if (sur.length % 5 === 0) postMessage({ ara: `${sur.length}. bakış, ${g.toFixed(0)} ms` });
    }
    const ort2 = l => l.reduce((a, b) => a + b, 0) / l.length, s = sur.map(x => x[1]).sort((a, b) => a - b), top = sur.at(-1)[0];
    const bir = sur.filter(x => x[0] < 10000).map(x => x[1]), iki = sur.filter(x => x[0] > top - 10000).map(x => x[1]);
    postMessage({ yukle, ilk, orta: s[s.length >> 1], p90: s[Math.floor(s.length * 0.9)], n: s.length, isinma: data.sure >= 30000 ? ort2(iki) / ort2(bir) : 0 });
  } catch (e) { postMessage({ hata: String(e?.message || e) }); }
};
