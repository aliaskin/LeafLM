import os;KOK=os.path.abspath(__file__+'/../../..');V=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki');os.makedirs(V,exist_ok=True)  # veri klasoru
import os,sys,csv,json,time,random,collections,shutil,numpy as np
os.environ['TF_CPP_MIN_LOG_LEVEL']='2'
import tensorflow as tf
from tensorflow import keras as K
L=K.layers;W=V+'/';CK=os.environ.get('LEAFLM_YEDEK',V+'/yedek')+'/';os.makedirs(CK,exist_ok=True);np.random.seed(1);tf.random.set_seed(1);random.seed(1)
S=192;B=48
R=[r for r in csv.reader(open(W+'data_son.csv'))];C=json.load(open(KOK+'/ml/bitki/bitki_sinif.json'));N=len(C);ix={c:i for i,c in enumerate(C)}
HERB={ix[c] for c in 'maydanoz kisnis dereotu rezene marul feslegen nane ispanak roka kereviz pirasa taze_sogan frenk_sogani lahana kara_lahana pazi_pancar semizotu tere melisa turp havuc adacayi kekik biberiye pothos deve_tabani'.split() if c in ix}
tr=[(W+'foto/'+r[0]+'.jpg',ix[r[2]]) for r in R if r[3]=='train'];bg=[p for p,y in tr if C[y]=='_bitki_degil'];print(len(tr),N,flush=True)
by=collections.defaultdict(list)
for p,y in tr: by[y].append(p)
YP=[r for r in csv.reader(open(W+'yaprak.csv'))];lf={k:collections.defaultdict(list) for k in('pv','pd')}
for p,c,sp,k in YP:
    if sp=='train': lf[k][ix[c]].append(W+p)
wt=np.array([{'_bilinmeyen':9.,'_bitki_degil':5.}.get(C[i],1.) for i in range(N)]);wt/=wt.sum() # every plant equally often
def gen():
    q={i:[] for i in by}
    while 1:
        for y in np.random.choice(N,2048,p=wt):
            u=random.random();k='pv' if u<.2 else 'pd' if u<.42 else None
            if k and lf[k].get(int(y)): yield random.choice(lf[k][int(y)]),random.choice(bg),int(y),k=='pv' and random.random()<.6;continue
            if not q[y]: q[y]=by[y][:];random.shuffle(q[y])
            y=int(y);paste=y in HERB and random.random()<.3
            yield q[y].pop(),random.choice(bg),y,paste
def load(p): return tf.cast(tf.io.decode_jpeg(tf.io.read_file(p),3,dct_method='INTEGER_FAST'),tf.float32)
def crop(x,lo,hi=1.):
    h=tf.cast(tf.shape(x)[0],tf.float32);w=tf.cast(tf.shape(x)[1],tf.float32);m=tf.minimum(h,w);s=m*tf.sqrt(tf.random.uniform([],lo,hi));r=tf.exp(tf.random.uniform([],-.2,.2));ch=tf.minimum(h,s*r);cw=tf.minimum(w,s/r)
    oy=tf.random.uniform([],0,1.)*(h-ch);ox=tf.random.uniform([],0,1.)*(w-cw)
    return tf.image.crop_and_resize(x[None],[[oy/(h-1),ox/(w-1),(oy+ch-1)/(h-1),(ox+cw-1)/(w-1)]],[0],(S,S))[0]
def paste_on(x,b):
    # leafy plant cut out by its greenness and put, smaller, on an indoor photo (like a sprig held up in a kitchen)
    r,g,bl=x[...,0],x[...,1],x[...,2];e=2*g-r-bl;m=tf.cast((e>22.)&(g>35.),tf.float32)[None,...,None];m=tf.nn.avg_pool2d(m,9,1,'SAME');m=tf.clip_by_value((m-.35)*4,0,1)[0];a=tf.reduce_mean(m)
    def go():
        s=tf.cast(tf.random.uniform([],.45,1.)*S,tf.int32);z=tf.image.resize(x,(s,s));k=tf.image.resize(m,(s,s));oy=tf.random.uniform([],0,S-s+1,tf.int32);ox=tf.random.uniform([],0,S-s+1,tf.int32)
        k=tf.image.pad_to_bounding_box(k,oy,ox,S,S);z=tf.image.pad_to_bounding_box(z,oy,ox,S,S);return z*k+b*(1-k)
    return tf.cond((a>.08)&(a<.8),go,lambda:x)
def aug(p,q,y,do):
    x=crop(load(p),.25);x=tf.image.random_flip_left_right(x)
    x=tf.cond(do,lambda:paste_on(x,crop(load(q),.3)),lambda:x)
    if tf.random.uniform([])<.2: x=tf.image.rot90(x,tf.random.uniform([],0,4,tf.int32))
    x=tf.image.random_brightness(x,45.);x=tf.image.random_contrast(x,.65,1.4)
    x=x*tf.random.uniform([3],.86,1.14) # warm / cold indoor light
    x=tf.clip_by_value(x,0,255);x=tf.image.random_saturation(x/255.,.6,1.4)*255.
    if tf.random.uniform([])<.2: z=tf.random.uniform([],70,130,tf.int32);x=tf.image.resize(tf.image.resize(x,(z,z)),(S,S))
    x=tf.clip_by_value(x+tf.random.normal((S,S,3))*tf.random.uniform([],0,8.),0,255);x=tf.ensure_shape(x,(S,S,3));return x,tf.one_hot(y,N)
ds=tf.data.Dataset.from_generator(gen,output_signature=(tf.TensorSpec((),tf.string),tf.TensorSpec((),tf.string),tf.TensorSpec((),tf.int32),tf.TensorSpec((),tf.bool))).map(aug,num_parallel_calls=4).batch(B).prefetch(4)
va=[(W+'foto/'+r[0]+'.jpg',ix[r[2]]) for r in R if r[3]=='val'];random.shuffle(va);va=va[:2500]
def cen(p,y):
    x=load(p);h=tf.shape(x)[0];w=tf.shape(x)[1];m=tf.minimum(h,w);x=x[(h-m)//2:(h-m)//2+m,(w-m)//2:(w-m)//2+m];return tf.ensure_shape(tf.image.resize(x,(224,224)),(224,224,3)),y
vd=tf.data.Dataset.from_tensor_slices(([p for p,_ in va],[y for _,y in va])).map(cen,num_parallel_calls=4).batch(64).prefetch(2)
vl=[(W+p,ix[c]) for p,c,sp,k in YP if sp=='val' and k=='pd']+random.sample([(W+p,ix[c]) for p,c,sp,k in YP if sp=='val' and k=='pv'],250);vld=tf.data.Dataset.from_tensor_slices(([p for p,_ in vl],[y for _,y in vl])).map(cen,num_parallel_calls=4).batch(64);npd=len(vl)-250
def build(sz=None):
    b=K.applications.MobileNetV3Large(input_shape=(sz or None,sz or None,3) if sz else None,include_top=False,weights='imagenet',include_preprocessing=True)
    i=K.Input((sz,sz,3),name='image');x=b(i,training=False);x=L.GlobalAveragePooling2D(name='emb')(x);o=L.Dense(N,activation='softmax',name='prob')(L.Dropout(.25)(x));return K.Model(i,o),b
def val(m,t):
    P=m.predict(vd,verbose=0);y=np.array([y for _,y in va]);o=np.argsort(-P,1);r=dict(top1=round(float((o[:,0]==y).mean()),3),top3=round(float((o[:,:3]==y[:,None]).any(1).mean()),3))
    for c in('maydanoz','marul','kisnis','nane','_bilinmeyen','_bitki_degil'):
        if c in ix: r[c]=round(float((o[y==ix[c],0]==ix[c]).mean()),2)
    q=m.predict(vld,verbose=0).argmax(1)==np.array([y for _,y in vl]);r['pd_yaprak']=round(float(q[:npd].mean()),3);r['pv_yaprak']=round(float(q[npd:].mean()),3)
    print(t,r,flush=True)
if __name__=='__main__':
    ep,steps,head=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]);m,b=build();ls=K.losses.CategoricalCrossentropy(label_smoothing=.08);t0=time.time()
    if head:
        b.trainable=False;m.compile(K.optimizers.Adam(2e-3),ls);m.fit(ds,steps_per_epoch=head,epochs=1,verbose=2);val(m,'head %d'%(time.time()-t0))
    else: m.set_weights(K.models.load_model(W+'bitki.keras').get_weights())
    b.trainable=True
    for l in b.layers:
        if isinstance(l,L.BatchNormalization): l.trainable=False
    lr=float(sys.argv[4]) if len(sys.argv)>4 else 5e-4
    m.compile(K.optimizers.AdamW(K.optimizers.schedules.CosineDecay(1e-5,ep*steps-200,warmup_target=lr,warmup_steps=200),weight_decay=1e-4,clipnorm=1.),ls)
    for e in range(ep):
        h=m.fit(ds,steps_per_epoch=steps,epochs=1,verbose=0);m.save(W+'bitki.t.keras');os.replace(W+'bitki.t.keras',W+'bitki.keras');shutil.copy(W+'bitki.keras',CK);val(m,'ep%d loss %.3f %ds'%(e,h.history['loss'][0],time.time()-t0))
