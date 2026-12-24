# caches everything as 256x256 uint8 arrays
import yollar as Y
import json, os, glob, sys, numpy as np
from PIL import Image, ImageFile
from multiprocessing import Pool

ImageFile.LOAD_TRUNCATED_IMAGES = True
R = str(Y.PV) + "/raw/"
D = str(Y.PD) + "/"
PD = {
    "Apple Scab Leaf": "Apple___Apple_scab",
    "Apple leaf": "Apple___healthy",
    "Apple rust leaf": "Apple___Cedar_apple_rust",
    "Bell_pepper leaf spot": "Pepper,_bell___Bacterial_spot",
    "Bell_pepper leaf": "Pepper,_bell___healthy",
    "Blueberry leaf": "Blueberry___healthy",
    "Cherry leaf": "Cherry_(including_sour)___healthy",
    "Corn Gray leaf spot": "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot",
    "Corn leaf blight": "Corn_(maize)___Northern_Leaf_Blight",
    "Corn rust leaf": "Corn_(maize)___Common_rust_",
    "Peach leaf": "Peach___healthy",
    "Potato leaf early blight": "Potato___Early_blight",
    "Potato leaf late blight": "Potato___Late_blight",
    "Raspberry leaf": "Raspberry___healthy",
    "Soyabean leaf": "Soybean___healthy",
    "Squash Powdery mildew leaf": "Squash___Powdery_mildew",
    "Strawberry leaf": "Strawberry___healthy",
    "Tomato Early blight leaf": "Tomato___Early_blight",
    "Tomato Septoria leaf spot": "Tomato___Septoria_leaf_spot",
    "Tomato leaf bacterial spot": "Tomato___Bacterial_spot",
    "Tomato leaf late blight": "Tomato___Late_blight",
    "Tomato leaf mosaic virus": "Tomato___Tomato_mosaic_virus",
    "Tomato leaf yellow virus": "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato leaf": "Tomato___healthy",
    "Tomato mold leaf": "Tomato___Leaf_Mold",
    "Tomato two spotted spider mites leaf": "Tomato___Spider_mites Two-spotted_spider_mite",
    "grape leaf black rot": "Grape___Black_rot",
    "grape leaf": "Grape___healthy",
}
C = sorted(os.listdir(R + "color"))
assert set(PD.values()) <= set(C), set(PD.values()) - set(C)
C = C + ["_not_leaf"]
json.dump(C, open(str(Y.CIKTI / "classes.json"), "w"))


def ld(a):
    p, crop = a
    try:
        im = Image.open(p).convert("RGB")
        w, h = im.size
        s = min(w, h)
        if crop and max(w, h) / s > 1.6:  # keep most of long photos
            s = int(s * 1.3)
            n = Image.new("RGB", (max(w, s), max(h, s)), (127, 127, 127))
            n.paste(im, ((max(w, s) - w) // 2, (max(h, s) - h) // 2))
            im = n
            w, h = im.size
        im = im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2)).resize(
            (256, 256), Image.BILINEAR
        )
        return np.asarray(im)
    except Exception as e:
        print(p, e)
        return None


def go(name, items):
    with Pool(4) as p:
        X = p.map(ld, [(i[0], True) for i in items], 64)
    k = [i for i, x in enumerate(X) if x is not None]
    np.save(f"{Y.CIKTI}/{name}_x.npy", np.stack([X[i] for i in k]))
    np.save(f"{Y.CIKTI}/{name}_y.npy", np.array([items[i][1] for i in k]))
    print(name, len(k), flush=True)


ix = {c: i for i, c in enumerate(C)}
if __name__ == "__main__":
    sp = json.load(open(str(Y.CIKTI / "pv_split.json")))
    w = sys.argv[1:]
    if "main" in w:
        for s in ("train", "test"):
            go("pv_" + s, [(R + "color/%s/%s" % (c, f), ix[c]) for c, f in sp[s]])
        for s in ("train", "test"):
            go(
                "pd_" + s,
                [
                    (f, ix[PD[os.path.basename(os.path.dirname(f))]])
                    for f in sorted(glob.glob(D + s + "/*/*"))
                ],
            )
        neg = sorted(glob.glob(str(Y.IN) + "/*.JPEG"))
        go("neg_train", [(f, 38) for i, f in enumerate(neg) if i % 5])
        go("neg_test", [(f, 38) for i, f in enumerate(neg) if i % 5 == 0])
        go(
            "fl",
            [
                (f, i)
                for i, k in enumerate(["daisy", "dandelion", "roses", "sunflowers", "tulips"])
                for f in sorted(glob.glob(str(Y.CICEK) + "/%s/*.jpg" % k))
            ],
        )
    if "seg" in w:
        go(
            "seg",
            [
                (R + "segmented/%s/%s_final_masked.jpg" % (c, os.path.splitext(f)[0]), ix[c])
                for c, f in sp["train"][::2]
                if os.path.exists(R + "segmented/%s/%s_final_masked.jpg" % (c, os.path.splitext(f)[0]))
            ],
        )
