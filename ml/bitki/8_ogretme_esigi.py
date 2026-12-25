import os;KOK=os.path.abspath(__file__+'/../../..');V=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki');os.makedirs(V,exist_ok=True)  # veri klasoru
import numpy as np,json,sys
z=np.load(V+'/e2_val.npz');E=np.sqrt(np.maximum(z['E'].astype('f4'),0));g=z['g'];mu=E.mean(0);json.dump([round(float(v),4) for v in mu],open(KOK+'/web/data/gomme_ortalama.json','w'));A=E-mu;A/=np.linalg.norm(A,axis=1,keepdims=True);rng=np.random.default_rng(0);print(E.min(),A.shape)
cl=[c for c in np.unique(g) if (g==c).sum()>=(12 if len(g)>3000 else 9) and c[0]!='_']
for th in(.45,.5,.55,.6,.65,.7):
    H=[];F=[]
    for c in cl:
        k=np.flatnonzero(g==c);tr=rng.choice(k,min(8,len(k)-3),False);te=np.setdiff1d(np.arange(len(g)),tr);q=np.sort(A[te]@A[tr].T,1)[:,-3:].mean(1)>=th;H.append(q[g[te]==c].mean());F.append(q[g[te]!=c].mean())
    print(th,'hit %.2f false %.4f'%(np.mean(H),np.mean(F)))
