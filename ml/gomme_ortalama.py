import yollar as Y
import numpy as np, onnxruntime as o, json

s = o.SessionOptions()
s.intra_op_num_threads = 1
s.log_severity_level = 3
se = o.InferenceSession(str(Y.CIKTI / "species.onnx"), s)


def run(n, st):
    X = np.load(f"{Y.CIKTI}/{n}_x.npy", mmap_mode="r")
    r = [se.run(None, {"image": np.asarray(X[k][16:240, 16:240])[None]}) for k in range(0, len(X), st)]
    return np.concatenate([a[0] for a in r]), np.sqrt(np.concatenate([a[1] for a in r]))


Pn, En = run("neg_train", 2)
Pd, Ed = run("pd_train", 4)
z = np.load(str(Y.CIKTI / "fl_emb.npz"))
Ef = np.sqrt(z["E"].astype("f4"))
y = z["y"]
mu = (En.mean(0) + Ed.mean(0) + Ef[::2].mean(0)) / 3
json.dump([round(float(v), 3) for v in mu], open(str(Y.REPO) + "/web/data/gomme_ortalama.json", "w"))
N = lambda A: (A - mu) / np.linalg.norm(A - mu, axis=1, keepdims=True)
Ef, En, Ed = N(Ef), N(En), N(Ed)
rng = np.random.default_rng(1)
for th in (0.35, 0.45, 0.55):
    H = []
    Fo = []
    Fn = []
    Fd = []
    for r in range(30):
        c = rng.integers(5)
        tr = rng.choice(np.flatnonzero(y == c), 10, False)
        te = np.setdiff1d(np.arange(len(y)), tr)
        f = lambda A: np.sort(A @ Ef[tr].T, 1)[:, -3:].mean(1) >= th
        q = f(Ef[te])
        H.append(q[y[te] == c].mean())
        Fo.append(q[y[te] != c].mean())
        Fn.append(f(En).mean())
        Fd.append(f(Ed).mean())
    print(th, "hit %.2f otherflower %.3f object %.3f leaf %.3f" % tuple(map(np.mean, (H, Fo, Fn, Fd))))
lab = [l.strip() for l in open(str(Y.VERI) + "/inat_plant_labels.txt", encoding="latin1")]
for n, P in (("neg", Pn), ("pd", Pd)):
    b = P.argmax(1) == 2101
    print(
        n,
        "background",
        b.mean().round(3),
        "plant>=.4",
        ((P[:, :2101].max(1)) >= 0.4).mean().round(3),
        ">=.6",
        ((P[:, :2101].max(1)) >= 0.6).mean().round(3),
    )
