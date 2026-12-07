#!/usr/bin/env bash
# Düşük RAM'li render: tek işlem, Node yığın sınırı 4 GB. Kullanım: ./scripts/render.sh [proje-klasörü-adı]
set -euo pipefail
cd "$(dirname "$0")/.."
export VF_GL="${VF_GL:-swangle}"
npm run vf -- build ${1:+"$1"}
npm run vf -- render ${1:+"$1"}
