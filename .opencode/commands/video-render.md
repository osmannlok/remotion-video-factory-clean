---
description: Son (veya belirtilen) projeyi derleyip render eder (örn. /video-render Son projeyi render et)
agent: video-director
---
Render isteği: $ARGUMENTS

Sırayla çalıştır: `npm run vf -- build`, `npm run vf -- render` (QC otomatik). Onay modundaki proje onaylanmadıysa (çıkış kodu 3) kullanıcıdan onay iste. Hata olursa olduğu gibi raporla; başarılı gösterme. Sonuç: MP4 yolu, süre, çözünürlük, QC özeti.
