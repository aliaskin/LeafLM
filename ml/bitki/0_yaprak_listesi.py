# PlantVillage/PlantDoc TRAIN arrays -> jpg + list (path, plant, split, set); 10% kept as val
import os;KOK=os.path.abspath(__file__+'/../../..');V=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki');os.makedirs(V,exist_ok=True)  # veri klasoru
import numpy as np,json,os,csv
from PIL import Image
W=V+'/';C=json.load(open(W+'classes.json'));U={"Apple":"elma","Blueberry":"yaban_mersini","Cherry_(including_sour)":"kiraz","Corn_(maize)":"misir","Grape":"asma","Orange":"turuncgil","Peach":"seftali","Pepper,_bell":"biber","Potato":"patates","Raspberry":"ahududu","Soybean":"soya","Squash":"kabak","Strawberry":"cilek","Tomato":"domates"}
os.makedirs(W+'yap',exist_ok=True);rng=np.random.default_rng(3);out=[]
for n in('pv','pd'):
    X=np.load(W+n+'_train_x.npy',mmap_mode='r');y=np.load(W+n+'_train_y.npy');ks=[C[k].split('___')[0] for k in y]
    for i in range(len(y)):
        if ks[i] not in U: continue
        p=f'yap/{n}_{i}.jpg';Image.fromarray(np.asarray(X[i])).save(W+p,quality=92);out.append((p,U[ks[i]],'val' if rng.random()<.1 else 'train',n))
csv.writer(open(W+'yaprak.csv','w')).writerows(out)
import collections;print(collections.Counter((o[1],o[3]) for o in out if o[2]=='train'))
