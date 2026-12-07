# PROJE.md — Remotion Video Factory

## Amaç
OpenCode ile yönetilen, yerel ve ücretsiz araçlara öncelik veren, 60 sn'ye kadar dikey/yatay/kare video üreten otomatik fabrika.

## Klasör yapısı
```
remotion-video-factory/
├─ opencode.json · AGENTS.md           OpenCode yapılandırması ve proje kuralları
├─ .opencode/agents/                   video-director, script-writer, video-qc
├─ .opencode/commands/                 /video-create /video-revise /video-render /video-check /video-status
├─ .opencode/skills/                   video-factory (iş akışı), remotion-guard (mevcut Remotion skill'ini koruma)
├─ package.json · tsconfig.json · remotion.config.ts · vitest.config.ts · .env.example · .gitignore
├─ config/comfyui/                     ComfyUI API iş akışı (SDXL-Turbo, 6 GB)
├─ media-library/                      catalog.json (lisans kayıtları), music/, sfx/
├─ examples/sample-project/draft.json  örnek senaryo
├─ scripts/                            install-ubuntu.sh, render.sh, qc.sh, link-opencode-legacy.sh
├─ src/
│  ├─ core/        schema (zod), config, logger (anahtar maskeleme), exec (shell'siz), http, subtitleLayout
│  ├─ scene-engine/ analyze, plan (süre/sahne/animasyon), subtitles, templateMeta
│  ├─ providers/   llm (ollama, openai-uyumlu) · image (user, comfyui, pexels, pixabay, openverse) · tts (user, piper, edge, espeak)
│  ├─ media/       lisans takipli kütüphane + CC0 ambiyans/efekt üretici
│  ├─ project/     store (arşiv, sürüm, lisans), build (artımlı), ops (revizyon), pipeline
│  ├─ render/      Remotion bundle+render, ön kontrol
│  ├─ qc/          checks (ffprobe/ffmpeg), fix (güvenli düzeltme)
│  ├─ remotion/    Root, VideoComposition, components, templates (10)
│  └─ cli/         vf komutu, doctor, demo
└─ tests/          scene-engine, providers, project, qc
```
Proje klasörü (`projects/<ad>-<tarih>/`): `project.json` (güncel), `script.md`, `assets/{images,audio,music,sfx,uploads}`, `subtitles/final.srt`, `renders/`, `versions/vNNN.json`, `licenses.json`, `CREDITS.md`, `reports/`.

## CLI özeti
`doctor · templates · create · approve · build [--only --scenes --force] · render · check [--fix] · run · status · list · use · scene set · settings set · translate · versions · restore · media add|list|verify|generate · voices list|install · demo`

## Sahne JSON alanları
`id, title, durationSec, startSec, endSec, narration, onScreenText, visualPrompt, searchQuery, imageFile, imageCredit, animation, transition, voiceFile, voiceDurationSec, voiceOffsetSec, sfxFile, subtitles[{start,end,text}], cache{imageHash,audioHash}` — şema: `src/core/schema.ts`.

## Teknik kararlar ve gerekçeleri
- **Remotion 4.0.548 sabit sürüm, tüm paketler aynı sürümde** — Remotion paketleri birebir aynı sürüm ister; sürüm kayması render hatası üretir.
- **`Html5Audio`, `calculateMetadata`, `staticFile`** — güncel API'ler; süre/çözünürlük proje JSON'undan gelir.
- **Render: concurrency=1, JPEG kare, swangle (CPU)** — 16 GB RAM'de güvenli; GPU isteğe bağlı (`VF_GL`).
- **Public dizin yerleştirme (`.stage-public`)** — yalnızca images/audio/music/sfx paketlenir; eski render'lar ve sürümler bundle'a girmez.
- **Görseller ffmpeg ile en uzun kenar ≤ 1.25×çıktı boyutuna küçültülür** — RAM ve disk tasarrufu.
- **Zincir (fallback) mimarisi** — her sağlayıcı bağımsız; biri düşünce sonrakine geçilir; hepsi düşerse görsel için şablon arka planı + uyarı, ses için DURMA.
- **TTS yoksa dur** — gereksinim: sessiz video üretme, ücretli servise geçme.
- **Zod 3.22.3** — Remotion'ın şema desteğiyle uyumlu sürüm.
- **Dış komutlar `spawn` ile, `shell: false`** — komut enjeksiyonu yok.
- **Artımlı derleme (hash)** — yalnızca değişen sahnenin görseli/sesi yenilenir.
- **Sürümleme** — her kayıt `versions/vNNN.json`; geri yükleme mevcut durumu da korur.
- **Ses/senkron** — her sahne sesi ayrı Sequence; süre = ses + pay; sığmazsa ≤1.25× atempo; yine sığmazsa hata (sessizce kesmez).
- **Ücretsizlik doğrulaması** — OpenRouter `:free`/fiyat=0 denetimi; diğer uçlar için kullanıcı onayı bayrağı.

## Bilinen sınırlamalar
- Çıkarımsal (LLM'siz) mod basit: başlıklar anahtar kelimelerden gelir; kaliteli senaryo için Ollama veya OpenCode ajanı kullanın.
- Sahne geçişleri girişte "fade/slide/wipe/zoom" etkisidir (çapraz çözülme yoktur).
- Kelime-kelime vurgu, karakter oranıyla tahmindir (TTS zaman damgası kullanılmaz).
- Altyazı taşma denetimi yerleşim tahminidir (piksel ölçümü değil).
- Piper Türkçe sesleri erkek; kadın Türkçe ses için edge-tts.
- ComfyUI iş akışı 6 GB için SDXL-Turbo varsayar; farklı checkpoint için `.env` ve iş akışı ayarı gerekir.
- Yalnızca Linux/Ubuntu hedeflenmiştir.

## Yol haritası
Çapraz geçişler, TTS kelime zaman damgaları, video klip (stok video) desteği, SFX otomatik yerleştirme, whisper ile altyazı doğrulama.
