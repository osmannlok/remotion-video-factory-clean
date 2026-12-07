# Remotion Video Factory

Ubuntu üzerinde, **OpenCode** ile yönetilen, ücretsiz/yerel araçlara öncelik veren otomatik video üretim sistemi.
Bir konu veya metin verirsiniz; sistem senaryo → sahneler → görseller → seslendirme → müzik → altyazı → **Remotion ile MP4** → kalite kontrol hattını çalıştırır.

## Hızlı başlangıç
```bash
./scripts/install-ubuntu.sh --with-edge      # ayrıntılar: INSTALL.md
npm run doctor                               # eksikleri gösterir
opencode                                     # bu klasörde OpenCode'u açın
```
OpenCode içinde:
```
/video-create 45 saniyelik yapay zekâ konulu sinematik video oluştur
/video-revise Üçüncü sahneyi değiştir
/video-render Son projeyi render et
/video-check Son videoyu kalite kontrolünden geçir
```
OpenCode olmadan (doğrudan CLI):
```bash
npm run vf -- demo                           # örnek proje (kendi yerel görselleriyle)
npm run vf -- create "Güneş enerjisi" -d 45 -t documentary
npm run vf -- create --text-file metin.txt -d 30 --mode approval
```

## Neler var
| Alan | Durum |
|---|---|
| 10 şablon (cinematic, documentary, modern-typography, minimal, dynamic-social, news-info, product-showcase, educational, storytelling, motion-graphics) | ✔ |
| Sahne motoru: analiz, süre hesabı, sahne planı, altyazı, JSON | ✔ |
| AUTO ve APPROVAL modu, sürüm geçmişi, artımlı yeniden üretim | ✔ |
| Görsel sağlayıcılar: kendi görselleriniz, ComfyUI, Pexels, Pixabay, Openverse (yedekli zincir) | ✔ (bkz. Test durumu) |
| TTS: Piper (yerel), edge-tts (ücretsiz bulut), espeak-ng (yedek), kendi ses dosyanız | ✔ (bkz. Test durumu) |
| Lisans takipli medya kütüphanesi + CC0 ambiyans üretici | ✔ |
| Render: 1080x1920 · 30 FPS · ≤60 sn · H.264 · AAC, tek işlem | ✔ |
| Kalite kontrol: 16 kontrol + güvenli düzeltme (loudnorm, faststart) | ✔ |

## Test durumu (dürüst özet)
- **Gerçekten çalıştırıldı:** 30 birim/entegrasyon testi (vitest), gerçek Remotion render'ı (30 sn, 1080x1920 H.264/AAC), ffprobe/ffmpeg tabanlı QC, onay modu, sahne düzenleme, sürüm geri yükleme.
- **Seslendirme hattı** geliştirme ortamında *sahte bir TTS programıyla* (ton üreten betik) uçtan uca doğrulandı; gerçek Piper/edge-tts/espeak-ng, Ollama, ComfyUI, Pexels/Pixabay/Openverse ve OpenCode komutları **o ortamda internet/kurulum olmadığından çalıştırılmadı**. Kodları yazıldı ve arayüz testleri var, ancak ilk gerçek denemede ayar gerekebilir → `TROUBLESHOOTING.md`.

## Belgeler
INSTALL.md · PROJECT.md · SYSTEM_ARCHITECTURE.md · TROUBLESHOOTING.md · LICENSE-NOTES.md (Remotion lisansı!)

## Güvenlik özeti
Anahtarlar yalnızca `.env`'de; loglarda maskelenir. Ücretli servise otomatik geçiş yok. TTS yoksa sessiz video yok. Dosya silme yok; proje dışına yazma yok; her kayıt `versions/` altında yedeklenir.
