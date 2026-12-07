import { config } from "../../core/config";
import { commandExists, run } from "../../core/exec";
import { fileHasAudio } from "./common";
import type { Gender, TtsProvider, TtsRequest, TtsResult, VoiceStyle } from "./types";

const SPEED: Record<VoiceStyle, number> = { energetic: 175, serious: 140, documentary: 148, friendly: 158 };

/** Yerel, çevrimdışı, robotik yedek. Kalite düşüktür; yalnızca başka sağlayıcı yoksa kullanılır. */
export class EspeakProvider implements TtsProvider {
  readonly id = "espeak";
  constructor(private bin = config.espeakBin) {}

  async isAvailable() {
    return (await commandExists(this.bin))
      ? { ok: true as const }
      : { ok: false as const, reason: `'${this.bin}' bulunamadı (sudo apt install espeak-ng)` };
  }

  async synthesize(req: TtsRequest): Promise<TtsResult | null> {
    const variant = req.gender === "female" ? "+f3" : "+m3";
    const voice = `${req.lang}${variant}`;
    // espeak-ng doğrudan 22.05 kHz WAV yazar; sonraki adımda 48 kHz'e çevrilmesi gerekmez, tutarlılık için ffmpeg ile yapılır.
    const tmp = req.outFile + ".espeak.wav";
    const r = await run(this.bin, ["-v", voice, "-s", String(SPEED[req.style]), "-w", tmp, "--", req.text], { timeoutMs: 60_000 });
    if (r.code !== 0 || !(await fileHasAudio(tmp))) throw new Error(`espeak-ng başarısız (kod ${r.code}): ${r.stderr.trim().slice(0, 200)}`);
    const { toWav } = await import("./common");
    await toWav(tmp, req.outFile);
    const fs = await import("node:fs/promises");
    await fs.rm(tmp, { force: true });
    return { file: req.outFile, provider: this.id, voice };
  }
}
