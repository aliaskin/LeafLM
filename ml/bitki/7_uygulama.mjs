import {readFileSync as r,writeFileSync as w} from "node:fs";import {adVer,durumVer,HASTALIK_URUNU} from "../../web/js/karar.js";
const D=new URL("../../web/data/",import.meta.url).pathname,VB=process.env.LEAFLM_BITKI||new URL("../../veri/bitki",import.meta.url).pathname,B=JSON.parse(r(D+"bitkiler.json")),S=JSON.parse(r(D+"hastaliklar.json")).siniflar,E=JSON.parse(r(VB+"/e3.json")),o=JSON.parse(r(D+"olcum.json"));
for(const n in E){const c={n:0,yaprak:0,urunD:0,durum:0,durumD:0,b:0,saglikYanlis:0};for(const e of E[n]){c.n++;const k=adVer(e.p,B.siralama,B.benzer);if(k.tip!="bitki"){c.b++;continue}c.yaprak++;const g=S[e.y];if(HASTALIK_URUNU[k.bitki]==g.bitki)c.urunD++;const d=durumVer(k.bitki,e.q,S);if(d?.sinif){c.durum++;if(d.sinif==g)c.durumD++;if(d.sinif.saglikli&&!g.saglikli)c.saglikYanlis++}}
 console.log(n,JSON.stringify(c));o[n=="pd_test"?"uygulama_saha":"uygulama_lab"]=c}
w(D+"olcum.json",JSON.stringify(o,null,1))
