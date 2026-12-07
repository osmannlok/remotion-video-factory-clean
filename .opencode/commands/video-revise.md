---
description: Son projeyi doğal dille revize eder (örn. /video-revise Üçüncü sahneyi değiştir)
agent: video-director
---
Revizyon isteği: $ARGUMENTS

Mevcut proje:
!`npm run -s vf -- status 2>&1 | head -40`

`video-factory` skill'indeki revizyon tablosuna göre YALNIZCA etkilenen bileşenleri değiştir (`scene set`, `settings set`, `build --scenes/--only`), sonra `render` ve `check`. İstek belirsizse en makul yorumu seç ve neyi yaptığını söyle. Önceki sürümler korunur; geri alma: `npm run vf -- restore <N>`.
