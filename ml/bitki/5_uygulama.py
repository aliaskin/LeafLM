# whole app (plant model, then disease model) on the PlantDoc / PlantVillage test photos
import os;KOK=os.path.abspath(__file__+'/../../..');V=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki');os.makedirs(V,exist_ok=True)  # veri klasoru
import json,numpy as np,onnxruntime as o
from PIL import Image
s=o.SessionOptions();s.log_severity_level=3;s.intra_op_num_threads=3;M=KOK+'/web/models/';A=o.InferenceSession(M+'bitki.onnx',s);Y=o.InferenceSession(M+'yaprak.onnx',s);yi=Y.get_inputs()[0].name;res={}
def crop(x,k): a=round(128*(1-k));return np.asarray(Image.fromarray(x).crop((a,a,256-a,256-a)).resize((224,224),Image.BILINEAR))[None].astype('f4')
for n,m in(('pd_test',None),('pv_test',500)):
    X=np.load(f'{V}/{n}_x.npy',mmap_mode='r');y=np.load(f'{V}/{n}_y.npy');ix=np.arange(len(X)) if not m else np.random.default_rng(0).permutation(len(X))[:m];L=[]
    for i in ix:
        c=[crop(np.asarray(X[i]),k) for k in(1,.75,.55)];p=sum(A.run(['prob'],{'image':z})[0][0] for z in c)/3;q=sum(Y.run(None,{yi:z})[0][0] for z in c[:2])/2;L.append(dict(y=int(y[i]),p=np.round(p,4).tolist(),q=np.round(q,4).tolist()))
    res[n]=L
json.dump(res,open(V+'/e3.json','w'))
