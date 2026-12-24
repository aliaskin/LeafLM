// Ölçüm sayfası: modeller sitedekiyle aynı biçimde, ayrı iş parçacığında çalışır.
const $ = id => document.getElementById(id), satir = [];
const yaz = m => { satir.push(m); $("cikti").textContent = satir.join("\n"); };
const son = m => { $("cikti").textContent = [...satir, m].join("\n"); };
yaz(`${new Date().toLocaleString("tr")} · çekirdek: ${navigator.hardwareConcurrency ?? "?"} · bellek: ${navigator.deviceMemory ? navigator.deviceMemory + " GB ya da üstü" : "tarayıcı söylemiyor"} · WebGPU: ${navigator.gpu ? "var" : "yok"}`);
yaz(navigator.userAgent);
function olc(is, ilerle) {
  return new Promise((ok, no) => {
    const w = new Worker("isci.js", { type: "module" }); w.onerror = e => { w.terminate(); no(new Error(e.message || "iş parçacığı açılamadı")); };
    w.onmessage = ({ data }) => { if (data.ara) ilerle(data.ara); else { w.terminate(); data.hata ? no(new Error(data.hata)) : ok(data); } };
    w.postMessage(is);
  });
}
const ms = x => x.toFixed(0) + " ms";
function dugme(id, ad, is) {
  $(id).onclick = async () => {
    document.querySelectorAll("button").forEach(b => b.disabled = true); son(ad + ": çalışıyor…");
    const kilit = await navigator.wakeLock?.request("screen").catch(() => null);
    try { for (const i of is) { const r = await olc(i, a => son(`${i.ad}: ${a}`)); yaz(`${i.ad}: yükleme ${ms(r.yukle)}, ilk ${ms(r.ilk)}, orta ${ms(r.orta)}, en yavaş %10 ${ms(r.p90)}, ${r.n} kez${r.isinma ? `, son 10 sn / ilk 10 sn: ${r.isinma.toFixed(2)} kat` : ""}`); } }
    catch (e) { yaz(`${ad}: OLMADI, ${e.message}`); }
    kilit?.release(); document.querySelectorAll("button").forEach(b => b.disabled = false);
  };
}
dugme("b1", "Sitedeki modeller", [{ ad: "Sitedeki iki model birlikte", model: ["../models/yaprak.onnx", "../models/turler.onnx"], sure: 30000 }]);
dugme("b2", "Büyük model, işlemci", [{ ad: "28 milyonluk model, işlemci", model: ["yapay28m.onnx"], sure: 12000 }]);
dugme("b3", "Büyük model, ekran kartı", [{ ad: "28 milyonluk model, WebGPU", model: ["yapay28m.onnx"], sure: 12000, gpu: true }]);
$("kopya").onclick = async () => { try { await navigator.clipboard.writeText(satir.join("\n")); $("kopya").textContent = "Kopyalandı"; } catch { getSelection().selectAllChildren($("cikti")); $("kopya").textContent = "Seçtim, elle kopyala"; } setTimeout(() => $("kopya").textContent = "Sonucu kopyala", 2500); };
