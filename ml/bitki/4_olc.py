# python eval2.py val|test [step]  -> probabilities as the app computes them for an uploaded photo (three crops)
import os;KOK=os.path.abspath(__file__+'/../../..');V=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki');os.makedirs(V,exist_ok=True)  # veri klasoru
import csv,json,sys,numpy as np,onnxruntime as o
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
def init():
    global A;s=o.SessionOptions();s.log_severity_level=3;s.intra_op_num_threads=1;A=o.InferenceSession(KOK+'/web/models/bitki.onnx',s)
def ph(im,crops=(1,.75,.55)):
    w,h=im.size;P=0;E=0
    for k in crops:
        z=min(w,h)*k;x=np.asarray(im.crop((int((w-z)/2),int((h-z)/2),int((w+z)/2),int((h+z)/2))).resize((224,224),Image.BILINEAR))[None].astype('f4');p,e=A.run(['prob','emb'],{'image':x});P=P+p[0]/len(crops);E=E+e[0]/len(crops)
    return P,E
def f(r): 
    P,E=ph(Image.open(f'{V}/foto/{r[0]}.jpg').convert('RGB'));return r[2],r[1],P.astype('f2'),E.astype('f2')
if __name__=='__main__':
    s=sys.argv[1];R=[r for r in csv.reader(open(V+'/data_son.csv')) if r[3]==s][::int(sys.argv[2]) if len(sys.argv)>2 else 1]
    with ProcessPoolExecutor(4,initializer=init) as ex: Z=list(ex.map(f,R,chunksize=25))
    json.dump([dict(g=a,s=b,p=[round(float(v),4) for v in p]) for a,b,p,_ in Z],open(f'{V}/e2_{s}.json','w'));np.savez(f'{V}/e2_{s}.npz',E=np.array([z[3] for z in Z]),g=np.array([z[0] for z in Z]))
    C=json.load(open(KOK+'/ml/bitki/bitki_sinif.json'));P=np.array([z[2] for z in Z]);y=np.array([C.index(z[0]) for z in Z]);t=np.argsort(-P.astype('f4'),1);print(s,len(y),'top1',(t[:,0]==y).mean().round(3),'top3',(t[:,:3]==y[:,None]).any(1).mean().round(3))
