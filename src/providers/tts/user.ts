import fs from "node:fs/promises";
import path from "node:path";
import { toWav } from "./common";
import type { TtsProvider, TtsRequest, TtsResult } from "./types";

const EXTS = new Set([".wav", ".mp3", ".m4a", ".ogg", ".flac", ".aac"]);

/** Kullanıcının kendi seslendirmesi: assets/uploads/voice-01.mp3 (veya voice-s01.*, sesli-01.*). */
export class UserVoiceProvider implements TtsProvider {
  readonly id = "user";
  async isAvailable() {
    return { ok: true as const };
  }
  async synthesize(req: TtsRequest): Promise<TtsResult | null> {
    let files: string[];
    try {
      files = await fs.readdir(req.uploadsDir);
    } catch {
      return null;
    }
    const nn = String(req.sceneIndex).padStart(2, "0");
    const wanted = new Set([`voice-${nn}`, `voice-${req.sceneId}`, `ses-${nn}`, `seslendirme-${nn}`].map((s) => s.toLowerCase()));
    const hit = files.find((f) => EXTS.has(path.extname(f).toLowerCase()) && wanted.has(path.basename(f, path.extname(f)).toLowerCase()));
    if (!hit) return null;
    await toWav(path.join(req.uploadsDir, hit), req.outFile);
    return { file: req.outFile, provider: this.id, voice: `kullanıcı: ${hit}` };
  }
}
