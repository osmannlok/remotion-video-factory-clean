# Kurulum (Ubuntu 22.04 / 24.04)

Hedef donanım: i7-12700H, 16 GB RAM, RTX 3050 6 GB (GPU **zorunlu değil**).

## 1. Hazırlık
```bash
cd remotion-video-factory
./scripts/install-ubuntu.sh --with-edge --with-espeak
```
Betik: Node ≥ 20'yi denetler, `ffmpeg`, `python3`, `pipx`, Noto/DejaVu yazı tiplerini (Türkçe karakterler için) kurmak üzere **sizden onay ister**, `npm install` çalıştırır, `.env` yoksa `.env.example`'dan oluşturur (varsa dokunmaz).

Node.js yoksa: `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash` → yeni terminal → `nvm install --lts`.

## 2. Denetim
```bash
npm run doctor
```
✖ satırları zorunludur (Node, ffmpeg, ffprobe, Remotion paketleri). ⚠ satırları isteğe bağlıdır, ama **en az bir seslendirme sağlayıcısı** gerekir (aşağıda).

## 3. Seslendirme (en az biri)
| Seçenek | Kurulum | Not |
|---|---|---|
| **edge-tts** (ücretsiz bulut, en kolay, iyi Türkçe) | `pipx install edge-tts` | İnternet gerekir; resmî olmayan uç nokta |
| **Piper** (yerel) | `pipx install piper-tts` sonra `npm run vf -- voices list --lang tr` ve `npm run vf -- voices install <anahtar>` | Türkçe model bulunabilirliği bu komutla **kurulumda doğrulanır**. Bilinen Türkçe Piper sesleri erkek sesidir; kadın sesi için edge-tts kullanılır |
| **espeak-ng** (yedek) | `sudo apt install espeak-ng` | Robotik ama çevrimdışı |
| Kendi sesiniz | `projects/<ad>/assets/uploads/voice-01.mp3`, `voice-02.mp3` … | Sahne sırasına göre |

Hiçbiri yoksa sistem **durur** ve alternatifleri yazar; sessiz video üretmez. Bilerek sessiz isterseniz: `npm run vf -- settings set voice.enabled=false`.

## 4. Chromium
Remotion ilk render'da kendi `chrome-headless-shell`'ini indirir. Çevrimdışı hazırlık: `npx remotion browser ensure`. Sistem Chrome'u kullanmak için `.env`: `CHROME_PATH=/usr/bin/google-chrome`.

## 5. Yerel LLM (isteğe bağlı) — Ollama
```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b        # 6 GB VRAM'e sığar (q4); daha hafif: qwen2.5:3b → .env OLLAMA_MODEL
```
Ollama yoksa senaryoyu OpenCode'daki ajan taslak dosyası olarak yazar (uygulamanın API'sini kullanmaz), ya da hazır metni `--text-file` ile verirsiniz.
Ücretsiz bulut LLM isterseniz `.env`'de `LLM_BASE_URL/LLM_API_KEY/LLM_MODEL` (OpenRouter `:free` modelleri otomatik doğrulanır; diğerlerinde `LLM_CONFIRMED_FREE=1` ile ücretsiz olduğunu **siz** onaylarsınız).

## 6. Yerel görsel üretimi (isteğe bağlı) — ComfyUI
1. ComfyUI'yi kurun (https://github.com/comfyanonymous/ComfyUI), `python main.py --lowvram` ile başlatın.
2. `models/checkpoints/` içine `sd_xl_turbo_1.0_fp16.safetensors` koyun (6 GB için hafif model; lisansını kontrol edin) ve `.env`'de `COMFYUI_CKPT` adını eşleştirin.
3. Varsayılan 512x896, 2 adım. Her görselden sonra sistem modeli VRAM'den boşaltır (`/free`).
Alternatif: SD 1.5 tabanlı bir checkpoint + `COMFYUI_STEPS=20`'ye uygun `config/comfyui/` iş akışı. ComfyUI yoksa sıradaki sağlayıcıya geçilir.

## 7. Stok görsel anahtarları (isteğe bağlı, ücretsiz)
`PEXELS_API_KEY` (pexels.com/api), `PIXABAY_API_KEY` (pixabay.com/api/docs). Openverse anahtarsız çalışır ve yalnızca CC0/PDM/CC BY döndürür.

## 8. OpenCode
1. OpenCode'u kurun: https://opencode.ai/docs/
2. Bu klasörde `opencode` çalıştırın. `opencode.json`, `AGENTS.md`, `.opencode/agents|commands|skills` otomatik okunur.
3. Model seçimi: OpenCode'un ücretsiz modellerinden birini seçin (`/models`). **Bu seçim uygulamanın LLM'inden bağımsızdır.**
4. Eski OpenCode sürümü klasörleri tekil adla arıyorsa: `./scripts/link-opencode-legacy.sh`.
5. **Remotion skill'i:** `remotion-guard` skill'i mevcut kurulumunuzu salt-okunur inceler; varsa dokunmaz. Yoksa `npx skills add remotion-dev/skills` önerir (siz onaylarsınız).

## 9. İlk video
```bash
npm run vf -- demo --no-voice     # yalnızca teknik deneme (seslendirme AÇIKÇA kapalı)
npm run vf -- demo                # seslendirmeli (sağlayıcı kuruluysa)
```
Çıktı: `projects/<ad>/renders/*.mp4`, rapor: `projects/<ad>/reports/qc-latest.md`.

## Güncelleme / kaldırma
`git pull` / dosyaları değiştirin → `npm install`. Kaldırma: klasörü silin (projeleriniz `projects/` içinde; önce yedekleyin).
