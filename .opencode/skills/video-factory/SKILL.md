---
name: video-factory
description: Remotion Video Factory ile video oluşturma, revize etme, render ve kalite kontrol iş akışı. Kullanıcı video üretmek, sahne değiştirmek, render almak veya videoyu denetlemek istediğinde kullan.
---

# Video Factory iş akışı

Tüm işlemler repo kökünde `npm run vf -- ...` ile yapılır. Önce `npm run vf -- doctor` ile ortamı denetle (ilk kullanımda).

## 1) Oluşturma
1. Kullanıcıdan süre (varsayılan 45 sn, en çok 60), dil (tr/en), şablon (`npm run vf -- templates`), format (varsayılan dikey 1080x1920) ve mod (auto/approval) bilgisini ÇIKAR; belirtilmemişse varsayılanları kullan, soru sorma.
2. Senaryoyu üret:
   - Uygulamanın LLM'i varsa (`doctor` → Ollama ✔): `npm run vf -- create "<konu>" -d 45 -t cinematic`
   - LLM yoksa SENARYOYU SEN YAZ (bu OpenCode oturumunun işidir, uygulamanın API'si değildir): `projects/_taslak/<ad>.json` dosyasına şu şemada yaz ve `npm run vf -- create --draft <dosya> -d 45` çalıştır:
     ```json
     {"title":"...","language":"tr","scenes":[{"title":"...","narration":"...","visual":"İngilizce görsel açıklaması, yazısız","searchQuery":"2-3 İngilizce anahtar kelime","onScreenText":"en çok 4 kelime"}]}
     ```
     Kurallar: sahne başına tek fikir; ilk sahne dikkat çekici, son sahne kapanış; Türkçede ~2.3 kelime/sn: toplam anlatım ≈ (süre − sahne sayısı×0.8) × 2.2 kelimeyi aşmasın; sahne sayısı ≈ süre/6 (3–12).
   - Kullanıcı hazır metin verdiyse metni dosyaya yazıp `--text-file` kullan.
3. `ScriptTooLongError` alırsan anlatımı belirtilen kelime kadar kısalt ve yeniden dene.
4. `--mode approval` ise planı (script.md) kullanıcıya özetle ve onay iste; onaydan sonra `npm run vf -- approve`.
5. AUTO modda `create` zaten build → render → check çalıştırır. Çıktıyı olduğu gibi özetle.

## 2) Revizyon (doğal dil → CLI)
| İstek | Komut |
|---|---|
| N. sahnenin görselini değiştir | `scene set N --visual "<yeni açıklama>"` (veya `--image dosya.jpg`, `--regen-image`) → `build --scenes N` |
| Anlatımı/metni değiştir | `scene set N --narration "..."` → `build` (yalnızca o sahne sesi yenilenir) |
| Seslendirmeyi değiştir (erkek/kadın/stil) | `settings set voice.gender=male voice.style=energetic` → `build --only audio` |
| Altyazıyı büyüt | `settings set subtitles.fontScale=1.4` → `build --only subtitles` |
| Animasyonu hızlandır | `settings set speedFactor=1.5` (veya `scene set N --animation zoom-pulse`) |
| İlk 5 saniyeyi etkileyici yap | 1. sahnede `--animation zoom-pulse --transition zoom --text "<kısa çarpıcı başlık>"`; gerekirse şablon `dynamic-social` |
| Müziği değiştir | `settings set music.mood=epic` → `build --only music` (veya `media add ...` ile lisanslı dosya ekle) |
| İngilizceye çevir | `translate en` (LLM gerekir) — LLM yoksa her sahneyi `scene set N --narration "<İngilizce>" --text "<İngilizce>"` ile kendin çevir, sonra `settings set language=en` |
| Şablon/format değiştir | `settings set template=minimal` / `format=landscape` |
Her revizyondan sonra `npm run vf -- build` (artımlı) → `render` → `check`. Önceki sürümler `versions` ile listelenir, `restore N` ile geri alınır.

## 3) Render ve kalite kontrol
- `npm run vf -- render` (QC otomatik çalışır), `npm run vf -- check --fix`.
- Çıkış kodu 2 = QC FAIL. FAIL'i asla "başarılı" diye raporlama; hangi kontrolün neden düştüğünü ve çözümü yaz.
- Düzeltilemeyen sorunlar için çözüm öner (örn. siyah ekran → ilgili sahnenin görselini yeniden üret).

## 4) Eksik sağlayıcı durumları
- TTS yoksa `TtsUnavailableError`: kullanıcıya seçenekleri sun (Piper/edge-tts/espeak kurulumu, kendi ses dosyası, açıkça `voice.enabled=false`). Kendi başına sessiz video ÜRETME.
- Görsel bulunamazsa sahne şablon arka planıyla çıkar; uyarıyı raporla, `assets/uploads/sNN.jpg` yüklemeyi öner.
