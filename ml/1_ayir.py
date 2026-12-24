# picks PlantVillage images: groups photos of the same leaf together so no leaf is in both train and test
import yollar as Y
import re, json, os, random, collections

random.seed(7)
R = str(Y.PV) + "/"
lm = json.load(open(R + "leaf-map.json"))
out = {"train": [], "test": []}
miss = 0
stat = {}
for c in sorted(os.listdir(R + "raw/color")):
    g = collections.defaultdict(list)
    for f in sorted(os.listdir(R + "raw/color/" + c)):
        k = os.path.splitext(f)[0].split("___")[-1].lower().strip()
        v = [x for x in lm.get(k, []) if x.startswith(c + ":::")]
        if not v:
            miss += 1
        m = re.search(r"(\d+)\D*$", k)
        g[v[0] if v else "solo:" + (k[: m.start()] + str(int(m.group(1)) // 10) if m else k)].append(f)
    ks = sorted(g)
    random.shuffle(ks)
    n = sum(map(len, g.values()))
    nt = min(60, int(n * 0.15))
    te = []
    tr = []
    for k in ks:
        (te if len(te) < nt else tr).extend(g[k])
    tr = tr[:320]
    te = te[:60]
    out["train"] += [[c, f] for f in tr]
    out["test"] += [[c, f] for f in te]
    stat[c] = (n, len(tr), len(te))
json.dump(out, open(str(Y.CIKTI / "pv_split.json"), "w"))
open(str(Y.CIKTI / "seg.txt"), "w").write(
    "\n".join(
        "/raw/segmented/%s/%s_final_masked.jpg" % (c, os.path.splitext(f)[0]) for c, f in out["train"][::2]
    )
)
print(miss, len(out["train"]), len(out["test"]))
print(min(stat.values()))
