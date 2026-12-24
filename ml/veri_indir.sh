#!/usr/bin/env bash
# Veri kümelerini veri/ klasörüne indirir (yaklaşık 2 GB).
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p veri/cikti; cd veri
[ -d PlantVillage-Dataset ] || { git clone --depth 1 --filter=blob:none --sparse https://github.com/spMohanty/PlantVillage-Dataset; git -C PlantVillage-Dataset sparse-checkout set raw/color raw/segmented; }
[ -d PlantDoc-Dataset ] || git clone --depth 1 https://github.com/pratikkayal/PlantDoc-Dataset
[ -d imagenet-sample-images ] || git clone --depth 1 https://github.com/EliSchwartz/imagenet-sample-images
[ -d flower_photos ] || curl -L https://storage.googleapis.com/download.tensorflow.org/example_images/flower_photos.tgz | tar xz
B=https://raw.githubusercontent.com/google-coral/test_data/master
[ -f inat_plant_labels.txt ] || curl -fLO $B/inat_plant_labels.txt
[ -f mobilenet_v2_1.0_224_inat_plant_quant.tflite ] || curl -fLO $B/mobilenet_v2_1.0_224_inat_plant_quant.tflite
