import yollar as Y
import os, sys, json, time, numpy as np

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
from tensorflow import keras

K = keras
L = K.layers
S = 224
C = json.load(open(str(Y.CIKTI / "classes.json")))
N = len(C)
np.random.seed(0)
tf.random.set_seed(0)


def load(n):
    return np.load(f"{Y.CIKTI}/{n}_x.npy", mmap_mode="r"), np.load(f"{Y.CIKTI}/{n}_y.npy")


def build():
    b = K.applications.MobileNetV3Large(
        input_shape=(S, S, 3),
        include_top=False,
        weights="imagenet",
        include_preprocessing=True,
        minimalistic=False,
    )
    i = K.Input((S, S, 3), name="image")
    x = b(i, training=False)
    x = L.GlobalAveragePooling2D(name="emb")(x)
    x = L.Dropout(0.3)(x)
    o = L.Dense(N, activation="softmax", name="prob")(x)
    return K.Model(i, o), b


def aug(x, y):
    x = tf.cast(x, tf.float32)
    a = tf.random.uniform([], 0.35, 1.0)
    r = tf.exp(tf.random.uniform([], -0.25, 0.25))
    h = tf.minimum(256.0, 256.0 * tf.sqrt(a) * r)
    w = tf.minimum(256.0, 256.0 * tf.sqrt(a) / r)
    oy = tf.random.uniform([], 0, 256.0 - h + 1e-3)
    ox = tf.random.uniform([], 0, 256.0 - w + 1e-3)
    x = tf.image.crop_and_resize(
        x[None], [[oy / 255, ox / 255, (oy + h - 1) / 255, (ox + w - 1) / 255]], [0], (S, S)
    )[0]
    x = tf.image.random_flip_left_right(x)
    x = tf.image.random_flip_up_down(x)
    if tf.random.uniform([]) < 0.5:
        x = tf.transpose(x, (1, 0, 2))
    x = tf.image.random_brightness(x, 45.0)
    x = tf.image.random_contrast(x, 0.65, 1.4)
    x = tf.clip_by_value(x, 0.0, 255.0)
    x = tf.image.random_saturation(x / 255.0, 0.6, 1.4)
    x = tf.image.random_hue(x, 0.03) * 255.0
    if tf.random.uniform([]) < 0.25:  # blur, like a phone camera out of focus
        z = tf.random.uniform([], 70, 150, tf.int32)
        x = tf.image.resize(tf.image.resize(x, (z, z)), (S, S))
    return tf.clip_by_value(x, 0.0, 255.0), y


def main(ep1, ep2, steps):
    X, Y = load("pv_train")
    Xd, Yd = load("pd_train")
    Xs, Ys = load("seg")
    Xn, Yn = load("neg_train")
    Xf, Yf = load("fl")
    f = np.arange(len(Xf)) % 2 == 0
    Xf = Xf[f]
    # drop PlantDoc training photos that are near-duplicates of its test photos
    Xt, Yt = load("pd_test")
    q = lambda A: (lambda z: (z - z.mean(1, keepdims=True)) / (z.std(1, keepdims=True) + 1e-6))(
        A[:, 8::16, 8::16].astype("f4").mean(3).reshape(len(A), -1)
    )
    m = (q(Xd) @ q(Xt).T / 256).max(1)
    keep = m < 0.97
    print("dup removed", int((~keep).sum()), flush=True)
    Xd, Yd = Xd[keep], Yd[keep]
    bg = np.concatenate([Xn, Xf])

    def pick(Y):  # class-balanced index stream
        g = [np.flatnonzero(Y == c) for c in np.unique(Y)]
        while 1:
            for j in np.random.permutation(len(g)):
                yield np.random.choice(g[j])

    def gen():
        a, b, c = pick(Y), pick(Yd), pick(Ys)
        while 1:
            u = np.random.rand()
            if u < 0.33:
                i = next(a)
                yield X[i], Y[i]
            elif u < 0.70:
                i = next(b)
                yield Xd[i], Yd[i]
            elif u < 0.88:  # masked leaf pasted on a random real background
                i = next(c)
                z = Xs[i]
                M = z.max(2, keepdims=True) > 12
                yield np.where(M, z, bg[np.random.randint(len(bg))]), Ys[i]
            else:
                i = np.random.randint(len(bg))
                yield bg[i], 38

    B = 48
    ds = (
        tf.data.Dataset.from_generator(
            gen, output_signature=(tf.TensorSpec((256, 256, 3), tf.uint8), tf.TensorSpec((), tf.int32))
        )
        .map(aug, num_parallel_calls=3)
        .batch(B)
        .map(lambda x, y: (x, tf.one_hot(y, N)))
        .prefetch(3)
    )
    m, b = build()
    ev = {n: load(n) for n in ("pv_test", "pd_test", "neg_test")}

    def rep(t):
        r = {}
        for n, (x, y) in ev.items():
            x = tf.image.resize(x[:, 8:248, 8:248], (S, S)).numpy()
            p = m.predict(x, verbose=0, batch_size=64)
            t5 = np.argsort(-p, 1)
            r[n] = (
                round(float((t5[:, 0] == y).mean()), 3),
                round(float((t5[:, :3] == y[:, None]).any(1).mean()), 3),
            )
        print(t, r, flush=True)
        return r

    ls = K.losses.CategoricalCrossentropy(label_smoothing=0.05)
    t0 = time.time()
    if ep1:
        b.trainable = False
        m.compile(K.optimizers.Adam(2e-3), ls, metrics=["accuracy"])
        m.fit(ds, steps_per_epoch=steps, epochs=ep1, verbose=2)
        rep("head %.0fs" % (time.time() - t0))
    else:  # ilk sayı 0 ise kayıtlı modelden devam et
        m.set_weights(K.models.load_model(str(Y.CIKTI / "leaf.keras")).get_weights())
    b.trainable = True
    for l in b.layers:
        if isinstance(l, L.BatchNormalization):
            l.trainable = False
    T = steps * ep2
    m.compile(
        K.optimizers.AdamW(
            K.optimizers.schedules.CosineDecay(1e-5, T - 150, warmup_target=4e-4, warmup_steps=150),
            weight_decay=1e-4,
        ),
        ls,
        metrics=["accuracy"],
    )
    for e in range(ep2):
        m.fit(ds, steps_per_epoch=steps, epochs=1, verbose=2)
        rep("ft%d %.0fs" % (e, time.time() - t0))
        m.save(str(Y.CIKTI / "leaf.keras"))


if __name__ == "__main__":
    if sys.argv[1] == "exp":
        m, _ = build()
        m(np.zeros((1, S, S, 3), "f4"))
        m.export(str(Y.CIKTI / "t.onnx"), format="onnx")
        import onnxruntime as o

        s = o.InferenceSession(str(Y.CIKTI / "t.onnx"))
        x = np.random.rand(1, S, S, 3).astype("f4") * 255
        print(
            "diff",
            abs(s.run(None, {s.get_inputs()[0].name: x})[0] - m.predict(x, verbose=0)).max(),
            os.path.getsize(str(Y.CIKTI / "t.onnx")),
        )
    else:
        main(*map(int, sys.argv[1:4]))
