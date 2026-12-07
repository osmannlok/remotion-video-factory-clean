# Sistem Mimarisi

```
 OpenCode (komutlar/ajanlar/skill)           Kullanıcı terminali
          │                                         │
          └──────────────►  npm run vf -- <komut>  ◄┘          (src/cli)
                                  │
   ┌──────────────────────────────┼───────────────────────────────────────┐
   │ SAHNE MOTORU (src/scene-engine)                                      │
   │ metin/konu → analiz → senaryo(taslak) → süre → sahneler → altyazı   │
   │   LLM: Ollama │ OpenAI-uyumlu(ücretsiz doğrulamalı) │ ajan taslağı │ çıkarımsal │
   └──────────────────────────────┬───────────────────────────────────────┘
                                  ▼
   PROJE ARŞİVİ (src/project/store)  projects/<ad>/project.json + versions/
                                  │
   DERLEME (src/project/build)  — artımlı, hash'li
     ├ Görsel zinciri : user → comfyui → pexels → pixabay → openverse → (şablon arka planı + uyarı)
     ├ Ses zinciri    : user → piper → edge-tts → espeak → (HATA: dur, alternatif sun)
     ├ Süre uzlaştırma: ses süresi → sahne süresi (≤ tavan; atempo ≤1.25×; yoksa hata)
     ├ Müzik          : medya kütüphanesi (lisanslı) → yoksa CC0 ambiyans üret
     └ Altyazı        : cue'lar + final.srt (yerleşim: core/subtitleLayout)
                                  ▼
   RENDER (src/render) : bundle(src/remotion) + renderMedia  → renders/*.mp4
        Remotion: Root → VideoComposition → Sequence/sahne → Template(10) → [Background, AnimatedText, Subtitles, Transition]
                                  ▼
   KALİTE KONTROL (src/qc) : ffprobe/ffmpeg → rapor → güvenli düzeltme (yedekli) → yeniden doğrulama
```

## Modül sorumlulukları
| Modül | Sorumluluk |
|---|---|
| core/schema | Tek doğruluk kaynağı: sahne/ayar şemaları, zaman çizelgesi doğrulaması (≤60 sn) |
| scene-engine | Metinden sahne planı; süre bütçesi; altyazı cue'ları |
| providers/* | Değiştirilebilir adaptörler; ortak arayüz: `isAvailable` + `fetch/synthesize/complete` |
| media/library | Lisans izlenebilirliği; NC lisans reddi; hash doğrulama |
| project/* | Arşiv, sürüm, lisans kaydı, derleme, revizyon, pipeline |
| render | Remotion render, ön kontrol, başarısızlıkta yarım dosya silme |
| qc | Doğrulama ve güvenli düzeltme; FAIL asla gizlenmez |
| remotion | Yalnızca çizim; Node'a özgü kod içermez |

## Veri akışı kuralları
- Remotion yalnızca `project.json` içeriğini props olarak alır; ağ/dosya erişimi yoktur.
- Tüm dosya yolları proje köküne göreli; `safeJoin` kaçışı engeller.
- Sağlayıcı hataları atlama kaydı olarak (`reports/build-report.json`) tutulur.

## Genişletme
- **Yeni şablon:** `src/remotion/templates/<ad>.tsx` + `templates/index.ts` + `core/schema.ts` (TEMPLATE_IDS) + `scene-engine/templateMeta.ts`.
- **Yeni görsel/TTS/LLM sağlayıcı:** arayüzü uygulayıp ilgili `index.ts` zincirine ekleyin; testlerdeki sahte sağlayıcı örneğine bakın.
- **Yeni kalite kontrolü:** `qc/checks.ts` içine `CheckResult` ekleyin.

## Güvenlik
Anahtarlar `.env` (git'e girmez); `logger.redact` maskeler; `run()` shell kullanmaz; ücretli servis/otomatik geçiş yok; proje dışı yazma reddedilir; düzeltmeler orijinali `renders/backup/` altına yedekler.
