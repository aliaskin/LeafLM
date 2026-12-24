import {readFileSync as r,writeFileSync as w,statSync} from "node:fs";import {adVer,ESIK} from "../../web/js/karar.js";
const D=new URL("../../web/data/",import.meta.url).pathname,VB=process.env.LEAFLM_BITKI||new URL("../../veri/bitki",import.meta.url).pathname,B=JSON.parse(r(D+"bitkiler.json")),s=process.argv[2],E=JSON.parse(r(`${VB}/e2_${s}.json`));
export function olc(ad,F=E){const c={n:0,ad:0,dogru:0,ikili:0,ikiliD:0,bn:0,bAd:0,yn:0,yAd:0},per={},zeh={n:0,yanlis:{}};
 for(const e of F){const k=adVer(e.p,B.siralama,B.benzer,null,{...ESIK,ad}),adli=k.tip=="bitki",ik=k.tip=="ikili";
  if(e.g=="_bilinmeyen"){c.bn++;c.bAd+=adli||ik}else if(e.g=="_bitki_degil"){c.yn++;c.yAd+=adli||ik}
  else{c.n++;const q=per[e.g]??={n:0,ad:0,dogru:0,ikili:0};q.n++;if(adli){c.ad++;q.ad++;if(k.bitki==e.g){c.dogru++;q.dogru++}}if(ik){c.ikili++;if(k.bitkiler.includes(e.g)){c.ikiliD++;q.ikili++}}
   if(e.g=="baldiran"){zeh.n++;if(adli&&k.bitki!=e.g)zeh.yanlis[k.bitki]=(zeh.yanlis[k.bitki]||0)+1}}}
 return {c,per,zeh}}
const y=(a,b)=>(100*a/b).toFixed(1);
if(s=="val")for(const a of [.4,.5,.55,.6,.65,.7,.75,.8]){const {c}=olc(a);console.log(a,`ad verdi ${y(c.ad,c.n)} doğru ${y(c.dogru,c.ad)} | ikili ${y(c.ikili,c.n)} doğru ${y(c.ikiliD,c.ikili)} | bilinmeyene ad ${y(c.bAd,c.bn)} | bitki değile ad ${y(c.yAd,c.yn)}`)}
else{const a=ESIK.ad,{c,per,zeh}=olc(a);console.log(a,JSON.stringify(c));for(const k of new Set(E.map(e=>e.s))){const z=olc(a,E.filter(e=>e.s==k)).c;console.log(k,"n",z.n,"ad",y(z.ad,z.n),"doğru",y(z.dogru,z.ad),"bilinmeyene",y(z.bAd,z.bn),"değile",y(z.yAd,z.yn))}console.log("baldıran",JSON.stringify(zeh));
 console.log(Object.entries(per).map(([k,q])=>`${k}:${y(q.ad,q.n)}/${q.ad?y(q.dogru,q.ad):"-"}`).join(" "));
 const o=JSON.parse(r(D+"olcum.json"));o.bitki={adet:c.n,ad_soyleme:c.ad/c.n,dogru_soylerse:c.dogru/c.ad,ikili:c.ikili/c.n,bilinmeyen_adet:c.bn,bilinmeyene_ad:c.bAd/c.bn,bitki_degil_adet:c.yn,bitki_olmayana_ad:c.yAd/c.yn,bitki_basina:per};o.model_bayt=statSync(D+"../models/bitki.onnx").size+statSync(D+"../models/yaprak.onnx").size;o.surum=process.argv[3]||"v2";w(D+"olcum.json",JSON.stringify(o,null,1))}
