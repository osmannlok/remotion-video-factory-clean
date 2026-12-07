#!/usr/bin/env bash
# Kalite kontrol (+güvenli düzeltmeler). Çıkış kodu 2 = QC başarısız.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run vf -- check ${1:+"$1"} --fix
