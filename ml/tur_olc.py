import yollar as Y
import numpy as np, onnxruntime as o

s = o.SessionOptions()
s.intra_op_num_threads = 2
se = o.InferenceSession(str(Y.CIKTI / "species.onnx"), s)
print([(x.name, x.type, x.shape) for x in se.get_inputs() + se.get_outputs()])
X = np.load(str(Y.CIKTI / "fl_x.npy"), mmap_mode="r")
Y = np.load(str(Y.CIKTI / "fl_y.npy"))
lab = [l.strip() for l in open(str(Y.VERI) + "/inat_plant_labels.txt", encoding="latin1")]
ix = np.arange(0, len(X), 3)
P = []
E = []
for k in ix:
    p, e = se.run(None, {"image": np.asarray(X[k][16:240, 16:240])[None]})
    P.append(p[0])
    E.append(e[0])
P = np.array(P)
E = np.array(E, "f4")
y = Y[ix]
np.savez(str(Y.CIKTI / "fl_emb.npz"), P=P, E=E, y=y)
t = P.argmax(1)
for c, k in ((1, "Taraxacum"), (3, "Helianthus annuus")):
    m = y == c
    print(
        k,
        m.sum(),
        "top1",
        np.mean([lab[i].startswith(k) for i in t[m]]).round(3),
        "top3",
        np.mean([any(lab[j].startswith(k) for j in np.argsort(-q)[:3]) for q in P[m]]).round(3),
    )
    for th in (0.4, 0.6):
        z = m & (P.max(1) >= th)
        print("  conf>=", th, z.sum(), np.mean([lab[i].startswith(k) for i in t[z]]).round(3))
E = E - 0
E /= np.linalg.norm(E, axis=1, keepdims=True)
rng = np.random.default_rng(0)
# teaching: n photos of one new flower against everything else, nearest-centroid with a cosine threshold
for n in (3, 5, 10):
    for c, nm in ((2, "rose"), (4, "tulip")):
        H = []
        F = []
        for r in range(20):
            tr = rng.choice(np.flatnonzero(y == c), n, False)
            te = np.setdiff1d(np.arange(len(y)), tr)
            S = E[te] @ E[tr].T
            sc = np.sort(S, 1)[:, -min(3, n) :].mean(1)
            H.append([np.mean(sc[y[te] == c] >= h) for h in (0.6, 0.65, 0.7, 0.75, 0.8)])
            F.append([np.mean(sc[y[te] != c] >= h) for h in (0.6, 0.65, 0.7, 0.75, 0.8)])
        print(n, nm, "hit", np.mean(H, 0).round(2), "false", np.mean(F, 0).round(3))
