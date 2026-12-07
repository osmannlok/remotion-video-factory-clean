import fs from "node:fs/promises";
import { config } from "../../core/config";
import { commandExists, run } from "../../core/exec";
import { fileHasAudio, toWav } from "./common";
import type { Gender, TtsProvider, TtsRequest, TtsResult, VoiceStyle } from "./types";

export const EDGE_VOICES: Record<string, Record<Gender, string>> = {
  tr: { female: "tr-TR-EmelNeural", male: "tr-TR-AhmetNeural" },
  en: { female: "en-US-JennyNeural", male: "en-US-GuyNeural" },
  de: { female: "de-DE-KatjaNeural", male: "de-DE-ConradNeural" },
  fr: { female: "fr-FR-DeniseNeural", male: "fr-FR-HenriNeural" },
  es: { female: "es-ES-ElviraNeural", male: "es-ES-AlvaroNeural" },
};

const STYLE: Record<VoiceStyle, { rate: string; pitch: string }> = {
  energetic: { rate: "+12%", pitch: "+3Hz" },
  serious: { rate: "-6%", pitch: "-3Hz" },
  documentary: { rate: "-2%", pitch: "-1Hz" },
  friendly: { rate: "+2%", pitch: "+1Hz" },
};

/**
 * Ücretsiz bulut TTS: `edge-tts` (Microsoft Edge "sesli oku" uç noktası, API anahtarı yok).
 * Dikkat: resmî bir ürün API'si değildir; hizmet koşulları/erişim değişebilir. İnternet gerekir.
 */
export class EdgeTtsProvider implements TtsProvider {
  readonly id = "edge";
  constructor(private bin = config.edgeBin) {}

  async isAvailable(lang: string, gender: Gender, voiceName?: string | null) {
    if (!(await commandExists(this.bin))) return { ok: false as const, reason: `'${this.bin}' bulunamadı (pipx install edge-tts)` };
    if (!voiceName && !EDGE_VOICES[lang]) return { ok: false as const, reason: `edge: '${lang}' için tanımlı ses yok` };
    return { ok: true as const };
  }

  async synthesize(req: TtsRequest): Promise<TtsResult | null> {
    const voice = req.voiceName ?? EDGE_VOICES[req.lang]?.[req.gender];
    if (!voice) return null;
    const s = STYLE[req.style];
    const mp3 = req.outFile + ".edge.mp3";
    const r = await run(
      this.bin,
      ["--voice", voice, `--rate=${s.rate}`, `--pitch=${s.pitch}`, `--text=${req.text}`, "--write-media", mp3],
      { timeoutMs: 90_000 },
    );
    if (r.code !== 0 || !(await fileHasAudio(mp3))) throw new Error(`edge-tts başarısız (kod ${r.code}): ${r.stderr.trim().slice(0, 200)}`);
    await toWav(mp3, req.outFile);
    await fs.rm(mp3, { force: true });
    return { file: req.outFile, provider: this.id, voice };
  }
}
