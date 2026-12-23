#!/bin/bash
# usage: BLENDER=/path/to/blender bash render.sh [width] [samples]
set -e
cd "$(dirname "$0")"
mkdir -p out ../../public/crossing
python art.py
for face in front left right back; do
  "${BLENDER:-blender}" -b --factory-startup -P scene.py -- $face "${1:-2880}" "${2:-80}"
done
python - <<'PY'
from PIL import Image
for f in ("front", "left", "right", "back"):
    Image.open(f"out/{f}.png").convert("RGB").save(f"../../public/crossing/{f}.webp", quality=78, method=6)
PY
