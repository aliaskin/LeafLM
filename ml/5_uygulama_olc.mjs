// Uygulamanın kendi karar mantığıyla ölçüm: kaç fotoğrafa cevap verdi, kaçı doğru?
import {readFileSync as r,writeFileSync as w,statSync} from "node:fs";import {kararVer,ESIK} from "../web/js/karar.js";
const D=new URL("../web/data/",import.meta.url).pathname,CIKTI=(process.env.LEAFLM_VERI||new URL("../veri",import.meta.url).pathname)+"/cikti/",V=JSON.parse(r(D+"hastaliklar.json")),T=JSON.parse(r(D+"turler.json")),S=V.siniflar,E=JSON.parse(r(CIKTI+"eval.json")),out={};
for(const u of [.5,.6,.7])for(const n in E){const e=E[n];let c={n:e.y.length,yaprak:0,urunD:0,durum:0,durumD:0,tur:0,b:0,saglikYanlis:0};
 e.y.forEach((y,i)=>{const q=new Float32Array(2102);for(const k in e.Q[i])q[k]=e.Q[i][k];const k=kararVer(e.P[i],q,S,T,null,{...ESIK,urun:u,durum:u});
  if(k.tip==="yaprak"){c.yaprak++;const ok=S[y]?.bitki===k.urun;c.urunD+=ok;if(k.durumKesin){c.durum++;c.durumD+=S[y]===k.sinif;if(k.sinif.saglikli&&S[y]&&!S[y].saglikli)c.saglikYanlis++}}else if(k.tip==="tur")c.tur++;else c.b++});
 console.log(u,n,JSON.stringify(c),"urun%",(c.urunD/c.yaprak).toFixed(3),"durum%",(c.durumD/c.durum).toFixed(3));out[u+n]=c}
const f=E,mb=statSync(D+"../models/yaprak.onnx").size+statSync(D+"../models/turler.onnx").size;const g=(n,k)=>({dogruluk:+f[n].acc[k].toFixed(4),adet:f[n].acc[2]});
w(D+"olcum.json",JSON.stringify({lab:g("pv_test",0),saha:g("pd_test",0),lab_urun:g("pv_test",1),saha_urun:g("pd_test",1),yaprak_degil:g("neg_test",0),uygulama_saha:out["0.6pd_test"],uygulama_lab:out["0.6pv_test"],model_bayt:mb},null,1))
