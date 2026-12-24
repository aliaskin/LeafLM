"""Bir deneyi eğitir. Oturum kapanırsa aynı komut kaldığı yerden sürer.

python ml/colab/egit.py --gorev bitki --liste LISTE.csv --deney kisi1-telefon --cikti /content/drive/MyDrive/LeafLM
"""

import argparse
import collections
import io
import json
import math
import os
import random
import time
from pathlib import Path

import numpy as np
import ortak as O
import torch
from PIL import Image, ImageFilter
from torch import nn


def secenekler(v=None):
    p = argparse.ArgumentParser()
    p.add_argument("--gorev", choices=["bitki", "hastalik"], required=True)
    p.add_argument("--liste", required=True)
    p.add_argument("--deney", required=True, help="kisaltma, örnek: kisi1-telefon")
    p.add_argument("--cikti", required=True, help="Drive'daki LeafLM klasörü")
    p.add_argument("--govde", default="mobilenetv3_large_100")
    p.add_argument("--foto", default="/content/foto")
    p.add_argument("--kisi", default="1")
    p.add_argument("--tur", type=int, default=12)
    p.add_argument("--adim", type=int, default=0, help="tur başına adım, 0: eğitim fotoğrafı / yığın")
    p.add_argument("--yigin", type=int, default=128)
    p.add_argument("--hiz", type=float, default=1e-3)
    p.add_argument("--ogretmen", nargs="*", default=[], help="öğretmen deneylerin adı, birden çok olabilir")
    p.add_argument("--kayit-dakika", type=float, default=10)
    p.add_argument("--isci", type=int, default=os.cpu_count() or 2)
    p.add_argument("--agirliksiz", action="store_true", help="hazır ağırlık indirme (yalnız deneme için)")
    return p.parse_args(v)


# ---------------------------------------------------------------- veri
def boz(im, r):
    """Telefon fotoğrafına benzesin diye rastgele kırpma, çevirme, ışık, renk ve bulanıklık."""
    from PIL import ImageEnhance as E

    alan, en = im.width * im.height * r.uniform(0.35, 1), math.exp(r.uniform(-0.28, 0.28))
    w, h = min(im.width, math.sqrt(alan * en)), min(im.height, math.sqrt(alan / en))
    x, y = r.uniform(0, im.width - w), r.uniform(0, im.height - h)
    im = im.resize((224, 224), Image.BILINEAR, box=(x, y, x + w, y + h))
    if r.random() < 0.5:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    k = r.randrange(4)
    if k:
        im = im.transpose((Image.ROTATE_90, Image.ROTATE_180, Image.ROTATE_270)[k - 1])
    im = E.Brightness(im).enhance(r.uniform(0.65, 1.4))
    im = E.Contrast(im).enhance(r.uniform(0.65, 1.4))
    im = E.Color(im).enhance(r.uniform(0.6, 1.4))
    if r.random() < 0.2:
        im = im.filter(ImageFilter.GaussianBlur(r.uniform(0.5, 1.8)))
    if r.random() < 0.2:
        b = io.BytesIO()
        im.save(b, "JPEG", quality=r.randint(35, 75))
        im = Image.open(b).convert("RGB")
    return im


class Egitim(torch.utils.data.Dataset):
    def __init__(self, satirlar, foto, ix, tohum):
        self.s, self.foto, self.ix, self.tohum = satirlar, foto, ix, tohum
        self.arka = [s for s in satirlar if s["sinif"] == "_not_leaf"]

    def __len__(self):
        return len(self.s)

    def __getitem__(self, a):
        no, i = a  # no: eğitimin başından beri kaçıncı örnek. Aynı no hep aynı bozulmayı alır.
        s, r = self.s[i], random.Random(self.tohum * 10**9 + no)
        im = None
        if s.get("maske") and self.arka and r.random() < 0.35:
            try:  # laboratuvar yaprağını gerçek bir arka plana yapıştır
                m = np.asarray(Image.open(s["maske"]).convert("RGB").resize((256, 256), Image.BILINEAR))
                z = O.kare(Image.open(O.dosya(self.foto, r.choice(self.arka))).convert("RGB"), 1, 256)
                im = Image.fromarray(np.where(m.max(2, keepdims=True) > 12, m, np.asarray(z)))
            except OSError:
                im = None
        if im is None:
            im = Image.open(O.dosya(self.foto, s)).convert("RGB")
        return torch.from_numpy(np.array(boz(im, r))).permute(2, 0, 1), self.ix[s["sinif"]]


class Sira(torch.utils.data.Sampler):
    """Az fotoğrafı olan sınıfı kollayan, tohumlu sıra. Yarıda kalan tur aynı yerden sürebilir."""

    def __init__(self, satirlar, adet, tohum):
        if satirlar[0].get("agirlik"):
            self.a = np.array([float(s["agirlik"]) for s in satirlar])
        else:
            n = collections.Counter(s["sinif"] for s in satirlar)
            self.a = np.array([n[s["sinif"]] ** -0.5 for s in satirlar])
        self.a /= self.a.sum()
        self.adet, self.tohum, self.tur, self.bas = adet, tohum, 0, 0

    def __iter__(self):
        i = np.random.default_rng(self.tohum * 1000 + self.tur).choice(len(self.a), self.adet, p=self.a)
        for k in range(self.bas, self.adet):
            yield self.tur * self.adet + k, int(i[k])

    def __len__(self):
        return self.adet - self.bas


class Olcum(torch.utils.data.Dataset):
    def __init__(self, satirlar, foto):
        self.s, self.foto = satirlar, foto

    def __len__(self):
        return len(self.s)

    def __getitem__(self, i):
        im = Image.open(O.dosya(self.foto, self.s[i])).convert("RGB")
        return torch.from_numpy(np.stack([np.array(O.kare(im, o)) for o in (1, 0.75)])).permute(0, 3, 1, 2)


def tahmin(ag, satirlar, foto, cihaz, yigin, isci):
    """Uygulamadaki gibi tam kare ve yakın kırpımın ortalaması."""
    ag.eval()
    P = []
    with torch.no_grad(), torch.autocast(cihaz, enabled=cihaz == "cuda"):
        for x in torch.utils.data.DataLoader(Olcum(satirlar, foto), yigin, num_workers=isci):
            b = len(x)
            p = ag(x.flatten(0, 1).to(cihaz).float())[0].float().softmax(1)
            P.append(p.view(b, 2, -1).mean(1).cpu())
    return torch.cat(P).numpy()


def ozet_satirlari(satirlar, P, siniflar):
    u = np.argsort(-P, 1)[:, :3]
    return [{"gercek": s["sinif"], "kaynak": s.get("kaynak", ""), "p1": p[i[0]],
             **{f"t{k + 1}": siniflar[i[k]] if k < len(i) else "" for k in range(3)}} for s, p, i in zip(satirlar, P, u)]


def secim_puani(gorev, satirlar):
    """En iyi turu ve sonra en iyi deneyi seçen sayı. Test kümesine hiç bakmaz."""
    if gorev == "hastalik":  # laboratuvar fotoğrafları zaten kolay, seçimi internetten gelen gerçek fotoğraflar yapsın
        satirlar = [s for s in satirlar if s["kaynak"] == "PlantDoc"] or satirlar
    return O.puanla(satirlar)["sinif_ort"]


# ---------------------------------------------------------------- eğitim
def main(v=None):
    a = secenekler(v)
    cihaz = "cuda" if torch.cuda.is_available() else "cpu"
    if cihaz == "cuda":
        print("Ekran kartı:", torch.cuda.get_device_name(0))
        torch.backends.cudnn.benchmark = True
    else:
        print("UYARI: ekran kartı yok, eğitim çok yavaş olur. Çalışma zamanı türünü T4 GPU yap.")
    satirlar = O.liste_oku(a.liste)
    siniflar, imza = sorted({s["sinif"] for s in satirlar}), O.surum(satirlar)
    if "_not_leaf" in siniflar:  # yayındaki hastalık modelinde bu sınıf en sonda
        siniflar = [c for c in siniflar if c != "_not_leaf"] + ["_not_leaf"]
    klasor = Path(a.cikti) / "deneyler" / a.gorev / a.deney
    klasor.mkdir(parents=True, exist_ok=True)
    if (klasor / "sonuc.json").exists():
        raise SystemExit(f"{a.deney} zaten bitmiş. Yeni deneme için DENEY adını değiştir.")
    satirlar = O.fotograflari_hazirla(satirlar, a.foto, Path(a.cikti) / "fotolar" / a.gorev, a.kisi)
    b = {k: [s for s in satirlar if s["ayrim"] == k] for k in ("train", "val", "test")}
    print({k: len(x) for k, x in b.items()}, len(siniflar), "sınıf, veri sürümü", imza)
    ix = {c: i for i, c in enumerate(siniflar)}
    adim = a.adim or len(b["train"]) // a.yigin
    toplam = adim * a.tur
    kimlik = {"gorev": a.gorev, "govde": a.govde, "surum": imza, "tur": a.tur, "adim": adim, "yigin": a.yigin,
              "hiz": a.hiz, "ogretmen": sorted(a.ogretmen)}

    torch.manual_seed(0)
    son, en_iyi = klasor / "son.pt", klasor / "en_iyi.pt"
    ag = O.ag_kur(a.govde, len(siniflar), not a.agirliksiz and not son.exists()).to(cihaz)
    ort = O.ag_kur(a.govde, len(siniflar), False).to(cihaz)  # ağırlıkların kayan ortalaması, ölçülen model bu
    ort.load_state_dict(ag.state_dict())
    bas = list(ag.son.parameters())
    opt = torch.optim.AdamW([{"params": ag.govde.parameters(), "o": 0.4}, {"params": bas, "o": 2.0}], lr=a.hiz, weight_decay=0.02)
    olcek = torch.amp.GradScaler(cihaz, enabled=cihaz == "cuda")
    d = {"tur": 0, "adim": 0, "puan": -1.0, "gecmis": [], "sure": 0.0}
    if son.exists():
        k = torch.load(son, map_location=cihaz, weights_only=True)
        if k["kimlik"] != kimlik:
            fark = [x for x in kimlik if k["kimlik"].get(x) != kimlik[x]]
            raise SystemExit(f"{a.deney} başka ayarlarla başlamış ({', '.join(fark)}). DENEY adını değiştir.")
        ag.load_state_dict(k["ag"]), ort.load_state_dict(k["ort"]), opt.load_state_dict(k["opt"]), olcek.load_state_dict(k["olcek"])
        d = k["durum"]
        print(f"Kaldığı yerden sürüyor: tur {d['tur'] + 1}, adım {d['adim']}")

    ogretmenler = []
    for o in a.ogretmen:
        y = klasor.parent / o
        s = json.loads((y / "sonuc.json").read_text(encoding="utf-8"))
        if s["siniflar"] != siniflar or s["surum"] != imza:
            raise SystemExit(f"Öğretmen {o} başka bir veri sürümüyle eğitilmiş, kullanılamaz.")
        m = O.ag_kur(s["govde"], len(siniflar), False)
        m.load_state_dict(torch.load(y / "en_iyi.pt", map_location="cpu", weights_only=True))
        ogretmenler.append(m.to(cihaz).eval())

    def kaydet():
        d["sure"] += time.time() - saat[0]
        saat[0] = time.time()
        g = Path(a.foto) / f".son_{a.deney}.pt"
        torch.save({"kimlik": kimlik, "durum": d, "ag": ag.state_dict(), "ort": ort.state_dict(), "opt": opt.state_dict(),
                    "olcek": olcek.state_dict()}, g)
        O.drive_kopyala(g, son)
        g.unlink()

    saat, kayit = [time.time()], time.time()
    sira = Sira(b["train"], adim * a.yigin, 7)
    veri = Egitim(b["train"], a.foto, ix, 7)
    while d["tur"] < a.tur:
        sira.tur, sira.bas = d["tur"], d["adim"] * a.yigin
        yukle = torch.utils.data.DataLoader(veri, a.yigin, sampler=sira, num_workers=a.isci, pin_memory=cihaz == "cuda",
                                            prefetch_factor=4 if a.isci else None)
        ag.train()
        t0, n0, kayip_top = time.time(), d["adim"], 0.0
        for x, y in yukle:
            x, y = x.to(cihaz, non_blocking=True).float(), y.to(cihaz, non_blocking=True)
            g = d["tur"] * adim + d["adim"]
            isin = max(1, min(500, toplam // 10))
            h = a.hiz * (g + 1) / isin if g < isin else a.hiz * (0.01 + 0.495 * (1 + math.cos(math.pi * (g - isin) / max(1, toplam - isin))))
            for grup in opt.param_groups:
                grup["lr"] = h * grup["o"]
            with torch.autocast(cihaz, enabled=cihaz == "cuda"):
                p = ag(x)[0]
                kayip = nn.functional.cross_entropy(p, y, label_smoothing=0.05)
                if ogretmenler:
                    with torch.no_grad():
                        q = torch.stack([(m(x)[0].float() / 2).softmax(1) for m in ogretmenler]).mean(0)
                    kayip = 0.3 * kayip + 0.7 * 4 * nn.functional.kl_div((p.float() / 2).log_softmax(1), q, reduction="batchmean")
            opt.zero_grad(set_to_none=True)
            olcek.scale(kayip).backward()
            olcek.unscale_(opt)
            nn.utils.clip_grad_norm_(ag.parameters(), 5.0)
            olcek.step(opt)
            olcek.update()
            with torch.no_grad():
                e = min(0.999, (g + 1) / (g + 10))
                for u, w in zip(ort.state_dict().values(), ag.state_dict().values()):
                    u.lerp_(w, 1 - e) if u.is_floating_point() else u.copy_(w)
            d["adim"] += 1
            kayip_top += kayip.detach()
            if d["adim"] % 100 == 0 or d["adim"] == adim:
                n = d["adim"] - n0
                print(f"  tur {d['tur'] + 1}/{a.tur}  adım {d['adim']}/{adim}  hata {float(kayip_top) / n:.3f}  "
                      f"{n * a.yigin / (time.time() - t0):.0f} foto/sn", flush=True)
            if time.time() - kayit > a.kayit_dakika * 60 and d["adim"] < adim:
                kaydet()
                kayit = time.time()
        r = ozet_satirlari(b["val"], tahmin(ort, b["val"], a.foto, cihaz, a.yigin, a.isci), siniflar)
        puan = secim_puani(a.gorev, r)
        d["gecmis"].append({"tur": d["tur"] + 1, "secim": puan, **O.puanla(r)})
        print(f"TUR {d['tur'] + 1} bitti, seçim puanı {puan}  {O.puanla(r)}", flush=True)
        if puan > d["puan"]:
            d["puan"] = puan
            torch.save(ort.state_dict(), Path(a.foto) / ".en_iyi.pt")
            O.drive_kopyala(Path(a.foto) / ".en_iyi.pt", en_iyi)
        d["tur"], d["adim"] = d["tur"] + 1, 0
        kaydet()
        kayit = time.time()

    ort.load_state_dict(torch.load(en_iyi, map_location=cihaz, weights_only=True))
    puan = {}
    for k in ("val", "test"):
        P = tahmin(ort, b[k], a.foto, cihaz, a.yigin, a.isci)
        O.tahmin_yaz(klasor / f"tahmin_{k}.csv", b[k], P, siniflar)
        r = ozet_satirlari(b[k], P, siniflar)
        puan[k] = {"hepsi": O.puanla(r), **{s: O.puanla([x for x in r if x["kaynak"] == s]) for s in sorted({x["kaynak"] for x in r})}}
    yerel = Path(a.foto) / ".model.onnx"
    O.onnx_yaz(ort, yerel)
    fark = onnx_farki(yerel, ort, b["test"][:16], a.foto)
    O.drive_kopyala(yerel, klasor / "model.onnx")
    sonuc = {**kimlik, "deney": a.deney, "kisi": a.kisi, "siniflar": siniflar, "secim": d["puan"], "puan": puan, "gecmis": d["gecmis"],
             "egitim_foto": len(b["train"]), "mb": round(yerel.stat().st_size / 1e6, 1), "onnx_farki": fark,
             "dakika": round(d["sure"] / 60), "kart": torch.cuda.get_device_name(0) if cihaz == "cuda" else "yok"}
    (klasor / "sonuc.json").write_text(json.dumps(sonuc, ensure_ascii=False, indent=1), encoding="utf-8")
    son.unlink(missing_ok=True)  # ara kayıt artık gereksiz, Drive'da yer tutmasın
    print(json.dumps({k: sonuc[k] for k in ("deney", "govde", "secim", "mb", "dakika", "onnx_farki")}, ensure_ascii=False))
    print("Test:", json.dumps(puan["test"], ensure_ascii=False))
    print("Bitti:", klasor)


def onnx_farki(yol, ag, satirlar, foto):
    """Uygulamaya gidecek dosya, eğitilen modelle aynı cevabı veriyor mu?"""
    import onnxruntime as ort

    s = ort.InferenceSession(str(yol), providers=["CPUExecutionProvider"])
    ag, en = ag.cpu().float().eval(), 0.0
    for x in satirlar:
        im = np.array(O.kare(Image.open(O.dosya(foto, x)).convert("RGB")), "f4")[None]
        with torch.no_grad():
            p = ag(torch.from_numpy(im).permute(0, 3, 1, 2))[0].softmax(1).numpy()
        en = max(en, float(np.abs(s.run(["prob"], {"image": im})[0] - p).max()))
    if en > 0.02:
        raise SystemExit(f"Dışa aktarılan model farklı cevap veriyor (en büyük fark {en:.3f}), yayına alma.")
    return round(en, 5)


if __name__ == "__main__":
    main()
