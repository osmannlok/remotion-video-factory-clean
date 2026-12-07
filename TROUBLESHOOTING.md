# Sorun Giderme

Önce: `npm run doctor`. Ayrıntılı hata için: `VF_LOG_LEVEL=debug npm run vf -- ...`

| Belirti | Neden | Çözüm |
|---|---|---|
| `TtsUnavailableError` | Hiçbir TTS sağlayıcısı yok/çalışmıyor | `pipx install edge-tts` (internet) veya `sudo apt install espeak-ng` veya Piper kurun; ya da `assets/uploads/voice-01.mp3…`. Bilerek sessiz: `settings set voice.enabled=false` |
| `Seslendirme ... 1.25x hızlandırıldı` / `TimelineOverflowError` | Konuşma hedef süreye sığmıyor | Anlatımı kısaltın (`scene set N --narration`) veya süreyi artırın (en çok 60) |
| `ScriptTooLongError` | Senaryo süreye sığmıyor | Belirtilen kelime sayısı kadar kısaltın |
| `LlmUnavailableError` | Ollama/ücretsiz API yok | `ollama serve` + `ollama pull qwen2.5:7b`; ya da `--draft`/`--text-file`; OpenCode ajanı taslak yazabilir |
| `openai-compatible: ücretsiz olarak doğrulanamadı` | Ücretli olabilir | OpenRouter'da `:free` model seçin veya ücretsiz katman kullandığınızı doğruyorsanız `LLM_CONFIRMED_FREE=1` |
| Piper: `'piper' bulunamadı` / model yok | Kurulum eksik | `pipx install piper-tts`; `voices list --lang tr`; `voices install <anahtar>`. `pipx ensurepath` sonrası yeni terminal |
| Piper çalışıyor ama kadın Türkçe ses yok | Türkçe Piper sesleri erkek | edge-tts kullanın (`tr-TR-EmelNeural`) |
| edge-tts hata veriyor | İnternet yok / uç nokta değişti | Ağı kontrol edin; `pipx upgrade edge-tts`; olmazsa Piper/espeak |
| Görsel `bulunamadı` uyarısı | Hiçbir sağlayıcı sonuç vermedi | `projects/<ad>/assets/uploads/s01.jpg` koyun (`s02`…) ve `build --scenes 1 --force`; ya da API anahtarı ekleyin |
| ComfyUI `VRAM yetersiz` | 6 GB sınırı | `python main.py --lowvram`; `COMFYUI_WIDTH/HEIGHT` düşürün (512x768); başka GPU uygulamalarını kapatın |
| ComfyUI `checkpoint bulunamadı` | `.env` adı yanlış | `COMFYUI_CKPT` dosya adıyla birebir eşleşmeli |
| Render: Chrome indirilemiyor / `Could not find browser` | Çevrimdışı | `npx remotion browser ensure` (internetliyken) veya `.env` `CHROME_PATH=/usr/bin/google-chrome` |
| Render çok yavaş / bellek yetmiyor | CPU render | `render.concurrency=1` (varsayılan) kalsın; çözünürlüğü düşürün (`format=...`); kapatılabilecek uygulamaları kapatın; swap ekleyin |
| Türkçe karakterler kare/kutu | Yazı tipi yok | `sudo apt install fonts-noto-core fonts-dejavu-core` |
| `NotApprovedError` (çıkış kodu 3) | Onay modu | Planı inceleyin → `npm run vf -- approve` |
| `PreflightError` (kod 4) | Eksik dosya | `npm run vf -- build` çalıştırın; mesajdaki dosyayı kontrol edin |
| QC çıkış kodu 2 | Kalite kontrol FAIL | `projects/<ad>/reports/qc-latest.md`. Siyah ekran → ilgili sahnede `--regen-image`; süre aşımı → kısaltın; ses yok → TTS |
| QC: `h264/yuvj420p` | Tam aralık renk | Bilgi amaçlı kabul edilir (oynatıcılar destekler) |
| OpenCode komutları görünmüyor | Eski sürüm klasör adları | `./scripts/link-opencode-legacy.sh`; OpenCode'u bu klasörden başlatın |
| `npm install` Remotion sürüm uyuşmazlığı | Paketler farklı sürüm | `package.json`'daki sabit sürümleri koruyun; `rm -rf node_modules package-lock.json && npm install` |
| Yanlış proje düzenleniyor | `.current` işaretçisi | `npm run vf -- list` ve `npm run vf -- use <ad>`; komutlara `--project` ekleyin |

## Geri alma
`npm run vf -- versions` → `npm run vf -- restore 3`. Düzeltme uygulanmış MP4'ün orijinali `renders/backup/` içindedir.
