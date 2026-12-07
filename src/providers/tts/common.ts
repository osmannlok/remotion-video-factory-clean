import fs from "node:fs/promises";
import path from "node:path";
import { run } from "../../core/exec";

/** Herhangi bir ses dosyasını 48 kHz mono WAV'a çevirir. */
export async function toWav(input: string, output: string): Promise<void> {
  await fs.mkdir(path.dirname(output), { recursive: true });
  const r = await run("ffmpeg", ["-y", "-v", "error", "-i", input, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", output]);
  if (r.code !== 0) throw new Error(`ffmpeg ses dönüşümü başarısız: ${r.stderr.trim().slice(0, 200)}`);
}

export async function fileHasAudio(file: string): Promise<boolean> {
  try {
    const st = await fs.stat(file);
    return st.size > 1000;
  } catch {
    return false;
  }
}
