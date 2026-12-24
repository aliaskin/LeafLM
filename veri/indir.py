"""Leaf LM veri setini indirir. Colab'da ya da bilgisayarda aynı komut:

    python veri/indir.py --hedef leaf_veri --katman 1

Paket reponun Releases bölümünde varsa oradan, yoksa fotoğrafın açık kaynağından gelir. Yarıda kalırsa
aynı komut kaldığı yerden devam eder. Sonunda hedef klasörde etiketler.csv oluşur (dosya, bitki, durum, ayrım, lisans, yazar).
"""
import argparse, concurrent.futures as cf, os, tarfile, tempfile, threading
from pathlib import Path

import pandas as pd
import requests

import ortak as o


def surumden(oturum, ad, hedef):
    """Paketi Releases'tan alır. Repo özelse GITHUB_TOKEN gerekir."""
    tok = os.environ.get("GITHUB_TOKEN")
    if tok:
        if not hasattr(surumden, "v"):
            surumden.v = {}
            s = 1
            r = o.getir(oturum, f"https://api.github.com/repos/{o.DEPO}/releases/tags/{o.SURUM}", headers={"Authorization": f"Bearer {tok}"})
            while r is not None:
                v = o.getir(oturum, f"https://api.github.com/repos/{o.DEPO}/releases/{r.json()['id']}/assets?per_page=100&page={s}", headers={"Authorization": f"Bearer {tok}"})
                if v is None or not v.json():
                    break
                surumden.v.update({a["name"]: a["url"] for a in v.json()})
                s += 1
        url, bas = surumden.v.get(ad + ".tar"), {"Authorization": f"Bearer {tok}", "Accept": "application/octet-stream"}
        if not url:
            return False
    else:
        url, bas = f"https://github.com/{o.DEPO}/releases/download/{o.SURUM}/{ad}.tar", {}
    with oturum.get(url, headers=bas, stream=True, timeout=120) as r:
        if r.status_code != 200:
            return False
        with tarfile.open(fileobj=r.raw, mode="r|") as t:
            t.extractall(hedef, filter="data")
    return True


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--hedef", default="leaf_veri")
    a.add_argument("--katman", type=int, default=1, help="1 en dengeli küçük parça; 2, 3 ve 4 öncekileri de içerir")
    a.add_argument("--yalniz", choices=["bitki", "hastalik", "olcum"], help="yalnız bitki türleri, yalnız hastalık ve zararlı fotoğrafları ya da yalnız test ve doğrulama")
    a.add_argument("--serbest", action="store_true", help="ticari kullanıma da izin veren lisanslar (CC0, CC BY, CC BY-SA)")
    a.add_argument("--tur", help="virgülle bilimsel ya da Türkçe adlar")
    a.add_argument("--en-cok", type=int, help="hızlı deneme: iNaturalist parçasından rastgele bu kadar fotoğraf")
    p = a.parse_args()
    hedef = Path(p.hedef)
    hedef.mkdir(parents=True, exist_ok=True)

    t = o.liste_oku()
    t = t[t.katman <= p.katman]
    if p.yalniz == "olcum":
        t = t[t.ayrim != "egitim"]
    elif p.yalniz:
        h = t.paket.astype(str).str.startswith("hastalik") | t.kategori.isin(["hastalık etkeni", "zararlı"])
        t = t[h] if p.yalniz == "hastalik" else t[~h]
    if p.serbest:
        t = t[~t.lisans.str.contains("NC")]
    if p.tur:
        i = {x.strip().lower() for x in p.tur.split(",")}
        t = t[t.bilimsel.str.lower().isin(i) | t.turkce.fillna("").str.lower().isin(i)]
    parca = bool(p.serbest or p.tur or p.en_cok or p.yalniz)
    if p.en_cok:
        t = t[t.kaynak == "inaturalist"]
        t = t.sample(min(p.en_cok, len(t)), random_state=1)
    t["dosya"] = t.paket.astype(str) + "/" + t.id + ".jpg"
    print(f"{len(t):,} fotoğraf, {t.bilimsel.nunique():,} tür", flush=True)

    ot, yerel = requests.Session(), threading.local()
    kay = pd.read_csv(o.LISTE / "kaynaklar.csv").set_index("kaynak")

    def bir(s):
        if not hasattr(yerel, "s"):
            yerel.s = requests.Session()
        b = o.inat_foto(yerel.s, s.foto_id, s.uzanti, s.sha)
        if b:
            y = hedef / s.dosya
            y.with_suffix(".yarim").write_bytes(b)
            y.with_suffix(".yarim").rename(y)

    gruplar = list(t.groupby("paket", observed=True))
    for n, (ad, x) in enumerate(gruplar, 1):
        (hedef / ad).mkdir(exist_ok=True)
        var = {f.name for f in (hedef / ad).glob("*.jpg")}
        kalan = x[~(x.id + ".jpg").isin(var)]
        if len(kalan) and not (not parca and surumden(ot, ad, hedef)):
            if not ad.startswith("k"):
                for k, y in kalan.groupby("kaynak"):
                    with tempfile.TemporaryDirectory(dir=hedef) as g:
                        for i, b in o.set_fotolari(ot, y, kay.loc[k, "indirme"], g):
                            (hedef / ad / f"{i}.jpg").write_bytes(b)
            else:
                with cf.ThreadPoolExecutor(32) as h:
                    list(h.map(bir, kalan.itertuples()))
        print(f"[{n}/{len(gruplar)}] {ad}: {len(list((hedef / ad).glob('*.jpg'))):,} fotoğraf", flush=True)

    yaz = pd.read_parquet(o.LISTE / "yazarlar.parquet").set_index("gozlemci")["ad"]
    inat = t.kaynak == "inaturalist"
    t.loc[inat, "yazar"] = t.gozlemci.map(yaz)
    t.loc[inat, "sayfa"] = "https://www.inaturalist.org/photos/" + t.foto_id.astype(str)
    for k in ("yazar", "sayfa"):
        t[k] = t[k].fillna("").where(t[k].fillna("") != "", t.kaynak.map(kay[k]))
    t = t[[(hedef / d).exists() for d in t.dosya]]
    t[["dosya", "bilimsel", "turkce", "familya", "kategori", "durum", "konukcu", "ayrim", "kalite", "lisans", "yazar", "sayfa"]].to_csv(hedef / "etiketler.csv", index=False)
    print(f"Bitti: {len(t):,} fotoğraf, etiketler {hedef / 'etiketler.csv'}")


main()
