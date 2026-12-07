---
description: Son videoyu kalite kontrolünden geçirir ve güvenli hataları düzeltir (örn. /video-check Son videoyu kalite kontrolünden geçir)
agent: video-qc
subagent: false
---
Kalite kontrol isteği: $ARGUMENTS

!`npm run -s vf -- check --fix 2>&1 | tail -40`

Raporu yorumla: ✅/⚠️/❌ kalemlerini özetle, uygulanan otomatik düzeltmeleri belirt, kalan sorunlar için somut komut öner.
