"""Üç kişinin de kullandığı ortak parçalar: fotoğraf listesi, indirme, model, ölçüm."""

import collections
import csv
import gzip
import hashlib
import io
import os
import shutil
import tarfile
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFile, ImageOps

ImageFile.LOAD_TRUNCATED_IMAGES = True
KISA_KENAR = 256
# veri/ altındaki ilk listede başlık satırı yok, sütunlar bu sırada
BASLIKSIZ = ["kimlik", "kaynak", "sinif", "ayrim", "lisans", "fotografci", "sayfa", "adres", "tur"]
AYNI = {"id": "kimlik", "url": "adres", "indirme_adresi": "adres", "split": "ayrim", "class": "sinif", "etiket": "sinif"}


def liste_oku(yol):
    ac = gzip.open if str(yol).endswith(".gz") else open
    with ac(yol, "rt", encoding="utf-8", newline="") as f:
        r = list(csv.reader(f))
    ilk = [AYNI.get(h.strip().lower(), h.strip().lower()) for h in r[0]]
    if {"kimlik", "sinif", "ayrim"} <= set(ilk):
        r = r[1:]
    elif len(r[0]) == len(BASLIKSIZ):
        ilk = BASLIKSIZ
    else:
        raise SystemExit(f"{yol}: sütunlar tanınmadı ({ilk}). En az kimlik, sinif, ayrim ve adres gerekli.")
    return temizle([dict(zip(ilk, s)) for s in r])


def liste_bul(repo):
    """Veri seti reponun veri/ klasörüne geldiyse en yenisi, gelmediyse bu klasördeki ilk liste."""
    repo = Path(repo)
    aday = sorted(p for p in repo.glob("veri/**/fotograflar*.csv*") if p.suffix in (".csv", ".gz"))
    return str(aday[-1] if aday else repo / "ml/colab/liste_v1.csv.gz")


def temizle(satirlar):
    """Aynı fotoğraf iki ayrı sınıfta yazıyorsa atar, iki ayrımdaysa testte bırakır. Test eğitime karışmaz."""
    onem = {"test": 0, "val": 1, "train": 2}
    g = collections.defaultdict(list)
    for s in satirlar:
        if s["ayrim"] not in onem:
            raise SystemExit(f"Bilinmeyen ayrım: {s['ayrim']!r} (train, val ya da test olmalı)")
        g[s["kimlik"]].append(s)
    son, celiski = [], 0
    for k in sorted(g):
        if len({s["sinif"] for s in g[k]}) > 1:
            celiski += 1
        else:
            son.append(min(g[k], key=lambda s: onem[s["ayrim"]]))
    if len(son) < len(satirlar):
        print(f"Liste temizlendi: {len(satirlar)} satırdan {len(son)} fotoğraf kaldı, {celiski} çelişkili etiket atıldı.")
    return son


def surum(satirlar):
    """Test ve doğrulama kümesinin parmak izi. Yalnız aynı sürümdeki sonuçlar karşılaştırılır."""
    h = hashlib.sha256()
    for s in sorted((s["ayrim"], s["kimlik"], s["sinif"]) for s in satirlar if s["ayrim"] != "train"):
        h.update("|".join(s).encode() + b"\n")
    h.update("|".join(sorted({s["sinif"] for s in satirlar})).encode())
    return h.hexdigest()[:10]


# ---------------------------------------------------------------- fotoğraflar
def adresler(s):
    a = s.get("adres", "")
    if a.startswith("http"):
        return [a]
    if s["kimlik"].startswith("oi_"):
        return [f"https://open-images-dataset.s3.amazonaws.com/{b}/{s['kimlik'][3:]}.jpg" for b in ("train", "validation", "test")]
    if "grocerystoredataset/dataset/" in a.lower():
        son = a[a.lower().index("grocerystoredataset/") + 20 :]
        return ["https://raw.githubusercontent.com/marcusklasson/GroceryStoreDataset/master/" + urllib.request.quote(son)]
    return []


def kucult(veri, hedef):
    im = ImageOps.exif_transpose(Image.open(veri)).convert("RGB")
    o = KISA_KENAR / min(im.size)
    if o < 1:
        im = im.resize((max(1, round(im.width * o)), max(1, round(im.height * o))), Image.BILINEAR)
    gecici = f"{hedef}.yarim"
    im.save(gecici, "JPEG", quality=92)
    os.replace(gecici, hedef)


def _getir(is_):
    s, hedef = is_
    if s.get("yol"):
        try:
            kucult(s["yol"], hedef)
            return "tamam"
        except Exception:
            return "yok"
    durum = "yok"
    for a in adresler(s):
        for deneme in range(3):
            try:
                with urllib.request.urlopen(a, timeout=30) as r:
                    kucult(io.BytesIO(r.read()), hedef)
                return "tamam"
            except urllib.error.HTTPError as e:
                if e.code in (403, 404, 410):
                    break
                durum = "ag"
            except Exception:
                durum = "ag"
            time.sleep(1 + deneme)
    return durum


def dosya(foto, s):
    return Path(foto) / (s["kimlik"].replace("/", "_") + ".jpg")


def fotograflari_hazirla(satirlar, foto, depo=None, kisi="1", is_parcacigi=48, paket=5000):
    """Fotoğrafları indirir. depo (Drive klasörü) verilirse paketleyip saklar, sonraki oturumda oradan açar."""
    foto = Path(foto)
    foto.mkdir(parents=True, exist_ok=True)
    kayitli_yok = set()
    if depo:
        depo = Path(depo)
        depo.mkdir(parents=True, exist_ok=True)
        for t in sorted(depo.glob("*.tar")):
            isaret = foto / f".{t.stem}.acildi"
            if not isaret.exists():
                try:
                    with tarfile.open(t) as z:
                        z.extractall(foto, filter="data")
                    isaret.touch()
                except tarfile.TarError as e:
                    print("Bozuk paket atlandı:", t.name, e)
        for y in depo.glob("yok_*.txt"):
            kayitli_yok |= set(y.read_text(encoding="utf-8").split())
    eksik = [s for s in satirlar if s["kimlik"] not in kayitli_yok and not dosya(foto, s).exists()]
    print(f"{len(satirlar)} fotoğraf gerekli, {len(eksik)} tanesi indirilecek.", flush=True)
    t0, sayi, yok, no = time.time(), collections.Counter(), [], 0
    with ThreadPoolExecutor(is_parcacigi) as h:
        for b in range(0, len(eksik), paket):
            d = eksik[b : b + paket]
            sonuc = list(h.map(_getir, [(s, dosya(foto, s)) for s in d]))
            sayi.update(sonuc)
            yok += [s["kimlik"] for s, r in zip(d, sonuc) if r == "yok"]
            yeni = [dosya(foto, s) for s, r in zip(d, sonuc) if r == "tamam"]
            if depo and yeni:
                while (depo / f"foto_{kisi}_{no:03d}.tar").exists():
                    no += 1
                ad = depo / f"foto_{kisi}_{no:03d}.tar"
                with tarfile.open(f"{ad}.yarim", "w") as z:
                    for f in yeni:
                        z.add(f, f.name)
                os.replace(f"{ad}.yarim", ad)
                (foto / f".{ad.stem}.acildi").touch()
            print(f"  {b + len(d)}/{len(eksik)}  {dict(sayi)}  {time.time() - t0:.0f} sn", flush=True)
    if depo and yok:
        with open(depo / f"yok_{kisi}.txt", "a", encoding="utf-8") as f:
            f.write("\n".join(yok) + "\n")
    var = [s for s in satirlar if dosya(foto, s).exists()]
    for a in ("val", "test"):
        n, m = sum(s["ayrim"] == a for s in satirlar), sum(s["ayrim"] == a for s in var)
        if n and m < 0.97 * n:
            raise SystemExit(f"{a} fotoğraflarının yalnız {m}/{n} tanesi indi. Ölçüm güvenilir olmaz, hücreyi yeniden çalıştır.")
    return var


# ---------------------------------------------------------------- model
def ag_kur(govde, sinif_sayisi, agirlikli=True):
    import timm
    import torch
    from torch import nn

    class YaprakAgi(nn.Module):
        """Girdi: 0-255 arası RGB (N,3,224,224). Çıktı: sınıf puanları ve özet (gömme)."""

        def __init__(self):
            super().__init__()
            # LEAFLM_AGIRLIK: Hugging Face kapalıysa elle indirilen timm ağırlık dosyası
            ek = {"pretrained_cfg_overlay": {"file": os.environ["LEAFLM_AGIRLIK"]}} if os.environ.get("LEAFLM_AGIRLIK") else {}
            self.govde = timm.create_model(govde, pretrained=agirlikli, **(ek if agirlikli else {}))
            c = self.govde.pretrained_cfg or {}
            self.register_buffer("ort", torch.tensor(c.get("mean", (0.485, 0.456, 0.406))).view(1, 3, 1, 1) * 255)
            self.register_buffer("sap", torch.tensor(c.get("std", (0.229, 0.224, 0.225))).view(1, 3, 1, 1) * 255)
            self.govde.eval()
            with torch.no_grad():
                f = self.govde.forward_features(torch.zeros(1, 3, 224, 224))
            if f.dim() != 4:
                raise SystemExit(f"{govde}: bu düzende yalnız evrişimli (CNN) gövdeler çalışır.")
            self.birak = nn.Dropout(0.3)
            self.son = nn.Linear(f.shape[1], sinif_sayisi)

        def forward(self, x):
            emb = self.govde.forward_features((x - self.ort) / self.sap).mean((2, 3))
            return self.son(self.birak(emb)), emb

    return YaprakAgi()


def kare(im, oran=1.0, boy=224):
    k = min(im.size) * oran
    x, y = (im.width - k) / 2, (im.height - k) / 2
    return im.resize((boy, boy), Image.BILINEAR, box=(x, y, x + k, y + k))


def onnx_yaz(ag, yol):
    """Uygulamanın beklediği biçim: image (1,224,224,3) 0-255 float32 girer, prob ve emb çıkar. Ağırlıklar 16 bit."""
    import onnx
    import torch
    from onnx import numpy_helper as nh
    from torch import nn

    class Sarma(nn.Module):
        def __init__(self):
            super().__init__()
            self.ag = ag

        def forward(self, image):
            p, e = self.ag(image.permute(0, 3, 1, 2))
            return p.softmax(1), e

    ag = ag.cpu().eval().float()
    torch.onnx.export(Sarma().eval(), (torch.zeros(1, 224, 224, 3),), str(yol), input_names=["image"],
                      output_names=["prob", "emb"], opset_version=18, dynamo=True, external_data=False, verbose=False)
    q = onnx.load(str(yol))
    yeni, cevir = [], []
    for t in list(q.graph.initializer):
        a = nh.to_array(t)
        if a.dtype == np.float32 and a.size > 64:
            yeni.append(nh.from_array(a.astype(np.float16), t.name + "_f16"))
            cevir.append(onnx.helper.make_node("Cast", [t.name + "_f16"], [t.name], to=1))
        else:
            yeni.append(t)
    dugum = list(q.graph.node)
    del q.graph.initializer[:], q.graph.node[:]
    q.graph.initializer.extend(yeni)
    q.graph.node.extend(cevir + dugum)
    onnx.checker.check_model(q)
    onnx.save(q, str(yol))


# ---------------------------------------------------------------- ölçüm
def tahmin_yaz(yol, satirlar, P, siniflar):
    """Her fotoğraf için ilk üç tahmin. Karşılaştırma bu dosyadan yeniden hesaplanır, söylenen sayıya güvenilmez."""
    ix = {c: i for i, c in enumerate(siniflar)}
    with open(yol, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["kimlik", "kaynak", "gercek", "t1", "p1", "t2", "p2", "t3", "p3", "p_gercek"])
        for s, p in zip(satirlar, P):
            u = np.argsort(-p)[:3]
            w.writerow([s["kimlik"], s.get("kaynak", ""), s["sinif"]]
                       + [v for i in u for v in (siniflar[i], round(float(p[i]), 4))]
                       + [""] * (6 - 2 * len(u)) + [round(float(p[ix[s["sinif"]]]), 4)])


def puanla(satirlar, emin=0.6):
    """satirlar: tahmin dosyasının satırları. Yüzde olarak ölçümler."""
    if not satirlar:
        return None
    d = collections.defaultdict(list)
    for s in satirlar:
        d[s["gercek"]].append(s["t1"] == s["gercek"])
    dogru = np.array([s["t1"] == s["gercek"] for s in satirlar])
    ilk3 = np.array([s["gercek"] in (s["t1"], s["t2"], s["t3"]) for s in satirlar])
    guvenli = np.array([float(s["p1"]) >= emin for s in satirlar])
    y = lambda v: round(100 * float(v), 1)
    return {"foto": len(satirlar), "dogru": y(dogru.mean()), "sinif_ort": y(np.mean([np.mean(v) for v in d.values()])),
            "ilk3": y(ilk3.mean()), "emin_cevap": y(guvenli.mean()), "emin_yanlis": y((guvenli & ~dogru).mean())}


def drive_kopyala(kaynak, hedef):
    """Yarım dosya kalmasın diye önce yan ada yazar, sonra yerine koyar."""
    hedef = Path(hedef)
    hedef.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(kaynak, f"{hedef}.yarim")
    os.replace(f"{hedef}.yarim", hedef)
