"""Klasörler. LEAFLM_VERI ile değiştirilebilir (varsayılan: repo içindeki veri/)."""

import os
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
VERI = Path(os.environ.get("LEAFLM_VERI", REPO / "veri"))
PV = VERI / "PlantVillage-Dataset"
PD = VERI / "PlantDoc-Dataset"
IN = VERI / "imagenet-sample-images"
CICEK = VERI / "flower_photos"
CIKTI = VERI / "cikti"
CIKTI.mkdir(parents=True, exist_ok=True)
