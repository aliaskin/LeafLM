# leaf (disease) model on photos where a crop is among the plant model's candidates; adds "q" to e2_{split}.json ; plus PV/PD val leaves -> e3v.json
import csv,json,sys,numpy as np,onnxruntime as o
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
import os;KOK=os.path.abspath(__file__+'/../../..');W=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki')+'/';C=json.load(open(KOK+'/ml/bitki/bitki_sinif.json'));U=[C.index(c) for c in 'elma yaban_mersini kiraz misir asma turuncgil seftali biber patates ahududu soya kabak cilek domates'.split()]
def init():
    global A,Y;s=o.SessionOptions();s.log_severity_level=3;s.intra_op_num_threads=1;A=o.InferenceSession(KOK+'/web/models/bitki.onnx',s);Y=o.InferenceSession(KOK+'/web/models/yaprak.onnx',s)
def cr(im,ks):
    w,h=im.size;m=min(w,h)
    for k in ks: z=m*k;yield np.asarray(im.crop((int((w-z)/2),int((h-z)/2),int((w+z)/2),int((h+z)/2))).resize((224,224),Image.BILINEAR))[None].astype('f4')
def q(p): return [round(float(v),4) for v in sum(Y.run(None,{Y.get_inputs()[0].name:x})[0][0] for x in cr(Image.open(p).convert('RGB'),(1,.75)))/2]
def f(a): return q(a[0]) if max(a[1][i] for i in U)>=.08 else None
def g(r):
    im=Image.open(W+r[0]).convert('RGB');return dict(g=r[1],s=r[3],p=[round(float(v),4) for v in sum(A.run(['prob'],{'image':x})[0][0] for x in cr(im,(1,.75,.55)))/3],q=q(W+r[0]))
if __name__=='__main__':
    s=sys.argv[1];st=int(sys.argv[2]) if len(sys.argv)>2 else 1;R=[r for r in csv.reader(open(W+'data_son.csv')) if r[3]==s][::st];E=json.load(open(W+f'e2_{s}.json'));assert len(R)==len(E)
    with ProcessPoolExecutor(4,initializer=init) as ex:
        for e,z in zip(E,ex.map(f,[(W+f'foto/{r[0]}.jpg',e['p']) for r,e in zip(R,E)],chunksize=20)): e['q']=z
        json.dump(E,open(W+f'e2q_{s}.json','w'))
        if s=='val':
            L=[r for r in csv.reader(open(W+'yaprak.csv')) if r[2]=='val'];L=[r for r in L if r[3]=='pd']+[r for r in L if r[3]=='pv'][::4];json.dump(list(ex.map(g,L)),open(W+'e3v.json','w'));print(len(L))
