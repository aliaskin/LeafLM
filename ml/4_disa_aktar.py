import yollar as Y
import os, json, sys

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np, tensorflow as tf, onnxruntime as o
from tensorflow import keras

m = keras.models.load_model(sys.argv[1])
m(np.zeros((1, 224, 224, 3), "f4"))
m.export(str(Y.CIKTI / "yaprak.onnx"), format="onnx", verbose=False)
import onnx
from onnx import numpy_helper as nh

W = str(Y.REPO) + "/web/"
# half-size file: weights stored as float16, cast back to float32 when loaded
q = onnx.load(str(Y.CIKTI / "yaprak.onnx"))
g = q.graph
new = []
casts = []
for t in list(g.initializer):
    a = nh.to_array(t)
    if a.dtype == np.float32 and a.size > 64:
        new.append(nh.from_array(a.astype(np.float16), t.name + "_f16"))
        casts.append(onnx.helper.make_node("Cast", [t.name + "_f16"], [t.name], to=1))
    else:
        new.append(t)
del g.initializer[:]
g.initializer.extend(new)
nodes = list(g.node)
del g.node[:]
g.node.extend(casts + nodes)
onnx.checker.check_model(q)
onnx.save(q, W + "models/yaprak.onnx")
s = o.SessionOptions()
s.intra_op_num_threads = 1
s.log_severity_level = 3
A = o.InferenceSession(W + "models/yaprak.onnx", s)
B = o.InferenceSession(W + "models/turler.onnx", s)
n = A.get_inputs()[0].name
C = json.load(open(str(Y.CIKTI / "classes.json")))


def crop(x, r):
    a = round(256 * (1 - r) / 2)
    return tf.image.resize(x[:, a : 256 - a, a : 256 - a], (224, 224), antialias=True).numpy()


res = {}
for name in ("pv_test", "pd_test", "neg_test"):
    X = np.load(f"{Y.CIKTI}/{name}_x.npy", mmap_mode="r")
    Y = np.load(f"{Y.CIKTI}/{name}_y.npy")
    if name == "pv_test":
        k = np.random.default_rng(0).permutation(len(X))[: int(sys.argv[2])]
        X, Y = X[k], Y[k]
    P = np.concatenate(
        [
            sum(A.run(None, {n: crop(X[i : i + 32], r)})[0] for r in (1, 0.75)) / 2
            for i in range(0, len(X), 32)
        ]
    )
    Q = []
    for x in X:
        a = [
            B.run(["prob"], {"image": np.clip(np.round(crop(x[None], r)), 0, 255).astype("u1")})[0][0]
            for r in (1, 0.75)
        ]
        Q.append((a[0] + a[1]) / 2)
    res[name] = dict(
        y=Y.tolist(),
        P=np.round(P, 4).tolist(),
        Q=[{int(i): round(float(q[i]), 4) for i in np.argsort(-q)[:6]} for q in Q],
    )
    crops = np.array(
        [
            C.index(c)
            if "___" not in c
            else sorted({d.split("___")[0] for d in C[:-1]}).index(c.split("___")[0])
            for c in C
        ]
    )
    crops[38] = 99
    b = P.argmax(1)
    res[name]["acc"] = [float((b == Y).mean()), float((crops[b] == crops[Y]).mean()), len(Y)]
    print(name, res[name]["acc"], flush=True)
json.dump(res, open(str(Y.CIKTI / "eval.json"), "w"))
