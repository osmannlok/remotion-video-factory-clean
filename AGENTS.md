# Remotion Video Factory — OpenCode Proje Kuralları

Bu depo, Ubuntu üzerinde çalışan otomatik video üretim sistemidir. Tüm işlemler `npm run vf -- <komut>` CLI'si üzerinden yapılır.

## Değişmez kurallar
- Kullanıcı onayı olmadan mevcut dosyaları SİLME, proje (`projects/<ad>/`) dışına yazma.
- API anahtarlarını asla yazdırma, loglama, koda yazma. `.env` dosyasını okuyup içeriğini gösterme.
- Ücretli servise geçme/öneri olmadan kullanma. Seslendirme yoksa videoyu sessiz üretme: kullanıcıya bildir, alternatifleri sun.
- Başarısız adımı başarılı gösterme. Hata çıktısını olduğu gibi raporla.
- Bilinmeyen kabuk komutları çalıştırma; yalnızca `npm run vf -- ...`, `npm test`, `ffprobe`, `ffmpeg` (okuma amaçlı).
- OpenCode'un kendi modeli ile uygulamanın LLM sağlayıcısı (`.env` → LLM_*) AYRIDIR; birini diğerinin anahtarı yerine kullanma.
- Dosyayı değiştirmeden önce yedekle (proje sürümleri `versions/` altında otomatik tutulur; kaynak kodda `git` veya `.bak`).

## Komutlar
/video-create, /video-revise, /video-render, /video-check, /video-status — `.opencode/commands/` altında.
Beceriler: `video-factory` (iş akışı), `remotion-guard` (mevcut Remotion skill'ini koruma).
Ayrıntı: README.md, PROJECT.md, SYSTEM_ARCHITECTURE.md
