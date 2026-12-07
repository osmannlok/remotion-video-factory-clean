#!/usr/bin/env bash
# Eski OpenCode sürümleri tekil klasör adlarını (agent/command/skill) arar. Bu betik yalnızca yoksa sembolik bağ oluşturur.
set -euo pipefail
cd "$(dirname "$0")/../.opencode"
for pair in "agents:agent" "commands:command" "skills:skill"; do
  src="${pair%%:*}"; dst="${pair##*:}"
  if [ -e "$dst" ]; then echo "atlandı (zaten var): $dst"; else ln -s "$src" "$dst" && echo "oluşturuldu: $dst -> $src"; fi
done
