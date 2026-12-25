# bitki.keras -> web/models/bitki.onnx (outputs prob, emb) ; python export2.py model.keras
import os;KOK=os.path.abspath(__file__+'/../../..');V=os.environ.get('LEAFLM_BITKI',KOK+'/veri/bitki');os.makedirs(V,exist_ok=True)  # veri klasoru
import os,json,sys,csv;os.environ['TF_CPP_MIN_LOG_LEVEL']='3'
import numpy as np,tensorflow as tf,onnx;from onnx import numpy_helper as nh
K=tf.keras;W=KOK+'/web/';m=K.models.load_model(sys.argv[1])
import importlib.util as iu
b=K.applications.MobileNetV3Large(input_shape=(224,224,3),include_top=False,weights=None,include_preprocessing=True)
i=K.Input((224,224,3),name='image');e=K.layers.GlobalAveragePooling2D(name='emb')(b(i,training=False));o=K.layers.Dense(m.output_shape[-1],activation='softmax',name='prob')(e);n=K.Model(i,[o,e]);n.set_weights(m.get_weights());x=np.random.rand(1,224,224,3).astype('f4')*255;n(x);assert abs(n.predict(x,verbose=0)[0]-m.predict(x,verbose=0)).max()<1e-4
n.export('/tmp/b.onnx',format='onnx',verbose=False);q=onnx.load('/tmp/b.onnx');g=q.graph;print([z.name for z in g.output])
names=['prob','emb'];ren={g.output[k].name:names[k] for k in(0,1)} if g.output[0].type.tensor_type.shape.dim[-1].dim_value==m.output_shape[-1] else {g.output[1].name:'prob',g.output[0].name:'emb'}
old=g.input[0].name;ren[old]='image'
for nd in g.node:
    nd.input[:]=[ren.get(v,v) for v in nd.input];nd.output[:]=[ren.get(v,v) for v in nd.output]
for z in list(g.output)+list(g.input): z.name=ren.get(z.name,z.name)
new=[];cs=[]
for t in list(g.initializer):
    a=nh.to_array(t)
    if a.dtype==np.float32 and a.size>64: new.append(nh.from_array(a.astype(np.float16),t.name+'_f16'));cs.append(onnx.helper.make_node('Cast',[t.name+'_f16'],[t.name],to=1))
    else: new.append(t)
del g.initializer[:];g.initializer.extend(new);nd=list(g.node);del g.node[:];g.node.extend(cs+nd);del g.value_info[:];onnx.checker.check_model(q);onnx.save(q,W+'models/bitki.onnx')
C=json.load(open(KOK+'/ml/bitki/bitki_sinif.json'));p=W+'data/bitkiler.json';d=json.load(open(p));miss=[c for c in C if c[0]!='_' and c not in d['bitkiler']];assert not miss,miss
d['siralama']=C;d['bitkiler']={k:v for k,v in d['bitkiler'].items() if k in C};json.dump(d,open(p,'w'),ensure_ascii=False,indent=1);print(os.path.getsize(W+'models/bitki.onnx'),len(d['bitkiler']))
