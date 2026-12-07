---
description: Konudan/metinden yeni video oluşturur (örn. /video-create 45 saniyelik yapay zekâ konulu sinematik video)
agent: video-director
---
Yeni video isteği: $ARGUMENTS

`video-factory` skill'indeki "Oluşturma" adımlarını uygula. İstekten süreyi (en çok 60 sn), dili, şablonu (sinematik→cinematic, belgesel→documentary, sosyal medya→dynamic-social, haber→news-info, ürün→product-showcase, eğitim→educational, hikâye→storytelling, minimal, tipografi→modern-typography, hareketli grafik→motion-graphics), formatı ve modu (onay istenirse approval) çıkar. Önce ortam özeti:

!`npm run -s vf -- doctor 2>&1 | tail -25`

Sonunda: MP4 yolu, süre, QC sonucu, uyarılar ve (varsa) atıf gerektiren içerikler.
