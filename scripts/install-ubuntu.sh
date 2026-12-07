#!/usr/bin/env bash
# Remotion Video Factory — Ubuntu kurulum yardımcısı.
# Hiçbir mevcut dosyanın üzerine yazmaz; .env zaten varsa dokunmaz. sudo gerektiren adımlardan önce sorar.
# Kullanım: ./scripts/install-ubuntu.sh [--with-edge] [--with-piper] [--with-espeak] [--yes]
set -euo pipefail
cd "$(dirname "$0")/.."
YES=0; EDGE=0; PIPER=0; ESPEAK=0
for a in "$@"; do case "$a" in --yes) YES=1;; --with-edge) EDGE=1;; --with-piper) PIPER=1;; --with-espeak) ESPEAK=1;; *) echo "Bilinmeyen seçenek: $a"; exit 2;; esac; done
ask() { [ "$YES" = 1 ] && return 0; read -r -p "$1 [e/H] " r; [[ "$r" =~ ^[eE]$ ]]; }

echo "== 1/6 Sistem denetimi =="
. /etc/os-release 2>/dev/null && echo "İşletim sistemi: $PRETTY_NAME"
echo "RAM: $(free -g | awk '/Mem/{print $2}') GB · Boş disk: $(df -h . | awk 'NR==2{print $4}')"

echo "== 2/6 Node.js =="
if command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; then echo "Node $(node -v) ✔"
else echo "Node.js ≥ 20 (LTS) gerekli. Kurulum: https://github.com/nvm-sh/nvm  →  nvm install --lts"; exit 1; fi

echo "== 3/6 Sistem paketleri (ffmpeg, yazı tipleri, python) =="
PKGS="ffmpeg python3 python3-pip pipx fonts-noto-core fonts-dejavu-core git"
[ "$ESPEAK" = 1 ] && PKGS="$PKGS espeak-ng"
MISSING=""; for p in $PKGS; do dpkg -s "$p" >/dev/null 2>&1 || MISSING="$MISSING $p"; done
if [ -n "$MISSING" ]; then
  echo "Eksik paketler:$MISSING"
  if ask "sudo apt install$MISSING çalıştırılsın mı?"; then sudo apt update && sudo apt install -y $MISSING; else echo "Atlandı. Elle: sudo apt install$MISSING"; fi
else echo "Tüm paketler kurulu ✔"; fi

echo "== 4/6 npm bağımlılıkları =="
npm install --no-audit --no-fund

echo "== 5/6 .env =="
if [ -e .env ]; then echo ".env zaten var — dokunulmadı ✔"; else cp .env.example .env && echo ".env oluşturuldu (anahtarları isteğe bağlı doldurun)"; fi
mkdir -p projects models/piper

echo "== 6/6 İsteğe bağlı bileşenler =="
if [ "$EDGE" = 1 ]; then pipx install edge-tts || echo "edge-tts kurulamadı"; pipx ensurepath || true; fi
if [ "$PIPER" = 1 ]; then pipx install piper-tts || echo "piper-tts kurulamadı"; fi
echo "Chromium: Remotion ilk render'da kendi chrome-headless-shell'ini indirir. Önceden indirmek için: npx remotion browser ensure"
echo
npm run -s doctor || true
echo
echo "Sonraki adım: npm run vf -- demo --help  |  README.md"
